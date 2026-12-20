<?php
// Page « Ma classe » — réservée au professeur, protégée par mot de passe.
require_once __DIR__ . '/../lib/entetes.php';
header('Content-Type: text/html; charset=utf-8');
// Politique de contenu (voir lib/entetes.php) : seuls le moteur servi d'ici et
// le script portant ce nonce s'exécutent dans la page. Serveur pro, lot 5f :
// la fenêtre de l'élève de Défi tables montre son écran Mon parcours, une page
// de mathsgo.re, dans un cadre — cette page-ci, et elle seule, l'autorise.
$nonce = entetes_page('https://mathsgo.re');
// Le moteur est une copie de outils/calcul_mental/defi_tables_mon_parcours.js
// (identité vérifiée par un test du dépôt). Sa version dans l'adresse suit son
// contenu : un nouveau fichier déposé n'est jamais masqué par le cache.
$moteur = __DIR__ . '/defi_tables_mon_parcours.js';
$versionMoteur = is_file($moteur) ? substr(md5_file($moteur), 0, 10) : '0';
// Lot « splat-suivi-4 » : le moteur de SPLAT! (copie de assets/js/splat-parcours.js,
// déposée au lot 3), chargé seulement quand on ouvre l'onglet SPLAT! d'une classe.
$moteurSplat = __DIR__ . '/splat-parcours.js';
$versionSplat = is_file($moteurSplat) ? substr(md5_file($moteurSplat), 0, 10) : '0';
// Lot « Coffres magiques sur le suivi » (21/10/2026) : le moteur de Coffres
// (copie de assets/js/coffres-parcours.js), chargé seulement quand on ouvre
// l'onglet Coffres magiques d'une classe.
$moteurCoffres = __DIR__ . '/coffres-parcours.js';
$versionCoffres = is_file($moteurCoffres) ? substr(md5_file($moteurCoffres), 0, 10) : '0';
// Solèy (étape 3, 18/12/2026) : le moteur du jeu (copie de
// outils/club_maths/soley/js/parcours.js), chargé seulement quand on ouvre
// l'onglet Solèy d'une classe.
$moteurSoley = __DIR__ . '/soley-parcours.js';
$versionSoley = is_file($moteurSoley) ? substr(md5_file($moteurSoley), 0, 10) : '0';
// Lot « Qui voit quoi », lot 4b (24/10/2026) : le moteur d'Anzan (copie de
// outils/calcul_mental/flash_anzan_parcours.js, déposée au lot 4a), chargé
// seulement quand on ouvre l'onglet Anzan d'une classe.
$moteurAnzan = __DIR__ . '/flash_anzan_parcours.js';
$versionAnzan = is_file($moteurAnzan) ? substr(md5_file($moteurAnzan), 0, 10) : '0';
// Défi calcul (lot 2b, 31/10/2026) : ses DEUX moteurs, copies de
// outils/calcul_mental/defi_calcul_core.js (la carte, les noms, les erreurs
// connues et leurs exemples) et defi_calcul_mon_parcours.js (les boîtes,
// resumeProf), chargés seulement quand on ouvre l'onglet Défi calcul.
$moteurCalculCore = __DIR__ . '/defi_calcul_core.js';
$versionCalculCore = is_file($moteurCalculCore) ? substr(md5_file($moteurCalculCore), 0, 10) : '0';
$moteurCalcul = __DIR__ . '/defi_calcul_mon_parcours.js';
$versionCalcul = is_file($moteurCalcul) ? substr(md5_file($moteurCalcul), 0, 10) : '0';
// Défi calcul, évaluation personnalisée, lot 1 « l'aperçu du professeur »
// (17/12/2026) : la règle (copie de outils/calcul_mental/defi_calcul_evaluation.js),
// chargée après les deux moteurs. Sans elle, l'onglet marche comme avant :
// seule la carte « Évaluation personnalisée » manque.
$moteurCalculEvaluation = __DIR__ . '/defi_calcul_evaluation.js';
$versionCalculEvaluation = is_file($moteurCalculEvaluation) ? substr(md5_file($moteurCalculEvaluation), 0, 10) : '0';
// Défi conversions (lot 5, 06/12/2026) : ses DEUX fichiers, copies de
// outils/conversions/conversions_carte.js (les paliers, les étoiles, leurs
// noms) et defi_conversions_parcours.js (carteEleve, resumeSuivi), chargés
// seulement quand on ouvre l'onglet Défi conversions.
$moteurConversionsCarte = __DIR__ . '/conversions_carte.js';
$versionConversionsCarte = is_file($moteurConversionsCarte) ? substr(md5_file($moteurConversionsCarte), 0, 10) : '0';
$moteurConversions = __DIR__ . '/defi_conversions_parcours.js';
$versionConversions = is_file($moteurConversions) ? substr(md5_file($moteurConversions), 0, 10) : '0';
// Lot E1 « les évaluations en classe » (15/10/2026) : le NOYAU de Défi tables
// (copie de outils/calcul_mental/defi_tables_core.js, identité vérifiée par un
// test), pour refaire le tirage d'une évaluation et la corriger ici.
$moteurCore = __DIR__ . '/defi_tables_core.js';
$versionCore = is_file($moteurCore) ? substr(md5_file($moteurCore), 0, 10) : '0';
// Serveur pro, lot 5a (25/10/2026) : la charte commune du serveur de suivi
// (suivi.css), chargée AVANT le style propre de la page. Son adresse porte son
// empreinte : une nouvelle charte déposée n'est jamais masquée par le cache,
// et une ancienne ne se mélange pas à une nouvelle page.
$charte = __DIR__ . '/../suivi.css';
$versionCharte = is_file($charte) ? substr(md5_file($charte), 0, 10) : '0';
// Lot « cours-appli » (08/11/2026) : le catalogue du livret de cours (chapitres,
// fiches, adresses), pour l'onglet « Cours » et sa fenêtre de réglage. Posé
// dans la page en données (un bloc « script » de type application/json, jamais exécuté).
require_once __DIR__ . '/../lib/cours.php';
$coursCatalogue = json_encode(cours_pour_le_prof(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<!-- Lot 7 : les icônes et le logo sont servis d'ICI. Avant, mathsgo.re (et
     tout ce qui est devant lui) apprenait l'adresse IP et l'horaire de chaque
     ouverture de l'espace des professeurs, à chaque fois, y compris avant la
     connexion. Copies octet pour octet des fichiers du dépôt, vérifiées par un
     test ; la politique de contenu n'autorise plus d'image d'ailleurs. -->
<link rel="icon" href="../favicon.ico" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="../favicon.svg">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<title>Ma classe | maths&amp;go</title>
<link rel="stylesheet" href="../suivi.css?v=<?= htmlspecialchars($versionCharte, ENT_QUOTES) ?>">
<style>
  /* Serveur pro, lot 5a « la charte et la tête » (25/10/2026) : la charte
     commune (../suivi.css, chargée juste au-dessus) donne les couleurs, le
     texte, les titres, les trois boutons, les champs, la carte, la tuile, le
     message, les onglets, la pastille et le tableau. Ce style-ci ne garde que
     ce qui est propre à Ma classe. Avant, il recopiait tout cela à sa façon
     (22 tailles de texte, 21 sortes de boutons). */
  .carte.imprimer { max-width: 720px; margin-top: 18px; }
  .carte.imprimer .sous { margin: 4px 0 10px; }
  .liens-imprimer { margin: 0; padding-left: 20px; }
  .liens-imprimer li { margin: 6px 0; line-height: 1.5; }
  .cartes-tables { display: inline-flex; flex-wrap: wrap; gap: 4px 10px; margin-left: 4px; }
  .cartes-tables a { white-space: nowrap; }
  /* Le prénom se saisit directement dans la liste de l'onglet Élèves : discret
     tant qu'on n'y touche pas. Dans les tableaux des applis, c'est du texte. */
  #tableau-eleves td input { min-height: 40px; padding: 6px 8px; font-weight: 600; border-color: transparent; background: transparent; }
  #tableau-eleves td input:hover { border-color: var(--line); background: #fff; }
  #tableau-eleves td input::placeholder { font-weight: 400; font-style: italic; color: var(--indice); }
  #tableau td.nom { font-weight: 600; }
  /* L'en-tête (charte : .entete) : le nom de l'écran au milieu (titre-page). */
  .entete .qui { white-space: nowrap; }
  /* Serveur pro, lot 5d : plus d'écran « Mes classes ». Un professeur sans
     aucune classe voit une seule carte, « Crée ta première classe ». */
  .premiere-classe { max-width: 520px; margin: 24px auto 0; }
  .premiere-classe h1 { margin: 0 0 8px; }
  .premiere-classe .actions { margin: 16px 0 0; }
  .premiere-classe .note { margin: 16px 0 0; }
  #message-premiere-classe { max-width: 520px; margin: 12px auto 0; }
  #premiere-classe svg, #nouvelle-classe svg { display: block; flex: none; }
  li.vide { color: var(--muted); }
  /* La tête d'une classe (choix de Gwenaël, planche 1, 25/10/2026) : « 405 ▾ »
     ouvre la liste de ses classes, « Toutes mes classes » au bout ; « Séance
     en direct » à droite. Le menu se ferme par Échap, par un clic ailleurs ou
     au choix d'une classe. */
  .tete-classe { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .tete-classe h1 { margin: 0; }
  .tete-classe #seance-direct { margin-left: auto; }
  #resume-classe { margin: 2px 0 16px; }
  .choix-classe { position: relative; min-width: 0; }
  .choix-classe h1 button {
    min-height: var(--cible); max-width: 100%; padding: 0 8px 0 0; gap: 10px;
    color: var(--blue-dark); background: none; border: 0; border-radius: var(--arrondi);
    font: 400 var(--titre-page)/1.2 var(--serif); white-space: normal; text-align: left; }
  .choix-classe h1 button:hover { color: var(--blue); background: none; border: 0; }
  .choix-classe .rond { display: inline-grid; place-items: center; flex: none; width: 30px; height: 30px;
                        border-radius: 50%; background: var(--bleu-pale); color: var(--blue); }
  .choix-classe .rond svg { display: block; transition: transform .15s; }
  .choix-classe h1 button[aria-expanded="true"] .rond svg { transform: rotate(180deg); }
  .menu-classes { position: absolute; top: calc(100% + 6px); left: 0; z-index: 6; width: 340px;
                  max-height: min(70vh, 480px); overflow-y: auto; padding: 6px;
                  background: var(--paper); border: 1px solid var(--line); border-radius: var(--arrondi-carte);
                  box-shadow: var(--ombre-fenetre); }
  .menu-classes ul { margin: 0; padding: 0; list-style: none; }
  .menu-classes button { width: 100%; justify-content: flex-start; gap: 12px; padding: 0 12px;
                         color: var(--ink); background: none; border: 0; font-weight: 400; text-align: left; }
  /* Lot 5d : ce que disait la tuile d'une classe — « partagée par … » et la
     séance restée ouverte — est dans sa ligne du menu (340 px de large pour
     que « partagée par … · modifiable » tienne sur une ligne). */
  .menu-classes li button { align-items: center; padding: 8px 12px; white-space: normal; }
  .menu-classes .infos { display: flex; flex-direction: column; min-width: 0; }
  .menu-classes .infos .ligne-1 { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; }
  .menu-classes em.en-direct { padding: 1px 8px; border-radius: 999px; background: var(--orange-pale);
                               color: var(--orange-texte); font-size: var(--texte-secondaire); font-style: normal; font-weight: 700;
                               white-space: nowrap; }
  .menu-classes .infos .partage { color: var(--orange-texte); }
  .menu-classes button:hover { color: var(--ink); background: var(--survol); border: 0; }
  .menu-classes button strong { min-width: 48px; color: var(--blue-dark); }
  .menu-classes button span { color: var(--muted); font-size: var(--texte-secondaire); }
  .menu-classes button[aria-current="true"] { background: var(--bleu-pale); }
  .menu-classes button[aria-current="true"]::after { content: "✓"; margin-left: auto; color: var(--blue); font-weight: 700; }
  .menu-classes #nouvelle-classe { margin-top: 6px; gap: 8px; color: var(--blue); font-weight: 700; border-top: 1px solid var(--filet-doux);
                                   border-radius: 0 0 var(--arrondi) var(--arrondi); }
  /* Le « 405 ▾ » en petit, au début de la barre collée (téléphone). */
  /* Correctif des lots 5 (point 6) : un nom long (« Troisième groupe de
     remédiation ») ne pousse plus Élèves et Réglages hors de l'écran — il
     rétrécit et finit par « … » — plus vite que le nom de l'appli à côté
     (rétrécissement 4 contre 1), qui reste lisible. */
  .classe-collee { flex: 0 4 auto; min-width: 0; max-width: 45%; align-self: center; margin-right: 4px; padding: 0 8px 0 0; gap: 4px;
                   color: var(--blue-dark); background: none; border: 0; font: 400 var(--titre-carte)/1.2 var(--serif); }
  .classe-collee span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .classe-collee:hover { color: var(--blue); background: none; border: 0; }
  .classe-collee svg { display: block; flex: none; color: var(--blue); }
  /* Ouvert depuis la barre collée : le menu suit la barre, pas le haut de la page. */
  .menu-classes.depuis-barre { position: fixed; }
  /* La barre collée (choix de Gwenaël, 25/10/2026 : au téléphone, puis « à
     l'ordinateur aussi ») : 46 px, toute la largeur de la page, sur le fond de
     la page pour que rien ne se lise au travers. */
  .barre-onglets { position: sticky; top: 0; z-index: 5; margin-left: -16px; margin-right: -16px;
                   padding: 0 16px; background: var(--page); }
  .barre-onglets.collee { box-shadow: 0 8px 12px -10px rgba(16, 41, 74, .45); }
  /* Le sélecteur d'appli, quand les onglets ne tiennent plus : il a l'air de
     l'onglet choisi (trait bleu), avec la flèche du menu. */
  .barre-onglets.mode-selecteur > #choix-appli { display: none; }
  .choix-appli-menu { position: relative; display: flex; flex: 1 1 auto; min-width: 0; }
  .appli-selecteur { min-width: 0; max-width: 100%; margin-bottom: -2px; padding: 0 12px; gap: 6px; justify-content: flex-start;
                     color: var(--muted); background: none; border: 0; border-bottom: 3px solid transparent;
                     border-radius: var(--arrondi) var(--arrondi) 0 0; }
  .appli-selecteur:hover { color: var(--blue-dark); background: var(--bleu-pale); border: 0; border-bottom: 3px solid transparent; }
  .appli-selecteur.actif, .appli-selecteur.actif:hover { color: var(--blue-dark); border-bottom-color: var(--blue); }
  .appli-selecteur span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .appli-selecteur svg { display: block; flex: none; color: var(--blue); }
  .menu-applis { left: 0; width: 260px; }
  .tableau-enveloppe { margin-top: 12px; }
  th, td { white-space: nowrap; }
  /* Serveur pro, lot 5c « les tableaux et la fenêtre de l'élève » (choix de
     Gwenaël, maquettes 8 et 9 du 25/10/2026). Au-dessus du tableau : la
     recherche d'un prénom. Plus de « Trier par » : les titres de colonnes
     trient, la flèche dit laquelle et dans quel sens. */
  .outils-tableau { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 24px 0 0; }
  .outils-tableau .chercher { position: relative; flex: 0 1 300px; }
  .outils-tableau .chercher input { padding-left: 40px; }
  .outils-tableau .periode-coffres { margin: 0 0 0 auto; }
  .outils-tableau .chercher svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
  #tableau th[aria-sort="ascending"] button::after { content: " ▲"; font-size: .8em; }
  #tableau th[aria-sort="descending"] button::after { content: " ▼"; font-size: .8em; }
  /* La ligne entière s'ouvre : plus de bouton par ligne. Le prénom est un
     bouton (le clavier y arrive), la flèche dit qu'on peut entrer. Serveur
     pro, lot 5f (retours de Gwenaël des 25, 26 et 28/10/2026) : la ligne
     ouvre la fenêtre de l'élève dans les quatre applis ; dans Défi tables,
     cette fenêtre montre son écran Mon parcours lui-même. */
  #tableau tbody tr.cliquable { cursor: pointer; }
  /* Lot 8 (retours du 31/10/2026) : la ligne entière s'allume, bleu très pâle
     (le « en cours » de la charte) — on voit d'un coup qu'elle s'ouvre. Sur
     le « ⋯ », elle s'éteint : lui seul s'allume, il n'ouvre pas la ligne. */
  #tableau tbody tr.cliquable:hover td { background: #eef6ff; }
  #tableau tbody tr.cliquable:has(td.geste .plus:hover) td { background: none; }
  .lien-eleve { min-height: 0; padding: 0; gap: 0; justify-content: flex-start; color: var(--blue-dark); background: none;
                border: 0; border-radius: 4px; font: inherit; font-weight: 600; text-align: left; white-space: nowrap; }
  .lien-eleve:hover, tr.cliquable:hover .lien-eleve { color: var(--blue); background: none; border: 0; text-decoration: underline; }
  td.nom.sans .lien-eleve { color: var(--muted); font-style: italic; font-weight: 400; }
  /* Le bout de la ligne : « ⋯ » (« Revenir à… », lot 5f — il était en bas de
     la fenêtre de l'élève, « trop visible ») puis la flèche. Le « ⋯ » ne
     grandit pas la ligne (marges négatives). Lot 8 : chacun sa colonne — le
     « ⋯ » dans la sienne, discret (sans cadre tant qu'on ne le survole
     pas) ; la flèche seule tout au bout, à la même place sur chaque ligne. */
  #tableau td.geste { width: 1%; padding-left: 8px; padding-right: 4px; text-align: center; white-space: nowrap; }
  #tableau td.va { width: 1%; padding-left: 0; text-align: right; white-space: nowrap; }
  /* Lot 5f : la page remonte au message d'un parcours refusé — sous la ligne
     des onglets, collée en haut, pas derrière elle. */
  #message-appli { scroll-margin-top: 84px; }
  #tableau td.geste .plus { display: inline-block; margin: -9px 0; vertical-align: middle; }
  #tableau td.geste .plus summary { color: var(--muted); background: none; border-color: transparent; }
  #tableau td.geste .plus summary:hover, #tableau td.geste .plus[open] summary,
  #tableau td.geste .plus summary:focus-visible { color: var(--blue-dark); background: var(--paper); border-color: var(--blue); }
  #tableau td.va .fleche { display: inline-block; width: 28px; vertical-align: middle;
                           color: var(--blue); font-size: var(--titre-carte); text-align: right; }
  #tableau .seul-telephone { display: none; }
  /* Lot S4a (08/11/2026) : au téléphone, ce que disent les colonnes cachées
     tient en une ligne sous le prénom (« table de 7 », « 1 à voir en classe »). */
  #tableau .indice-tel { display: none; }
  #tableau td.aucun { color: var(--muted); font-style: italic; white-space: normal; }
  /* Les trois cartes du haut de Défi tables, côte à côte, de la même largeur
     (charte : .grille-cartes), sans filet de couleur. */
  /* La fenêtre de l'élève : la même dans les quatre applis (charte :
     .fenetre). ‹ › en haut à droite pour passer au précédent, au suivant,
     puis ✕ pour la fermer (lot 5f). */
  .fenetre-eleve .fenetre-tete { position: relative; padding-right: 166px; }
  .fenetre-eleve .naviguer { position: absolute; top: 16px; right: 16px; display: flex; gap: 6px; }
  .fenetre-eleve .naviguer button { width: 44px; padding: 0; font-size: 22px; line-height: 1; }
  .fenetre-eleve .fenetre-tete h2 { overflow-wrap: anywhere; }
  /* Serveur pro, lot 5f (choix de Gwenaël du 28/10/2026, « ouvrir dans la
     même fenêtre avec une petite croix ») : dans Défi tables, la fenêtre est
     grande et montre son écran Mon parcours (mathsgo.re) dans un cadre. Plus
     d'onglet par élève : ‹ › passent au suivant, ✕ ferme. Au téléphone, elle
     prend tout l'écran. Le pied (« Fermer ») laisse la place au parcours. */
  .avec-parcours .fenetre-tete { padding-bottom: 10px; border-bottom: 1px solid var(--filet-doux); }
  .avec-parcours .fenetre-corps { display: flex; flex-direction: column; padding: 0; overflow: hidden; }
  .avec-parcours #fe-contenu { display: flex; flex: 1 1 auto; min-height: 0; }
  .avec-parcours .fenetre-pied { display: none; }
  .avec-parcours #fe-message { margin: 10px 20px 0; }
  .fe-cadre { display: flex; flex: 1 1 auto; min-height: 0; background: var(--page); }
  .fe-cadre iframe { display: block; flex: 1 1 auto; width: 100%; height: 100%; border: 0; }
  .fe-attente { margin: auto; padding: 24px; color: var(--muted); text-align: center; }
  /* « Ouvrir dans un onglet » : discret, sous le titre (pour imprimer sa
     fiche depuis un onglet à part, par exemple). */
  .fenetre-eleve .lien-onglet { min-height: 0; margin-top: 4px; padding: 0; color: var(--blue-dark); background: none; border: 0;
                                font: inherit; font-size: var(--texte-secondaire); text-decoration: underline; }
  .fenetre-eleve .lien-onglet:hover { color: var(--blue); background: none; border: 0; }
  .fiche-chiffres { display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(108px, 1fr)); margin: 4px 0 16px; }
  .fiche-chiffres > div { min-width: 0; padding: 10px 12px; background: var(--page); border: 1px solid var(--filet-doux); border-radius: var(--arrondi); }
  .fiche-chiffres dt { color: var(--muted); font-size: var(--texte-secondaire); }
  .fiche-chiffres dd { margin: 2px 0 0; font-weight: 700; }
  .fiche-chiffres dd small { display: block; font-weight: 400; }
  .fenetre-eleve h3 { margin: 16px 0 6px; font-size: 16px; color: var(--ink); }
  .fenetre-eleve h3:first-child { margin-top: 0; }
  .fe-vide { margin: 4px 0 8px; color: var(--muted); }
  .fenetre-eleve .partie-en-cours { margin: 0 0 12px; }
  /* Lot 2b (03/10/2026) : la ligne d'un élève se lit sans survol et
     s'imprime en noir et blanc — du texte, pas des cases de couleur. */
  .acquises-liste { margin-left: 7px; color: var(--muted); font-size: .86rem; }
  .en-cours b { color: var(--ink); }
  .en-cours .cases { color: var(--muted); }
  .en-cours.melange { color: #7a5a00; font-weight: 700; }
  .en-cours.expert { color: #8a5a00; font-weight: 800; letter-spacing: .06em; }
  .seances { font-weight: 800; color: var(--ink); }
  .seances.zero { color: var(--muted); font-weight: 600; }
  /* Serveur pro, lot 5g : « 2 · 0 · 1 · 3 », la semaine en cours à droite, en
     gras ; les semaines sans séance en gris. Du texte : lisible imprimé en
     noir et blanc. */
  .semaines { white-space: nowrap; color: var(--ink); font-weight: 600; font-variant-numeric: tabular-nums; }
  .semaines .zero { color: var(--muted); }
  .semaines .inconnu { color: var(--muted); font-weight: 600; }
  .semaines b { font-weight: 900; }
  /* Lot 8 (retours du 31/10/2026) : le séparateur a son propre nom. Il
     s'appelait « point » et prenait la pastille verte de « ● Ouvert à toute
     la classe » (lot 5b) : un rond vert entre chaque semaine. */
  .semaines .sep-semaine { color: var(--muted); }
  .alerte { display: inline-block; margin-left: 8px; padding: 1px 8px; border-radius: 999px;
            border: 1px solid #d9a3a3; background: #fff5f5; color: #9b2c2c;
            font-size: .78rem; font-weight: 800; white-space: nowrap; }
  /* Les gestes rares (revenir à une version, nouveau code, supprimer) sont
     rangés derrière « ⋯ » : quatre boutons par ligne faisaient déborder le
     tableau de 110 px à 1 220 px. */
  .plus { position: relative; }
  .plus summary { list-style: none; cursor: pointer; display: inline-flex; align-items: center;
                  justify-content: center; min-width: 44px; min-height: 44px; padding: 0 8px;
                  border: 1px solid var(--line); border-radius: 10px; background: var(--paper);
                  color: var(--blue-dark); font-weight: 800; }
  .plus summary::-webkit-details-marker { display: none; }
  .plus summary:hover { border-color: var(--blue); background: #f3f8fc; }
  /* En position fixe, placé par le script à l'ouverture : l'enveloppe du
     tableau défile en largeur, elle couperait un menu « absolu » sur les
     dernières lignes de la classe. */
  .plus[open] > div { position: fixed; z-index: 5;
                      display: grid; gap: 6px; min-width: 170px; padding: 8px;
                      background: var(--paper); border: 1px solid var(--line); border-radius: 12px;
                      box-shadow: 0 8px 24px rgba(16, 42, 67, .16); }
  .plus > div button { width: 100%; text-align: left; }
  td.code { font-family: ui-monospace, Consolas, monospace; font-weight: 700;
            letter-spacing: .08em; color: var(--blue-dark); }
  td.sans { color: var(--muted); font-style: italic; }
  .p-vert { background: #e6f6ea; color: var(--vert); }
  .p-orange { background: #fdf0e3; color: #a15c11; }
  .p-gris { background: #eef1f5; color: var(--muted); }
  #seance-direct .point { color: #f9bf3b; }
  .profs { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .profs li { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 8px 12px;
              background: #fbfcfe; border: 1px solid var(--line); border-radius: 10px; }
  .profs li strong { color: var(--blue-dark); }
  .profs li .fin { margin-left: auto; display: flex; gap: 8px; flex-wrap: wrap; }
  .profs li.vide { color: var(--muted); font-style: italic; border-style: dashed; }
  .profs .role { color: var(--muted); font-size: .86rem; }
  /* Lot 5d : Professeurs, dans Mon compte — une ligne par professeur, ses
     gestes derrière « ⋯ ». */
  .profs.comptes li { flex-wrap: nowrap; gap: 12px; padding: 8px 8px 8px 12px; }
  .profs.comptes .qui-prof { display: flex; flex-direction: column; min-width: 0; flex: 1 1 auto; }
  .profs.comptes .qui-prof strong { overflow-wrap: anywhere; }
  .profs.comptes li.eteint strong, .profs.comptes li.eteint .role { color: var(--muted); }
  .profs.comptes .plus { flex: none; }
  .carte-compte { max-width: 640px; }
  #ecran-compte h2 { margin-top: 24px; }
  .retour-icone svg { display: block; }
  #retour-compte { margin-bottom: 12px; }
  .note-tableau { margin: 10px 0 0; font-size: .88rem; }
  /* L'objectif de la classe : UN nombre, celui de tout le monde. Jamais un
     classement, jamais un prenom : c'est le seul tableau de la page ou aucun
     eleve n'est designe. Calcule ici, a partir des progressions deja chargees
     — aucune donnee de plus n'est demandee au serveur. */
  /* Lot 5c : les trois cartes du haut côte à côte (.grille-cartes), sans
     filet de couleur — la charte. */
  .objectif strong { display: block; color: var(--blue-dark); font-family: Georgia, serif; font-size: 1.05rem; }
  .objectif .jauge-barre { height: 10px; margin-top: 10px; border-radius: 999px;
                           background: #e6ecf3; overflow: hidden; }
  .objectif .jauge-barre i { display: block; height: 100%; border-radius: 999px;
                             background: linear-gradient(90deg, #08aaa5, #0b67b2); }
  .objectif .compte { display: block; margin-top: 8px; color: var(--ink);
                      font-size: 1.02rem; font-weight: 800; }
  .objectif .lignes { list-style: none; display: flex; flex-wrap: wrap; gap: 8px 18px;
                      margin: 10px 0 0; padding: 0; color: var(--muted); font-size: .9rem; }
  .objectif .lignes b { color: var(--ink); }
  .objectif .lignes .insecable { white-space: nowrap; }
  /* Lot S4c : SPLAT!, « Par monde ». */
  .splat-mondes strong { display: block; color: var(--blue-dark); font-family: Georgia, serif; font-size: 1.05rem; }
  .splat-mondes ul { list-style: none; margin: 8px 0 0; padding: 0; }
  .splat-mondes li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; padding: 5px 0; border-top: 1px solid var(--filet-doux); font-size: .9rem; color: var(--muted); }
  .splat-mondes li:first-child { border-top: 0; }
  .splat-mondes li > b { flex: 0 0 4.6em; color: var(--ink); }
  .splat-mondes li .bouton-nombre { color: var(--ink); font-weight: 800; }
  .splat-mondes .sous { margin: 8px 0 0; color: var(--muted); font-size: .88rem; }
  .splat-mondes .sous .bouton-nombre { color: var(--ink); font-weight: 800; }
  .fragiles strong { display: block; color: var(--blue-dark); font-family: Georgia, serif; font-size: 1.05rem; }
  .fragiles p { margin: 4px 0 10px; color: var(--muted); font-size: .88rem; }
  .fragiles ul { list-style: none; display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; }
  .fragiles li { display: flex; align-items: baseline; gap: 6px; padding: 6px 12px; border-radius: 999px;
                 background: #fdf0e3; color: #8a4c0a; font-weight: 800; }
  .fragiles li span, .fragiles li .bouton-nombre { font-size: .82rem; font-weight: 600; color: #a15c11; }
  .barre-outils { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-top: 14px; }
  /* Lot « Ma classe : réglages » (17/10/2026, planches 1 à 5 validées par
     Gwenaël) : sous le nom de la classe, une rangée d'onglets TOUJOURS
     visible — les activités de la classe à gauche, « Réglages » au bout à
     droite (propriétaire seulement). Avant, le choix de l'activité n'existait
     qu'à partir de deux activités, et rien ne disait « Défi tables » à
     l'écran. */
  /* Serveur pro, lot 5a (planches 1 et 6 du 25/10/2026) : UNE ligne
     d'onglets. Les applis à gauche (charte : .onglets, elles défilent au
     téléphone et s'effacent vers la droite quand il y a une suite) ; au bout,
     « Élèves » et « Réglages », qui ne défilent jamais : toujours à portée de
     doigt, en dessin seul au téléphone (choix du 18/10, gardé). */
  .barre-onglets { display: flex; align-items: flex-end; margin: 4px 0 20px; border-bottom: 2px solid var(--line); }
  #bandeau-droit + #repere-onglets + .barre-onglets { margin-top: 14px; }
  .barre-onglets > .onglets { flex: 1 1 auto; min-width: 0; margin: 0; border-bottom: 0; }
  .barre-onglets > .onglets-classe { flex: none; overflow: visible; margin-left: 8px; }
  .onglets-classe > button { display: inline-flex; align-items: center; gap: 8px; }
  .onglets-classe > button svg { display: block; flex: none; }
  .barre-onglets > .onglets.suite { -webkit-mask-image: linear-gradient(90deg, #000 80%, transparent);
                                    mask-image: linear-gradient(90deg, #000 80%, transparent); }
  /* La vue « Réglages » : une colonne de cartes — Partager, Nom de la
     classe, Supprimer la classe. Serveur pro, lot 5b : les activités l'ont
     quittée (chaque appli se règle dans son onglet). */
  .reglages { max-width: 780px; }
  .reglages > .note-regler { margin: 0 0 18px; }
  .reglages .sous { margin: -4px 0 10px; }
  .legende-partage { margin: 0 0 12px; padding: 0; list-style: none; color: var(--muted); font-size: .9rem; line-height: 1.45; }
  .legende-partage li + li { margin-top: 4px; }
  .legende-partage b { color: var(--ink); }
  .ligne-nom { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .ligne-nom input { flex: 1 1 160px; max-width: 260px; }
  .carte.danger-zone { border-left: 5px solid var(--rouge); }
  /* Lot B2 « Ta liste dans Ma classe » (planches B2-1 et B2-2, mots choisis
     par Gwenaël) : la carte « Aujourd'hui, dans Mon espace », en tête. */
  .carte-jour .jour-intro { margin: 0 0 10px; color: var(--muted); font-size: .9rem; line-height: 1.45; }
  .jour-modes > label { display: flex; align-items: flex-start; gap: 9px; margin: 0; padding: 5px 0; font-size: .93rem; font-weight: 400; line-height: 1.4; cursor: pointer; }
  .jour-modes input[type=radio] { flex: none; width: 18px; height: 18px; margin: 1px 0 0; accent-color: var(--blue); }
  .jour-modes b { color: var(--ink); font-weight: 700; }
  .jour-modes span { color: var(--muted); }
  .jour-etapes { display: grid; grid-template-columns: auto minmax(0, 260px); justify-content: start; align-items: center; gap: 8px 16px; margin: 6px 0 2px 18px; }
  .jour-etapes[hidden] { display: none; }
  .jour-etapes label { margin: 0; font-weight: 700; font-size: .9rem; color: var(--ink); }
  .jour-etapes select { width: 100%; }
  .jour-apercu { margin: 12px 0 0; padding: 10px 12px; border-radius: 10px; background: var(--bleu-pale); color: var(--ink); font-size: .9rem; line-height: 1.45; }
  .jour-apercu b { color: var(--blue-dark); }
  /* Lot B3 : sous l'aperçu, les étapes que seuls quelques élèves ont. */
  .jour-apercu .jour-saut { display: block; margin-top: 5px; }
  .carte.danger-zone p { margin: 0 0 12px; color: var(--ink); font-size: .92rem; }
  /* L'onglet « Élèves » (lot « Ma classe : élèves », 18/10/2026) : les
     boutons de la classe, puis la feuille prénom ↔ code à l'écran — mêmes
     numéros, même ordre. Les codes ne sont écrits qu'ici. */
  #vue-eleves > .barre-outils { margin-top: 0; }
  #vue-eleves .tableau-enveloppe { max-width: 720px; }
  #tableau-eleves td.numero { width: 2.6em; padding-right: 10px; color: var(--muted); font-weight: 800; text-align: right; }
  #tableau-eleves td.actions-eleve { width: 1%; text-align: right; }
  #tableau-eleves td input { min-width: 150px; }
  p.sous.note-eleves { margin: 12px 0 0; font-size: .88rem; }
  /* Serveur pro, lot 5b « qui voit quoi » (choix de Gwenaël, planches 2, 3 et
     7 du 25/10/2026) : chaque appli se règle dans son onglet. En haut de
     l'onglet, une ligne : qui voit l'appli, et « Régler … » (propriétaire). */
  .qui-voit { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 0 0 16px;
              padding: 8px 8px 8px 16px; background: var(--paper); border: 1px solid var(--line); border-radius: 12px; }
  .qui-voit .etat { flex: 1 1 240px; min-width: 0; margin: 0; }
  .qui-voit .etat span { color: var(--muted); font-size: var(--texte-secondaire); }
  .qui-voit button { display: inline-flex; align-items: center; gap: 8px; }
  /* Lot 8 : la pastille vaut DANS cette ligne seulement. Écrite « .point »
     tout court, elle peignait aussi le séparateur des 4 semaines et le « ● »
     de « Reprendre la séance en direct ». */
  .qui-voit .point { display: inline-block; width: 10px; height: 10px; margin-right: 8px; border-radius: 50%;
                     background: var(--vert); vertical-align: 1px; }
  .qui-voit .point.quelques { background: var(--teal); }
  /* Un onglet d'appli que personne ne voit : grisé (choix de Gwenaël,
     planche 3) ; dedans, la carte « … est fermé à la 306 ». Lot 8 (retours
     du 31/10/2026) : plus de pastille « 1 » sur l'onglet d'une appli ouverte
     à quelques élèves — qui la voit est dit dans la ligne de l'onglet
     (« ● Ouvert à quelques élèves · Rania »). */
  #choix-appli > button.eteint { color: var(--indice); }
  #choix-appli > button.eteint[aria-pressed="true"] { color: var(--muted); }
  #menu-applis-liste button.eteint { color: var(--muted); }
  .appli-fermee { max-width: 640px; margin: 8px auto 24px; padding: 28px 24px; text-align: center; }
  .appli-fermee h2 { margin: 0 0 6px; }
  .appli-fermee p { margin: 0; color: var(--muted); font-size: var(--texte-secondaire); }
  .appli-fermee .actions { justify-content: center; margin-top: 16px; }
  /* La fenêtre « Régler … » : la case de la classe, les élèves en plus, les
     réglages de l'appli pour la classe. Rien n'est enregistré avant
     « Enregistrer ». */
  dialog.regler { max-width: 600px; }
  .regler h3 { margin: 18px 0 2px; font-size: 16px; color: var(--ink); }
  .regler .aide { margin: 0 0 8px; color: var(--muted); font-size: var(--texte-secondaire); }
  .regler .case-a-cocher { display: flex; align-items: center; gap: 10px; min-height: var(--cible); margin: 0;
                           font-weight: 600; cursor: pointer; }
  .regler .case-a-cocher input { flex: none; width: 20px; height: 20px; margin: 0; accent-color: var(--blue); }
  .regler .case-a-cocher .mots { min-width: 0; }
  .regler .case-a-cocher small { display: block; color: var(--muted); font-size: .82rem; font-weight: 400; }
  .regler .case-classe { font-size: 1.05rem; }
  .regler .grille-cases { display: grid; gap: 0 16px; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
  .regler .grille-cases .case-a-cocher { font-weight: 400; }
  .regler .sans-prenom { color: var(--muted); font-style: italic; }
  .regler .deja { margin: 4px 0 0; color: var(--muted); font-size: var(--texte-secondaire); }
  .regler .cases-ligne { display: flex; flex-wrap: wrap; gap: 0 18px; }
  .regler .cases-ligne .case-a-cocher { font-weight: 400; }
  .regler .titre-liste { margin: 10px 0 0; font-size: .88rem; font-weight: 700; color: var(--ink); }
  /* Défi calcul (lot 1 « la séance ») : la durée et le palier, des choix ronds. */
  .regler .choix-nombre .case-a-cocher { min-width: 52px; }
  .regler .choix-nombre + .aide { margin-top: 2px; }
  /* Solèy (étape 3, 18/12/2026) : « Ouvert en ce moment », sous le choix
     « à la main », et l'avertissement d'une classe sans Défi calcul. */
  .regler .soley-maintenant { margin: 0 0 8px 28px; }
  .regler .aide.attention { color: #8a4b00; font-weight: 700; }
  /* Lot K2 : les six ceintures, l'une sous l'autre (planche K2-6). */
  .regler .choix-colonne { flex-direction: column; align-items: flex-start; }
  /* Lot K2 : l'explication sous la question d'une boîte (« Recommencer à
     zéro »), en texte normal. */
  .boite-detail { display: block; margin-top: 4px; font-weight: 400; }
  .regler .puces-mondes { margin-top: 6px; }
  /* « Un monde en plus pour quelques élèves » : une ligne par monde (niveau,
     opération) fermé à la classe ; « Choisir… » déplie les élèves dessous. */
  .regler .plus-ligne { border-top: 1px solid var(--filet-doux); }
  .regler .plus-ligne:last-child { border-bottom: 1px solid var(--filet-doux); }
  .regler .plus-ligne > summary { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 4px 0;
                                  list-style: none; cursor: pointer; }
  .regler .plus-ligne > summary::-webkit-details-marker { display: none; }
  .regler .plus-ligne .quoi { flex: none; display: inline-flex; align-items: center; gap: 8px; font-weight: 700; }
  .regler .plus-ligne .qui { flex: 1 1 auto; min-width: 0; color: var(--muted); font-size: var(--texte-secondaire);
                             overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .regler .plus-ligne .qui.quelquun { color: var(--teal-texte); font-weight: 600; }
  .regler .plus-ligne .choisir { flex: none; display: inline-flex; align-items: center; min-height: 36px; padding: 0 14px;
                                 border: 1px solid var(--line); border-radius: var(--arrondi); color: var(--blue);
                                 font-size: var(--texte-secondaire); font-weight: 700; background: var(--paper); }
  .regler .plus-ligne[open] .choisir { background: var(--bleu-pale); }
  .regler .plus-ligne .grille-cases { padding: 0 0 10px 4px; }
  /* Lot « cours-appli-3 » : le nom d'un chapitre peut être long
     (« Agrandissement et Thalès ») — il passe à la ligne, et les prénoms
     gardent toujours un peu de place. Lot K2 : pareil pour les ceintures
     de Défi calcul (« Ceinture jaune-orange · CE2 » au téléphone). */
  .regler .plus-ligne.cours-plus .quoi, .regler .plus-ligne.calcul-plus .quoi { flex: 0 1 auto; min-width: 0; }
  .regler .plus-ligne.cours-plus .qui, .regler .plus-ligne.calcul-plus .qui { flex: 1 1 4.6em; min-width: 4.6em; }
  /* Lot « Autrement, élève par élève » (planche C-1, variante A) : une
     ligne par élève ; « Changer… » déplie sa ceinture et sa durée. */
  .regler .ligne-eleve .qui { white-space: normal; overflow: visible; }
  .regler .choix-d-un-eleve { display: grid; gap: 8px; padding: 4px 0 14px; }
  .regler .choix-eleve { display: grid; gap: 4px; }
  .regler .titre-choix { margin: 0; font-weight: 600; font-size: var(--texte-secondaire); }
  .regler .choix-eleve select { min-height: 44px; font: inherit; padding: 0 8px; border: 1px solid var(--line);
                                border-radius: var(--arrondi); background: var(--paper); color: inherit; }
  .regler .lien-rendre { justify-self: start; min-height: 44px; padding: 0 14px; border-radius: var(--arrondi);
                         border: 1px solid var(--line); background: var(--paper); font: inherit; font-weight: 700; color: var(--blue); cursor: pointer; }
  .regler .ajouter-eleve > summary { justify-content: flex-start; }
  .regler .grille-prenoms { display: flex; flex-wrap: wrap; gap: 6px; padding-bottom: 12px; }
  .regler .grille-prenoms .prenom { min-height: 44px; padding: 0 14px; border-radius: 22px; border: 1px solid var(--line);
                                    background: var(--paper); font: inherit; color: inherit; cursor: pointer; }
  .regler .rond-monde { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 50%;
                        color: #fff; font-size: .78rem; font-weight: 800; }
  .regler .fenetre-corps[aria-busy="true"] { opacity: .6; cursor: progress; }
  .regler .fenetre-tete { position: relative; padding-right: 76px; }
  .regler .naviguer { position: absolute; top: 16px; right: 16px; }
  .regler .naviguer button { width: 44px; padding: 0; font-size: 22px; line-height: 1; }
  /* Lot « Qui voit quoi », lot 4b (24/10/2026) : « Le parcours de Rania » pour
     Anzan — l'écran « Mon historique » de l'élève, en lecture seule (planche 3
     du lot 4a) : le jour, le mode et ses réglages, le score sur les calculs
     faits, « arrêtée » dessous quand la séance s'est arrêtée en route. */
  .pa-compte { margin: 0 0 12px; color: var(--ink); font-weight: 700; }
  /* Lot « grades » (07/11/2026) : le plus haut grade réussi, sous le compte. */
  .pa-grade { margin: -6px 0 12px; color: var(--ink); font-weight: 800; }
  .pa-filtres { margin: 0 0 12px; }
  h3.fe-periode { margin: 4px 0 8px; }
  h3.fe-periode ~ h3.fe-periode { margin-top: 18px; }
  .anzan-grade { display: block; margin-top: 2px; font-size: .8rem; font-weight: 700; color: var(--muted); white-space: nowrap; }
  /* Le grade et l'étape en cours (barème révisé, 22/11/2026) : sous le grade
     gagné, en maigre ; la ligne peut se couper après « · » (au téléphone,
     elle n'élargit pas le tableau). */
  .anzan-grade.en-cours { font-weight: 400; white-space: normal; }
  /* Défi conversions (lot 5) : sous la ceinture, ses étoiles tenues. */
  .conv-sous { display: block; margin-top: 2px; font-size: .8rem; color: var(--muted); white-space: nowrap; }
  .pa-liste { margin: 0; padding: 0; list-style: none; border: 1px solid var(--line); border-radius: 12px; }
  .pa-liste li { display: grid; grid-template-columns: 64px minmax(0, 1fr) auto; align-items: center; gap: 10px;
                 min-height: 54px; padding: 6px 12px; border-bottom: 1px solid #edf3f7; }
  .pa-liste li:last-child { border-bottom: 0; }
  .pa-jour { font-weight: 800; font-size: .88rem; font-variant-numeric: tabular-nums; }
  .pa-mode { font-weight: 800; font-size: .93rem; }
  .pa-reglages { display: block; color: var(--muted); font-weight: 600; font-size: .78rem; line-height: 1.35; }
  .pa-score { text-align: right; font-weight: 900; font-size: 1.08rem; font-variant-numeric: tabular-nums; }
  .pa-score small { display: block; font-size: .7rem; font-weight: 800; color: #8a4c0a; }
  .pa-note { margin: 8px 2px 0; color: var(--muted); font-size: .84rem; }
  .pa-vide { margin: 4px 0 8px; color: var(--muted); }
  .pa-plus { display: block; width: 100%; margin: 10px 0 4px; }
  .pa-plus[hidden] { display: none; }
  /* Les six mondes : le dessin des pastilles de l'espace élève (index.php). */
  .mondes { display: inline-flex; gap: 5px; vertical-align: middle; }
  .mondes svg { display: block; }
  .bonus-compte { margin-left: 8px; color: #8a5a00; font-size: .84rem; font-weight: 800; white-space: nowrap; }
  /* SPLAT! dans la fenêtre de l'élève : une rangée de cases par monde, puis
     les Bonus (l'ancien « Détail » déplié sous la ligne). */
  .detail-monde { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 4px 0; }
  .detail-monde b { flex: 0 0 210px; color: var(--ink); font-size: .84rem; }
  .et { display: inline-grid; place-items: center; min-width: 28px; height: 26px; padding: 0 3px;
        border: 1.5px solid #c9d3e0; border-radius: 7px; background: #fff;
        color: var(--muted); font-size: .72rem; font-weight: 800; }
  .et.ok { border-color: var(--vert); background: var(--vert); color: #fff; }
  .et.aide { border-color: #c2570c; background: #c2570c; color: #fff; }
  .et.cours { border: 2px dashed #0b67b2; background: #eaf2fb; color: #0b67b2; }
  .et.bonus.ok { border-color: #f9bf3b; background: #f9bf3b; color: #4a3600; }
  .legende-detail { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px;
                    margin-top: 10px; color: var(--muted); font-size: .8rem; }
  .legende-detail span { display: inline-flex; align-items: center; gap: 6px; }
  .legende-detail .et { min-width: 18px; width: 18px; height: 18px; padding: 0; border-radius: 5px; }
  /* Lot S4c : les étapes se touchent (leur détail dans une bulle). */
  .detail-monde { position: relative; }
  button.et { min-height: 0; gap: 0; font: inherit; font-size: .72rem; font-weight: 800; cursor: pointer; }
  button.et:hover { border-color: var(--ink); background: #fff; color: var(--muted); }
  button.et.ok:hover { background: var(--vert); color: #fff; }
  button.et.aide:hover { background: #c2570c; color: #fff; }
  button.et.cours:hover { background: #eaf2fb; color: #0b67b2; }
  button.et.bonus.ok:hover { background: #f9bf3b; color: #4a3600; }
  button.et.choisie { box-shadow: 0 0 0 2px var(--ink); }
  /* Lot « splat-suivi-5 » (choix de Gwenaël sur maquettes, 08/10/2026) : sous SPLAT!,
     les mondes ouverts à la classe, monde par monde. Ouvert : bordure et rond de la
     couleur du monde (celle de la carte) ; fermé : pointillés gris. */
  .puces-mondes { display: flex; flex-wrap: wrap; gap: 8px; }
  .puce-monde { position: relative; display: inline-flex; align-items: center; gap: 7px; min-height: 44px; margin: 0;
                padding: 0 12px 0 8px; border: 2px solid var(--c); border-radius: 999px; background: #fff;
                color: var(--ink); font-size: .86rem; font-weight: 700; cursor: pointer; }
  .puce-monde i { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 50%;
                  background: var(--c); color: #fff; font-style: normal; font-size: .78rem; font-weight: 800; line-height: 1; }
  .puce-monde input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .puce-monde.ferme { border-style: dashed; border-color: #b9c1cb; background: #f6f8fa; color: #6b7685; }
  /* Lot 5b : le rond garde ses 22 px (bordure comprise, charte en border-box) —
     à 18 px, le chiffre débordait du rond en pointillés, décentré vers le bas. */
  .puce-monde.ferme i { background: #fff; color: #6b7685; border: 2px dashed #b9c1cb; }
  .puce-monde:focus-within { outline: 3px solid #7fb3e0; outline-offset: 2px; }
  .puces-mondes[aria-busy="true"] .puce-monde { opacity: .6; cursor: progress; }
  .puce-monde[data-monde="1"] { --c: #d9690c; } .puce-monde[data-monde="2"] { --c: #0b67b2; }
  .puce-monde[data-monde="3"] { --c: #be185d; } .puce-monde[data-monde="4"] { --c: #92400e; }
  .puce-monde[data-monde="5"] { --c: #08857f; } .puce-monde[data-monde="6"] { --c: #7b42b4; }
  /* dans le Détail : la rangée d'un monde fermé à la classe, plus pâle, avec un cadenas */
  .detail-monde.ferme { opacity: .5; }
  /* Lot « Coffres magiques sur le suivi » (21/10/2026, maquettes validées par
     Gwenaël) : dans la colonne d'un niveau, « 5 trésors » et dessous « dont 3
     parfaits » seulement au-dessus de zéro ; « — » si rien. Le Détail : la
     partie en cours sur une ligne, puis un tableau par opération (clés
     gagnées, aides ouvertes, solutions montrées, erreurs). */
  .tresors b { display: block; color: var(--ink); }
  /* Lot « le chemin des coffres » (09/11/2026, choix A de Gwenaël) : les trois coffres du niveau
     au-dessus du compte des trésors (onglet Coffres et fiche de l'élève). */
  .coffres-niveau { display: flex; gap: 1px; margin: 0 0 2px; }
  .coffres-niveau svg { display: block; flex: 0 0 auto; }
  .tresors small { display: block; margin-top: 1px; color: var(--muted); font-size: .8rem; }
  .partie-en-cours { margin: 0 0 8px; color: var(--ink); font-size: .9rem; }
  .partie-en-cours b { color: var(--ink); }
  .tableau-operations { width: auto; min-width: min(100%, 560px); margin: 0; }
  .tableau-operations th, .tableau-operations td { padding: 7px 12px; font-size: .88rem; white-space: nowrap; }
  .tableau-operations th { background: #eef2f7; color: var(--ink); font-size: .74rem; letter-spacing: .04em; text-transform: uppercase; }
  .tableau-operations td.nombre { font-variant-numeric: tabular-nums; }
  p.sous.note-coffres { margin: 10px 0 0; font-size: .88rem; }
  /* Le papier (lot 7). Deux impressions distinctes, jamais ensemble : les
     BANDELETTES à distribuer (numéro, prénom, adresse, code, consigne : une
     par élève, d'un seul tenant) et la FEUILLE prénom ↔ code, que le
     professeur garde. À l'écran, ni l'une ni l'autre ne s'affiche. */
  .fiche, .bandelettes, .note-impression { display: none; }
  /* Lot 4b : la feuille « Le parcours de Rania » (Anzan), seulement imprimée. */
  .fiche-anzan { display: none; }
  .fiche h2 { margin-top: 0; }
  .fiche table { font-size: 1rem; }
  .fiche td.code { font-size: 1.15rem; }
  .fiche td.numero { color: var(--muted); font-weight: 800; text-align: right; width: 2.4em; }
  .avertissement-papier { margin: 0 0 6mm; padding: 3mm 4mm; border: 1px solid #999;
                          border-radius: 2mm; font-size: .82rem; color: #333; }
  .bandelettes h2 { margin: 0 0 2mm; }
  .bandelettes-liste { list-style: none; margin: 0; padding: 0; }
  /* Une bandelette = une seule pièce, remise à l'élève : à gauche son numéro
     et son prénom, à droite l'adresse, son code et la consigne (lot « Ma
     classe : tri et bandelette », 21/10/2026). Avant, une souche (numéro et
     prénom) se détachait et restait au professeur ; elle ne protégeait rien
     — qui tape un code voit de toute façon le prénom et la classe — et une
     bandelette sans prénom pouvait s'échanger à la distribution. Le cadre en
     pointillés sépare les bandelettes sur la feuille ; plus de trait au milieu. */
  .bandelette { display: flex; align-items: stretch; margin: 0 0 2mm; line-height: 1.35;
                border: 1px dashed #8a8a8a; border-radius: 2mm;
                break-inside: avoid; page-break-inside: avoid; }
  .bandelette .identite { flex: 0 0 40mm; display: flex; align-items: center; gap: 3mm;
                          padding: 2mm 3mm; }
  .bandelette .identite .numero { font-weight: 800; color: #666; font-size: .85rem; }
  .bandelette .identite .nom { font-weight: 700; }
  .bandelette .part { flex: 1; padding: 2mm 4mm; }
  .bandelette .marque { font-family: Georgia, serif; font-weight: 700; font-size: .88rem; color: #063f86; }
  .bandelette .marque .appli { margin-left: 6px; font-family: inherit; font-weight: 400; color: #444; }
  .bandelette .adresse { font-weight: 700; font-size: .98rem; }
  .bandelette .code-ligne { display: flex; align-items: baseline; gap: 3mm; }
  .bandelette .code-ligne .etiquette { font-size: .8rem; color: #444; }
  .bandelette .code-ligne .code { font-family: ui-monospace, Consolas, monospace;
                                  font-size: 1.25rem; font-weight: 800; letter-spacing: .12em; }
  .bandelette .consigne { font-size: .78rem; }
  /* Aperçu « code → prénom » dans la boîte « Coller la liste des prénoms ». */
  .apercu { list-style: none; margin: 10px 0 0; padding: 8px 12px; max-height: 200px; overflow: auto;
            background: #fbfcfe; border: 1px solid var(--line); border-radius: 10px;
            font-size: .9rem; line-height: 1.5; }
  .apercu li { display: flex; gap: 8px; align-items: baseline; }
  .apercu li .numero { flex: 0 0 2em; text-align: right; color: var(--muted); font-weight: 800; }
  .apercu li .code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: .06em; }
  .apercu li.vide { color: var(--muted); font-style: italic; }
  .apercu li.alerte { color: var(--rouge); font-weight: 700; }
  dialog { border: 0; border-radius: var(--arrondi-carte); padding: 18px; max-width: 420px; width: calc(100% - 32px);
           color: var(--ink); box-shadow: var(--ombre-fenetre); }
  dialog::backdrop { background: rgba(16,41,74,.45); }
  /* Redit ici, même si la charte le dit : sans suivi.css (un dépôt FTP
     oublié), une règle d'affichage de la page ne doit jamais faire réapparaître
     ce qui est caché — la vue Élèves et ses codes, par exemple. */
  [hidden] { display: none !important; }
  /* Lot « 🏆 Les records » (09/10/2026, planche R5 validée par Gwenaël) : le
     temps d'une Légende à côté de sa couronne ; la carte sous le tableau (la
     ligue du professeur, toutes ses classes, ce que voient les élèves) ; le
     plein écran pour projeter ; la case par classe dans « Réglages », sous
     Défi tables (lot « Ma classe : réglages »). */
  td .rec-temps { margin-left: 6px; color: #7a5a00; font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .rec-carte { max-width: 820px; margin-top: 18px; border-left: 5px solid #e3a81a; }
  .rec-tete { display: flex; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
  .rec-tete strong { display: block; color: var(--blue-dark); font-family: Georgia, serif; font-size: 1.05rem; }
  .rec-tete p { margin: 2px 0 0; color: var(--muted); font-size: .88rem; }
  .rec-tete button { margin-left: auto; }
  .rec-deux { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 12px; }
  .rec-deux h3 { margin: 0 0 8px; font-size: .95rem; color: var(--blue); text-align: center; text-transform: uppercase; letter-spacing: .04em; }
  .rec-liste { list-style: none; margin: 0; padding: 0; display: grid; gap: 5px; }
  .rec-liste li { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; align-items: center; gap: 8px; min-height: 36px; padding: 3px 12px 3px 6px; border: 1px solid #d5e2ea; border-radius: 10px; background: #fff; font-weight: 700; }
  .rec-liste .rg { text-align: center; font-weight: 800; color: #3f5a6c; }
  .rec-liste li:nth-child(-n+3) .rg { font-size: 1.2rem; }
  .rec-liste .nom { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* Lot « qui est Mystère » (25/10/2026) : dans la carte seulement, le vrai
     prénom et la classe derrière « Mystère », en gris, toujours sur la ligne
     du dessous (jamais coupés par les points de suite, jamais sur le temps). */
  .rec-liste .nom.avec-qui { white-space: normal; overflow: visible; }
  .rec-qui { display: block; color: var(--muted); font-weight: 600; font-size: .86em; line-height: 1.25; overflow-wrap: anywhere; }
  .rec-liste .tps { font-variant-numeric: tabular-nums; font-weight: 800; white-space: nowrap; }
  /* Lot « après l'audit GPT » (D4, 14/10/2026) : « Retirer ce temps » au bout
     de chaque ligne de la carte (pas du plein écran, qu'on projette). */
  .rec-carte .rec-liste li { grid-template-columns: 30px minmax(0, 1fr) auto auto; }
  .rec-retirer { min-height: 32px; margin: 0 -6px 0 2px; padding: 4px 8px; border: 0; border-radius: 8px; background: none;
                 color: var(--muted); font: inherit; font-size: .8rem; font-weight: 600; cursor: pointer; }
  .rec-retirer:hover, .rec-retirer:focus-visible { background: #fdecec; color: #a4161a; }
  .rec-vide { margin: 8px 0 0; color: var(--muted); font-size: .9rem; text-align: center; }
  .rec-plein { position: fixed; inset: 0; z-index: 50; background: #fff; padding: 28px 48px; overflow: auto; }
  .rec-plein h1 { margin: 0; text-align: center; font-size: 2.6rem; }
  .rec-plein .fermer { position: absolute; top: 18px; right: 24px; }
  .rec-plein .rec-deux { max-width: 1100px; margin: 26px auto 0; gap: 40px; }
  .rec-plein .rec-deux h3 { font-size: 1.4rem; }
  .rec-plein .rec-liste li { min-height: 52px; font-size: 1.45rem; padding: 4px 18px 4px 10px; grid-template-columns: 48px minmax(0, 1fr) auto; }
  .rec-plein .rec-liste li:nth-child(-n+3) .rg { font-size: 1.9rem; }
  /* Lot E1 « les évaluations en classe » (15/10/2026, planches 2 et 3
     validées par Gwenaël) : la carte « 📝 Évaluations » de l'onglet Défi
     tables — la liste des modèles, le compteur pendant, la répartition sans
     nom après ; les deux boîtes (modèle, ouvrir) ; le plein écran. */
  .eval-carte { min-width: 0; }
  .eval-tete { display: flex; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
  .eval-tete strong { display: block; color: var(--blue-dark); font-family: Georgia, serif; font-size: 1.05rem; }
  .eval-tete p { margin: 2px 0 0; color: var(--muted); font-size: .88rem; }
  .eval-tete .fin { margin-left: auto; display: flex; gap: 8px; }
  .eval-modeles { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 6px; }
  /* Correctif 5c-bis (25/10/2026) : depuis le lot 5c la carte est le tiers
     de la page (≈ 350 px) ; les deux boutons à droite ne laissaient plus que
     13 px au texte (un mot par ligne). Le texte prend la ligne ; les boutons
     passent dessous, à droite, dès qu'ils ne tiennent plus à côté. */
  .eval-modeles li { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px;
                     min-height: 44px; padding: 8px 8px 8px 12px; border: 1px solid var(--line); border-radius: 10px; background: #fbfcfe; }
  .eval-modeles li > .texte { flex: 1 1 240px; min-width: 0; overflow-wrap: anywhere; }
  .eval-modeles .gestes { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-left: auto; }
  /* Correctif des lots 5 (point 6) : « Ouvrir pour la Troisième groupe de
     remédiation » passe à la ligne dans son bouton au lieu d'élargir la page. */
  .eval-modeles .gestes { min-width: 0; max-width: 100%; }
  .eval-modeles .gestes button { max-width: 100%; padding: 0 12px; white-space: normal; text-align: center; }
  .eval-modeles b { display: block; color: var(--ink); }
  .eval-modeles span { display: block; color: var(--muted); font-size: .84rem; }
  .eval-modeles li.vide { display: block; color: var(--muted); font-style: italic; border-style: dashed; padding: 10px 12px; }
  .eval-cours { margin-top: 12px; padding: 12px 14px; border-radius: 12px; background: #eef3f9; }
  .eval-cours .etat { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .eval-cours .etat .pastille { font-size: .84rem; }
  .eval-cours .modele { font-weight: 700; color: var(--blue-dark); }
  .eval-cours .quand { color: var(--muted); font-size: .88rem; }
  .eval-compte { display: flex; align-items: baseline; gap: 18px; flex-wrap: wrap; margin-top: 10px; }
  .eval-compte .gros { font-size: 2rem; font-weight: 800; color: var(--ink); font-variant-numeric: tabular-nums; line-height: 1.1; }
  .eval-compte .gros small { font-size: 1rem; font-weight: 600; color: var(--muted); margin-left: 4px; }
  .eval-repartition { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 12px; }
  .eval-repartition div { padding: 10px 8px; border-radius: 10px; background: #fff; border: 1px solid var(--line); text-align: center; }
  .eval-repartition .n { display: block; font-size: 1.7rem; font-weight: 800; color: var(--blue-dark); line-height: 1.1; }
  .eval-repartition .l { display: block; margin-top: 2px; font-size: .8rem; color: var(--muted); font-weight: 700; }
  .eval-repartition div:first-child .n { color: var(--vert); }
  .eval-garde { margin: 10px 0 0; color: var(--muted); font-size: .86rem; }
  /* Lot E2 (15/10/2026, planche 7) : pendant, la liste « qui a commencé, qui a
     fini », dépliée, avec « Faire repasser » par élève. */
  .eval-liste { margin-top: 12px; }
  .eval-liste summary { cursor: pointer; color: var(--blue); font-weight: 700; font-size: .93rem; }
  .eval-eleves { list-style: none; margin: 8px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(330px, 100%), 1fr)); gap: 4px 10px; }
  .eval-eleves li { display: flex; align-items: center; gap: 8px; min-width: 0; min-height: 32px; padding: 3px 6px 3px 8px; border-radius: 8px; background: #fff; border: 1px solid var(--line); font-size: .92rem; }
  .eval-eleves li b { font-weight: 700; color: var(--ink); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .eval-eleves li .e { margin-left: auto; font-size: .8rem; font-weight: 700; white-space: nowrap; }
  .eval-eleves li.fini .e { color: var(--vert); }
  .eval-eleves li.en-cours .e { color: #a15c11; }
  .eval-eleves li.close .e { color: var(--muted); }
  .eval-eleves li.rien .e { color: var(--muted); font-weight: 600; }
  .eval-eleves li button { flex: 0 0 auto; min-height: 26px; padding: 2px 8px; font-size: .78rem; white-space: nowrap; }
  .eval-dialog { max-width: 640px; }
  .eval-dialog h2 { margin: 0 0 4px; }
  .eval-dialog .deux { display: grid; grid-template-columns: 1fr 1fr; gap: 0 18px; }
  .cases { display: flex; flex-wrap: wrap; gap: 6px; }
  .cases button { min-width: 44px; min-height: 40px; padding: 0 10px; border: 2px solid var(--line); border-radius: 10px;
                  background: #fff; color: var(--ink); font-size: .95rem; font-weight: 700; }
  .cases button:hover { border-color: var(--blue); background: #f3f8fc; }
  .cases button[aria-pressed="true"] { border-color: var(--blue); background: #eaf2fb; color: var(--blue-dark); }
  .radios label { display: flex; align-items: center; gap: 8px; min-height: 40px; margin: 0; font-weight: 600; font-size: .93rem; }
  .radios input[type=radio] { width: 18px; height: 18px; margin: 0; accent-color: var(--blue); }
  .radios input[type=number] { width: 76px; min-height: 36px; padding: 4px 8px; }
  .eval-calculs summary { cursor: pointer; margin: 12px 0 6px; font-weight: 700; font-size: .93rem; color: var(--blue); }
  .eval-calculs p { margin: 0 0 6px; color: var(--muted); font-size: .84rem; }
  .eval-calculs .table { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin: 3px 0; }
  .eval-calculs .table b { flex: 0 0 26px; color: var(--muted); font-size: .8rem; }
  .eval-calculs .table button { min-height: 30px; min-width: 50px; padding: 0 6px; font-size: .82rem; font-weight: 700; color: var(--ink);
                                background: #fff; border: 1.5px solid var(--line); border-radius: 7px; }
  .eval-calculs .table button.exclu { color: #9aa9bb; border-style: dashed; text-decoration: line-through; background: #f6f8fa; }
  .eval-calculs .table button.impose { color: #7a3e00; border-color: var(--orange); background: #fdf0e3; }
  .eval-plein { position: fixed; inset: 0; z-index: 50; background: #fff; padding: 28px 48px; overflow: auto; }
  .eval-plein h1 { margin: 0; text-align: center; font-size: 2.4rem; }
  .eval-plein .fermer { position: absolute; top: 18px; right: 24px; }
  .eval-plein .eval-repartition { max-width: 1000px; margin: 40px auto 0; gap: 24px; }
  .eval-plein .eval-repartition .n { font-size: 4.5rem; }
  .eval-plein .eval-repartition .l { font-size: 1.3rem; }
  .eval-plein p { text-align: center; font-size: 1.6rem; font-weight: 700; color: var(--blue-dark); margin-top: 30px; }
  @media (max-width: 700px) {
    .eval-modeles .gestes { flex: 1 1 100%; }
    .eval-modeles .gestes button { flex: 1 1 auto; }
    .eval-repartition { grid-template-columns: 1fr 1fr; }
    .eval-eleves { grid-template-columns: minmax(0, 1fr); }
    /* Téléphone : le bouton passe sous le prénom, rien ne déborde. */
    .eval-eleves li { flex-wrap: wrap; }
    .eval-eleves li button { margin-left: auto; }
    .eval-dialog .deux { grid-template-columns: 1fr; }
    .eval-plein { padding: 16px; }
  }
  @media (max-width: 700px) { .rec-deux { grid-template-columns: 1fr; } .rec-plein { padding: 16px; } }
  /* Téléphone (choix de Gwenaël, 18/10/2026, gardé le 25/10) : Élèves et
     Réglages n'y gardent que leur dessin, collés au bout de la ligne ; les
     mots reviennent dès la largeur d'une tablette. La tête de la classe : le
     nom et « Séance en direct » sur une ligne. */
  @media (max-width: 600px) {
    .barre-onglets > .onglets-classe { margin-left: 0; }
    .onglets-classe > button { padding: 0 12px; }
    .onglets-classe .mot { display: none; }
    .tete-classe #seance-direct { padding: 0 14px; }
    .menu-classes { width: min(340px, calc(100vw - 32px)); }
    .menu-classes.menu-applis { width: min(300px, calc(100vw - 32px)); }
    /* Serveur pro, lot 5b : la ligne « qui voit » garde le point et le
       mot fort, « Régler … » n'est plus que son rouage. */
    .qui-voit { flex-wrap: nowrap; padding: 6px 6px 6px 14px; }
    .qui-voit .etat { flex: 1 1 auto; }
    .qui-voit .etat span, .qui-voit button .mot { display: none; }
    .qui-voit button { width: var(--cible); padding: 0; justify-content: center; }
    .regler .grille-cases { grid-template-columns: 1fr 1fr; }
  }
  /* Serveur pro, lot 5c (choix de Gwenaël, planche 5 du 25/10/2026) : au
     téléphone, le tableau reste un tableau — compact, une ligne par élève,
     trois colonnes (l'élève, le compte, le dernier jour). Le reste est dans
     la fenêtre de l'élève : on touche la ligne. Avant, une carte par élève
     (≈ 230 px chacune). */
  /* Défi calcul (lot 2b, 31/10/2026, planches validées) : l'onglet, la carte
     « À reprendre en classe », la fenêtre d'un élève (ses compétences palier
     par palier, en étiquettes aux couleurs de l'appli : gris à apprendre, bleu
     en route, vert sue, rouge à revoir, rouge barré « à voir en classe »), et
     les deux feuilles imprimées (la fiche d'un élève, la grille de la classe),
     en noir et blanc : les symboles remplacent les couleurs. */
  /* Lot K2 « le professeur » (28/11/2026, planches K2-3 et K2-4) : « À
     aider » et « À reprendre en classe ». Les cartes d'erreur sont blanches,
     filet gris (lisibles en noir et blanc). */
  .dc-reprendre strong, .dc-aider > strong { display: block; color: var(--blue-dark); font-family: Georgia, serif; font-size: 1.05rem; font-weight: 400; }
  .dc-reprendre p.sous, .dc-aider p.sous { margin: 4px 0 10px; font-size: .88rem; }
  .dc-aider ul { list-style: none; margin: 6px 0 0; padding: 0; }
  .dc-aider li { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 2px 10px; align-items: baseline; padding: 9px 0; border-top: 1px solid var(--line); }
  .dc-aider li:first-child { border-top: 0; }
  /* Lot « la classe, semaine par semaine » de Défi calcul (15/12/2026). */
  .dcs-carte { position: relative; margin-bottom: 16px; }
  .dcs-carte .dcf-per { margin: 10px 0 8px; }
  .dcs-enveloppe { overflow-x: auto; }
  table.dcs { width: 100%; border-collapse: collapse; font-size: .9rem; }
  table.dcs th { padding: 6px 4px; text-align: left; color: var(--muted); font-size: .78rem; font-weight: 700; white-space: nowrap; background: var(--page); }
  .dcs-bande { display: flex; gap: 3px; }
  .dcs-bande > * { flex: 0 0 32px; text-align: center; }
  .dcs-bande > span { font-size: .7rem; font-weight: 700; }
  table.dcs td { padding: 6px 4px; border-top: 1px solid var(--line); vertical-align: middle; }
  table.dcs td.dcs-nom { position: sticky; left: 0; background: #fff; white-space: nowrap; font-weight: 700; }
  table.dcs td.dcs-nom .lc-lien { color: var(--blue-dark); }
  table.dcs .dcs-bande i { height: 24px; border-radius: 6px; background: #eef1f6; color: transparent; font-style: normal; font-size: .78rem; font-weight: 700; line-height: 24px; }
  table.dcs .dcs-bande i.n1 { background: #bfe3c6; color: #14532d; }
  table.dcs .dcs-bande i.n2 { background: #6fbf80; color: #fff; }
  table.dcs .dcs-bande i.n3 { background: #1f7a35; color: #fff; }
  table.dcs .dcs-bande i.cette { box-shadow: inset 0 0 0 2px var(--blue-dark); }
  table.dcs td.dcs-e { white-space: nowrap; padding-left: 10px; }
  table.dcs td.dcs-e b { color: var(--vert); }
  table.dcs td.dcs-e b.zero { color: var(--muted); font-weight: 400; }
  table.dcs td.dcs-v { padding-left: 12px; min-width: 180px; white-space: normal; }
  table.dcs td.dcs-v.bloque { color: var(--rouge); font-weight: 700; }
  table.dcs td.dcs-v.rien, table.dcs td.dcs-v.regagner { color: #9a5b00; font-weight: 700; }
  table.dcs td.dcs-v.bien { color: var(--muted); }
  .dcs-legende { margin: 8px 0 0; color: var(--muted); font-size: .82rem; }
  @media (max-width: 560px) {
    table.dcs thead { display: none; }
    table.dcs, table.dcs tbody { display: block; }
    table.dcs tr { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 8px; padding: 8px 0; border-top: 1px solid var(--line); }
    table.dcs td { border: 0; padding: 0; }
    table.dcs td.dcs-nom { position: static; grid-column: 1; grid-row: 1; }
    table.dcs td.dcs-e { grid-column: 2; grid-row: 1; padding-left: 0; }
    table.dcs td.dcs-sems { grid-column: 1 / -1; grid-row: 2; overflow-x: auto; }
    .dcs-bande > * { flex-basis: 26px; }
    table.dcs td.dcs-v { grid-column: 1 / -1; grid-row: 3; padding-left: 0; min-width: 0; overflow-wrap: anywhere; }
  }
  /* Les prénoms : en gras, bleu foncé, sans soulignement (ils se touchent
     comme ceux du tableau : la fiche s'ouvre). */
  .dc-aider .lc-lien, .dc-g-nom .lc-lien { justify-self: start; color: var(--blue-dark); text-align: left; text-decoration: none; overflow-wrap: anywhere; }
  .dc-aider .lc-lien:hover, .dc-g-nom .lc-lien:hover { text-decoration: underline; }
  .dc-raison { font-size: .92rem; color: var(--ink); }
  .dc-raison small { display: block; color: var(--muted); font-size: .84rem; }
  .dc-pied { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 10px; }
  .dc-pied .sous { margin: 0; font-size: .86rem; }
  .dc-copier { min-height: 36px; min-width: 8.5em; padding: 0 12px; font-size: .9rem; }
  .dc-pop-pied { margin-top: 10px !important; }
  .dc-sous-titre { margin: 14px 0 0; font-size: .84rem; font-weight: 700; color: var(--muted); }
  .dc-sous-titre:first-child { margin-top: 0; }
  .dc-cartes-erreurs { list-style: none; margin: 0; padding: 0; }
  .dc-cartes-erreurs li { margin-top: 8px; padding: 10px 12px; background: var(--paper); border: 1px solid var(--line); border-radius: 10px; }
  .dc-tete-erreur { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .dc-tete-erreur b { color: var(--ink); }
  .dc-tete-erreur small { display: block; color: var(--muted); font-size: .84rem; }
  .cv-reprendre-gestes { display: inline-flex; align-items: baseline; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }
  .cv-projeter { font-weight: 700; white-space: nowrap; }
  .dc-tete-erreur .bouton-nombre { font-weight: 700; white-space: nowrap; color: var(--ink); }
  /* Au téléphone, le nombre passe sous le nom quand la ligne est trop courte
     (sinon le bouton sortait de l'écran). */
  @media (max-width: 600px) {
    .dc-tete-erreur { flex-wrap: wrap; }
    .dc-tete-erreur .bouton-nombre { margin-left: auto; }
  }
  .dc-cartes-erreurs a { display: inline-block; margin-top: 4px; font-size: .88rem; font-weight: 700; }
  .dc-note-bas { margin: 8px 0 0 !important; }
  /* Lot « les étoiles se touchent » : un nom d'étoile est un lien discret (la couleur du texte, un soulignement en pointillé). */
  a.dc-etoile-lien { color: inherit; font-weight: 700; text-decoration: underline dotted; text-underline-offset: 3px; }
  a.dc-etoile-lien:hover, a.dc-etoile-lien:focus-visible { color: var(--blue-dark); text-decoration-style: solid; }
  .dc-sous-titre small { font-weight: 400; }
  .dcr-rate { margin-top: 4px; }
  .dcr-pied { margin-top: 12px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .dcr-pied button { white-space: normal; max-width: 100%; }
  /* Les cartes du haut de l'onglet Défi calcul : « Notre classe, ensemble »
     à gauche, « À reprendre en classe » à droite — selon celles qui sont
     montrées. (Lot « la classe, semaine par semaine » : « À aider » est
     devenue la liste du dessus.) Au téléphone, l'une sous l'autre. */
  @media (min-width: 601px) {
    .cartes-haut:has(> #objectif:not([hidden])):has(> #dc-reprendre:not([hidden])) {
      grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; grid-template-areas: "objectif reprendre"; }
    .cartes-haut:not(:has(> #objectif:not([hidden]))):has(> #dc-reprendre:not([hidden])) {
      grid-template-columns: minmax(0, 1fr); grid-template-areas: "reprendre"; }
    .cartes-haut:has(> #dc-reprendre:not([hidden])) > #objectif { grid-area: objectif; }
    .cartes-haut:has(> #dc-reprendre:not([hidden])) > #dc-reprendre { grid-area: reprendre; }
  }
  .dc-paliers { display: block; margin-top: 2px; color: var(--muted); font-size: .8rem; white-space: nowrap; }
  /* Lot 4 « les ceintures » : le dessin et le nom en un mot. */
  .dc-ceinture { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; white-space: nowrap; }
  .dc-ceinture-dessin { display: flex; }
  .dc-ceinture-dessin .ceinture { display: block; }
  td.dc-revoir .pastille + .pastille { margin-left: 4px; }
  .p-rouge { background: var(--rouge-pale); color: var(--rouge); }
  /* La fenêtre de l'élève. */
  .dc-bloc { margin: 0 0 14px; }
  .dc-bloc h3 { margin: 0 0 6px; font-size: .95rem; color: var(--blue-dark); }
  .dc-bloc h3 small { font-weight: 400; color: var(--muted); font-size: .84rem; }
  .dc-alerte { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
  .dc-alerte li { padding: 8px 12px; border: 1px solid var(--rouge-bord); border-radius: 10px; background: var(--rouge-pale); }
  .dc-alerte li b { color: var(--ink); }
  .dc-alerte li .dc-detail { display: block; color: var(--muted); font-size: .84rem; }
  .dc-alerte li .dc-detail i { font-style: normal; color: var(--rouge); font-weight: 700; }
  .dc-alerte li.dc-revoir { border-color: var(--orange-pale); background: var(--orange-pale); }
  .dc-alerte li.dc-revoir .dc-detail i { color: var(--orange-texte); }
  .dc-alerte li a { font-size: .86rem; font-weight: 700; white-space: nowrap; }
  .dc-module { display: grid; grid-template-columns: 200px 1fr; gap: 6px 10px; align-items: center; margin: 6px 0; }
  .dc-module b { color: var(--ink); font-size: .84rem; font-weight: 600; line-height: 1.25; }
  .dc-comps { display: flex; flex-wrap: wrap; gap: 6px; }
  .dc-comp { display: inline-grid; place-items: center; min-height: 26px; padding: 0 9px; border-radius: 8px; font-size: .8rem; font-weight: 700;
             border: 2px solid var(--line); background: #fff; color: var(--muted); }
  .dc-comp.route { border-color: var(--bleu-vif); background: #eaf2fb; color: var(--bleu-vif); }
  .dc-comp.su { border-color: var(--vert); background: var(--vert); color: #fff; }
  .dc-comp.revoir { border-color: var(--rouge); background: var(--rouge-pale); color: var(--rouge); }
  .dc-comp.classe { border-color: var(--rouge); background: var(--rouge); color: #fff; }
  .dc-legende { display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 8px 0 14px; font-size: .82rem; color: var(--muted); }
  .dc-note { margin: -6px 0 14px; color: var(--muted); font-size: .84rem; }
  .dc-legende span { display: inline-flex; align-items: center; gap: 6px; }
  .dc-legende .dc-comp { min-height: 18px; padding: 0 6px; font-size: .7rem; }
  .dc-causes { margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; font-size: .9rem; }
  .dc-causes li small { color: var(--muted); }
  /* Lot V3 « les calculs ratés » : dans la fiche de l'élève, ses derniers
     calculs faux, jour par jour ; dans l'onglet, ceux de la classe, étoile
     par étoile. Lisible en noir et blanc : le calcul en gras, la réponse
     barrée, la bonne en clair. */
  /* Lot 5e-C2a (03/12/2026) : le 𝑥 rond des calculs de Défi calcul (« Pour
     𝑥 = 4 : 3𝑥 + 2 », « 𝑥 + 7 = 12 »), la police SplatLettres de SPLAT!
     (copiée dans ../polices/). Avec unicode-range, elle ne sert QUE pour
     les lettres mathématiques : en tête de la liste, le reste du texte
     garde sa police. Déclarée droite ET italique : jamais penchée deux
     fois. */
  @font-face { font-family: SplatLettres; src: url(../polices/SplatLettres-Italic.woff2) format("woff2"); font-style: normal; font-weight: 100 599; font-display: block; unicode-range: U+1D434-1D467, U+210E; }
  @font-face { font-family: SplatLettres; src: url(../polices/SplatLettres-BoldItalic.woff2) format("woff2"); font-style: normal; font-weight: 600 900; font-display: block; unicode-range: U+1D434-1D467, U+210E; }
  @font-face { font-family: SplatLettres; src: url(../polices/SplatLettres-Italic.woff2) format("woff2"); font-style: italic; font-weight: 100 599; font-display: block; unicode-range: U+1D434-1D467, U+210E; }
  @font-face { font-family: SplatLettres; src: url(../polices/SplatLettres-BoldItalic.woff2) format("woff2"); font-style: italic; font-weight: 600 900; font-display: block; unicode-range: U+1D434-1D467, U+210E; }
  body { font-family: SplatLettres, var(--sans); }
  .dc-rates { margin: 0 0 6px; padding: 0; list-style: none; display: grid; gap: 6px; font-size: .9rem; }
  .dc-rates li { padding: 6px 10px; border: 1px solid var(--line); border-radius: 10px; background: #fff; }
  .dc-rates .dc-rate-calcul { font-weight: 700; color: var(--ink); white-space: nowrap; }
  .dc-rates .dc-rate-faux { color: var(--rouge); font-weight: 700; }
  .dc-rates .dc-rate-bon { color: var(--ink); font-weight: 700; }
  .dc-rates .dc-rate-mot { color: var(--muted); }
  .dc-rates .dc-rate-groupe { white-space: nowrap; }
  /* Une fraction à la française (numérateur sur la barre). */
  .dc-frac { display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; line-height: 1.05; font-size: .86em; margin: 0 1px; }
  .dc-frac > span { min-width: 1em; text-align: center; }
  .dc-frac > span + span { border-top: 1.5px solid currentColor; padding-top: 1px; }
  .dc-rates-carte { position: relative; margin-top: 16px; }
  /* La fiche imprimée : un calcul raté par ligne, sans cadre, jamais coupé. */
  #fd-corps .dc-rates { gap: 0; }
  #fd-corps .dc-rates li { padding: 2px 0; border: 0; border-radius: 0; break-inside: avoid; }
  #fd-corps .dc-rates small { display: inline; }
  #fd-corps .dc-rates small::before { content: " — "; }
  .dc-rates-carte .dc-pied { margin-top: 8px; }
  .dc-rates small { display: block; color: var(--muted); font-size: .82rem; }
  .dc-rates small .lc-lien { font-size: .82rem; }
  .dc-rates-jour { margin: 8px 0 4px; font-size: .84rem; font-weight: 700; color: var(--muted); }
  .dc-rates-classe { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
  .dc-rates-classe > li { padding: 8px 12px; border: 1px solid var(--line); border-radius: 10px; }
  .dc-rates-classe .dc-tete-erreur small { display: block; color: var(--muted); font-size: .82rem; font-weight: 400; }
  .dc-rates-classe .dc-rates { margin-top: 6px; }
  .dc-rates-classe .dc-rates li { padding: 2px 0; border: 0; border-radius: 0; }
  .dc-semaine { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: .9rem; }
  .dc-semaine .dc-jours { display: inline-flex; gap: 8px; }
  .dc-semaine .dc-jours span { display: inline-flex; align-items: center; gap: 3px; color: var(--muted); font-size: .82rem; }
  .dc-semaine .dc-jours i { width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--vert); }
  .dc-semaine .dc-jours i.ok { background: var(--vert); }
  .dc-outils { display: flex; justify-content: flex-end; margin: 0 0 8px; }
  /* Les deux feuilles, seulement imprimées. */
  .fiche-defi-calcul, .grille-defi-calcul { display: none; }
  @media (max-width: 700px) {
    #tableau th.large, #tableau td.large { display: none; }
    #tableau th.seul-telephone, #tableau td.seul-telephone { display: table-cell; }
    #tableau th, #tableau td { padding: 10px 4px; }
    #tableau th { white-space: normal; line-height: 1.25; }
    #tableau th:first-child, #tableau td:first-child { padding-left: 10px; }
    #tableau .bonus-compte { display: none; }
    /* Lot 5f : le « ⋯ » reste au téléphone, la flèche part ; les titres
       des colonnes passent sur deux lignes, pour que le « ⋯ » tienne
       (mesuré : 356 px pour 356 à 390 de large, dans les quatre applis).
       Lot 8 : la colonne de la flèche part avec elle, le « ⋯ » garde la
       sienne (même largeur qu'avant : 50 px). */
    #tableau td.geste { padding-left: 0; padding-right: 6px; }
    #tableau th.fin, #tableau td.va { display: none; }
    #tableau td.va .fleche { display: none; }
    #tableau th button[data-tri] { white-space: normal; text-align: left; }
    #tableau td.nom { max-width: 44vw; overflow: hidden; text-overflow: ellipsis; }
    .acquises-liste { display: none; }
    /* Défi calcul : le détail par palier et la ligne du haut se lisent dans la fenêtre. */
    .dc-paliers { display: none; }
    /* « Parfait : … » explique les niveaux de Coffres : cachés ici, ils sont
       (avec la même phrase) dans la fenêtre. */
    p.sous.note-coffres { display: none; }
    .outils-tableau .chercher { flex: 1 1 100%; }
    #tableau .indice-tel { display: block; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; color: var(--muted); font-size: .8rem; font-weight: 600; line-height: 1.25; }
    #tableau .indice-tel.fort { color: var(--rouge); }
    /* La liste de l'onglet Élèves reste un tableau : quatre colonnes courtes. */
    #tableau-eleves th, #tableau-eleves td { padding: 6px 4px; }
    #tableau-eleves td input { width: 100%; min-width: 0; min-height: 44px; }
    #tableau-eleves td.numero { width: 2em; padding-right: 6px; }
    .alerte { margin-left: 0; }
    /* Dans la fenêtre : deux chiffres par ligne, le nom du monde au-dessus
       de ses cases, le tableau par opération de Coffres resserré. */
    .fiche-chiffres { grid-template-columns: 1fr 1fr; }
    /* Lot 5f : le parcours d'un élève prend tout l'écran du téléphone. */
    .detail-monde b { flex-basis: 100%; }
    .dc-module { grid-template-columns: 1fr; gap: 4px; }
    .fenetre-eleve .tableau-operations { width: 100%; min-width: 0; }
    .fenetre-eleve .tableau-operations th, .fenetre-eleve .tableau-operations td { padding: 5px 3px; font-size: .76rem; white-space: normal; }
    .fenetre-eleve .tableau-operations th { font-size: .68rem; line-height: 1.2; letter-spacing: 0; text-transform: none; }
  }
  /* ------------------------------------------------------------------
     Lot S2 « Suivre ses élèves » (07/11/2026) : La classe, la fiche, et les
     deux cartes de Défi calcul. Couleurs de la charte, et celles des applis
     (COULEURS_APPLIS) pour leurs points et leurs barres.
     ------------------------------------------------------------------ */
  .barre-onglets > .onglets-vue { flex: none; overflow: visible; margin: 0 4px 0 0; border-bottom: 0; }
  .onglets-vue > button { display: inline-flex; align-items: center; gap: 8px; }
  .onglets-vue > button svg { display: block; flex: none; }
  .lc-cartes { margin-bottom: 16px; }
  .lc-carte strong, .dc-tete strong { display: block; color: var(--blue-dark); font-family: Georgia, serif; font-size: 1.05rem; font-weight: 400; }
  .lc-carte p.sous { margin: 2px 0 8px; font-size: .88rem; }
  .lc-liste, .fe-avoir { list-style: none; margin: 0; padding: 0; }
  .lc-liste li + li { border-top: 1px solid var(--filet-doux); }
  .lc-liste li.lc-vide { padding: 8px 0; color: var(--muted); }
  .lc-ligne { display: grid; grid-template-columns: minmax(84px, max-content) auto 1fr; align-items: baseline; gap: 2px 10px;
              width: 100%; min-height: var(--cible); padding: 7px 4px; color: var(--ink); background: none; border: 0;
              border-radius: 8px; font-weight: 400; text-align: left; white-space: normal; }
  .lc-ligne:hover { color: var(--ink); background: var(--survol); border: 0; }
  .lc-ligne .lc-nom { color: var(--blue-dark); }
  .lc-ligne .pastille { justify-self: start; font-size: .78rem; padding: 0 8px; }
  .lc-texte { min-width: 0; }
  .lc-texte b { font-weight: 700; }
  .lc-faire { grid-column: 3; display: block; color: var(--muted); font-size: .84rem; line-height: 1.35; }
  .lc-faire a { font-weight: 700; white-space: nowrap; }
  .lc-puce { display: inline-block; width: 9px; height: 9px; margin: 0 6px 1px 0; border-radius: 50%; vertical-align: middle; }
  .lc-plus { margin: 6px 4px 0; color: var(--muted); font-size: .88rem; }
  .lc-lien { min-height: 0; padding: 0; color: var(--blue); background: none; border: 0; font: inherit; font-weight: 700; text-decoration: underline; }
  .lc-lien:hover { color: var(--blue-dark); background: none; border: 0; }
  #lc-tableau td, #lc-tableau th { padding: 9px 10px; white-space: nowrap; }
  #lc-tableau th { white-space: normal; line-height: 1.25; vertical-align: bottom; }
  #lc-tableau th button { min-height: 0; padding: 0; color: inherit; background: none; border: 0; font: inherit; }
  #lc-tableau th[aria-sort="ascending"] button::after { content: " ▲"; font-size: .7em; }
  #lc-tableau th[aria-sort="descending"] button::after { content: " ▼"; font-size: .7em; }
  #lc-tableau td.sans { color: var(--muted); }
  #lc-tableau td.nom .lien-eleve { display: block; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #lc-tableau td.va .fleche { display: inline-block; width: 20px; color: var(--blue); font-size: var(--titre-carte); text-align: right; }
  .lc-semaine { display: inline-flex; gap: 2px; vertical-align: middle; }
  .lc-jour { display: inline-grid; place-items: center; width: 21px; height: 21px; border-radius: 6px;
             font-size: 13px; font-style: normal; font-weight: 800; line-height: 1; color: #fff; box-sizing: border-box; }
  .lc-jour.ok { background: var(--vert); }
  .lc-jour.rien { background: var(--gris-pale); }
  .lc-jour.futur { border: 1.5px dashed var(--line); }
  .lc-jour.inconnu { color: var(--muted); font-size: 11px; background: repeating-linear-gradient(-45deg, var(--gris-pale) 0 4px, var(--paper) 4px 7px); }
  /* Lot « code en cases » (planche validée par Gwenaël le 09/11/2026) : le
     cadre bleu d'aujourd'hui est DANS la case — l'anneau extérieur d'avant
     (3,5 px) mordait sur la case suivante, les cases n'ayant que 1 à 2 px
     d'écart. Sur ordinateur (1000 px et plus : à 820 px, la tablette, le
     tableau défile déjà de côté, il ne s'élargit pas), des cases plus grandes
     et plus espacées ; au
     téléphone, l'écart de 1 px reste (avec 3 px, la 7e case sortait de la
     colonne à 390 px). La petite case de la légende suit la même règle. */
  .lc-jour.aujourdhui { box-shadow: inset 0 0 0 2px var(--blue); }
  .lc-jour.ok.aujourdhui { box-shadow: inset 0 0 0 2px var(--blue-dark), inset 0 0 0 3.5px #fff; }
  @media (min-width: 1000px) {
    .lc-jour { width: 24px; height: 24px; font-size: 14px; }
    .lc-semaine { gap: 5px; }
  }
  /* Lot « la semaine précédente » (14/11/2026) : ‹ titre › au-dessus des 7
     jours. Les flèches gardent leur place (grisées au bout) et le titre sa
     largeur : changer de semaine ne déplace rien. Sur ordinateur, une ligne
     (« Semaine du 28 sept. », le plus long, tient entre les flèches au-dessus
     des 7 cases) ; en dessous de 1000 px, toujours deux lignes (« Cette /
     semaine », « Semaine du / 9 nov. ») : l'en-tête a la même hauteur dans
     les deux cas. */
  .lc-nav-semaine { display: flex; align-items: center; gap: 2px; }
  .lc-titre-semaine { flex: 1; min-width: 0; text-align: center; white-space: nowrap; }
  #lc-tableau th .lc-fleche-semaine { flex: none; display: inline-grid; place-items: center; width: 24px; height: 24px; padding: 0;
                                     color: var(--blue); background: var(--paper); border: 1px solid var(--line); border-radius: 7px; cursor: pointer; }
  #lc-tableau th .lc-fleche-semaine:hover:not(:disabled) { color: var(--blue-dark); background: var(--survol); }
  /* Grisée au bout : toujours là, à la même place, mais visiblement éteinte. */
  #lc-tableau th .lc-fleche-semaine:disabled { color: var(--muted); background: var(--gris-pale); border-color: var(--gris-pale); opacity: .55; cursor: default; }
  @media (min-width: 1000px) {
    /* Une seule ligne : le titre sur la ligne des autres titres, les flèches
       débordent dans la marge de la case (l'en-tête ne grandit pas). */
    .lc-nav-semaine { margin: -3px 0; }
  }
  @media (max-width: 999px) {
    .lc-titre-semaine > span { display: block; }
    #lc-tableau th .lc-fleche-semaine { width: 26px; height: 34px; }
  }
  .lc-note .lc-jour { width: 16px; height: 16px; font-size: 10px; vertical-align: -3px; margin: 0 2px; }
  .lc-note { margin-top: 10px; }
  .lc-unite { color: var(--muted); font-weight: 400; font-size: .86rem; }
  .lc-barre { display: inline-flex; align-items: center; gap: 6px; font-variant-numeric: tabular-nums; }
  .lc-barre.sans { color: var(--muted); }
  .lc-jauge { display: inline-block; width: 36px; height: 6px; border-radius: 999px; background: var(--filet-doux); overflow: hidden; }
  .lc-jauge i { display: block; height: 100%; border-radius: 999px; }
  .lc-compte { color: var(--ink); font-size: .92rem; }
  /* La fiche : la même taille pour tous ses onglets (rien ne bouge quand on
     passe de l'un à l'autre) ; au téléphone, tout l'écran. */
  dialog.fenetre-eleve { max-width: 1080px; height: calc(100vh - 32px); }
  dialog.fenetre-eleve.avec-parcours { max-width: 1080px; }
  .fenetre-eleve.sans-pied .fenetre-pied { display: none; }
  .fenetre-eleve .fenetre-tete { padding-bottom: 0; border-bottom: 1px solid var(--filet-doux); }
  .fe-onglets { margin: 10px 0 0; border-bottom: 0; }
  .fe-onglets > button { padding: 0 14px; }
  .fe-ensemble { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px 36px; padding-top: 6px; }
  .fe-col > h3 { margin: 18px 0 8px; }
  .fe-col > h3:first-child { margin-top: 6px; }
  .fe-calendrier { display: grid; grid-template-columns: 40px repeat(7, minmax(0, 1fr)); gap: 5px; align-items: center; }
  .fe-jour-nom { color: var(--muted); font-size: .78rem; text-align: center; }
  .fe-semaine-nom { color: var(--muted); font-size: .78rem; }
  .fe-case { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 2px; height: 30px;
             border: 1px solid var(--filet-doux); border-radius: 7px; background: var(--paper); }
  .fe-case:not(.fait):not(.futur) { background: var(--gris-pale); border-color: var(--gris-pale); }
  .fe-case.futur { border-style: dashed; }
  /* Un jour pas connu (avant la coupure de l'historique) : « ? », rayé. */
  .fe-case.inconnu { color: var(--muted); font-size: .8rem; font-weight: 700;
                     background: repeating-linear-gradient(-45deg, var(--gris-pale) 0 4px, var(--paper) 4px 7px); }
  .fe-case.aujourdhui { box-shadow: 0 0 0 2px var(--blue); }
  .fe-case .lc-puce { width: 8px; height: 8px; margin: 0; }
  /* Lot S4b : un jour de travail se touche — il est mis en avant dans
     « Activité » (la liste reste, rien ne bouge). */
  button.fe-case { min-height: 0; width: auto; padding: 0; color: inherit; font: inherit; cursor: pointer; }
  button.fe-case:hover { background: var(--paper); border-color: var(--blue); }
  button.fe-case[aria-pressed="true"] { border-color: var(--blue-dark); box-shadow: 0 0 0 2px var(--blue-dark); background: #e8f1fa; }
  .fe-col.colle { position: sticky; top: 0; align-self: start; }
  .fe-jour-bloc.choisi { background: #e8f1fa; box-shadow: 0 0 0 6px #e8f1fa; border-radius: 2px; }
  .fe-jour-bloc.choisi .fe-jour-titre { color: var(--blue-dark); }
  .fe-resume { margin: 8px 0 4px; }
  .fe-legende { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0; color: var(--muted); font-size: .84rem; }
  .fe-avoir li { display: grid; grid-template-columns: auto 1fr; gap: 2px 10px; align-items: baseline; padding: 6px 0; }
  .fe-avoir li + li { border-top: 1px solid var(--filet-doux); }
  .fe-avoir .pastille { font-size: .78rem; padding: 0 8px; }
  .fe-avoir .lc-faire { grid-column: 2; }
  .fe-ou { list-style: none; margin: 0; padding: 0; }
  .fe-ou li { display: grid; grid-template-columns: 30px minmax(110px, auto) 1fr auto; align-items: center; gap: 10px; padding: 5px 0; }
  .fe-icone svg { display: block; width: 28px; height: 28px; }
  .fe-ou .lien-onglet { margin: 0; font-size: .88rem; font-weight: 700; text-decoration: none; color: var(--blue); }
  .fe-jour-bloc { padding: 8px 0; border-top: 1px solid var(--filet-doux); }
  .fe-jour-titre { margin: 0 0 4px; font-weight: 700; }
  .fe-lignes { list-style: none; margin: 0; padding: 0; }
  .fe-lignes li { display: flex; align-items: baseline; justify-content: space-between; gap: 4px 12px; padding: 2px 0; font-size: .94rem; }
  .fe-chiffres { flex: none; color: var(--muted); font-size: .86rem; white-space: nowrap; }
  .fe-chiffres.faible, .dc-seances td.faible { color: var(--orange-texte); font-weight: 700; }
  .fe-plus { margin-top: 10px; }
  .fe-note { margin: 10px 0 0; color: var(--muted); font-size: .84rem; }
  .fe-ensemble > .fe-panne { grid-column: 1 / -1; margin: 0 0 4px; color: var(--rouge); font-weight: 600; }
  /* Défi calcul, dans la fiche : ses séances, ses compétences en cases. */
  .dc-seances { margin: 0; font-size: .9rem; }
  .dc-seances th, .dc-seances td { padding: 6px 10px; white-space: nowrap; }
  .dc-seances td:last-child { white-space: normal; }
  .dc-palier { margin: 12px 0 6px; font-size: .9rem; color: var(--ink); }
  .dc-palier small { font-weight: 400; color: var(--muted); }
  .dc-cases-grille { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 28px; }
  .dc-cases-ligne { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 26px; }
  .dc-cases-nom { min-width: 0; font-size: .84rem; line-height: 1.25; }
  .dc-cases { display: inline-flex; gap: 3px; flex: none; }
  .dc-case { display: inline-block; width: 14px; height: 14px; border-radius: 3px; border: 1.5px solid var(--line); background: var(--paper); box-sizing: border-box; }
  .dc-case.su { background: var(--vert); border-color: var(--vert); }
  .dc-case.route { background: var(--bleu-vif); border-color: var(--bleu-vif); }
  .dc-case.revoir { background: var(--rouge-pale); border-color: var(--rouge); }
  .dc-case.classe { background: var(--rouge); border-color: var(--rouge); }
  .dc-legende .dc-case { width: 12px; height: 12px; }
  /* Lot S4b : une case se touche (ou se survole) — le nom de la
     compétence, dans une bulle au-dessus de la ligne (rien ne bouge). */
  .dc-cases-ligne { position: relative; }
  button.dc-case { min-height: 0; padding: 0; gap: 0; font: inherit; cursor: pointer; }
  button.dc-case:hover { border-color: var(--ink); }
  button.dc-case.gris:hover { background: var(--paper); }
  button.dc-case.choisie { box-shadow: 0 0 0 2px var(--ink); }
  .dc-bulle { position: absolute; right: 0; bottom: calc(100% - 2px); z-index: 3; max-width: min(320px, 100%);
              padding: 5px 9px; border-radius: 6px; background: var(--ink); color: #fff; font-size: .84rem; line-height: 1.3;
              pointer-events: none; }
  /* Défi calcul, dans l'onglet de la classe. */
  .dc-ouest { position: relative; margin-top: 16px; }
  .dc-tete { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 4px 16px; }
  summary.dc-tete { min-height: var(--cible); align-items: center; cursor: pointer; list-style: none; }
  summary.dc-tete::-webkit-details-marker { display: none; }
  summary.dc-tete strong::after { content: " ▾"; color: var(--muted); font-family: var(--sans); font-size: .8em; }
  details[open] > summary.dc-tete strong::after { content: " ▴"; }
  details.dc-ouest:not([open]) { padding-bottom: 10px; }
  .dc-tete .sous { margin: 0; font-size: .86rem; }
  /* Évaluation personnalisée, lot 1 : l'aperçu du professeur. */
  details.dc-eval { margin-bottom: 16px; }
  details.dc-eval:not([open]) { padding-bottom: 10px; }
  .dce-intro { margin: 10px 0 0; color: var(--muted); font-size: .9rem; }
  .dce-titre { margin: 16px 0 0; font-size: 1rem; color: var(--ink); }
  .dce-dit { margin: 0 0 10px; font-size: .92rem; }
  .dce-ligne { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 8px 0; font-size: .95rem; }
  .dce-ligne select, .dce-eleve select { width: auto; min-height: 36px; padding: 0 8px; color: var(--blue-dark); background: var(--paper);
                                         border: 1px solid var(--line); border-radius: 8px; font: inherit; font-weight: 700; }
  .dce-eleve select { min-height: 32px; font-size: .85rem; font-weight: 400; max-width: 100%; }
  .dce-ligne .sous { color: var(--muted); }
  .dce-ligne.eteint { opacity: .5; }
  .dce-parts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 14px 0 6px; }
  .dce-parts > div { padding: 10px 12px; border-radius: 10px; font-size: .88rem; }
  .dce-parts b { display: block; font-size: 1rem; }
  .dce-parts .tout { background: #e6f5ea; color: #14532d; }
  .dce-parts .moitie { background: #fff1dc; color: #8a4c0a; }
  .dce-parts .moins { background: #fde8e8; color: #a12626; }
  .dce-parts .zero { background: var(--page); color: var(--muted); }
  .dce-eleves { list-style: none; margin: 8px 0 0; padding: 0; }
  .dce-eleve { border-top: 1px solid var(--line); padding: 8px 0; }
  .dce-rang { display: grid; grid-template-columns: minmax(110px, 1.1fr) minmax(90px, .8fr) minmax(150px, 1.3fr) minmax(200px, 2.2fr) 124px; gap: 6px 12px; align-items: center; font-size: .92rem; }
  .dce-tetes { color: var(--muted); font-size: .78rem; font-weight: 700; padding: 6px 0; }
  .dce-rang .nom { font-weight: 700; }
  .dce-rang > button { width: 100%; padding-left: 4px; padding-right: 4px; }
  .dce-rang .nom .lc-lien { color: var(--blue-dark); }
  .dce-rang small { display: block; color: var(--muted); font-size: .8rem; }
  .dce-barre { display: flex; height: 14px; border-radius: 7px; overflow: hidden; background: var(--page); }
  .dce-barre i { display: block; background: #2e9e5b; }
  .dce-barre i.pas { background: #fbdcb5; }
  .dce-mots { margin-top: 3px; font-size: .85rem; }
  .dce-mots.alerte { color: #a12626; font-weight: 700; }
  .dce-liste { margin: 10px 0 4px; padding: 10px 12px; background: var(--page); border-radius: 10px; font-size: .88rem; }
  .dce-liste p { margin: 0 0 6px; }
  .dce-liste p b { color: var(--ink); }
  .dce-liste .gagnee { color: #14532d; }
  .dce-liste .pas { color: #8a4c0a; }
  .dce-liste .note { color: var(--muted); margin-top: 8px; }
  .dce-autrement { margin: 10px 0 0; font-size: .9rem; }
  .dce-pied { margin: 12px 0 0; color: var(--muted); font-size: .85rem; }
  /* Évaluation personnalisée, lot 3 : l'évaluation en cours, ses élèves, « Ouvrir ». */
  .dcv-cours { margin: 12px 0 4px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--page); }
  .dcv-tete { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 10px; }
  .dcv-tete .dcv-nom { font-size: 1.05rem; color: var(--ink); }
  .dcv-tete .sous, .dcv-quand { color: var(--muted); font-size: .88rem; }
  .dcv-quand { margin: 4px 0 0; }
  .dcv-dit { margin: 8px 0 0; font-size: .92rem; }
  .dcv-gestes { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 0; }
  .dcv-gestes button { max-width: 100%; white-space: normal; text-align: center; }
  /* Lot « la carte en trois questions » (19/12/2026, planche O-2). */
  .dce-question { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .dce-question .sous { font-weight: 400; }
  .dce-numero { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--blue); color: #fff; font-size: .9rem; font-weight: 700; }
  .dcv-gestes.dcv-trois { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; align-items: start; }
  .dcv-comment { display: grid; gap: 6px; }
  .dcv-comment button { width: 100%; }
  .dcv-comment .sous { margin: 0; }
  @media (max-width: 700px) { .dcv-gestes.dcv-trois { grid-template-columns: 1fr; } }
  .dcv-eleves { list-style: none; margin: 12px 0 0; padding: 0; background: var(--paper); border-radius: 10px; }
  .dcv-rang { display: grid; grid-template-columns: minmax(110px, 1.3fr) minmax(80px, .7fr) minmax(130px, 1.2fr) minmax(130px, 1.2fr) 150px; gap: 4px 12px; align-items: center; padding: 6px 10px; border-top: 1px solid var(--line); font-size: .92rem; }
  .dcv-rang:first-child { border-top: 0; }
  .dcv-tetes { color: var(--muted); font-size: .78rem; font-weight: 700; }
  .dcv-rang small { display: block; color: var(--muted); font-size: .8rem; }
  .dcv-rang .c-geste button { width: 100%; padding-left: 4px; padding-right: 4px; }
  .dcv-ratees { margin: 10px 0 0; font-size: .9rem; }
  .dcv-ratees a { color: inherit; }
  /* Évaluation personnalisée, lot 4 : les résultats du professeur (grille,
     groupes de besoin) et le tableau à projeter (aucun prénom sans un clic). */
  .dcv-resultats { margin: 12px 0 4px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--paper); }
  .dcv-resultats h3 { margin: 14px 0 6px; font-size: 1rem; }
  .dcv-resultats h3:first-child { margin-top: 0; }
  .dcv-res-chiffres { margin: 0; font-size: .95rem; }
  .dcv-res-note { margin: 4px 0 0; color: var(--muted); font-size: .85rem; }
  .dcv-grille-boite { overflow-x: auto; margin: 8px 0 0; }
  .dcv-grille { border-collapse: collapse; font-size: .85rem; }
  .dcv-grille th, .dcv-grille td { border: 1px solid var(--line); padding: 3px 5px; text-align: center; white-space: nowrap; }
  .dcv-grille th.g-nom, .dcv-grille td.g-nom { text-align: left; position: sticky; left: 0; background: var(--paper); }
  .dcv-grille .g-etage { background: var(--page); color: var(--muted); font-size: .78rem; }
  .dcv-grille .g-juste { background: #dcfce7; color: #14532d; font-weight: 700; }
  .dcv-grille .g-faux { background: #fee2e2; color: #991b1b; font-weight: 700; }
  .dcv-grille .g-vide { color: var(--muted); }
  .dcv-grille .g-pied td, .dcv-grille .g-pied th { font-weight: 700; background: var(--page); }
  .dcv-grille button.g-prenom { border: 0; background: none; color: var(--blue); font: inherit; font-weight: 700; padding: 0; min-height: 0; cursor: pointer; text-decoration: underline; }
  .dcv-erreurs { margin: 8px 0 0; padding: 8px 12px; border-left: 4px solid var(--blue); background: var(--page); border-radius: 0 10px 10px 0; font-size: .9rem; }
  .dcv-erreurs ul { margin: 6px 0 0; padding-left: 18px; }
  .dcv-erreurs li { margin: 3px 0; }
  .dcv-groupes { list-style: none; margin: 6px 0 0; padding: 0; }
  .dcv-groupes li { padding: 8px 0; border-top: 1px solid var(--line); font-size: .92rem; }
  .dcv-groupes li:first-child { border-top: 0; }
  .dcv-groupes .g-qui { display: block; margin: 3px 0; }
  .dcv-groupes .g-frequente { display: block; color: var(--muted); font-size: .86rem; }
  .dcv-groupes .g-gestes { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 5px 0 0; }
  dialog.dcv-tableau { width: 100vw; height: 100vh; max-width: none; max-height: none; margin: 0; border: 0; border-radius: 0; padding: 3vh 4vw; background: #fff; color: var(--ink); overflow: auto; }
  dialog.dcv-tableau::backdrop { background: #fff; }
  .dcv-tab-tete { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
  .dcv-tab-tete h2 { margin: 0; font-size: clamp(1.4rem, 3.2vw, 2.6rem); }
  .dcv-tab-chiffres { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 2vw; margin: 3vh 0 0; }
  .dcv-tab-chiffre { padding: 2vh 1.5vw; border: 2px solid var(--line); border-radius: 18px; text-align: center; }
  .dcv-tab-chiffre b { display: block; font-size: clamp(2rem, 6vw, 5rem); line-height: 1.1; }
  .dcv-tab-chiffre span { font-size: clamp(1rem, 1.8vw, 1.6rem); color: var(--muted); }
  .dcv-tab-barres { display: flex; align-items: flex-end; gap: 1.5vw; height: 26vh; margin: 4vh 0 0; }
  .dcv-tab-barre { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; height: 100%; }
  .dcv-tab-barre i { display: block; width: 100%; min-height: 4px; background: var(--blue); border-radius: 8px 8px 0 0; }
  .dcv-tab-barre b { font-size: clamp(1rem, 2vw, 1.8rem); }
  .dcv-tab-barre span { font-size: clamp(.85rem, 1.4vw, 1.2rem); color: var(--muted); white-space: nowrap; }
  .dcv-tab-titre { margin: 4vh 0 0; font-size: clamp(1.1rem, 2vw, 1.7rem); }
  .dcv-tab-ratees { margin: 1vh 0 0; padding-left: 1.2em; font-size: clamp(1rem, 1.9vw, 1.6rem); }
  .dcv-tab-ratees li { margin: .6vh 0; }
  .dcv-tab-gestes { display: flex; flex-wrap: wrap; gap: 10px; margin: 4vh 0 0; }
  .dcv-tab-classement { margin: 2vh 0 0; padding: 0; list-style: none; font-size: clamp(1.2rem, 2.6vw, 2.2rem); }
  .dcv-tab-classement li { display: flex; gap: 1em; padding: .8vh 0; border-top: 1px solid var(--line); }
  .dcv-tab-classement .r { width: 2.4em; color: var(--muted); }
  .dcv-tab-classement .n { flex: 1; font-weight: 700; }
  /* Lot « outil de classe », mode « au tableau, réponse sur le cahier » : la
     série de calculs projetée. Aucun prénom, rien d'enregistré. */
  dialog.dcp-tableau { display: none; flex-direction: column; }
  dialog.dcp-tableau[open] { display: flex; }
  dialog.dcp-tableau:focus { outline: none; }
  .dcp-haut { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; font-size: clamp(1rem, 2vw, 1.7rem); color: var(--muted); font-weight: 700; }
  .dcp-haut b { color: var(--ink); font-size: clamp(1.2rem, 2.6vw, 2.2rem); }
  .dcp-calcul { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3vh; text-align: center; font-weight: 800; font-size: clamp(2.2rem, 8.5vw, 8rem); line-height: 1.25; overflow-wrap: anywhere; }
  .dcp-calcul.long { font-size: clamp(1.6rem, 5.2vw, 5rem); }
  .dcp-case { display: inline-block; width: 1.5em; height: 1.25em; border: .06em solid var(--blue); border-radius: .16em; vertical-align: middle; margin: 0 .08em; }
  .dcp-rep { color: #1f7a50; }
  .dcp-rep-ligne { font-size: .7em; color: #1f7a50; }
  .dcp-choix { font-size: .45em; font-weight: 700; color: var(--muted); }
  .dcp-calcul .dc-frac, .dcp-corrige .dc-frac { font-size: .8em; margin: 0 .12em; }
  .dcp-calcul .dc-frac > span + span, .dcp-corrige .dc-frac > span + span { border-top-width: .07em; }
  .dcp-calcul sup, .dcp-corrige sup { font-size: .6em; }
  .dcp-temps { height: 14px; background: var(--line); border-radius: 99px; overflow: hidden; }
  .dcp-temps i { display: block; height: 100%; width: 100%; background: #f0b429; }
  .dcp-bas { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-top: 2vh; font-size: clamp(.95rem, 1.6vw, 1.4rem); color: var(--muted); }
  .dcp-bas .dcp-dit { font-weight: 700; min-width: 9em; }
  .dcp-gestes { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .dcp-numeros { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 1.5vh; }
  .dcp-numeros button { min-width: 40px; min-height: 40px; padding: 0 8px; border: 1px solid var(--line); border-radius: 10px; background: var(--paper); color: var(--blue-dark); font-weight: 700; }
  .dcp-numeros button[aria-current="true"] { background: var(--blue); border-color: var(--blue); color: #fff; }
  .dcp-corrige { flex: 1; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-flow: column; gap: 1.2vh 4vw; align-content: center; margin: 2vh 0 0; padding: 0; list-style: none; font-weight: 700; font-size: clamp(1.1rem, 2.6vw, 2.4rem); }
  .dcp-corrige.long { font-size: clamp(1rem, 1.9vw, 1.7rem); }
  .dcp-corrige li { display: flex; align-items: baseline; gap: .3em; }
  .dcp-corrige li > span:first-child { flex: none; min-width: 2.2em; color: var(--muted); font-weight: 600; font-size: .7em; }
  @media (max-width: 700px) { .dcp-corrige { grid-template-columns: 1fr; grid-auto-flow: row; } }
  .dcv-anciennes { margin: 8px 0 0; font-size: .9rem; }
  .dcv-anciennes ul { list-style: none; margin: 6px 0 0; padding: 0; }
  .dcv-anciennes li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 4px 0; }
  .dcv-ouvrir { margin: 16px 0 0; padding: 4px 14px 12px; border: 2px solid var(--blue); border-radius: 12px; }
  .dcx-ligne { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; font-size: .93rem; }
  .dcx-ligne > b { flex: 0 0 100%; color: var(--ink); }
  .dcx-ligne button { min-height: 36px; padding: 0 12px; color: var(--ink); background: var(--paper); border: 1.5px solid var(--line);
    border-radius: 10px; font-weight: 600; text-align: left; }
  .dcx-ligne button[aria-pressed="true"] { color: #14532d; background: #dcfce7; border-color: #16a34a; }
  .dcx-ligne button[aria-pressed="true"]::before { content: "✓ "; }
  .dcx-choisies { margin: 8px 0; padding: 8px 12px; border-radius: 10px; background: #f1f5f9; font-size: .92rem; }
  .dcx-eleves { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 6px 0 10px; padding: 0; list-style: none; font-size: .93rem; }
  .dcx-eleves label { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; }
  .dcx-eleves small { color: var(--muted); }
  .dcv-ouvrir input[type="text"] { width: 14em; max-width: 100%; min-height: 36px; padding: 0 8px; }
  @media (max-width: 640px) {
    .dce-parts { grid-template-columns: 1fr; }
    .dce-tetes { display: none; }
    .dce-rang { grid-template-columns: minmax(0, 1fr) auto; }
    .dce-rang > button { grid-column: 1 / -1; }
    .dcv-tetes { display: none; }
    .dcv-rang { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
    .dcv-rang .nom, .dcv-rang .c-geste { grid-column: 1 / -1; }
    .dce-rang .c-niveau, .dce-rang .c-liste { grid-column: 1 / -1; }
  }
  .dc-paliers-choix { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0 10px; }
  .dc-paliers-choix button { min-height: 36px; padding: 0 14px; color: var(--blue-dark); background: var(--paper);
                             border: 1px solid var(--line); border-radius: 999px; font-size: .9rem; }
  .dc-paliers-choix button[aria-pressed="true"] { color: #fff; background: var(--blue); border-color: var(--blue); }
  /* Lot K2 : au téléphone, les onglets d'étage passent à la ligne
     (flex-wrap) — ils ne se chevauchent jamais (planche K2-4). */
  /* Lot K2 : « Où en est chacun », la grille. Une case par étoile, sept
     états lisibles en noir et blanc : plein foncé (a réussi un retour),
     plein clair (gagnée), plein clair et tirets (une sorte à revoir),
     tirets (perdue), contour (essayée), contour et « ? » (à voir en
     classe), gris pâle (pas encore). Les prénoms restent à gauche quand la
     grille défile de côté. */
  .dc-grille { overflow-x: auto; margin-top: 6px; }
  .dc-grille table { border-collapse: separate; border-spacing: 0; }
  /* Correctif « grille alignée » (28/11) : la case est centrée dans sa colonne,
     comme le nombre de « Gagnée par » dessous (la feuille de style commune
     étire le tableau sur toute la largeur : la case restait à gauche). */
  .dc-grille th { padding: 0; }
  .dc-grille td { padding: 0 2px; }
  .dc-g-nom { position: sticky; left: 0; z-index: 1; background: var(--paper); text-align: left; padding-right: 10px !important; white-space: nowrap; height: 24px; }
  .dc-g-nom .lc-lien { font-weight: 700; font-size: .9rem; }
  .dc-g-total { font-weight: 700; color: var(--ink); font-size: .9rem; }
  .dc-g-compte { padding-right: 12px !important; color: var(--muted); font-size: .82rem; white-space: nowrap; text-align: right; font-variant-numeric: tabular-nums; }
  .dc-g-bande { max-width: 0; padding: 0 0 3px 1px !important; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
                text-align: left; font-size: .74rem; font-weight: 700; color: var(--ink); border-bottom: 4px solid var(--c); }
  .dc-g-sep { width: 9px; min-width: 9px; }
  .dc-g-bas td { border-top: 1px solid var(--line); }
  .dc-g-n { height: 22px; text-align: center; font-size: .72rem; font-weight: 700; color: var(--ink); font-variant-numeric: tabular-nums; }
  .dc-g-case { display: block; width: 18px; height: 18px; margin: 3px auto; padding: 0; min-height: 0; box-sizing: border-box;
               border: 0; border-radius: 4px; font: 700 12px/14px var(--sans); text-align: center; color: var(--ink); cursor: pointer; }
  i.dc-g-case { display: inline-block; margin: 0; cursor: default; font-style: normal; }
  /* Dans la fenêtre de l'élève (ses étoiles), les cases sont plus petites. */
  .dc-cases .dc-g-case, .dc-legende .dc-g-case { width: 14px; height: 14px; margin: 0; font-size: 10px; line-height: 10px; }
  .dc-cases .dc-g-case.rate, .dc-cases .dc-g-case.perdue, .dc-cases .dc-g-case.essai, .dc-cases .dc-g-case.classe,
  .dc-legende .dc-g-case.rate, .dc-legende .dc-g-case.perdue, .dc-legende .dc-g-case.essai, .dc-legende .dc-g-case.classe { border-width: 1.5px; }
  .dc-g-case.tenu { background: var(--blue-dark); }
  .dc-g-case.gagnee { background: #9cbde3; }
  .dc-g-case.rate { background: #9cbde3; border: 2px dashed var(--ink); }
  .dc-g-case.perdue { background: var(--paper); border: 2px dashed var(--ink); }
  .dc-g-case.essai, .dc-g-case.classe { background: var(--paper); border: 2px solid var(--ink); }
  .dc-g-case.vide { background: var(--gris-pale); }
  button.dc-g-case:hover, button.dc-g-case[aria-expanded="true"] { box-shadow: 0 0 0 2px var(--bleu-vif); }
  .dc-grille-legende { display: flex; flex-wrap: wrap; gap: 6px 16px; margin: 12px 0 0; font-size: .84rem; color: var(--muted); }
  .dc-grille-legende span { display: inline-flex; align-items: center; gap: 6px; }
  .dc-alerte-ligne { margin: 10px 0 0; font-size: .92rem; color: var(--ink); font-weight: 600; }
  /* Défi conversions, lot A (12/12/2026, maquette 1 validée par Gwenaël) :
     « Qui bloque » et « À reprendre en classe » côte à côte sur grand
     écran ; la grille, une colonne de largeur FIXE par étoile, son nom
     tourné et centré exactement au-dessus de sa case (remarque de Gwenaël
     du 12/12 : les noms n'étaient pas alignés sur les cases). */
  .cv-haut { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; margin-top: 16px; }
  @media (min-width: 900px) { .cv-haut { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); align-items: start; } }
  .cv-haut > .carte { margin: 0; }
  .cv-bloque li { grid-template-columns: 96px minmax(0, 1fr); }
  .cv-pastille { display: inline-block; margin: 0 4px 2px 0; padding: 0 8px; border-radius: 999px; background: var(--rouge-pale);
                 border: 1px solid var(--rouge-bord); color: var(--rouge); font-size: .8rem; font-weight: 700; white-space: nowrap; }
  .cv-absent { color: var(--orange-texte); font-weight: 600; }
  .dc-raison small.cv-absent { color: var(--orange-texte); }
  .cv-personne { margin: 6px 0 0; color: var(--muted); font-size: .92rem; border: 0 !important; display: block !important; }
  .cv-reprendre-liste .bouton-nombre { flex: none; color: var(--rouge); font-weight: 700; }
  .cv-grille-carte { margin-top: 16px; }
  .cv-ceinture-choix { display: inline-flex; align-items: center; gap: 7px; }
  .cv-ceinture-teinte { display: inline-block; width: 12px; height: 12px; border-radius: 3px; border: 1px solid rgba(20, 52, 81, .35); }
  .cv-table { margin: 0; }
  .cv-table th, .cv-table td { border-bottom: 0; }
  .cv-table .cv-coin { background: var(--paper); }
  .cv-table thead th { background: var(--paper) !important; }
  .cv-bande { max-width: 0; height: 18px; padding: 0 0 2px !important; overflow: visible; white-space: nowrap; vertical-align: bottom;
              text-align: left; font-size: .74rem; font-weight: 700; color: var(--ink); border-bottom: 2px solid var(--line) !important; }
  .cv-bande.vide { border-bottom: 0 !important; }
  .cv-bande span { position: relative; z-index: 1; padding-right: 4px; background: var(--paper); }
  .cv-rien { color: var(--muted); }
  .cv-table th.cv-nom-col, .cv-table td.cv-c { width: 30px; min-width: 30px; max-width: 30px; padding: 0 !important; text-align: center; }
  .cv-table th.cv-nom-col { vertical-align: bottom; padding: 6px 0 6px !important; border-bottom: 1px solid var(--line) !important; }
  .cv-nom-tourne { display: inline-block; writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap;
                   font-size: .76rem; font-weight: 600; line-height: 1.1; color: var(--ink); text-align: left; }
  .cv-table tbody tr:nth-child(even) > * { background: #f7fafc; }
  .cv-table tbody tr:nth-child(even) > .dc-g-nom { background: #f7fafc; }
  /* Correctif après Codex : un prénom long ne cache pas les cases au
     téléphone (la colonne collée est bornée, le prénom va à la ligne). */
  .cv-table .dc-g-nom { max-width: 9rem; white-space: normal; }
  @media (max-width: 480px) { .cv-table .dc-g-nom { max-width: 6.5rem; } }
  /* Recette WebKit du 12/12 : le bouton du prénom restait sur une ligne
     (nowrap) et sortait de sa colonne bornée — sur les cases, sous la raison.
     break-word, pas anywhere : couper entre les mots, pas « Charlott-e ». */
  .cv-table .dc-g-nom .lc-lien, .cv-bloque li > .lc-lien { white-space: normal; overflow-wrap: break-word; }
  .cv-resume, .cv-resume-tete { padding-left: 12px !important; text-align: left !important; }
  .cv-resume b { color: var(--ink); }
  .cv-geste { width: 1%; padding: 0 4px !important; }
  .cv-geste .plus { display: inline-block; margin: -9px 0; vertical-align: middle; }
  .cv-geste .plus summary { color: var(--muted); background: none; border-color: transparent; }
  .cv-bloquent .dc-g-n, .cv-bloquent .dc-g-total { color: var(--rouge); }
  .cv-case { width: 20px; height: 20px; }
  .dc-g-case.cv-case.tenu { background: var(--blue-dark); }
  .dc-g-case.cv-case.gagnee { background: #9cbde3; }
  .dc-g-case.cv-case.perdue { background: var(--paper); border: 2px dashed #c4791c; }
  .dc-g-case.cv-case.bloque { background: var(--paper); border: 2px solid var(--rouge); color: var(--rouge); font: 800 12px/16px var(--sans); }
  .dc-g-case.cv-case.essai { background: var(--paper); border: 1.5px solid #8fa3b5; }
  .dc-g-case.cv-case.vide { background: var(--gris-pale); }
  .dc-grille-legende .cv-case { width: 14px; height: 14px; font-size: 10px; line-height: 10px; }
  @media print { .cv-haut, .cv-grille-carte { display: none !important; } }
  /* Lot « la fiche d'un élève » de Défi calcul (vue prof, 15/12/2026). */
  @media (min-width: 700px) { .dcf-fiche > .fiche-chiffres, .dcf-fiche .dc-bloc > .fiche-chiffres { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  .dcf-bref { margin: 0 0 12px; padding: 10px 14px; border-left: 4px solid var(--blue-dark); background: var(--page); border-radius: 0 10px 10px 0; font-size: 1rem; color: var(--ink); line-height: 1.45; }
  .dcf-bref b { color: var(--blue-dark); }
  .dcf-regle { margin: -2px 0 10px; color: var(--muted); font-size: .86rem; }
  .dcf-cartes { margin: 0; padding: 0; list-style: none; }
  .dcf-carte { margin: 0 0 8px; padding: 10px 14px; border-radius: 12px; background: var(--rouge-pale); border: 1px solid var(--rouge-bord); }
  .dcf-carte.regagner { background: var(--orange-pale); border-color: var(--orange-pale); }
  .dcf-carte > b { font-size: 1rem; color: var(--ink); }
  .dcf-carte > a { font-size: .86rem; font-weight: 700; white-space: nowrap; }
  .dcf-ou { display: block; color: var(--muted); font-size: .88rem; }
  .dcf-pourquoi { display: block; margin-top: 4px; font-weight: 700; color: var(--rouge); }
  .dcf-carte.regagner .dcf-pourquoi { color: var(--orange-texte); }
  .dcf-sous { display: block; margin-top: 6px; color: var(--muted); font-size: .84rem; font-weight: 700; }
  .dcf-sous.dcf-leger { font-weight: 400; }
  .dcf-carte ul.dc-rates { margin: 4px 0 0; }
  .dcf-retenir { display: block; margin-top: 6px; font-size: .9rem; color: var(--ink); }
  .dcf-retenir i { font-style: normal; color: var(--muted); }
  .dcf-afaire { display: block; margin-top: 8px; padding: 8px 10px; background: var(--paper); border-radius: 8px; font-weight: 600; color: var(--ink); }
  .dcf-afaire b { color: var(--blue-dark); }
  .dcf-pas { margin: 0 0 14px; padding: 8px 12px; border: 1px solid var(--filet-doux); border-radius: 10px; font-size: .9rem; color: var(--ink); }
  .dcf-pas span, .dcf-qui { color: var(--muted); }
  .dcf-jours { width: 100%; border-collapse: collapse; font-size: .92rem; }
  .dcf-jours th { text-align: left; color: var(--muted); font-weight: 700; font-size: .8rem; padding: 6px 8px; border-bottom: 1px solid var(--line); background: var(--page); }
  .dcf-jours td { padding: 8px; border-bottom: 1px solid var(--filet-doux); vertical-align: top; white-space: normal; }
  .dcf-jours td.dcf-j { white-space: nowrap; font-weight: 700; color: var(--ink); width: 1%; }
  .dcf-jours td.dcf-j small { display: none; color: var(--muted); font-weight: 400; }
  .dcf-jours td.dcf-t { white-space: nowrap; color: var(--muted); width: 1%; }
  .dcf-jours tr.dcf-avant td { background: var(--page); color: var(--muted); }
  .dcf-ev { display: block; margin: 1px 0; }
  .dcf-ev i { font-style: normal; display: inline-block; width: 1.3em; font-weight: 700; }
  .dcf-ev.gain i { color: var(--vert); }
  .dcf-ev.rate i { color: var(--orange-texte); }
  .dcf-ev.perte i { color: var(--rouge); }
  .dcf-ev.calc { color: var(--muted); }
  .dcf-ev.calc.faible b { color: var(--orange-texte); }
  .dcf-err { margin-top: 4px; }
  .dcf-err > summary { cursor: pointer; color: var(--blue-dark); font-weight: 700; font-size: .88rem; }
  .dcf-err ul.dc-rates { margin: 6px 0 2px; }
  .dcf-note { margin: 6px 0 0; color: var(--muted); font-size: .84rem; }
  .dcf-per { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 10px; }
  .dcf-per button { padding: 5px 12px; border: 1px solid var(--line); border-radius: 999px; background: var(--paper); color: var(--muted); font: inherit; font-size: .86rem; font-weight: 700; cursor: pointer; min-height: 32px; }
  .dcf-per button[aria-pressed="true"] { background: var(--blue-dark); border-color: var(--blue-dark); color: #fff; }
  .dcf-per input { padding: 4px 8px; border: 1px solid var(--line); border-radius: 8px; font: inherit; font-size: .86rem; }
  .dcf-annee { display: flex; align-items: flex-end; gap: 6px; margin: 4px 0 0; padding: 10px 12px 6px; border: 1px solid var(--filet-doux); border-radius: 12px; overflow-x: auto; list-style: none; }
  .dcf-annee li { flex: 1 1 0; min-width: 40px; max-width: 90px; text-align: center; font-size: .74rem; color: var(--muted); }
  .dcf-annee li i { display: block; margin: 0 auto 2px; width: 70%; max-width: 40px; min-height: 2px; background: #9ec3e6; border-radius: 4px 4px 0 0; }
  .dcf-annee li.cette i { background: var(--blue-dark); }
  .dcf-annee li.vide i { background: var(--line); }
  .dcf-annee li b { display: block; color: var(--ink); font-size: .84rem; }
  .dcf-annee li span { display: block; }
  .dcf-annee li u { display: block; text-decoration: none; font-weight: 700; color: var(--vert); }
  .dcf-annee li.vide u { color: var(--rouge); }
  .dcf-sem-tete, details.dcf-sem > summary { display: grid; grid-template-columns: 128px 150px 64px minmax(0, 1fr); gap: 10px; align-items: start; }
  .dcf-sem-tete { padding: 6px 4px; color: var(--muted); font-size: .8rem; font-weight: 700; background: var(--page); border-bottom: 1px solid var(--line); }
  details.dcf-sem { border-bottom: 1px solid var(--filet-doux); }
  details.dcf-sem > summary { padding: 8px 4px; cursor: pointer; list-style: none; font-size: .92rem; }
  details.dcf-sem > summary::-webkit-details-marker { display: none; }
  details.dcf-sem.vide > summary { cursor: default; }
  details.dcf-sem[open] > summary { border-bottom: 1px dashed var(--line); }
  .dcf-sem-nom { font-weight: 700; color: var(--ink); }
  .dcf-sem-nom small { display: block; font-weight: 400; color: var(--muted); }
  .dcf-sem-temps { color: var(--muted); }
  .dcf-ev.gain > b { color: var(--vert); }
  .dcf-ev.perte > b { color: var(--rouge); }
  .dcf-ev.rate > b { color: var(--orange-texte); }
  .dcf-jours .dcf-ev > b { color: var(--ink); }
  details.dcf-sem > .dcf-jours { margin: 0 0 8px 138px; width: calc(100% - 138px); }
  .dcf-revient { margin: 0 0 14px; padding: 8px 12px; border: 1px solid var(--filet-doux); border-radius: 10px; font-size: .9rem; }
  .dcf-revient ul { margin: 4px 0 0; padding: 0; }
  .dcf-revient li { margin: 2px 0 2px 16px; }
  .dcf-revient a { font-weight: 700; white-space: nowrap; }
  .dcf-toutes { margin: 0 0 14px; padding: 8px 12px; border: 1px solid var(--filet-doux); border-radius: 10px; font-size: .9rem; }
  .dcf-toutes summary { cursor: pointer; }
  .dcf-toutes[open] summary { margin-bottom: 8px; }
  details.dcf-ceint { margin: 0 0 6px; }
  details.dcf-ceint > summary { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 10px 0 4px; cursor: pointer; list-style: none; }
  details.dcf-ceint > summary::-webkit-details-marker { display: none; }
  details.dcf-ceint > summary::after { content: "▸"; color: var(--muted); }
  details.dcf-ceint[open] > summary::after { content: "▾"; }
  details.dcf-ceint > summary b { color: var(--ink); }
  details.dcf-ceint > summary small { color: var(--muted); font-weight: 400; }
  .dcf-fiche .cv-fe-etoile.classe .cv-fe-mot { color: var(--rouge); font-weight: 700; }
  @media (max-width: 560px) {
    .dcf-sem-tete { display: none; }
    details.dcf-sem > summary { grid-template-columns: minmax(0, 1fr); gap: 2px; overflow-wrap: anywhere; }
    details.dcf-sem > .dcf-jours { margin-left: 0; width: 100%; }
    .dcf-annee li { min-width: 34px; }
    .dcf-jours, .dcf-jours tbody, .dcf-jours tr, .dcf-jours td { display: block; width: auto; }
    .dcf-jours thead, .dcf-jours td.dcf-t { display: none; }
    .dcf-jours td.dcf-j { width: auto; border-bottom: 0; padding-bottom: 0; }
    .dcf-jours td.dcf-j small { display: inline; }
    .dcf-jours td { overflow-wrap: anywhere; }
  }
  /* Lot B (12/12/2026) : la fiche d'un élève dans Défi conversions. */
  .cv-fiche h3.fe-periode small { font-weight: 400; color: var(--muted); font-size: .84rem; }
  @media (min-width: 700px) { .cv-fiche > .fiche-chiffres { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  .cv-fe-alerte { margin-bottom: 6px; }
  .cv-fe-alerte li { padding: 10px 14px; }
  .cv-fe-alerte li > b { font-size: 1rem; }
  .cv-fe-pourquoi { display: block; margin-top: 3px; }
  .cv-fe-afaire { display: block; margin-top: 6px; font-weight: 600; color: var(--ink); }
  .cv-fe-afaire b { color: var(--blue-dark); }
  /* Lot F (12/12/2026) : ses erreurs. */
  .cv-fe-derniere { display: block; margin-top: 6px; font-size: .9rem; }
  .cv-fe-derniere > b { color: var(--muted); font-weight: 700; }
  .cv-fe-constats { margin: 0 0 10px; padding: 10px 14px; list-style: none; display: grid; gap: 4px; border: 1px solid var(--line); border-radius: 10px; background: var(--paper); font-size: .92rem; }
  .cv-fe-constats b { color: var(--ink); }
  .cv-fe-erreurs .dc-rates-jour:first-of-type { margin-top: 0; }
  h4.cv-fe-ceinture { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 12px 0 6px; }
  h4.cv-fe-ceinture small { font-weight: 400; color: var(--muted); }
  .cv-fe-lignes { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px 24px; }
  @media (min-width: 700px) { .cv-fe-lignes { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .cv-fe-titre { margin: 6px 0 2px; color: var(--muted); font-size: .76rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
  .cv-fe-liste { margin: 0; padding: 0; list-style: none; }
  .cv-fe-etoile { display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; align-items: center; gap: 8px; padding: 5px 0; border-bottom: 1px solid var(--filet-doux); font-size: .92rem; }
  .cv-fe-etoile .dc-g-case { width: 16px; height: 16px; font-size: 10px; line-height: 12px; text-align: center; }
  .cv-fe-etoile.vide .cv-fe-nom { color: var(--muted); }
  .cv-fe-mot { color: var(--muted); font-size: .84rem; text-align: right; }
  .cv-fe-etoile.bloque .cv-fe-mot { color: var(--rouge); font-weight: 700; }
  .cv-fe-etoile.perdue .cv-fe-mot { color: var(--orange-texte); font-weight: 700; }
  .cv-fe-bande { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin: 0 0 10px; }
  .cv-fe-jours { display: flex; gap: 3px; margin: 0; padding: 0; list-style: none; }
  .cv-fe-jours li { width: 20px; height: 22px; border-radius: 5px; background: var(--gris-pale); color: var(--muted); font: 700 10px/22px var(--sans); text-align: center; }
  .cv-fe-jours li.oui { background: var(--vert); color: #fff; }
  .cv-fe-jours li.hors { background: none; border: 1px dashed var(--gris-pale); color: transparent; }
  .cv-fe-total { color: var(--muted); font-size: .88rem; }
  .cv-jours { margin-bottom: 8px; }
  .cv-fe-avant { margin: 6px 0 0; border: 1px solid var(--filet-doux); border-radius: 10px; padding: 0 12px; }
  .cv-fe-avant > summary { cursor: pointer; padding: 10px 0; color: var(--ink); }
  .cv-fe-avant > summary span { color: var(--muted); }
  .cv-fe-avant[open] > summary { border-bottom: 1px solid var(--filet-doux); margin-bottom: 8px; }
  @media (max-width: 520px) {
    .cv-fe-etoile { grid-template-columns: 18px minmax(0, 1fr); }
    .cv-fe-mot { grid-column: 2; text-align: left; }
    .cv-fe-jours li { width: 17px; }
  }

  .dc-dit-fiche { display: block; color: var(--muted); }
  /* Lot S4b « des chiffres aux élèves » (08/11/2026) : « 5 élèves » se
     touche et montre les prénoms PAR-DESSUS la page (comme les barres de
     Défi calcul) ; un prénom ouvre la fiche. */
  .bouton-nombre { min-height: 0; padding: 0; gap: 0; color: inherit; background: none; border: 0; font: inherit;
                   font-weight: inherit; text-decoration: underline dotted; text-underline-offset: 3px; cursor: pointer; }
  .bouton-nombre:hover, .bouton-nombre[aria-expanded="true"] { color: var(--blue-dark); background: none; border: 0; text-decoration-style: solid; }
  .pop-eleves { position: absolute; z-index: 30; width: min(420px, calc(100vw - 16px)); padding: 12px 14px;
                background: var(--paper); border: 1px solid var(--line); border-radius: var(--arrondi-carte);
                box-shadow: var(--ombre-fenetre); font-size: .9rem; text-align: left; }
  .pop-eleves strong { display: block; margin-bottom: 6px; color: var(--blue-dark); }
  .pop-eleves p { margin: 4px 0 0; line-height: 1.6; }
  .pop-eleves ul { list-style: none; max-height: min(60vh, 460px); margin: 0; padding: 0; overflow: auto; }
  .pop-eleves li { display: grid; grid-template-columns: minmax(80px, auto) 1fr; gap: 2px 12px; align-items: baseline; padding: 6px 0; }
  .pop-eleves li + li { border-top: 1px solid var(--filet-doux); }
  .pop-eleves li .pastille { font-size: .76rem; padding: 0 7px; margin-right: 6px; }
  .pop-eleves .lc-lien { font-weight: 700; }
  .qui-voit a.bouton { display: inline-flex; align-items: center; gap: 8px; }
  @media (max-width: 700px) {
    .barre-onglets > .onglets-vue .mot { display: none; }
    .onglets-vue > button { padding: 0 12px; }
    .qui-voit a.bouton { width: var(--cible); padding: 0; justify-content: center; }
    .qui-voit a.bouton .mot { display: none; }
    .lc-ligne { grid-template-columns: auto 1fr; }
    .lc-ligne .lc-texte, .lc-ligne .lc-faire { grid-column: 1 / -1; }
    #lc-tableau th.large, #lc-tableau td.large { display: none; }
    /* Correctif après Codex (point 9) : le prénom et les 7 jours tiennent
       dans la largeur, jusqu'à 320 px — le prénom prend ce qui reste, coupé
       « … » ; les cases et les marges rétrécissent. */
    #lc-tableau { width: 100%; table-layout: fixed; }
    #lc-tableau td, #lc-tableau th { padding: 8px 4px; }
    #lc-tableau th:first-child, #lc-tableau td:first-child { padding-left: 8px; }
    #lc-tableau th:nth-child(2) { width: 148px; }
    #lc-tableau td.nom { overflow: hidden; }
    #lc-tableau td.nom .lien-eleve { max-width: 100%; }
    #lc-tableau th.fin, #lc-tableau td.va { display: none; }
    .lc-semaine { gap: 1px; }
    .lc-jour { width: 19px; height: 19px; }
    dialog.fenetre-eleve, dialog.fenetre-eleve.avec-parcours { width: 100%; max-width: none; height: 100vh; height: 100dvh; max-height: none;
                                                               margin: 0; border-radius: 0; }
    .fenetre-eleve .fenetre-tete { padding: 14px 14px 0; }
    /* Correctif après Codex (point 8) : la place de ‹ › ✕ reste réservée à
       droite du prénom et de la classe (le prénom passe à la ligne, jamais
       dessous) ; les onglets de la fiche gardent toute la largeur. */
    .fenetre-eleve .naviguer { top: 12px; right: 12px; }
    .fenetre-eleve #fe-titre, .fenetre-eleve #fe-sous { padding-right: 146px; }
    /* Pas pour Défi tables : son écran Mon parcours garde toute la largeur. */
    .fenetre-eleve:not(.avec-parcours) .fenetre-corps { padding: 8px 14px 16px; }
    .fe-ensemble { grid-template-columns: 1fr; }
    .fe-ou li { grid-template-columns: 30px 1fr auto; }
    .fe-ou li .lc-barre { grid-column: 2; grid-row: 2; }
    .fe-ou li .lien-onglet { grid-column: 3; grid-row: 1 / span 2; }
    .fe-lignes li { flex-wrap: wrap; }
    .dc-cases-grille { grid-template-columns: 1fr; }
  }
  /* Lot S4c : jusqu'à 380 px de large (iPhone SE, petits Android), « Mon
     compte » devient un bouton carré à icône (le mot reste pour les lecteurs
     d'écran) : avec « Se déconnecter » en entier, l'en-tête tient sur une
     ligne sans sortir de l'écran (la page faisait 378 px à 320). */
  @media (max-width: 380px) {
    /* Et les tableaux des applis tiennent dans la largeur, sans défiler de
       côté (Défi tables : 290 px pour 286, Défi calcul : 310) : titres et
       chiffres un cran plus petits, le prénom coupé « … » un peu plus tôt. */
    #tableau th { font-size: .78rem; }
    #tableau td { font-size: .9rem; }
    #tableau th, #tableau td { padding-left: 3px; padding-right: 3px; }
    #tableau th:first-child, #tableau td:first-child { padding-left: 8px; }
    #tableau td.nom { max-width: 30vw; }
    /* « 12 séances dessus » passe à la ligne plutôt que d'être coupé. */
    #tableau .indice-tel { white-space: normal; }
    .entete #mon-compte { position: relative; width: var(--cible); padding: 0; font-size: 0; }
    .entete #mon-compte::before { content: ""; position: absolute; inset: 0; width: 20px; height: 20px; margin: auto; background: currentColor;
      -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E") center / contain no-repeat;
              mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E") center / contain no-repeat; }
  }
  @media print {
    @page { margin: 12mm; }
    .barre, header, footer, .barre-outils, .actions, .rec-plein,
    #ecran-classe > *:not(.fiche):not(.bandelettes):not(.note-impression):not(.fiche-anzan):not(.fiche-defi-calcul):not(.grille-defi-calcul) { display: none !important; }
    body { background: #fff; }
    main { max-width: none; padding: 0; }
    /* Le bouton pose la classe sur <body> juste avant window.print() et
       l'enlève au retour (afterprint) : une seule des deux feuilles sort, et
       celle qu'on a demandée. Sans classe — un Ctrl+P direct —, on n'imprime
       pas les codes de la classe par surprise : on imprime le mode d'emploi. */
    body.imprime-recap .fiche { display: block; }
    body.imprime-bandelettes .bandelettes { display: block; }
    body:not(.imprime-recap):not(.imprime-bandelettes):not(.imprime-anzan) .note-impression { display: block; }
    .fiche th, .fiche td { border-bottom: 1px solid #999; }
    /* Lot 4b : « Imprimer » du parcours Anzan. La fenêtre ouverte ne sort pas
       (une fenêtre modale s'imprimerait par-dessus) : la feuille, seule. */
    body.imprime-anzan .fiche-anzan { display: block; }
    body.imprime-anzan dialog { display: none !important; }
    .fiche-anzan h2 { margin: 0 0 2px; }
    .fiche-anzan .fa-compte { margin: 0 0 12px; font-weight: 700; }
    .fiche-anzan table { width: 100%; border-collapse: collapse; font-size: .95rem; }
    .fiche-anzan th { text-align: left; font-size: .8rem; color: #333; }
    .fiche-anzan th, .fiche-anzan td { padding: 6px 6px; border-bottom: 1px solid #999; }
    .fiche-anzan td.fa-score { text-align: right; font-weight: 800; white-space: nowrap; }
    .fiche-anzan .fa-note { margin: 8px 0 0; font-size: .85rem; color: #333; }
    .fiche-anzan .fa-pied { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; margin-top: 18px; font-size: .78rem; color: #444; }
    /* Défi calcul (lot 2b) : la fiche d'un élève ou la grille de la classe,
       en noir et blanc — ✓ sue, ○ en route, ↻ à revoir, ✖ à voir en classe,
       · à apprendre. La fenêtre ne sort pas. */
    body.imprime-defi-calcul .fiche-defi-calcul, body.imprime-defi-calcul-grille .grille-defi-calcul { display: block; }
    body.imprime-defi-calcul dialog, body.imprime-defi-calcul-grille dialog { display: none !important; }
    body:not(.imprime-recap):not(.imprime-bandelettes):not(.imprime-anzan):not(.imprime-defi-calcul):not(.imprime-defi-calcul-grille) .note-impression { display: block; }
    body.imprime-defi-calcul .note-impression, body.imprime-defi-calcul-grille .note-impression { display: none !important; }
    .fiche-defi-calcul h2, .grille-defi-calcul h2 { margin: 0 0 2px; font-size: 1.3rem; }
    .fiche-defi-calcul .fd-sous, .grille-defi-calcul .fd-sous { margin: 0 0 12px; color: #333; font-size: .9rem; }
    .fiche-defi-calcul h3 { margin: 14px 0 4px; font-size: 1rem; }
    .fiche-defi-calcul table, .grille-defi-calcul table { width: 100%; border-collapse: collapse; font-size: .9rem; }
    .fiche-defi-calcul th, .fiche-defi-calcul td, .grille-defi-calcul th, .grille-defi-calcul td { padding: 4px 6px; border-bottom: 1px solid #999; text-align: left; vertical-align: top; }
    .fiche-defi-calcul th, .grille-defi-calcul th { font-size: .78rem; color: #333; }
    /* Relecture Codex : la fiche tient en A4 portrait (une compétence par
       ligne dans sa cellule), la grille sort en paysage et ses titres de
       colonnes passent à la ligne. */
    .grille-defi-calcul { page: grille-defi-calcul; }
    @page grille-defi-calcul { size: A4 landscape; margin: 12mm; }
    .grille-defi-calcul th.fd-mod, .grille-defi-calcul td.fd-mod { text-align: center; }
    .grille-defi-calcul th.fd-mod { white-space: normal; font-weight: 700; }
    .grille-defi-calcul td.fd-mod { white-space: nowrap; }
    .fiche-defi-calcul td.fd-etats span { display: block; }
    .fiche-defi-calcul table { font-size: .85rem; }
    .fiche-defi-calcul ul { margin: 0; padding-left: 18px; }
    .fiche-defi-calcul .fd-legende, .grille-defi-calcul .fd-legende { margin: 10px 0 0; font-size: .8rem; color: #333; }
    .fd-pied { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; margin-top: 18px; font-size: .78rem; color: #444; }
    .pied-impression { margin-top: 18px; display: flex; align-items: center;
                       justify-content: space-between; font-size: .78rem; color: #444; }
  }
  /* Serveur pro (31/10/2026) : la connexion a le dessin de l'entrée de
     l'élève — grand logo, titre et carte centrés, en haut de l'écran ; le
     bouton prend toute la largeur de la carte. L'en-tête n'y répète pas le
     titre : sur la connexion, il disparaît (la barre de couleur reste). Sans
     :has() (vieux navigateur), l'en-tête reste simplement affiché. */
  body:has(#ecran-connexion:not([hidden])) .entete { display: none; }
  #ecran-connexion { text-align: center; padding-top: 10px; }
  #ecran-connexion .logo-accueil { display: block; width: 180px; height: auto; margin: 4px auto 16px; }
  #ecran-connexion .carte { max-width: 420px; margin: 0 auto; text-align: left; }
  #ecran-connexion .actions button { flex: 1 1 100%; }
  /* Lot E « Arriver » (21/11/2026, planche E-5) : sur ordinateur, la connexion
     était petite au milieu d'un grand vide. À partir de 900 px : logo, titre,
     carte, champs et bouton plus grands ; le bloc descend d'une hauteur fixe.
     Sur un écran bas (768 px et moins, fenêtre de 720 px), tout se resserre
     pour que la carte ET le pied tiennent (mesuré à 1366 × 657). Le titre
     reste en Georgia (côté prof). En dessous de 900 px, rien ne change. */
  @media (min-width: 900px) {
    #ecran-connexion { padding-top: clamp(4px, 4vh, 48px); }
    #ecran-connexion .logo-accueil { width: 240px; margin: 0 auto 20px; }
    #ecran-connexion h1 { font-size: 2.6rem; }
    #ecran-connexion .sous { font-size: 1.05rem; margin-bottom: 24px; }
    #ecran-connexion .carte { max-width: 540px; padding: 18px 40px 32px; border-radius: 22px; }
    #ecran-connexion label { font-size: 1.1rem; margin-top: 14px; }
    #ecran-connexion input { min-height: 52px; font-size: 1.15rem; padding-left: 14px; }
    #ecran-connexion .actions { margin-top: 24px; }
    #ecran-connexion .actions button { min-height: 56px; font-size: 1.15rem; border-radius: 14px; }
  }
  @media (min-width: 900px) and (max-height: 720px) {
    #ecran-connexion .logo-accueil { width: 190px; margin-bottom: 14px; }
    #ecran-connexion h1 { font-size: 2.3rem; }
    #ecran-connexion .sous { margin-bottom: 10px; }
    #ecran-connexion .carte { padding: 12px 40px 26px; }
    #ecran-connexion label { margin-top: 10px; }
    #ecran-connexion .actions { margin-top: 20px; }
  }
  /* Lot « cours-appli » (08/11/2026) : l'onglet Cours n'a pas de tableau. Tout
     ce qui sert aux applis suivies (cartes, outils, tableau) s'efface ; restent
     la ligne « qui voit », la carte d'un onglet grisé, le message et le panneau. */
  #vue-appli.vue-cours > :not(#qui-voit):not(#appli-fermee):not(#message-appli):not(#cours-prof) { display: none !important; }
  .cours-prof h2 { margin: 0 0 2px; }
  .cours-prof > .sous { margin: 0 0 10px; }
  .cours-chap { margin: 14px 0 0; }
  .cours-chap > p { margin: 0 0 2px; font-weight: 700; color: var(--blue-dark); }
  .cours-chap > p span { font-weight: 400; color: var(--muted); font-size: var(--texte-secondaire); }
  .cours-niv { display: inline-block; margin-right: 6px; padding: 0 6px; border: 1.5px solid var(--teal-texte); border-radius: 6px;
               color: var(--teal-texte); font-size: 12.5px; font-weight: 700; }
  .cours-fiche { display: flex; align-items: baseline; gap: 10px; padding: 7px 0; border-top: 1px solid var(--filet-doux); }
  .cours-fiche .marque { flex: 0 0 1.1em; font-weight: 800; color: var(--vert); }
  .cours-fiche.fermee { color: var(--indice); }
  .cours-fiche.fermee .marque { color: var(--indice); }
  .cours-fiche .t { flex: 1 1 auto; min-width: 0; }
  .cours-fiche small { color: var(--muted); font-size: 13px; }
  .cours-fiche a { flex: 0 0 auto; font-size: var(--texte-secondaire); white-space: nowrap; }
  /* Lot « cours-ouvertures » (10/11/2026) : sous les fiches d'un chapitre,
     « Ouverte le » — une ligne par élève, une colonne par fiche que voit la
     classe (son numéro, 🎯 pour l'Entraînement brevet), le jour de la
     dernière ouverture ou rien. Au téléphone, le tableau glisse de côté et
     les prénoms restent en place. */
  .cours-ouv-env { margin: 10px 0 2px; overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .cours-ouv { width: auto; border-collapse: collapse; font-size: 13.5px; font-variant-numeric: tabular-nums; }
  .cours-ouv th, .cours-ouv td { padding: 5px 6px; border-bottom: 1px solid var(--filet-doux); text-align: center; white-space: nowrap; }
  .cours-ouv tr:last-child > * { border-bottom: 0; }
  .cours-ouv thead th { min-width: 3.6em; }
  .cours-ouv th:first-child { position: sticky; left: 0; z-index: 1; text-align: left; padding-right: 14px; }
  .cours-ouv tbody th { background: var(--paper); font-size: 13.5px; font-weight: 600; color: var(--ink);
                        max-width: 9.5em; overflow: hidden; text-overflow: ellipsis; }
  .cours-ouv td span { display: inline-block; padding: 1px 6px; border-radius: 6px; background: var(--teal-pale); color: var(--teal-texte); font-weight: 700; }
  .cours-personne { margin: 8px 0 0; color: var(--muted); font-size: var(--texte-secondaire); }
  .cours-nouveau { display: inline-block; margin-left: 4px; padding: 0 8px; border-radius: 999px; background: var(--orange-pale);
                   border: 1px solid #f0d2b0; color: var(--orange-texte); font-size: 12.5px; font-weight: 700; }
  .regler .cours-niveaux { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0 2px; }
  .regler .cours-niveaux button { min-width: 56px; }
  .regler .cours-niveaux button[aria-pressed="true"] { background: var(--blue); border-color: var(--blue); color: #fff; }
  .regler .cours-boite { margin: 8px 0 0; padding: 8px 12px; border: 1px solid var(--line); border-radius: var(--arrondi-carte); }
  .regler .cours-boite-tete { display: flex; align-items: center; gap: 8px; }
  .regler .cours-boite-tete .case-a-cocher { flex: 1 1 auto; font-weight: 700; color: var(--blue-dark); }
  .regler .cours-boite-tete button { flex: 0 0 auto; }
  .regler .cours-boite-nom { flex: 1 1 auto; min-width: 0; margin: 0; padding: 6px 0; font-weight: 700; color: var(--blue-dark); }
  .regler .cours-boite-nom small { display: block; color: var(--muted); font-size: .82rem; font-weight: 400; }
  .regler .cours-fiches { margin: 6px 0 0 30px; }
  .regler .cours-fiches .cours-fiche { align-items: center; }
  .regler .cours-fiches .case-a-cocher { flex: 1 1 auto; }
  .regler .cours-fiches.eteintes .case-a-cocher { opacity: .55; }
  .regler .cours-fiches .case-a-cocher .mots { font-weight: 400; }
  /* Lot « cours-appli-2 » (13/11/2026, choix de Gwenaël) : « Tout ouvrir » et
     « Tout fermer » pour le niveau affiché, à droite du titre des chapitres ;
     rien ne part avant « Enregistrer ». */
  .regler .cours-tous { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 16px 0 6px; }
  .regler .cours-tous h3 { flex: 1 0 100%; margin: 0 0 2px; }
  .regler .cours-tous button { min-height: 40px; padding: 6px 12px; font-size: var(--texte-secondaire); }
  /* Lot « cours-appli-2 » : l'onglet Cours devient un RÉSUMÉ (la grille élèves
     × fiches devenait illisible) — en tête, les élèves de la semaine ; une
     ligne par chapitre, « ouvert par N élèves sur M », qui se déplie : ses
     fiches avec le nombre d'élèves qui ont ouvert chacune, puis la grille
     complète, à déplier encore. */
  .cours-semaine { margin: 6px 0 2px; font-size: var(--texte); color: var(--ink); }
  .cours-semaine b { color: var(--blue-dark); }
  .cours-prof .cours-chap { margin: 0; border-top: 1px solid var(--filet-doux); }
  .cours-prof .cours-chap:first-of-type { margin-top: 10px; }
  .cours-chap-tete { display: flex; flex-wrap: wrap; justify-content: flex-start; align-items: baseline; gap: 2px 12px; width: 100%; min-height: 44px; margin: 0; padding: 10px 2px;
                     background: none; border: 0; border-radius: 0; color: var(--blue-dark); font: inherit; text-align: left; cursor: pointer; }
  .cours-chap-tete:hover { background: var(--survol); color: var(--blue-dark); border: 0; }
  .cours-chap-tete .nom { flex: 1 1 16em; min-width: 0; font-weight: 700; }
  .cours-chap-tete .nom::before { content: "▸"; display: inline-block; width: 1.1em; color: var(--blue); }
  .cours-chap-tete[aria-expanded="true"] .nom::before { content: "▾"; }
  .cours-chap-tete .nom small { font-weight: 400; color: var(--muted); font-size: var(--texte-secondaire); }
  /* Lot « cours-appli-3 » : « · en plus pour 2 élèves » allonge la ligne —
     au téléphone, elle passe à la ligne au lieu de sortir de la carte. */
  .cours-chap-tete .nom { white-space: normal; overflow-wrap: anywhere; }
  .cours-chap-tete .combien { flex: 0 0 auto; margin-left: 1.1em; color: var(--ink); font-size: var(--texte-secondaire); }
  .cours-chap-tete .combien b { color: var(--teal-texte); }
  .cours-chap-corps { padding: 0 0 12px 1.1em; }
  .cours-chap-corps > .titre-long { margin: 0 0 4px; color: var(--muted); font-size: var(--texte-secondaire); }
  .cours-fiche .ouvreurs { flex: 0 0 auto; color: var(--teal-texte); font-size: var(--texte-secondaire); font-weight: 700; white-space: nowrap; }
  .cours-fiche .ouvreurs.personne { color: var(--indice); font-weight: 400; }
  .cours-grille-bouton { margin: 8px 0 0; min-height: 40px; padding: 6px 12px; font-size: var(--texte-secondaire); }
  /* Au téléphone, le nombre d'élèves et « Voir ↗ » passent sous le titre de
     la fiche (le titre garde toute la largeur). */
  @media (max-width: 600px) {
    .cours-prof .cours-fiche { flex-wrap: wrap; row-gap: 2px; }
    .cours-prof .cours-fiche .t { flex: 1 0 calc(100% - 2.2em); }
    .cours-prof .cours-fiche .ouvreurs { margin-left: calc(1.1em + 10px); }
    .cours-prof .cours-fiche a { margin-left: auto; }
  }
  /* Lot « cours-appli-2 » : dans la fiche d'un élève, une fiche de cours
     ouverte est dans « Activité », avec un rond VIDE — ce n'est pas un jour
     de travail (choix de Gwenaël du 13/11) : rien dans le calendrier. */
  .lc-puce.cours { background: #fff !important; border: 2px solid #063f86; box-sizing: border-box; }
</style>
</head>
<body>
<div class="barre"></div>
<header class="entete">
  <img src="../mathsgo-logo.png" alt="maths&go">
  <span class="titre" id="titre-page">Suivi des élèves</span>
  <span class="droite">
    <span class="qui" id="qui" hidden></span>
    <button type="button" class="secondaire" id="mon-compte" hidden>Mon compte</button>
    <button type="button" class="secondaire" id="deconnexion" hidden>Se déconnecter</button>
  </span>
</header>

<main>
  <!-- Connexion -->
  <section id="ecran-connexion">
    <img class="logo-accueil" src="../mathsgo-logo.png" alt="maths&amp;go" width="180" height="84">
    <h1>Suivi des élèves</h1>
    <p class="sous">Espace réservé. Cette page n’est pas accessible aux élèves.</p>
    <div class="carte">
      <form id="form-connexion" method="post" autocomplete="on">
        <label for="identifiant">Identifiant</label>
        <input id="identifiant" name="username" type="text" autocomplete="username" required>
        <label for="motdepasse">Mot de passe</label>
        <input id="motdepasse" name="password" type="password" autocomplete="current-password" required>
        <div class="actions"><button type="submit">Se connecter</button></div>
      </form>
      <p class="message erreur" id="erreur-connexion" hidden></p>
    </div>
  </section>

  <!-- Serveur pro, lot 5d (choix de Gwenaël, 25/10/2026) : plus d'écran
       « Mes classes ». À la connexion, une classe s'ouvre toujours (l'ancre de
       la séance en direct, sinon la dernière ouverte sur ce poste, sinon la
       première des siennes) ; on change de classe par « 405 ▾ », qui se termine
       par « + Nouvelle classe ». Professeurs est dans Mon compte. Il ne reste
       ici que l'écran d'un professeur qui n'a AUCUNE classe (un collègue au
       premier jour). -->
  <section id="ecran-premiere-classe" hidden>
    <div class="carte premiere-classe" id="carte-premiere-classe">
      <h1>Crée ta première classe</h1>
      <p class="sous">Donne-lui un nom (405, 6e B…), puis ajoute tes élèves : chacun reçoit un code pour entrer dans les applis.</p>
      <div class="actions">
        <button type="button" id="premiere-classe"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Nouvelle classe</button>
      </div>
      <p class="sous note">Si un collègue partage une de ses classes avec toi, elle s’ouvrira ici à ta prochaine connexion.</p>
    </div>
    <!-- Correctif des lots 5 (relecture Codex, point 3) : la liste des classes
         ou le tableau de la classe à ouvrir n'ont pas pu être lus (une classe
         vient d'être supprimée, le réseau a lâché). Ni la classe partie, ni
         « Crée ta première classe » : de quoi réessayer. Le message dessous
         dit ce qui a réussi et ce qui a échoué. -->
    <div class="carte premiere-classe" id="carte-reessayer" hidden>
      <h1>Ta classe n’a pas pu s’ouvrir</h1>
      <p class="sous">Le détail est juste en dessous. Réessaie dans un instant.</p>
      <div class="actions">
        <button type="button" id="reessayer-classe">Réessayer</button>
      </div>
    </div>
    <p class="message" id="message-premiere-classe" hidden></p>
  </section>

  <!-- Une classe -->
  <section id="ecran-classe" hidden>
    <!-- Séance en direct (07/10/2026) : le bouton ouvre l'écran du tableau
         (prof/direct.php) pour cette classe, dans le même onglet. Il est sur
         la ligne du retour, à droite : la barre d'outils est déjà pleine. -->
    <!-- Serveur pro, lot 5a (choix de Gwenaël, planche 1, 25/10/2026) : le nom
         de la classe ouvre la liste de ses classes. Lot 5d : « + Nouvelle
         classe » au bout de la liste (avant, « Toutes mes classes », qui
         ramenait aux tuiles). Les classes sont celles de classes.liste, déjà
         lue : le menu n'appelle pas le serveur. -->
    <div class="tete-classe">
      <div class="choix-classe">
        <h1><button type="button" id="bouton-classes" aria-haspopup="true" aria-expanded="false" aria-controls="menu-classes"><span id="titre-classe"></span><span class="rond" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button></h1>
        <div class="menu-classes" id="menu-classes" hidden>
          <ul id="menu-classes-liste" aria-label="Mes classes"></ul>
          <button type="button" id="nouvelle-classe"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Nouvelle classe</button>
        </div>
      </div>
      <button type="button" id="seance-direct">Séance en direct</button>
    </div>
    <p class="sous" id="resume-classe"></p>
    <p class="message" id="bandeau-droit" hidden></p>
    <!-- Lot 5d : ce que disait l'écran « Mes classes », en haut de la classe
         ouverte — le message des classes (créée, supprimée, mot de passe
         changé) et les deux bandeaux de l'année. Fin d'année (lot serveur A,
         06/09/2026) : le serveur ne supprime plus rien à l'ouverture de la
         liste des classes ; il dit ce qui ne sert plus, et le professeur
         décide. Une suppression définitive ne doit jamais être le prix d'un
         clic. -->
    <p class="message" id="message-classes" hidden></p>
    <p class="message" id="bandeau-annee" hidden></p>
    <div class="message info" id="bandeau-echues" hidden>
      <p id="echues-texte" style="margin:0 0 10px"></p>
      <div class="actions">
        <button type="button" class="danger" id="supprimer-echues"></button>
        <button type="button" class="secondaire" id="echues-plus-tard">Me le rappeler plus tard</button>
      </div>
    </div>
    <!-- Lot « Ma classe : réglages » (17/10/2026) : les onglets, toujours là.
         À gauche, les activités de la classe (un bouton caché pour celle
         qu'elle n'a pas) : on voit toujours de quelle appli est le tableau.
         Au bout à droite, « Réglages » : propriétaire seulement, il remplace
         la vue de l'activité par celle des réglages de la classe. Le dernier
         choix d'activité est retenu dans l'onglet du navigateur ; « Réglages »
         ne l'est pas (une classe s'ouvre toujours sur son tableau). Le rouage
         est le dessin « settings » de Feather Icons (licence MIT).
         Lot « Ma classe : élèves » (18/10/2026) : « Élèves » avant
         « Réglages » — les prénoms, les codes et les papiers de la classe,
         pour le propriétaire et les collègues en écriture. Il ne se retient
         pas non plus : ouvrir une classe devant les élèves ne montre jamais
         les codes. Les deux silhouettes sont le dessin « users » de Feather
         Icons (licence MIT). -->
    <!-- Serveur pro, lot 5a (choix de Gwenaël, 25/10/2026) : au téléphone, la
         ligne d'onglets reste collée en haut quand on descend, avec « 405 ▾ »
         en petit au début (caché tant que la barre n'est pas collée : le grand
         titre est alors à l'écran). Le repère dit où la barre se colle. -->
    <div id="repere-onglets"></div>
    <div class="barre-onglets" id="onglets">
      <button type="button" class="classe-collee" id="bouton-classes-colle" aria-haspopup="true" aria-expanded="false" aria-controls="menu-classes" hidden><span id="titre-classe-colle"></span><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <!-- Le sélecteur d'appli (choix de Gwenaël, 25/10/2026) : quand les onglets
           des applis ne tiennent plus sur la ligne (téléphone aujourd'hui, et
           un jour l'ordinateur avec dix applis), « Défi tables ▾ » les remplace
           et ouvre leur liste. Sinon, caché : les onglets. -->
      <!-- Lot S2 « Suivre ses élèves » (choix de Gwenaël du 07/11/2026) : « La
           classe », le premier onglet — toutes applis ensemble. Il ne défile
           jamais avec les applis : il reste à gauche, même au téléphone (la
           maison est le dessin « home » de Feather Icons, licence MIT). -->
      <div class="onglets onglets-vue" role="group" aria-label="Toutes les applis">
        <button type="button" id="onglet-classe" aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg><span class="mot">La classe</span></button>
      </div>
      <div class="choix-appli-menu" id="choix-appli-menu" hidden>
        <button type="button" class="appli-selecteur" id="bouton-applis" aria-haspopup="true" aria-expanded="false" aria-controls="menu-applis"><span id="nom-appli"></span><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="menu-classes menu-applis" id="menu-applis" hidden><ul id="menu-applis-liste" aria-label="Applis"></ul></div>
      </div>
      <div class="onglets" id="choix-appli" role="group" aria-label="Activité affichée">
        <button type="button" data-appli="defi-tables" aria-pressed="true">Défi tables</button>
        <button type="button" data-appli="coffres" aria-pressed="false">Coffres magiques</button>
        <button type="button" data-appli="flash-anzan" aria-pressed="false">Anzan</button>
        <button type="button" data-appli="defi-calcul" aria-pressed="false">Défi calcul</button>
        <button type="button" data-appli="defi-conversions" aria-pressed="false">Défi conversions</button>
        <button type="button" data-appli="splat" aria-pressed="false">SPLAT!</button>
        <button type="button" data-appli="cours" aria-pressed="false">Cours</button>
        <button type="button" data-appli="soley" aria-pressed="false">Solèy</button>
      </div>
      <div class="onglets onglets-classe" role="group" aria-label="La classe">
      <button type="button" class="onglet-eleves" id="onglet-eleves" aria-pressed="false" aria-label="Élèves" title="Élèves : prénoms, codes, papiers" hidden><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg><span class="mot">Élèves</span></button>
      <button type="button" class="onglet-reglages" id="onglet-reglages" aria-pressed="false" aria-label="Réglages" title="Réglages de la classe" hidden><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span class="mot">Réglages</span></button>
      </div>
    </div>

    <!-- Lot S2 : la vue « La classe » (planches 1 et 3, choix de Gwenaël du
         07/11/2026). En haut « À aider » et « À féliciter » (6 lignes au
         plus, les absents d'abord) ; puis une ligne par élève, toutes applis :
         ses 7 jours de la semaine (✓ un jour de travail), ses 4 dernières
         semaines en chiffres, où il en est dans chaque appli. Toucher une
         ligne ouvre sa fiche. Tout est lu dans les listes que la page lit déjà
         (resumeSuivi de chaque moteur) : aucune donnée de plus n'est demandée
         au serveur. Les prénoms sont posés par textContent. -->
    <div id="vue-classe" hidden>
      <p class="message" id="lc-message" hidden></p>
      <div class="grille-cartes lc-cartes">
        <div class="carte lc-carte" id="lc-aider">
          <strong>À aider</strong>
          <p class="sous">Qui ne vient plus, qui tourne en rond — et quoi faire.</p>
          <ul class="lc-liste" id="lc-aider-liste"></ul>
          <p class="lc-plus" id="lc-aider-plus" hidden></p>
        </div>
        <div class="carte lc-carte" id="lc-feliciter">
          <strong>À féliciter</strong>
          <p class="sous" id="lc-feliciter-sous">Ce qui a été gagné cette semaine.</p>
          <ul class="lc-liste" id="lc-feliciter-liste"></ul>
          <p class="lc-plus" id="lc-feliciter-plus" hidden></p>
        </div>
      </div>
      <div class="tableau-enveloppe">
        <table id="lc-tableau">
          <thead><tr id="lc-entete"></tr></thead>
          <tbody id="lc-corps"></tbody>
        </table>
      </div>
      <p class="sous lc-note"><span class="lc-jour ok" aria-hidden="true">✓</span> un jour de travail, dans au moins une appli
      · <span class="lc-jour aujourdhui" aria-hidden="true"></span> aujourd’hui. Le détail de chaque jour est dans la fiche de l’élève.</p>
    </div>

    <!-- La vue de l'activité : ce qu'on regarde et ce qu'on fait avec l'appli. -->
    <div id="vue-appli">

    <!-- Serveur pro, lot 5b (choix de Gwenaël, planches 2, 3 et 7 de l'étape 4,
         25/10/2026) : en haut de l'onglet, qui voit l'appli (« ● Ouvert à
         toute la 405 · … », « ● Ouvert à quelques élèves · Rania ») et
         « Régler … » (propriétaire seulement : la fenêtre #regler). Une appli
         que personne ne voit : l'onglet est grisé, et dedans la carte
         « … est fermé à la 405 » (poserQuiVoit). Le rouage est le dessin
         « settings » de Feather Icons (licence MIT). -->
    <div class="qui-voit" id="qui-voit" hidden>
      <p class="etat" id="qui-voit-etat"></p>
      <!-- Lot S2 (demande de Gwenaël du 07/11/2026 au soir) : Défi calcul en
           mode professeur (tous les menus, rien d'enregistré), dans un nouvel
           onglet — à côté de « Régler Défi calcul », du même modèle (au
           téléphone, le dessin seul). La flèche est le dessin
           « external-link » de Feather Icons (licence MIT). -->
      <a class="bouton secondaire" id="dc-mode-prof" href="https://mathsgo.re/outils/calcul_mental/defi_calcul_modules.html?prof=1" target="_blank" rel="noopener" aria-label="Ouvrir Défi calcul en mode professeur (nouvel onglet)" hidden><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg><span class="mot">Ouvrir Défi calcul en mode professeur</span></a>
      <button type="button" class="secondaire" id="regler-appli" hidden><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span class="mot" id="regler-appli-mot"></span></button>
    </div>
    <div class="carte appli-fermee" id="appli-fermee" hidden>
      <h2 id="af-titre"></h2>
      <p id="af-texte"></p>
      <div class="actions" id="af-actions">
        <button type="button" class="secondaire" id="af-quelques">Choisir quelques élèves</button>
        <button type="button" id="af-toute"></button>
      </div>
    </div>
    <!-- Lot « cours-appli » (08/11/2026) : l'onglet Cours n'a pas de tableau
         de progression ; il montre ce que voient les élèves de la classe,
         chapitre par chapitre (dessinerCoursProf), et depuis le lot
         « cours-ouvertures » (10/11/2026) le jour où chaque élève a ouvert
         chaque fiche pour la dernière fois. -->
    <div class="carte cours-prof" id="cours-prof" hidden></div>

    <!-- Serveur pro, lot 5c (choix de Gwenaël, maquette 8 du 25/10/2026) : les
         trois cartes du haut de Défi tables côte à côte, de la même largeur
         (charte : .grille-cartes), sans filet de couleur. -->
    <!-- Défi calcul, lot « la classe, semaine par semaine » (15/12/2026,
         planche A-2, choix de Gwenaël : un suivi sur toute l'année) : UNE
         liste à la place de « À aider » et de « Qui s'entraîne ». Une ligne par élève, une case par semaine (ses jours de
         travail), ses étoiles, et « À voir ensemble » : ce qui bloque, depuis
         quand il n'est pas venu, ce qui est à regagner. Ceux qui ont besoin
         du professeur d'abord. La période se règle comme dans la fiche (le
         même réglage). AVEC les prénoms : à ne pas projeter. -->
    <div class="carte dcs-carte" id="dc-semaines" hidden>
      <div class="dc-tete"><strong>Ma classe, semaine par semaine</strong><span class="sous">ceux qui ont besoin de moi d’abord · toucher un prénom : sa fiche · avec les prénoms : à ne pas projeter</span></div>
      <div id="dc-semaines-corps"></div>
    </div>

    <div class="grille-cartes cartes-haut">

    <!-- L'objectif commun de la classe. Aucun nom, aucun chiffre par élève :
         c'est ce qu'on peut montrer au tableau sans désigner personne. -->
    <div class="carte objectif" id="objectif" hidden>
      <strong>Notre classe, ensemble</strong>
      <div class="jauge-barre"><i id="objectif-barre"></i></div>
      <span class="compte" id="objectif-compte"></span>
      <ul class="lignes" id="objectif-lignes"></ul>
    </div>

    <!-- Lot S4c « les onglets d'appli » : SPLAT!, « Par monde » — pour chaque
         monde ouvert à la classe, combien l'ont fini, en cours, pas commencé
         (chaque nombre se touche : les prénoms, par-dessus la page), et qui a
         vu des réponses cette semaine. -->
    <div class="carte splat-mondes" id="splat-mondes" hidden>
      <strong>Par monde</strong>
      <ul id="splat-mondes-liste"></ul>
      <p class="sous" id="splat-mondes-vues"></p>
    </div>

    <!-- Vue d'ensemble : ce qu'il faut revoir au tableau, pas élève par élève.
         Calculé dans le navigateur à partir des progressions déjà chargées. -->
    <div class="carte fragiles" id="fragiles" hidden>
      <strong>Les calculs qui coincent dans cette classe</strong>
      <p id="fragiles-sous"></p>
      <ul id="fragiles-liste"></ul>
    </div>

    <!-- Défi calcul (lot 2b, 31/10/2026) : « À reprendre en classe » — les
         compétences rouges ou mises de côté chez au moins deux élèves (ou
         « à voir en classe » chez un seul), avec la cause d'erreur la plus
         fréquente du module et un calcul d'exemple REGÉNÉRÉ depuis la fiche
         (aucun calcul d'élève n'est enregistré), et « ouvrir en classe »,
         qui lance ce niveau dans l'appli en mode professeur. Calculé dans le
         navigateur. -->
    <!-- Lot K2 (28/11/2026) : deux parties — « Les erreurs les plus
         fréquentes · depuis le début » (la cause, le module, « N élèves sur
         M » qui donne les prénoms par-dessus la page, un exemple regénéré,
         ce que l'appli dit à l'élève, « ouvrir en classe ») et « Les étoiles
         qui résistent · chez 2 élèves ou plus ». -->
    <!-- Lot « le prof et le serveur » (29/11/2026, rapport C de l'audit du
         28/11, rouge) : le sous-titre ne promet plus que cette carte se
         projette — les prénoms d'« À aider » sont juste à côté, sur la même
         page, et « N élèves » les ouvre. Cette page ne se projette pas. -->
    <div class="carte dc-reprendre" id="dc-reprendre" hidden>
      <strong>Ce qui résiste</strong>
      <p class="sous">Les étoiles où la classe bute, depuis le début, avec un de ses vrais calculs ratés</p>
      <div id="dc-reprendre-corps"></div>
    </div>

    <!-- Lot E1 « les évaluations en classe » (15/10/2026, planches 2 et 3) :
         la carte « 📝 Évaluations », onglet Défi tables, propriétaire et
         collègues en écriture. Les modèles sont ceux du professeur connecté ;
         l'évaluation ouverte est celle de la classe. La correction se fait
         ici, avec le moteur servi par ce serveur : le serveur n'a que des
         graines et des réponses, jamais une note. -->
    <div class="carte eval-carte" id="bloc-evaluations" hidden>
      <div class="eval-tete">
        <div><strong>📝 Évaluations</strong><p>En classe · un passage par élève · réponses effacées au plus tard le lendemain</p></div>
        <div class="fin">
          <button type="button" class="secondaire" id="evaluations-plein-ecran" hidden>Plein écran</button>
          <button type="button" class="secondaire" id="nouveau-modele">Nouveau modèle</button>
        </div>
      </div>
      <div id="evaluations-zone"></div>
      <p class="message" id="message-evaluations" hidden></p>
    </div>

    </div>

    <!-- Défi conversions, lot A de l'audit du 12/12/2026 (maquette 1,
         validée par Gwenaël) : « Qui bloque » — un élève par ligne, l'étoile
         où il bloque et pourquoi (« Je tente » raté, leçon arrêtée, étoile
         partie) — et « À reprendre en classe » — les étoiles où plusieurs
         élèves bloquent en même temps. AVEC les prénoms : à ne pas projeter.
         Toucher un prénom ouvre sa fiche. -->
    <div class="cv-haut" id="cv-haut" hidden>
      <div class="carte dc-aider cv-bloque" id="cv-bloque">
        <strong>Qui bloque</strong>
        <p class="sous">Qui a besoin d’aide, et sur quoi · avec les prénoms : à ne pas projeter</p>
        <ul id="cv-bloque-liste"></ul>
        <div class="dc-pied" id="cv-bloque-pied"></div>
      </div>
      <div class="carte dc-reprendre cv-reprendre" id="cv-reprendre">
        <strong>À reprendre en classe</strong>
        <p class="sous">Les étoiles où plusieurs élèves bloquent en même temps</p>
        <div id="cv-reprendre-corps"></div>
      </div>
    </div>

    <!-- Lot K2 « le professeur » (28/11/2026, planches K2-3 et K2-4) :
         Défi calcul, « Où en est chacun » — un onglet par étage, une ligne
         par élève, une case par étoile (sept états lisibles en noir et
         blanc), une bande de couleur par ligne de la carte, « Gagnée par »
         en bas ; les prénoms restent à gauche quand la grille défile de côté.
         Toucher une case montre son détail PAR-DESSUS la page. (Elle
         remplace les barres par module du lot S2.) Puis « Qui s'entraîne » :
         les élèves par jour sur 4 semaines, qui n'est pas venu cette semaine
         et qui a fait moins de 3 séances (pas le lundi : la semaine
         commence). Aucun temps passé. -->
    <details class="carte dc-ouest" id="dc-ouest" hidden>
      <summary class="dc-tete"><strong>Où en est chacun</strong><span class="sous">une ligne par élève, une case par étoile · toucher une case : son détail</span></summary>
      <div class="dc-paliers-choix" id="dc-ouest-paliers" role="group" aria-label="Étage"></div>
      <div class="dc-grille" id="dc-grille"></div>
      <p class="dc-legende dc-grille-legende" id="dc-grille-legende"></p>
    </details>
    <!-- Lot V3 « les calculs ratés » (30/11/2026, choix de Gwenaël du 29/11 :
         voir OÙ ses élèves se trompent) : les calculs faux des 7 derniers
         jours, étoile par étoile (celles où le plus d'élèves se trompent
         d'abord), avec la réponse donnée, la bonne, le prénom et l'activité.
         Les calculs sont récrits par le moteur (resumeProf, `rates`) : le
         serveur ne garde que des nombres. AVEC les prénoms : à ne pas
         projeter. -->
    <div class="carte dc-rates-carte" id="dc-rates" hidden>
      <div class="dc-tete"><strong>Les calculs ratés</strong><span class="sous">les 7 derniers jours, étoile par étoile · avec les prénoms : à ne pas projeter</span></div>
      <div id="dc-rates-corps"></div>
    </div>

    <!-- Défi calcul, évaluation personnalisée, lot 1 « l'aperçu du professeur »
         (17/12/2026, conception validée par Gwenaël le 17/12, planche P1) :
         AVANT d'ouvrir quoi que ce soit, le professeur choisit dans quoi on
         tire (le niveau + les étoiles de l'élève en plus, tout le niveau, ou
         seulement ses étoiles), le niveau, les nombres, et voit pour chaque
         élève ce que cela donne : ses étoiles, sa part du niveau, sa liste
         (« ce qui peut tomber »). LECTURE SEULE : rien n'est enregistré, rien
         ne part au serveur, rien n'est montré aux élèves ; les choix restent
         dans la page. La règle est dans prof/defi_calcul_evaluation.js.
         Fermée au départ, calculée à l'ouverture. AVEC les prénoms. -->
    <details class="carte dc-eval" id="dc-eval" hidden>
      <summary class="dc-tete"><strong>📝 Séries et évaluations</strong><span class="sous">projeter au tableau, donner à travailler, évaluer · avec les prénoms : à ne pas projeter</span></summary>
      <!-- Lot 3 « les écrans » (18/12/2026) : l'évaluation en cours ou la
           dernière fermée (état, boutons, scores), puis l'aperçu pour en
           ouvrir une. -->
      <p class="message" id="message-dc-eval" hidden></p>
      <div id="dc-eval-cours"></div>
      <!-- Lot 4 (19/12/2026) : les résultats du professeur, à sa demande. -->
      <div id="dc-eval-resultats"></div>
      <div id="dc-eval-corps"></div>
    </details>

    <!-- Lot « Ma classe : élèves » (18/10/2026) : les boutons des élèves sont
         partis dans l'onglet Élèves ; ici, la progression seulement.
         Serveur pro, lot 5c : chercher un prénom au-dessus du tableau ; plus de
         « Trier par » — les titres de colonnes trient. La loupe est le dessin
         « search » de Feather Icons (licence MIT). -->
    <div class="outils-tableau" id="outils-tableau">
      <!-- Défi calcul (lot 2b) : la grille de la classe, en noir et blanc. -->
      <button type="button" class="secondaire" id="dc-imprimer-grille" title="La grille de la classe, module par module, en noir et blanc" hidden>Imprimer la grille</button>
      <div class="chercher"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg><input type="search" id="chercher-eleve" placeholder="Chercher un élève" aria-label="Chercher un élève" autocomplete="off" spellcheck="false" maxlength="40"></div>
      <!-- Lot S4c : Coffres magiques, « Depuis le début » ou « Cette semaine ». -->
      <div class="dc-paliers-choix periode-coffres" id="periode-coffres" role="group" aria-label="Période" hidden>
        <button type="button" data-periode="debut" aria-pressed="true">Depuis le début</button>
        <button type="button" data-periode="semaine" aria-pressed="false">Cette semaine</button>
      </div>
    </div>
    <!-- Le message de l'activité (fiche, version restaurée, moteur absent) :
         au-dessus du tableau, pas sous trente lignes. -->
    <p class="message" id="message-appli" hidden></p>
    <!-- Défi conversions, lot A (12/12/2026, choix de Gwenaël : « elle
         remplace le tableau ») : toute la classe, étoile par étoile — un
         onglet par ceinture, une ligne par élève, une colonne par étoile, son
         nom écrit au-dessus de SA case (colonnes de largeur fixe). À droite :
         ses étoiles de la ceinture, ce qu'il a gagné cette semaine ou depuis
         quand il n'est pas venu. En bas : combien l'ont gagnée, combien
         bloquent. Toucher une case : ce qu'il en est ; un prénom : sa fiche. -->
    <div class="carte cv-grille-carte" id="cv-grille-carte" hidden>
      <div class="dc-tete"><strong>Toute la classe, étoile par étoile</strong><span class="sous">toucher une case : ce qu’il en est · un prénom : sa fiche</span></div>
      <div class="dc-paliers-choix" id="cv-ceintures" role="group" aria-label="Ceinture"></div>
      <div class="dc-grille cv-grille" id="cv-grille"></div>
      <p class="dc-legende dc-grille-legende" id="cv-legende"></p>
    </div>
    <div class="tableau-enveloppe" id="enveloppe-tableau">
      <table id="tableau">
        <thead>
          <!-- Serveur pro, lot 5c : « large » = caché au téléphone (le tableau
               compact garde trois colonnes) ; « seul-telephone » = l'inverse.
               Les deux dernières colonnes, sans titre : le « ⋯ » (lot 8), puis
               la flèche « › » (« fin », cachée au téléphone). -->
          <tr id="entete-defi-tables">
            <th><button type="button" data-tri="prenom">Élève</button></th>
            <th><button type="button" data-tri="acquises">Tables passées</button></th>
            <th class="large"><button type="button" data-tri="encours">En cours</button></th>
            <th class="large"><button type="button" data-tri="semaine">Séances · 4 semaines</button></th>
            <th class="large"><button type="button" data-tri="retard">En retard</button></th>
            <th><button type="button" data-tri="date">Dernière activité</button></th>
            <th></th>
            <th class="fin"></th>
          </tr>
          <!-- L'onglet Coffres magiques (lot « Coffres magiques sur le suivi »,
               21/10/2026, maquette 01 validée) : un niveau par colonne, le
               jour du dernier trésor. -->
          <tr id="entete-coffres" hidden>
            <th><button type="button" data-tri="prenom">Élève</button></th>
            <th><button type="button" data-tri="tresors">Trésors</button></th>
            <th class="large"><button type="button" data-tri="niveau1">Niveau 1</button></th>
            <th class="large"><button type="button" data-tri="niveau2">Niveau 2</button></th>
            <th class="large"><button type="button" data-tri="niveau3">Niveau 3</button></th>
            <th><button type="button" data-tri="date">Dernier trésor</button></th>
            <th></th>
            <th class="fin"></th>
          </tr>
          <!-- Lot S4c : Coffres magiques, « Cette semaine » — ce que son
               relevé jour par jour garde depuis lundi : trésors, parfaits, aides,
               solutions vues, jours. -->
          <tr id="entete-coffres-semaine" hidden>
            <th><button type="button" data-tri="prenom">Élève</button></th>
            <th><button type="button" data-tri="s-tresors">Trésors</button></th>
            <th class="large"><button type="button" data-tri="s-parfaits">Parfaits</button></th>
            <th class="large"><button type="button" data-tri="s-aides">Aides</button></th>
            <th><button type="button" data-tri="s-solutions">Solutions vues</button></th>
            <th class="large"><button type="button" data-tri="s-jours">Jours</button></th>
            <th></th>
            <th class="fin"></th>
          </tr>
          <!-- L'onglet Anzan (lot « Qui voit quoi », lot 4b, 24/10/2026) : le
               compte en calculs et en jours (on compte des calculs, pas des
               séances : une séance en fait 5, 10 ou 20), le jour de la
               dernière séance, et « Parcours » (ses dix dernières séances). -->
          <!-- Lot S4c : par mode — Flash, Colonne (les calculs, et dessous le
               plus haut grade réussi dans ce mode). Au téléphone, le jour de
               la dernière séance passe sous le prénom. -->
          <tr id="entete-anzan" hidden>
            <th><button type="button" data-tri="prenom">Élève</button></th>
            <th><button type="button" data-tri="flash">Flash</button></th>
            <th><button type="button" data-tri="colonne">Colonne</button></th>
            <th class="large"><button type="button" data-tri="jours">Jours</button></th>
            <th class="large"><button type="button" data-tri="date">Dernière séance</button></th>
            <th></th>
            <th class="fin"></th>
          </tr>
          <!-- L'onglet Défi calcul (lot 2b, 31/10/2026 ; lot K2, 28/11/2026) :
               la ceinture, les étoiles gagnées (et par classe dessous),
               combien sont à surveiller, les séances des 4 dernières
               semaines, le dernier jour. -->
          <tr id="entete-defi-calcul" hidden>
            <th><button type="button" data-tri="prenom">Élève</button></th>
            <th class="large"><button type="button" data-tri="ceinture">Ceinture</button></th>
            <th><button type="button" data-tri="etoiles">Étoiles</button></th>
            <th class="large"><button type="button" data-tri="surveiller">À surveiller</button></th>
            <th class="large"><button type="button" data-tri="seances">Séances · 4 semaines</button></th>
            <th><button type="button" data-tri="date">Dernière activité</button></th>
            <th></th>
            <th class="fin"></th>
          </tr>
          <!-- L'onglet Défi conversions (lot 5, 06/12/2026) : la ceinture en
               cours et ses étoiles tenues, toutes les étoiles tenues, ce qui
               revient aujourd'hui, le dernier jour de travail. -->
          <tr id="entete-defi-conversions" hidden>
            <th><button type="button" data-tri="prenom">Élève</button></th>
            <th><button type="button" data-tri="c-ceinture">Ceinture</button></th>
            <th><button type="button" data-tri="c-etoiles">Étoiles</button></th>
            <th class="large"><button type="button" data-tri="c-revoir">Revient aujourd’hui</button></th>
            <th class="large"><button type="button" data-tri="date">Dernier jour</button></th>
            <th></th>
            <th class="fin"></th>
          </tr>
          <!-- L'onglet SPLAT! (lot « splat-suivi-4 ») : ses colonnes à lui. -->
          <tr id="entete-splat" hidden>
            <th><button type="button" data-tri="prenom">Élève</button></th>
            <th class="large">Mondes</th>
            <th><button type="button" data-tri="etapes">Étapes réussies</button></th>
            <th><button type="button" data-tri="date">Dernière activité</button></th>
            <th></th>
            <th class="fin"></th>
          </tr>
          <!-- L'onglet Solèy (étape 3, 18/12/2026) : les niveaux réussis, les
               petits soleils, le niveau où il bloque, le dernier jour de jeu. -->
          <tr id="entete-soley" hidden>
            <th><button type="button" data-tri="prenom">Élève</button></th>
            <th><button type="button" data-tri="soley-reussis">Niveaux réussis</button></th>
            <th class="large"><button type="button" data-tri="soley-soleils">Soleils</button></th>
            <th class="large">Bloque sur</th>
            <th><button type="button" data-tri="date">Dernier jour</button></th>
            <th></th>
            <th class="fin"></th>
          </tr>
        </thead>
        <tbody id="corps"></tbody>
      </table>
    </div>
    <p class="sous note-coffres" id="note-coffres" hidden>Parfait : sans erreur ni solution montrée.</p>
    <p class="sous note-tableau" id="note-tableau">Ce tableau est un <strong>indicateur pédagogique, pas une preuve
    d’évaluation</strong> : la progression vient de l’appareil de l’élève, et quiconque connaît son code
    peut la modifier.</p>

    <!-- Lot « Les records » (09/10/2026, planche R5) : la ligue du professeur
         — toutes ses classes. Depuis le lot « qui est Mystère » (25/10/2026),
         la carte montre au professeur qui est derrière un « Mystère »
         (« Mystère (Léa · 405) ») ; le plein écran, qu'on projette, montre
         exactement ce que voient les élèves. Propriétaire seulement, Défi
         tables seulement, et seulement quand une Légende a un temps. -->
    <div class="carte rec-carte" id="bloc-records" hidden>
      <div class="rec-tete">
        <div><strong>🏆 Les records</strong><p>Toutes tes classes · le plein écran montre ce que voient les élèves</p></div>
        <button type="button" class="secondaire" id="records-plein-ecran">Plein écran</button>
      </div>
      <div class="rec-deux">
        <div><h3>Cette semaine</h3><ol class="rec-liste" id="records-semaine"></ol><p class="rec-vide" id="records-semaine-vide" hidden>Personne cette semaine, pour l’instant.</p></div>
        <div><h3>De tous les temps</h3><ol class="rec-liste" id="records-toujours"></ol></div>
      </div>
      <p class="message" id="message-records" hidden></p>
    </div>

    <!-- Ce qu'on imprime pour la classe (lot R5 de Défi tables, 13/09/2026) :
         les papiers de l'élève vivent sur mathsgo.re, pas ici. La fiche vierge
         et la feuille des tables ne sont plus proposées dans l'appli élève
         (décision Q6) : c'est le professeur qui les distribue. -->
    <div class="carte imprimer" id="bloc-imprimer">
      <strong>À imprimer pour la classe</strong>
      <p class="sous">Les papiers de Défi tables, sur mathsgo.re (nouvel onglet). La fiche de suivi
      d’un élève, remplie : ouvre son parcours (touche sa ligne), puis « Imprimer sa fiche ».</p>
      <ul class="liens-imprimer">
        <li><a href="https://mathsgo.re/outils/calcul_mental/fiche_parcours_tables.pdf" target="_blank" rel="noopener">Fiche « Mon parcours des tables » vierge</a> — à remplir à la main, une page.</li>
        <li><a href="https://mathsgo.re/outils/calcul_mental/fiche_tables_multiplication.pdf" target="_blank" rel="noopener">Les tables de 2 à 10 sur une page</a> — à coller dans le cahier.</li>
        <li>Cartes recto verso à découper, une table par PDF :
          <span class="cartes-tables"><?php foreach (range(2, 10) as $table): ?><a href="https://mathsgo.re/outils/calcul_mental/cartes_table_<?= $table ?>.pdf" target="_blank" rel="noopener">table de <?= $table ?></a><?php endforeach; ?><a href="https://mathsgo.re/outils/calcul_mental/cartes_tables.pdf" target="_blank" rel="noopener">toutes les tables</a></span></li>
      </ul>
    </div>

    </div><!-- /vue-appli -->

    <!-- Lot « Ma classe : élèves » (18/10/2026, choix de Gwenaël du 17/10) :
         les prénoms, les codes et les papiers de la classe, au même endroit —
         propriétaire et collègues en écriture (un collègue « voir seulement »
         ne reçoit pas les codes du serveur et n'a pas l'onglet). Avant, les
         codes étaient dans chaque tableau d'appli : Ma classe ouverte avec le
         vidéoprojecteur allumé les montrait à toute la classe. La liste suit
         l'ordre et les numéros de la feuille prénom ↔ code (ordreDeLaFeuille). -->
    <div id="vue-eleves" hidden>
      <div class="barre-outils">
        <button type="button" class="secondaire" id="ajouter">Ajouter des élèves</button>
        <button type="button" class="secondaire" id="coller-prenoms">Coller la liste des prénoms</button>
        <button type="button" class="secondaire" id="imprimer-bandelettes" title="À découper et à distribuer : une par élève, avec son prénom et son code">Imprimer les bandelettes</button>
        <button type="button" class="secondaire" id="imprimer-recap" title="À garder : la liste de toute la classe, avec les prénoms et les codes">Imprimer la feuille prénom&nbsp;↔&nbsp;code</button>
      </div>
      <!-- Le message des boutons ci-dessus (ajout, collage, nouveau code) :
           juste sous eux, pas sous une liste de trente lignes. -->
      <p class="message" id="message-classe" hidden></p>
      <div id="liste-eleves">
        <p class="sous note-eleves">Mêmes numéros que sur la feuille prénom ↔ code et les bandelettes.</p>
        <div class="tableau-enveloppe">
          <table id="tableau-eleves">
            <thead><tr><th title="Le numéro de la feuille prénom ↔ code et des bandelettes">N°</th><th>Élève</th><th>Code</th><th></th></tr></thead>
            <tbody id="corps-eleves"></tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Lot « Ma classe : réglages » (17/10/2026) : tout ce qui règle la
         classe elle-même, au même endroit — propriétaire seulement (le
         serveur exige le propriétaire pour classes.modifier, partages.* et
         classes.supprimer). Avant, ces blocs étaient en bas de chaque onglet,
         sous le tableau. -->
    <div class="reglages" id="vue-reglages" hidden>
      <!-- Serveur pro, lot 5b : les activités ont quitté les Réglages — chaque
           appli se règle dans son onglet (« Régler … »). -->
      <p class="sous note-regler">Les applis de la classe se règlent dans leur onglet : « Régler Défi tables », « Régler SPLAT! »…</p>

      <!-- Lot B2 « Ta liste dans Ma classe » (21/11/2026, planches B2-1 et
           B2-2) : ce que le grand bouton de Mon espace propose aujourd'hui.
           Automatique (le lot B1) ou sa liste, dans l'ordre. Rien n'est
           envoyé avant « Enregistrer » ; propriétaire seulement, comme le
           reste des Réglages. Dessinée par poserJourClasse (textContent). -->
      <div id="bloc-jour">
        <h2>Aujourd’hui, dans Mon espace</h2>
        <div class="carte carte-jour">
          <p class="jour-intro">Le grand bouton en haut de l’espace des élèves. Il propose la première étape pas encore faite aujourd’hui, puis la suivante. Toutes les applis restent ouvertes.</p>
          <div class="jour-modes" role="radiogroup" aria-label="Le grand bouton de Mon espace">
            <label><input type="radio" name="jour-mode" id="jour-auto" value="auto"><span><b>Automatique :</b> <span id="jour-auto-texte"></span></span></label>
            <label><input type="radio" name="jour-mode" id="jour-liste" value="liste"><b>Ma liste, dans l’ordre</b></label>
            <div class="jour-etapes" id="jour-etapes" hidden>
              <label for="jour-1">D’abord</label><select id="jour-1"></select>
              <label for="jour-2">Puis</label><select id="jour-2"></select>
              <label for="jour-3">Puis</label><select id="jour-3"></select>
            </div>
            <!-- Lot B3 (21/11/2026, choix de Gwenaël, planche B3-6) : « Aucun »
                 — pas de bloc « Aujourd'hui » pour cette classe. Troisième
                 choix du même groupe, sous la liste : ses étapes restent
                 collées à « Ma liste ». -->
            <label><input type="radio" name="jour-mode" id="jour-aucun" value="aucun"><span><b>Aucun :</b> pas de grand bouton, les élèves choisissent.</span></label>
          </div>
          <p class="jour-apercu" id="jour-apercu"></p>
          <div class="actions">
            <button type="button" id="jour-enregistrer">Enregistrer</button>
          </div>
          <p class="message" id="message-jour" hidden></p>
        </div>
      </div>

      <!-- Partage : trois lignes, avec les mots des boutons (« Voir seulement »,
           « Voir et modifier »). La question posée avant de passer un collègue
           en écriture dit le reste (texteConfirmationPartage). -->
      <div id="bloc-partage">
        <h2>Partager cette classe</h2>
        <div class="carte">
          <ul class="legende-partage">
            <li><b>Voir seulement</b> : le tableau, sans les codes des élèves.</li>
            <li><b>Voir et modifier</b> : aussi l’onglet Élèves, avec les codes — avec un code, on entre dans l’appli comme l’élève et on peut changer sa progression. Il gère les élèves (ajout, prénoms, nouveau code, version précédente) et lance séances et évaluations. Quand tu lui retires la classe, tu peux changer tous les codes.</li>
            <li><b>Toi seul</b> : supprimer un élève, renommer ou supprimer la classe.</li>
          </ul>
          <ul class="profs" id="liste-partages"></ul>
          <div class="actions">
            <button type="button" class="secondaire" id="ajouter-partage">Partager avec un collègue</button>
          </div>
          <p class="message" id="message-partage" hidden></p>
        </div>
      </div>

      <!-- Renommer la classe : le serveur le permettait (classes.modifier,
           propriétaire, 40 caractères), la page n'avait pas de bouton. -->
      <h2>Nom de la classe</h2>
      <div class="carte">
        <form class="ligne-nom" id="form-nom-classe" method="post">
          <input id="nom-classe" type="text" maxlength="40" aria-label="Nom de la classe" required>
          <button type="submit" class="secondaire" id="renommer-classe">Renommer</button>
        </form>
        <p class="message" id="message-nom" hidden></p>
      </div>

      <!-- Supprimer la classe : hors de la barre de tous les jours. La
           question, avec le bilan de l'année, ne change pas. -->
      <h2>Supprimer la classe</h2>
      <div class="carte danger-zone">
        <p>Les élèves, leurs codes et tout leur travail sont effacés. On ne peut pas revenir en arrière.</p>
        <button type="button" class="danger" id="supprimer-classe">Supprimer la classe</button>
        <p class="message" id="message-supprimer" hidden></p>
      </div>
    </div>

    <!-- Ce qui sort de l'imprimante (lot 7).

         1. LES BANDELETTES, à découper et à distribuer, une par élève et
            d'un seul tenant : son numéro, son prénom, l'adresse, son code et
            la consigne. Le prénom évite qu'elles s'échangent à la
            distribution ; il n'apprend rien à qui trouverait la bandelette
            et taperait le code — l'espace élève affiche de toute façon le
            prénom et la classe. Une bandelette perdue se règle par « Nouveau
            code » (menu ⋯ de l'onglet Élèves).
         2. LA FEUILLE PRÉNOM ↔ CODE, imprimée à part : la liste de toute la
            classe, prénoms et codes. Elle est faite pour rester dans le
            classeur du professeur, et elle le dit en haut. (Depuis la
            bandelette d'un seul tenant, 21/10/2026, ce n'est plus le SEUL
            papier qui associe un prénom à un code : lot « textes justes »,
            24/10/2026.) -->
    <div class="bandelettes" id="bandelettes">
      <h2 id="bandelettes-titre"></h2>
      <p class="avertissement-papier" id="bandelettes-consigne"></p>
      <ul class="bandelettes-liste" id="bandelettes-liste"></ul>
      <div class="pied-impression">
        <img src="../mathsgo-logo-print.png" alt="maths&go" style="height:26px">
        <span>mathsgo.re · CC BY-NC-SA 4.0</span>
      </div>
    </div>

    <div class="fiche" id="fiche">
      <h2 id="fiche-titre"></h2>
      <p class="avertissement-papier">Feuille à garder : la liste de toute la classe, prénoms et codes.
      Ne la laisse pas sur l’imprimante ni sur ton bureau ; jette-la à la déchiqueteuse
      quand elle ne sert plus.</p>
      <table>
        <thead><tr><th>N°</th><th>Élève</th><th>Code</th></tr></thead>
        <tbody id="fiche-corps"></tbody>
      </table>
      <div class="pied-impression">
        <img src="../mathsgo-logo-print.png" alt="maths&go" style="height:26px">
        <span>mathsgo.re · CC BY-NC-SA 4.0</span>
      </div>
    </div>

    <!-- Lot « Qui voit quoi », lot 4b (24/10/2026) : « Imprimer » du parcours
         Anzan d'un élève. Remplie au moment d'imprimer, vidée après : jamais de
         code, rien d'autre que ce que montre la fenêtre. -->
    <div class="fiche-anzan" id="fiche-anzan">
      <h2 id="fa-titre"></h2>
      <p class="fa-compte" id="fa-compte"></p>
      <p class="fa-compte" id="fa-grade"></p>
      <table>
        <thead><tr><th>Jour</th><th>Séance</th><th>Réglages</th><th>Réussis</th></tr></thead>
        <tbody id="fa-corps"></tbody>
      </table>
      <p class="fa-note" id="fa-note"></p>
      <div class="fa-pied">
        <img src="../mathsgo-logo-print.png" alt="maths&go" style="height:26px">
        <span>mathsgo.re · CC BY-NC-SA 4.0</span>
        <span></span>
      </div>
    </div>

    <!-- Ctrl+P sans passer par un bouton : on n'imprime pas les codes par
         surprise, on explique quel bouton appuyer. -->
    <div class="note-impression">
      <h2>Que veux-tu imprimer ?</h2>
      <p>Reviens à la page et choisis un bouton. Onglet Élèves : <strong>« Imprimer les bandelettes »</strong>
      (une par élève, à découper et à distribuer) ou <strong>« Imprimer la feuille prénom ↔ code »</strong>
      (celle que tu gardes). Onglet Anzan ou Défi calcul : touche la ligne d’un élève, puis
      <strong>« Imprimer »</strong> dans sa fenêtre ; Défi calcul a aussi <strong>« Imprimer la grille »</strong>
      au-dessus du tableau. Chaque bouton n’imprime que sa feuille.</p>
      <div class="pied-impression">
        <img src="../mathsgo-logo-print.png" alt="maths&go" style="height:26px">
        <span>mathsgo.re · CC BY-NC-SA 4.0</span>
      </div>
    </div>

    <!-- Défi calcul (lot 2b, 31/10/2026) : la fiche d'un élève (« Imprimer sa
         fiche » dans sa fenêtre) et la grille de la classe (« Imprimer la
         grille » au-dessus du tableau). Remplies au moment d'imprimer, vidées
         après ; noir et blanc, aucun code. -->
    <div class="fiche-defi-calcul" id="fiche-defi-calcul">
      <h2 id="fd-titre"></h2>
      <p class="fd-sous" id="fd-sous"></p>
      <div id="fd-corps"></div>
      <div class="fd-pied">
        <img src="../mathsgo-logo-print.png" alt="maths&go" style="height:26px">
        <span>mathsgo.re · CC BY-NC-SA 4.0</span>
        <span></span>
      </div>
    </div>
    <div class="grille-defi-calcul" id="grille-defi-calcul">
      <h2 id="gd-titre"></h2>
      <p class="fd-sous" id="gd-sous"></p>
      <div id="gd-corps"></div>
      <div class="fd-pied">
        <img src="../mathsgo-logo-print.png" alt="maths&go" style="height:26px">
        <span>mathsgo.re · CC BY-NC-SA 4.0</span>
        <span></span>
      </div>
    </div>

  </section>

  <!-- Mon compte : changer son mot de passe. Avec un mot de passe temporaire
       (donné par l'administrateur), c'est le seul écran possible tant qu'un
       nouveau n'a pas été choisi — le serveur refuse tout le reste.
       Lot 5d : « ‹ Ma classe » ramène à la classe ouverte, et Professeurs
       (administrateur seulement) est ici, sous le mot de passe : ce sont des
       réglages du compte, pas ceux d'une classe. -->
  <section id="ecran-compte" hidden>
    <button type="button" class="secondaire retour-icone" id="retour-compte"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Ma classe</button>
    <h1>Mon compte</h1>
    <p class="sous" id="compte-qui"></p>
    <p class="message info" id="bandeau-temporaire" hidden>Ton mot de passe est temporaire : choisis-en un nouveau
    pour continuer. Il doit faire 12 à 72 caractères.</p>
    <h2>Mon mot de passe</h2>
    <div class="carte carte-compte">
      <form id="form-motdepasse" method="post" autocomplete="on">
        <label for="mdp-ancien">Mot de passe actuel</label>
        <input id="mdp-ancien" name="password" type="password" autocomplete="current-password" required>
        <label for="mdp-nouveau">Nouveau mot de passe (12 à 72 caractères)</label>
        <input id="mdp-nouveau" name="new-password" type="password" autocomplete="new-password" minlength="12" required>
        <label for="mdp-confirme">Nouveau mot de passe, une deuxième fois</label>
        <input id="mdp-confirme" name="confirm-password" type="password" autocomplete="new-password" minlength="12" required>
        <div class="actions"><button type="submit">Changer mon mot de passe</button></div>
      </form>
      <p class="message" id="message-compte" hidden></p>
    </div>
    <p class="sous" style="margin-top:14px">Après le changement, tes autres appareils seront déconnectés ; celui-ci reste connecté.</p>

    <!-- Visible seulement pour le compte administrateur (le serveur revérifie).
         Lot 5d : une ligne par professeur, ses gestes derrière « ⋯ » (comme
         l'onglet Élèves) — avant, trois boutons de 44 px par collègue, dont
         deux rouges, qui passaient à la ligne. -->
    <div id="bloc-profs" hidden>
      <h2>Professeurs</h2>
      <div class="carte carte-compte">
        <p class="sous" style="margin-bottom:12px">Chaque professeur ne voit que ses propres classes.
        Pour qu’un collègue voie une de tes classes : ouvre-la, puis Réglages, « Partager cette classe ».</p>
        <ul class="profs comptes" id="liste-profs"></ul>
        <div class="actions">
          <button type="button" class="secondaire" id="ajouter-prof">Ajouter un professeur</button>
        </div>
        <p class="message" id="message-profs" hidden></p>
      </div>
    </div>
  </section>
</main>

<footer class="pied">
  <a href="https://mathsgo.re/">mathsgo.re</a> · CC BY-NC-SA 4.0
</footer>

<!-- Un secret que l'on ne montre qu'une fois (mot de passe temporaire d'un
     collègue). Avant, il restait écrit en clair dans la page jusqu'à la
     navigation suivante — sur un vidéoprojecteur ou un poste partagé, pour une
     durée indéterminée. -->
<!-- Évaluation personnalisée, lot 4 (19/12/2026) : le tableau à projeter.
     Les chiffres de la classe seulement ; un prénom n'y vient que si le
     professeur clique « Afficher le classement ». -->
<dialog id="dcv-tableau" class="dcv-tableau" aria-label="Tableau de l’évaluation, à projeter"></dialog>
<dialog id="dcp-tableau" class="dcv-tableau dcp-tableau" aria-label="Série de calculs, à projeter"></dialog>

<dialog id="secret">
  <p id="secret-texte" style="margin:0 0 10px;font-weight:600"></p>
  <p style="margin:0 0 6px"><code id="secret-valeur" style="display:block;padding:10px 12px;
     background:#eef3f9;border-radius:10px;font-family:ui-monospace,Consolas,monospace;
     font-size:1.15rem;font-weight:700;letter-spacing:.06em;word-break:break-all"></code></p>
  <p class="sous" style="margin:0;font-size:.86rem">Note-le maintenant : il ne sera plus affiché.
  Il s’efface tout seul au bout de deux minutes.</p>
  <div class="actions" style="justify-content:flex-end">
    <button type="button" class="secondaire" id="secret-copier">Copier</button>
    <button type="button" id="secret-note">J’ai noté</button>
  </div>
</dialog>

<dialog id="boite">
  <form method="dialog" id="form-boite">
    <p id="boite-texte" style="margin:0 0 10px;font-weight:600"></p>
    <div id="boite-champs"></div>
    <div class="actions" style="justify-content:flex-end">
      <button type="button" class="secondaire" id="boite-non">Annuler</button>
      <button type="submit" id="boite-oui">Confirmer</button>
    </div>
  </form>
</dialog>

<!-- Lot E1 : la boîte d'un modèle d'évaluation (nouveau, ou à modifier). -->
<dialog id="eval-modele" class="eval-dialog">
  <h2 id="em-titre">Nouveau modèle</h2>
  <label for="em-nom">Nom</label>
  <input type="text" id="em-nom" maxlength="40" autocomplete="off">
  <label>Tables</label>
  <div class="cases" id="em-tables" role="group" aria-label="Tables"></div>
  <label>Questions</label>
  <div class="cases" id="em-types" role="group" aria-label="Types de question"></div>
  <div class="deux">
    <div>
      <label for="em-n">Nombre de questions</label>
      <select id="em-n"><option>10</option><option>15</option><option selected>20</option><option>25</option><option>30</option></select>
      <label>Chrono</label>
      <div class="radios">
        <label><input type="radio" name="em-chrono" value="question" checked> par question : <input type="number" id="em-secondes" min="3" max="60" value="8"> s</label>
        <label><input type="radio" name="em-chrono" value="global"> en tout : <input type="number" id="em-minutes" min="1" max="30" value="3"> min</label>
        <label><input type="radio" name="em-chrono" value="sans"> sans chrono</label>
      </div>
    </div>
    <div>
      <label>Tirage</label>
      <div class="radios">
        <label><input type="radio" name="em-tirage" value="memes" checked> mêmes calculs, ordre différent par élève</label>
        <label><input type="radio" name="em-tirage" value="identique"> identique pour tous</label>
        <label><input type="radio" name="em-tirage" value="differents"> tous différents</label>
      </div>
    </div>
  </div>
  <details class="eval-calculs" id="em-calculs">
    <summary>Calculs à exclure ou imposer</summary>
    <p>Un clic : <b>exclu</b> (ne sort jamais) · deux clics : <b>imposé</b> (sort une fois) · trois : normal.</p>
    <div id="em-grille"></div>
  </details>
  <p class="message erreur" id="em-message" hidden></p>
  <div class="actions">
    <button type="button" id="em-enregistrer">Enregistrer</button>
    <button type="button" class="secondaire" id="em-annuler">Annuler</button>
    <button type="button" class="danger" id="em-supprimer" style="margin-left:auto" hidden>Supprimer ce modèle</button>
  </div>
</dialog>

<!-- Serveur pro, lot 5b : « Régler Défi tables » (planches 2 et 3 de l'étape 4,
     maquettes « Régler SPLAT! » et « Régler Coffres » du 30/10/2026).
     Propriétaire seulement. Le contenu est construit par dessinerRegler
     (createElement et textContent : un prénom n'est jamais du HTML) ; rien
     n'est envoyé avant « Enregistrer ». Elle remplace « Ce que voit Léa » et
     les cases de Réglages › Activités. -->
<dialog id="regler" class="fenetre regler" aria-labelledby="regler-titre">
  <div class="fenetre-tete">
    <div class="naviguer"><button type="button" class="secondaire" id="regler-croix" aria-label="Fermer sans enregistrer" title="Fermer sans enregistrer">✕</button></div>
    <h2 id="regler-titre"></h2>
    <p id="regler-sous"></p>
  </div>
  <div class="fenetre-corps" id="regler-corps"></div>
  <div class="fenetre-pied">
    <p class="message" id="regler-message" role="status" hidden></p>
    <button type="button" class="secondaire" id="regler-annuler">Annuler</button>
    <button type="button" id="regler-enregistrer">Enregistrer</button>
  </div>
</dialog>

<!-- Serveur pro, lot 5c (choix de Gwenaël, maquette 8 du 25/10/2026) : UNE
     fenêtre pour voir un élève, la même dans les quatre applis. On touche sa
     ligne du tableau ; ‹ › passent au précédent, au suivant, dans l'ordre du
     tableau à l'écran (tri et recherche compris). Lecture seule : tout est lu
     dans le tableau déjà chargé, par le moteur de l'appli, et posé par
     createElement et textContent. Elle remplace « Parcours » (Défi tables,
     qui garde « Voir son parcours » dans un nouvel onglet), « Détail ▾ »
     (SPLAT!, Coffres) et la fenêtre « Le parcours de… » d'Anzan.
     Serveur pro, lot 5f (retours de Gwenaël des 25, 26 et 28/10/2026) :
     dans Défi tables, la fenêtre répétait la ligne ; elle montre maintenant
     son écran Mon parcours lui-même (mathsgo.re, dans un cadre, par le
     billet de lecture d'avant), en grand, au téléphone comme à l'ordinateur.
     ‹ › passent au suivant sans ouvrir d'onglet, ✕ ferme. « Revenir à… » est
     retourné dans le « ⋯ » de la ligne. -->
<!-- Lot S4b « des chiffres aux élèves » (08/11/2026) : la liste des prénoms
     d'un « 5 élèves » (calculs qui coincent, À reprendre en classe) ou d'un
     « Et 12 autres » (À aider, À féliciter, avec leurs raisons), posée
     PAR-DESSUS la page sous ce qu'on a touché. Un prénom ouvre la fiche ; la
     fiche fermée, la liste est toujours là. Remplie par textContent. -->
<div class="pop-eleves" id="pop-eleves" hidden></div>
<dialog id="fenetre-eleve" class="fenetre fenetre-eleve" aria-labelledby="fe-titre">
  <div class="fenetre-tete">
    <div class="naviguer">
      <button type="button" class="secondaire" id="fe-precedent" aria-label="Élève précédent" title="Élève précédent">‹</button>
      <button type="button" class="secondaire" id="fe-suivant" aria-label="Élève suivant" title="Élève suivant">›</button>
      <button type="button" class="secondaire" id="fe-croix" aria-label="Fermer" title="Fermer">✕</button>
    </div>
    <h2 id="fe-titre"></h2>
    <p id="fe-sous"></p>
    <!-- Lot S2 : la fiche de l'élève, la même depuis n'importe quel onglet —
         « Vue d'ensemble », puis un onglet par appli (planche 2). -->
    <button type="button" class="lien-onglet" id="fe-parcours" title="Son écran Mon parcours dans un nouvel onglet — pour imprimer sa fiche, par exemple" hidden>Ouvrir dans un onglet</button>
    <div class="onglets fe-onglets" id="fe-onglets" role="tablist" aria-label="La fiche"></div>
  </div>
  <div class="fenetre-corps" id="fe-corps">
    <!-- Correctif des lots 5 (point 5) : un parcours refusé se lit ici, pas
         derrière la fenêtre ; lot 5f : au-dessus du cadre du parcours. -->
    <p class="message" id="fe-message" hidden></p>
    <div id="fe-contenu"></div>
    <!-- Anzan : ses dernières séances (l'écran « Mon historique » de l'élève). -->
    <div id="fe-anzan" hidden>
      <p class="pa-compte" id="pa-compte"></p>
      <p class="pa-grade" id="pa-grade" hidden></p>
      <!-- Lot S4c : ses séances par mode — Toutes, Flash, Colonne, Grades. -->
      <div class="dc-paliers-choix pa-filtres" id="pa-filtres" role="group" aria-label="Ses séances" hidden></div>
      <ol class="pa-liste" id="pa-liste" aria-label="Ses dernières séances"></ol>
      <p class="pa-note" id="pa-note"></p>
      <button type="button" class="secondaire pa-plus" id="pa-plus" hidden>Voir les séances précédentes</button>
    </div>
  </div>
  <div class="fenetre-pied">
    <button type="button" class="secondaire" id="fe-fermer">Fermer</button>
    <button type="button" id="pa-imprimer" hidden>Imprimer ces séances</button>
    <button type="button" id="dc-imprimer" hidden>Imprimer sa fiche</button>
  </div>
</dialog>

<!-- Lot E1 : « Ouvrir pour la classe » — la durée, et c'est tout. -->
<dialog id="eval-ouvrir">
  <h2 id="eo-titre" style="margin:0 0 6px"></h2>
  <p class="sous" id="eo-texte" style="margin:0 0 6px"></p>
  <div class="cases" id="eo-durees" role="group" aria-label="Durée d’ouverture"></div>
  <div class="actions">
    <button type="button" id="eo-ouvrir">Ouvrir</button>
    <button type="button" class="secondaire" id="eo-annuler">Annuler</button>
  </div>
</dialog>

<!-- Le moteur de « Mon parcours » du site, servi d'ICI (copie octet pour octet de
     outils/calcul_mental/defi_tables_mon_parcours.js, gardée identique par un test du
     dépôt) : un script chargé d'un autre domaine s'exécuterait avec les droits de la
     session du professeur, la politique de contenu ne l'autorise plus. -->
<script type="application/json" id="cours-catalogue" nonce="<?= htmlspecialchars($nonce, ENT_QUOTES) ?>"><?= $coursCatalogue ?: '[]' ?></script>
<script src="defi_tables_core.js?v=<?= htmlspecialchars($versionCore, ENT_QUOTES) ?>"></script>
<script src="defi_tables_mon_parcours.js?v=<?= htmlspecialchars($versionMoteur, ENT_QUOTES) ?>"></script>
<script nonce="<?= htmlspecialchars($nonce, ENT_QUOTES) ?>">
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const PARCOURS = window.MATHSGO_DEFI_TABLES_MON_PARCOURS || null;
  // Lot E1 : le noyau de Défi tables, pour le tirage et la correction des évaluations.
  const CORE = window.MATHSGO_DEFI_TABLES_CORE || null;
  const CLE_JETON = "mathsgo-suivi-jeton";
  // Un mot à dire après le rechargement de la page : la déconnexion recharge,
  // et un message écrit avant serait emporté. Il vit le temps d'un onglet.
  const CLE_AVIS = "mathsgo-suivi-avis";
  // L'instant du dernier geste, rangé à côté du jeton (lot serveur B,
  // constat 7). Il survit au rechargement de la page comme le jeton, et pour
  // la même raison : sans lui, le verrou d'inactivité repartait de zéro à
  // chaque F5 et ne fermait donc jamais rien sur un poste partagé.
  const CLE_GESTE = "mathsgo-suivi-prof-dernier-geste";
  const AVIS = {
    inactivite: "Tu as été déconnecté après 30 minutes sans rien faire sur cette page. Reconnecte-toi.",
    "serveur-muet": "Déconnexion faite sur cet appareil, mais le serveur n’a pas répondu. Si tu es sur un poste partagé, change ton mot de passe."
  };
  // Poste partagé : au bout de ce temps sans un geste, la page se déconnecte
  // seule. Le serveur, lui, ferme la session au bout de DUREE_SESSION_HEURES.
  const INACTIVITE_MS = 30 * 60 * 1000;
  let jeton = "";
  let classes = [];
  let classe = null;
  let eleves = [];
  let tri = {colonne: "prenom", sens: 1};
  let venaitDeSeConnecter = false;
  let estAdmin = false;
  // Lot 5e : la séance en direct est réservée à l'administrateur pour
  // l'instant — c'est le serveur qui le dit (« moi », lib/direct.php) et qui
  // refuse ; la page ne fait que cacher le bouton.
  let directPermis = false;
  let mdpTemporaire = false;
  let identifiant = "";
  let droitClasse = "proprietaire";
  let annuaire = [];
  // Lot E1 « les évaluations en classe » : l'état de la carte « Évaluations ».
  let modeles = null;        // les modèles du professeur connecté, lus une fois
  let evaluation = null;     // l'état de l'évaluation de la classe ouverte, ou null
  let evalEclair = false;    // une question éclair occupe la classe
  let evalMinuteur = 0;
  let evalContenu = null;    // {cle, contenu, copies} : l'évaluation fermée, corrigée (une lecture par fermeture)
  let evalModele = null;     // le modèle dans la boîte : {id, nom, exclus: Set, imposes: Set}
  let evalDuree = 3600;
  let evalAOuvrir = null;
  // Les classes de l'année écoulée que le serveur propose de supprimer.
  let echues = [];

  // Lot « splat-suivi-4 » (08/10/2026) — « Ma classe » montre une activité à
  // la fois. Les activités que la page sait montrer, dans l'ordre du catalogue
  // (lib/applis.php) ; un test vérifie que chacune y est disponible et que
  // l'API la propose. `unite` : ce que compte « Revenir à… » (le compteur de
  // l'activité au catalogue).
  const APPLIS = [
    {cle: "defi-tables", nom: "Défi tables", unite: ["calcul", "calculs"]},
    // Coffres magiques (21/10/2026) : le serveur ne sait compter que des
    // entrées — ici les niveaux commencés (1 à 3).
    {cle: "coffres", nom: "Coffres magiques", unite: ["niveau commencé", "niveaux commencés"]},
    // Anzan (lot « Qui voit quoi », lot 4b, 24/10/2026) : après Coffres,
    // comme au catalogue. Le serveur compte les séances (son compteur).
    {cle: "flash-anzan", nom: "Anzan", unite: ["séance", "séances"]},
    // Défi calcul (lot 2b, 31/10/2026) : après Anzan, comme au catalogue. Le
    // serveur compte les séances finies (son compteur).
    {cle: "defi-calcul", nom: "Défi calcul", unite: ["séance", "séances"]},
    // Défi conversions (lot 5, 06/12/2026) : après Défi calcul, comme au
    // catalogue. Le serveur compte les séances (son compteur).
    {cle: "defi-conversions", nom: "Défi conversions", unite: ["séance", "séances"]},
    {cle: "splat", nom: "SPLAT!", unite: ["étape", "étapes"]},
    // L'appli Cours (lot « cours-appli », 08/11/2026) : un onglet comme les
    // autres, mais SANS SUIVI — aucune progression, rien dans « La classe »,
    // le bilan ou la fiche d'un élève (sansSuivi). Son onglet montre ce que
    // voient les élèves ; « Régler les cours » ouvre chapitres et fiches.
    {cle: "cours", nom: "Cours", unite: ["fiche", "fiches"], sansSuivi: true},
    // Solèy (étape 3, 18/12/2026) : en dernier, comme au catalogue. Le
    // serveur compte les niveaux joués (son compteur « n »). `sansSemaine` :
    // son moteur n’a pas de resumeSuivi, il n’entre pas encore dans les
    // colonnes de « La classe » ; son onglet et la fiche de l’élève, si.
    // (Apostrophes courbes ici : les tests lisent ce tableau en sautant les
    // textes entre apostrophes droites.)
    {cle: "soley", nom: "Solèy", unite: ["niveau joué", "niveaux joués"], sansSemaine: true}
  ];
  // Le dernier choix, retenu le temps de l'onglet.
  const CLE_APPLI = "mathsgo-suivi-prof-appli";
  // Le moteur de SPLAT!, servi d'ici (copie du dépôt, lot 3), chargé à la
  // première ouverture de l'onglet SPLAT! : 60 ko qu'une classe sans SPLAT!
  // n'a pas à télécharger. Sa version dans l'adresse suit son contenu.
  const MOTEUR_SPLAT = "splat-parcours.js?v=<?= htmlspecialchars($versionSplat, ENT_QUOTES) ?>";
  // Le moteur de Coffres magiques, de même (lot « Coffres magiques sur le
  // suivi », 21/10/2026) : chargé à la première ouverture de son onglet.
  const MOTEUR_COFFRES = "coffres-parcours.js?v=<?= htmlspecialchars($versionCoffres, ENT_QUOTES) ?>";
  // Le moteur de Solèy, de même (étape 3) : chargé à la première ouverture
  // de son onglet.
  const MOTEUR_SOLEY = "soley-parcours.js?v=<?= htmlspecialchars($versionSoley, ENT_QUOTES) ?>";
  // Le moteur d'Anzan, de même (lot 4b) : chargé à la première ouverture de
  // son onglet.
  const MOTEUR_ANZAN = "flash_anzan_parcours.js?v=<?= htmlspecialchars($versionAnzan, ENT_QUOTES) ?>";
  // Les deux moteurs de Défi calcul (lot 2b) : le noyau d'abord (la carte,
  // les noms, les erreurs connues), puis la progression ; chargés à la
  // première ouverture de l'onglet Défi calcul.
  const MOTEUR_CALCUL_CORE = "defi_calcul_core.js?v=<?= htmlspecialchars($versionCalculCore, ENT_QUOTES) ?>";
  const MOTEUR_CALCUL = "defi_calcul_mon_parcours.js?v=<?= htmlspecialchars($versionCalcul, ENT_QUOTES) ?>";
  const MOTEUR_CALCUL_EVALUATION = "defi_calcul_evaluation.js?v=<?= htmlspecialchars($versionCalculEvaluation, ENT_QUOTES) ?>";
  // Les deux fichiers de Défi conversions (lot 5) : la carte d'abord, puis
  // la progression ; chargés à la première ouverture de son onglet.
  const MOTEUR_CONVERSIONS_CARTE = "conversions_carte.js?v=<?= htmlspecialchars($versionConversionsCarte, ENT_QUOTES) ?>";
  const MOTEUR_CONVERSIONS = "defi_conversions_parcours.js?v=<?= htmlspecialchars($versionConversions, ENT_QUOTES) ?>";
  // Les tris de chaque activité : ceux de Défi tables sont lus dans la page.
  // Les colonnes qui trient, par appli : celles dont le titre est un bouton
  // (serveur pro, lot 5c : plus de menu « Trier par »). Coffres : « Trésors »
  // (le total, colonne du téléphone) et chaque niveau ; Anzan : les jours.
  const TRIS = {
    "defi-tables": ["prenom", "acquises", "encours", "semaine", "retard", "date"],
    "coffres": ["prenom", "tresors", "niveau1", "niveau2", "niveau3", "date",
      // Lot S4c : « Cette semaine ».
      "s-tresors", "s-parfaits", "s-aides", "s-solutions", "s-jours"],
    "flash-anzan": ["prenom", "flash", "colonne", "jours", "date"],
    // Défi calcul (lot 2b) : les compétences sues, ce qui est à revoir, les
    // séances des 4 dernières semaines, le dernier jour.
    // Lot 4 : la ceinture (la ceinture portée, puis ses barrettes).
    // Lot K2 : « Étoiles » (les étoiles gagnées), « À surveiller ».
    "defi-calcul": ["prenom", "ceinture", "etoiles", "surveiller", "seances", "date"],
    // Défi conversions (lot 5) : la ceinture en cours, les étoiles tenues,
    // ce qui revient aujourd’hui, le dernier jour.
    "defi-conversions": ["prenom", "c-ceinture", "c-etoiles", "c-revoir", "date"],
    "splat": ["prenom", "etapes", "date"],
    "cours": ["prenom"],
    // Solèy (étape 3) : les niveaux réussis, les soleils, le dernier jour.
    "soley": ["prenom", "soley-reussis", "soley-soleils", "date"]
  };
  let SPLAT = window.MathsGoSplatParcours || null;
  let chargementSplat = null;
  let COFFRES = window.MathsGoCoffresParcours || null;
  let chargementCoffres = null;
  let SOLEY = window.MathsGoSoleyParcours || null;
  let chargementSoley = null;
  let ANZAN = window.MathsGoFlashAnzanParcours || null;
  let chargementAnzan = null;
  // Défi calcul (lot 2b) : le noyau et le moteur de progression, et la carte
  // que rend le noyau (les modules, leurs paliers, l'ordre du parcours).
  let CALCUL_CORE = window.MATHSGO_DEFI_CALCUL_CORE || null;
  let CALCUL = window.MATHSGO_DEFI_CALCUL_MON_PARCOURS || null;
  let chargementCalcul = null;
  // (Évaluation personnalisée, lot 1 : la règle, ou null si elle manque.)
  let CALCUL_EVAL = window.MATHSGO_DEFI_CALCUL_EVALUATION || null;
  // Défi conversions (lot 5) : la carte et le moteur de la progression.
  let CONV_CARTE = window.MATHSGO_CONVERSIONS_CARTE || null;
  let CONV = window.MATHSGO_DEFI_CONVERSIONS_PARCOURS || null;
  let chargementConv = null;
  // Lot 4b : l'élève dont « Le parcours de… » (Anzan) est ouvert, et combien
  // de séances on y montre (10, puis 10 de plus à chaque « Voir les séances
  // précédentes », comme l'écran « Mon historique » de l'élève).
  let parcoursAnzanEleve = null;
  let parcoursAnzanAffiches = 10;
  // Lot S4c : le mode montré dans la fiche Anzan (null : toutes).
  let parcoursAnzanFiltre = null;
  let appliAffichee = "defi-tables";
  // La vue sous les onglets : "appli" (le tableau de l'activité), "eleves"
  // (lot « Ma classe : élèves », 18/10/2026 : propriétaire et collègues en
  // écriture) ou "reglages" (lot « Ma classe : réglages », 17/10/2026 :
  // propriétaire seulement).
  let vue = "appli";
  // Serveur pro, lot 5b : chaque envoi de « Régler … » a un délai, passé
  // lequel la fenêtre dit que le serveur n'a pas répondu (lot 3c).
  const DELAI_ACCES_MS = 15000;
  // Les élèves déjà lus de la classe ouverte, par activité (un appel
  // « tableau » par activité, refait seulement quand la classe change).
  let tableaux = {};
  // Les élèves dont le Détail SPLAT! est déplié.
  // Serveur pro, lot 5c : le prénom cherché au-dessus du tableau ; l'élève
  // montré dans la fenêtre ; l'ordre des élèves du tableau à l'écran (tri et
  // recherche compris), que ‹ › suivent.
  let recherche = "";
  let fenetreEleveId = null;
  // Lot 5f : le numéro de la dernière demande de parcours (Défi tables) —
  // une réponse arrivée après un ‹ ›, un ✕ ou un autre élève est oubliée.
  let demandeParcours = 0;
  let idsAffiches = [];
  let demandeAppli = 0;
  // Correctif des lots 5 (relecture Codex du 25/10/2026, point 1) : le numéro
  // de la session de la page. « Se déconnecter » (oublierEtat) l'avance : une
  // réponse demandée avant (la liste des classes, celle des professeurs, « moi »)
  // n'est plus posée dans la page — même si elle arrive après, réseau lent.
  let generation = 0;
  let demandeProfs = 0;
  // Audit Codex du serveur, relecture du lot (18/12/2026) : la liste des
  // partages demandée pour une classe ne se pose pas dans une autre.
  let demandePartages = 0;
  let partagesAffiches = [];
  // La classe dont la liste des partages a bien été lue (deuxième relecture
  // Codex) : « Partager avec un collègue » attend cette liste.
  let partagesLusPour = 0;
  // Deuxième relecture Codex du lot sécurité (18/12/2026) : des codes changés
  // sur le serveur que la page n'a pas encore relus. Tant qu'une ouverture de
  // la classe DEMANDÉE APRÈS le changement n'a pas réussi, on n'imprime pas
  // ses bandelettes : elles sortiraient avec les anciens codes. Une entrée par
  // classe (numéro de classe → dernière ouverture demandée AVANT), posée dès
  // l'envoi de la demande (troisième relecture Codex : pas seulement à la
  // réponse), et une classe n'efface pas celle d'une autre.
  const codesARelire = new Map();
  let profsAffiches = [];
  // L'année scolaire en cours, dite par classes.liste (« annee_courante ») :
  // c'est elle, avec l'année de chaque classe, qui dit « de cette année »
  // (point 9) — pas la liste « echues », qui ne compte que les vieilles
  // classes mûres pour le ménage.
  let anneeCourante = "";
  // Arrivé par « #classe=… » avec un mot de passe temporaire : la classe du
  // lien, gardée le temps du changement obligatoire (point 10).
  let classeApresMotDePasse = 0;

  try { jeton = sessionStorage.getItem(CLE_JETON) || ""; } catch (_) {}

  // ------------------------------------------------------- verrou d'inactivité
  //
  // Sur un poste de salle des profs, l'onglet reste ouvert entre deux cours :
  // F5, retour arrière, onglet minimisé rouvert trois heures plus tard, on
  // retombait sur « Mes classes » sans rien taper. On mesure le TEMPS ÉCOULÉ
  // (l'horloge), pas un minuteur : une machine mise en veille n'avance pas ses
  // setTimeout, mais l'heure, elle, avance quand même.
  //
  // Lot serveur B (06/09/2026), constat 7 de l'audit du 05/09 : le verrou
  // NE SURVIVAIT PAS AU F5. `demarrer(Date.now())` était rejoué à chaque
  // démarrage de la page, donc un rechargement — ou un onglet rouvert le
  // lendemain matin — remettait le compteur à zéro et rendait « Mes classes »
  // à qui appuyait sur F5, pendant les quatre heures de la session serveur.
  // L'instant du dernier geste est donc rangé où le jeton l'est déjà : dans le
  // sessionStorage de l'onglet. `reprendre()` le relit au lieu de repartir de
  // l'horloge, et la page se déconnecte AVANT de montrer quoi que ce soit.
  //
  // `lire` et `ecrire` sont passés de l'extérieur : le test du dépôt joue la
  // fonction avec un rangement de poche, sans navigateur.
  function creerVeille(delaiMs, lire, ecrire) {
    let dernier = 0;
    const ranger = valeur => { if (ecrire) ecrire(valeur); };
    return {
      geste(maintenant) { if (dernier > 0) { dernier = maintenant; ranger(maintenant); } },
      demarrer(maintenant) { dernier = maintenant; ranger(maintenant); },
      // Au démarrage de la page : l'absence se mesure depuis le dernier geste
      // RANGÉ, pas depuis maintenant. Sans valeur rangée (premier passage,
      // onglet neuf), on repart de maintenant.
      reprendre(maintenant) {
        const range = lire ? lire() : 0;
        dernier = range > 0 ? range : maintenant;
        if (!(range > 0)) ranger(dernier);
        return dernier;
      },
      arreter() { dernier = 0; ranger(0); },
      active() { return dernier > 0; },
      doitFermer(maintenant) { return dernier > 0 && (maintenant - dernier) >= delaiMs; }
    };
  }
  const veille = creerVeille(
    INACTIVITE_MS,
    () => { try { return Number(sessionStorage.getItem(CLE_GESTE)) || 0; } catch (_) { return 0; } },
    valeur => {
      try {
        if (valeur > 0) sessionStorage.setItem(CLE_GESTE, String(valeur));
        else sessionStorage.removeItem(CLE_GESTE);
      } catch (_) {}
    }
  );

  // ------------------------------------------------------ redessins et saisies
  //
  // `nommer()` est asynchrone. Cliquer sur un en-tête de tri fait d'abord
  // perdre le focus au champ (donc partir la saisie), puis redessinait le
  // tableau à partir d'un prénom pas encore mis à jour : la correction
  // disparaissait de l'écran alors qu'elle était en base, et la collègue la
  // retapait dans la ligne d'un AUTRE élève. Ici, un redessin demandé pendant
  // qu'une saisie est en vol attend la dernière réponse.
  function creerFileRedessin(dessiner) {
    let enVol = 0;
    let enAttente = false;
    return {
      debut() { enVol += 1; },
      fin() {
        enVol = Math.max(0, enVol - 1);
        if (enVol === 0 && enAttente) { enAttente = false; dessiner(); }
      },
      demander() {
        if (enVol > 0) { enAttente = true; return false; }
        dessiner();
        return true;
      },
      combien() { return enVol; },
      enAttente() { return enAttente; }
    };
  }
  const redessin = creerFileRedessin(() => dessinerTableau());

  // options.signal (lot 3c) : un AbortSignal pour borner l'attente — seul
  // eleves.acces s'en sert ; sans lui, rien ne change pour les autres appels.
  async function api(action, corps = {}, options = {}) {
    // Le jeton voyage DANS LE CORPS, et pas seulement dans l'en-tête
    // Authorization : beaucoup d'hébergements Apache (dont OVH) ne transmettent
    // pas cet en-tête à PHP, et le serveur répondrait « session expirée » à
    // chaque action. L'en-tête reste envoyé pour les serveurs qui le passent.
    const charge = Object.assign({action}, corps);
    if (jeton) charge.jeton = jeton;
    const reponse = await fetch("../api/prof.php", {
      method: "POST",
      headers: jeton ? {"Content-Type": "application/json", "Authorization": "Bearer " + jeton}
                     : {"Content-Type": "application/json"},
      body: JSON.stringify(charge),
      cache: "no-store",
      signal: options.signal
    });
    const donnees = await reponse.json().catch(() => null);
    if (!reponse.ok || !donnees || !donnees.ok) {
      const erreur = new Error((donnees && donnees.erreur) || "Le serveur ne répond pas.");
      erreur.statut = reponse.status;
      // Ce que le serveur a joint au refus (lot 3c : un 409 porte l'état vrai).
      erreur.donnees = donnees;
      throw erreur;
    }
    return donnees;
  }

  function messager(id, texte, type) {
    const bloc = $(id);
    bloc.textContent = texte || "";
    bloc.className = "message " + (type || "");
    bloc.hidden = !texte;
  }

  // Le nom de l'écran, dans l'en-tête (serveur pro, lot 5a) : avant, il
  // disait « Ma classe » sur toutes les pages, connexion comprise.
  // Lot 5d : plus d'écran « Mes classes » ; à sa place, celui d'un professeur
  // qui n'a encore aucune classe.
  const TITRES_ECRANS = {"ecran-connexion": "Suivi des élèves", "ecran-premiere-classe": "Ma classe",
    "ecran-classe": "Ma classe", "ecran-compte": "Mon compte"};

  function montrer(ecran) {
    ["ecran-connexion", "ecran-premiere-classe", "ecran-classe", "ecran-compte"].forEach(id => { $(id).hidden = id !== ecran; });
    $("titre-page").textContent = TITRES_ECRANS[ecran] || "Suivi des élèves";
    fermerMenuClasses();
    fermerMenuApplis();
    // Lot E1 : hors de la classe, plus de lecture en boucle de l'évaluation.
    if (ecran !== "ecran-classe") arreterVeilleEvaluation();
    const connecte = ecran !== "ecran-connexion";
    $("deconnexion").hidden = !connecte;
    $("qui").hidden = !connecte;
    // Avec un mot de passe temporaire, « Mon compte » est le seul écran : pas de
    // bouton pour y aller ni pour en sortir.
    $("mon-compte").hidden = !connecte || mdpTemporaire || ecran === "ecran-compte";
    $("retour-compte").hidden = mdpTemporaire;
  }

  // ------------------------------------------------------------ se déconnecter
  //
  // Tout ce que la page peut contenir d'un élève ou d'un collègue. Après
  // « Se déconnecter », l'écran montrait bien le formulaire de connexion —
  // mais les 28 prénoms et les 28 codes étaient toujours dans le document :
  // Ctrl+U, Ctrl+S, l'inspecteur ou une extension les lisaient encore.
  const ZONES_TEXTE = [
    // Lot V3 « les calculs ratés » : la carte de la classe (des prénoms).
    "dc-rates-corps",
    // Lot B2, correctif (Codex, point 5) : la carte du jour de Mon espace
    // (ses listes, son aperçu, son texte automatique).
    "jour-1", "jour-2", "jour-3", "jour-apercu", "jour-auto-texte",
    "corps", "corps-eleves", "fiche-corps", "fiche-titre", "bandelettes-liste",
    "bandelettes-titre", "liste-profs", "liste-partages", "fragiles-liste",
    "fragiles-sous", "titre-classe", "resume-classe", "objectif-compte", "objectif-lignes",
    "qui", "compte-qui", "boite-texte", "menu-classes-liste", "titre-classe-colle", "nom-appli", "menu-applis-liste",
    "boite-champs", "secret-texte", "secret-valeur", "echues-texte", "supprimer-echues",
    // Lot E1 : la carte « Évaluations » et ses deux boîtes.
    "evaluations-zone", "em-titre", "em-tables", "em-types", "em-grille", "eo-titre", "eo-texte", "eo-durees",
    // Défi calcul (lot 2b) : la carte « À reprendre en classe » et les deux feuilles.
    "dc-reprendre-corps", "dc-semaines-corps", "dc-eval-corps", "fd-titre", "fd-sous", "fd-corps", "gd-titre", "gd-sous", "gd-corps",
    // Serveur pro, lot 5b : la fenêtre « Régler … », la ligne « qui voit »
    // et la carte d’un onglet fermé (des prénoms, le nom de la classe).
    // (correctif, relecture Codex point 7 : le bouton « Ouvrir à toute la 405 »
    // et le mot « Régler SPLAT! » aussi — le nom de la classe restait dedans.)
    "regler-titre", "regler-sous", "regler-corps", "qui-voit-etat", "af-titre", "af-texte", "af-toute", "regler-appli-mot",
    // Lot 4b : Anzan — « En plus pour », ses séances et sa feuille.
    "pa-compte", "pa-liste", "pa-note", "fa-titre", "fa-compte", "fa-corps", "fa-note",
    // Lot 5c : la fenêtre de l’élève (un prénom).
    "fe-titre", "fe-sous", "fe-contenu",
    // Correctif des lots 5 : les records (des prénoms et des temps) — la
    // carte était cachée à la déconnexion, ses deux listes restaient.
    "records-semaine", "records-toujours",
    // Défi conversions, lot A (12/12/2026) : « Qui bloque », « À reprendre
    // en classe » et la grille (des prénoms).
    "cv-bloque-liste", "cv-bloque-pied", "cv-reprendre-corps", "cv-ceintures", "cv-grille", "cv-legende",
    // Lot S2 : « La classe » (cartes et tableau), la fiche (ses onglets), et
    // les deux cartes de Défi calcul (des prénoms).
    "lc-aider-liste", "lc-aider-plus", "lc-feliciter-liste", "lc-feliciter-plus", "lc-entete", "lc-corps",
    "fe-onglets", "dc-grille", "dc-grille-legende", "dc-ouest-paliers",
    // Lot S4c : la carte « Par monde » de SPLAT!.
    "splat-mondes-liste", "splat-mondes-vues",
    // Lot S4b : la liste des prénoms (sous « 5 élèves »).
    "pop-eleves"];
  const ZONES_MESSAGE = ["erreur-connexion", "message-classes", "message-premiere-classe", "message-classe", "message-appli",
    "message-profs", "message-partage", "message-compte", "bandeau-droit", "bandeau-annee",
    "message-records", "message-evaluations", "em-message", "message-nom", "message-supprimer",
    "regler-message", "fe-message", "lc-message", "message-jour", "message-dc-eval"];
  // Correctif des lots 5 (point 12) : le nom de la classe, dans ses Réglages.
  const CHAMPS_A_VIDER = ["identifiant", "motdepasse",
    "mdp-ancien", "mdp-nouveau", "mdp-confirme", "em-nom", "chercher-eleve", "nom-classe"];
  const BLOCS_A_CACHER = ["fiche", "bandelettes", "objectif", "fragiles", "bloc-profs",
    "bandeau-echues", "bloc-records", "bloc-evaluations", "vue-reglages", "onglet-reglages",
    "vue-eleves", "onglet-eleves", "menu-classes",
    // Lot S2 : la vue « La classe », les deux cartes de Défi calcul.
    "vue-classe", "dc-ouest", "dc-semaines", "pop-eleves",
    // Lot S4c : la carte « Par monde » de SPLAT!.
    "splat-mondes",
    // Lot V3 : « Les calculs ratés » de Défi calcul.
    "dc-rates",
    // Évaluation personnalisée, lot 1 : son aperçu (des prénoms).
    "dc-eval",
    // Défi conversions, lot A : ses deux cartes du haut et sa grille.
    "cv-haut", "cv-grille-carte",
    // Serveur pro, lot 5b : la ligne « qui voit » et la carte d’un onglet grisé.
    "qui-voit", "appli-fermee"];

  function viderZones() {
    // Correctif B3 (Codex, point 13) : la carte « Aujourd'hui » aussi.
    viderCarteJour();
    ZONES_TEXTE.forEach(id => { const noeud = $(id); if (noeud) noeud.textContent = ""; });
    ZONES_MESSAGE.forEach(id => { const noeud = $(id); if (noeud) { noeud.textContent = ""; noeud.hidden = true; } });
    CHAMPS_A_VIDER.forEach(id => { const noeud = $(id); if (noeud) noeud.value = ""; });
    BLOCS_A_CACHER.forEach(id => { const noeud = $(id); if (noeud) noeud.hidden = true; });
    ["boite", "secret", "eval-modele", "eval-ouvrir", "regler", "fenetre-eleve"].forEach(id => {
      const boite = $(id);
      if (boite && boite.open) { try { boite.close(); } catch (_) {} }
    });
    // Lot 4b-bis : plus aucune feuille prête à sortir à l'imprimante.
    quitterImpressions();
    // Lot E1 : le plein écran de la répartition, s'il est ouvert — et celui
    // des records (correctif des lots 5).
    ["evaluation-plein", "records-plein"].forEach(id => {
      const plein = $(id);
      if (plein && plein.parentNode) plein.parentNode.removeChild(plein);
    });
  }

  // Correctif des lots 5 (relecture Codex du 25/10/2026, point 2) : ce que la
  // page garde d'UNE classe — ses prénoms, ses codes, ses tableaux, son nom,
  // ses fenêtres et ses feuilles prêtes à imprimer. Vidé dès que la classe
  // n'est plus là (supprimée, partage retiré), pas seulement à la
  // déconnexion : avant, après la dernière classe supprimée, « Crée ta
  // première classe » s'affichait mais les prénoms et les codes restaient
  // dans le document. Ce qui n'est pas à la classe reste : Professeurs, son
  // identifiant, le bandeau des classes de l'an dernier, la petite fenêtre.
  const ZONES_HORS_CLASSE = ["liste-profs", "qui", "compte-qui", "boite-texte", "boite-champs", "secret-texte",
    "secret-valeur", "echues-texte", "supprimer-echues"];
  const ZONES_DE_LA_CLASSE = ZONES_TEXTE.filter(id => !ZONES_HORS_CLASSE.includes(id));
  const MESSAGES_DE_LA_CLASSE = ["message-classe", "message-appli", "message-partage", "bandeau-droit",
    "message-records", "message-evaluations", "em-message", "message-nom", "message-supprimer",
    "regler-message", "fe-message", "lc-message", "message-jour"];

  function viderLaClasse() {
    // Lot B2 : le brouillon de la carte « Aujourd'hui, dans Mon espace » —
    // correctif B3 (Codex, point 13) : avec ses ronds et ses listes.
    viderCarteJour();
    ["eval-modele", "eval-ouvrir", "regler", "fenetre-eleve"].forEach(id => {
      const boite = $(id);
      if (boite && boite.open) { try { boite.close(); } catch (_) {} }
    });
    ZONES_DE_LA_CLASSE.forEach(id => { const noeud = $(id); if (noeud) noeud.textContent = ""; });
    MESSAGES_DE_LA_CLASSE.forEach(id => { const noeud = $(id); if (noeud) { noeud.textContent = ""; noeud.hidden = true; } });
    ["nom-classe", "chercher-eleve", "em-nom"].forEach(id => { const noeud = $(id); if (noeud) noeud.value = ""; });
    quitterImpressions();
    ["evaluation-plein", "records-plein"].forEach(id => {
      const plein = $(id);
      if (plein && plein.parentNode) plein.parentNode.removeChild(plein);
    });
  }

  function oublierEtat() {
    oublierEvalCalcul();
    modeles = null;
    evaluation = null;
    evalContenu = null;
    arreterVeilleEvaluation();
    jeton = "";
    classes = [];
    classe = null;
    eleves = [];
    estAdmin = false;
    directPermis = false;
    mdpTemporaire = false;
    identifiant = "";
    droitClasse = "proprietaire";
    annuaire = [];
    echues = [];
    tri = {colonne: "prenom", sens: 1};
    appliAffichee = "defi-tables";
    vue = "appli";
    tableaux = {};
    recherche = "";
    fenetreEleveId = null;
    idsAffiches = [];
    lectureClasse = null;
    semaineClasse = 0;
    ongletFiche = "ensemble";
    reglage = null;
    reglageEnCours = false;
    jourBrouillon = null;
    parcoursAnzanEleve = null;
    anneeCourante = "";
    classeApresMotDePasse = 0;
    ligueRecords = null;
    // Lot 4b-bis (relecture Codex) : une classe ou un onglet encore en route
    // ne sera pas posé dans la page après la déconnexion.
    demandeAppli += 1;
    // Correctif des lots 5 (point 1) : ni une liste de classes, ni une liste de
    // professeurs, ni « moi » demandées avant.
    generation += 1;
    demandeProfs += 1;
    // Lot 5b : un « Enregistrer » encore en route ne touchera plus à rien
    // (il compare sa génération) ; reglageEnCours est remis à faux plus haut,
    // pour que « Régler … » s'ouvre tout de suite après une reconnexion.
    veille.arreter();
  }

  function poserAvis(cle) {
    try { sessionStorage.setItem(CLE_AVIS, cle); } catch (_) {}
  }

  function lireAvis() {
    let cle = "";
    try { cle = sessionStorage.getItem(CLE_AVIS) || ""; sessionStorage.removeItem(CLE_AVIS); } catch (_) {}
    return AVIS[cle] || "";
  }

  // Fermer la session côté serveur. Le jeton est passé en paramètre parce qu'à
  // ce moment-là la page l'a déjà oublié : on vide d'abord, on prévient le
  // serveur ensuite. Deux essais — un wifi de collège qui hoquette ne doit pas
  // laisser une session ouverte pour rien.
  async function fermerSession(jetonAFermer) {
    if (!jetonAFermer) return true;
    for (let essai = 0; essai < 2; essai += 1) {
      try {
        const reponse = await fetch("../api/prof.php", {
          method: "POST",
          headers: {"Content-Type": "application/json", "Authorization": "Bearer " + jetonAFermer},
          body: JSON.stringify({action: "deconnexion", jeton: jetonAFermer}),
          cache: "no-store"
        });
        // 401 : la session n'existe déjà plus, c'est le résultat voulu.
        if (reponse.ok || reponse.status === 401) return true;
      } catch (_) {}
    }
    return false;
  }

  // On vide l'état ET le document AVANT toute attente : si le réseau traîne ou
  // si le rechargement tarde, la page ne contient déjà plus rien.
  function deconnecter(options) {
    const opt = options || {};
    const jetonAFermer = jeton;
    oublierEtat();
    viderZones();
    try { sessionStorage.removeItem(CLE_JETON); sessionStorage.removeItem(CLE_APPLI); } catch (_) {}
    if (opt.avis) poserAvis(opt.avis);
    montrer("ecran-connexion");
    if (opt.message) messager("erreur-connexion", opt.message, "erreur");
    const fin = fermerSession(jetonAFermer);
    if (opt.recharger) {
      fin.then(serveurOk => {
        if (!serveurOk) poserAvis("serveur-muet");
        location.reload();
      });
    }
    return fin;
  }

  // Une erreur écrite dans un écran masqué est une erreur perdue : l'utilisateur
  // se retrouve devant un formulaire muet et croit que c'est son mot de passe.
  // Si la zone prévue n'est pas à l'écran, le message va là où il regarde.
  function zoneVisible(id) {
    const bloc = $(id);
    const ecran = bloc && bloc.closest("section");
    return Boolean(bloc) && (!ecran || !ecran.hidden);
  }

  // Correctif des lots 5 (relecture Codex, point 4) : le repli va dans l'écran
  // AFFICHÉ. Avant, toujours dans la connexion — cachée, elle aussi, quand
  // l'erreur arrivait sur Mon compte : la panne n'était lue par personne.
  const ZONE_DE_L_ECRAN = {"ecran-connexion": "erreur-connexion", "ecran-premiere-classe": "message-premiere-classe",
    "ecran-classe": "message-classes", "ecran-compte": "message-compte"};

  function zoneDeLEcranAffiche() {
    const ecran = Object.keys(ZONE_DE_L_ECRAN).find(id => $(id) && !$(id).hidden);
    return ecran ? ZONE_DE_L_ECRAN[ecran] : "erreur-connexion";
  }

  function surErreur(erreur, zone) {
    if (erreur.statut === 401) { deconnecter({message: "Session terminée, reconnecte-toi."}); return; }
    messager(zoneVisible(zone) ? zone : zoneDeLEcranAffiche(), erreur.message, "erreur");
  }

  // La raison d'une panne, dite au professeur : le message du serveur, ou —
  // le réseau coupé, sans réponse du tout — « Le serveur ne répond pas. »
  // (avant : « Failed to fetch », le texte anglais du navigateur).
  function raisonDe(erreur) {
    const texte = erreur && erreur.statut ? String(erreur.message || "") : "";
    return texte || "Le serveur ne répond pas.";
  }

  // ---------------------------------------------------------------- lecture d'une progression

  function lireProgression(brut) {
    const vide = {acquises: [], couronne: null,
                  semaine: 0, retard: null, parcours: null, lisible: Boolean(PARCOURS),
                  enCours: {type: "rien", texte: "—", ordre: 0, tables: [], pleines: 0, total: 10},
                  seances: 0, longue: null, semaines: null, ordreSemaines: -1e9};
    if (!PARCOURS || !brut) return vide;
    try {
      const parcours = PARCOURS.normaliserParcours(brut);
      const etat = PARCOURS.etatAffichage(parcours);
      // Lot 2b : « En cours », les séances de la semaine et la table qui
      // dure viennent du moteur (resumeProf), comme tout le reste.
      // (Un moteur d'avant le lot 2b, resté sur le serveur : la ligne se
      // lit quand même, sans ces trois colonnes.)
      const resume = PARCOURS.resumeProf ? PARCOURS.resumeProf(parcours) : {enCours: vide.enCours, seances: 0, longue: null};
      return {
        acquises: etat.acquises,
        // La couronne : pour l'info-bulle « Légende des tables » de « En cours ».
        couronne: etat.expert.couronne,
        // « N jours cette semaine », compté par le moteur (semaine du lundi,
        // heure de La Réunion) : le seul chiffre de temps de la page.
        semaine: etat.jours ? etat.jours.semaine : 0,
        // Lot mémoire (12/09/2026) : les calculs dus avant aujourd'hui et pas
        // encore refaits — l'élève n'a pas fait ses « calculs du jour ».
        retard: PARCOURS.calculsEnRetard ? PARCOURS.calculsEnRetard(parcours) : null,
        enCours: resume.enCours,
        seances: resume.seances,
        longue: resume.longue,
        // Lot 5g : les séances finies des 4 dernières semaines, et la clé de
        // leur tri (un moteur d'avant le lot 5g : rien, la case dit « — »).
        semaines: resume.semaines || null,
        ordreSemaines: Number.isFinite(resume.ordreSemaines) ? resume.ordreSemaines : -1e9,
        parcours,
        lisible: true
      };
    } catch (_) { return vide; }
  }

  // Lot « splat-suivi-4 » : la ligne SPLAT! d'un élève, lue par le moteur
  // (prof/splat-parcours.js) et par lui seul — la page ne touche jamais aux
  // étapes du parcours (un test y veille). Un élève sans parcours a ses six
  // mondes vides et « 0 / 37 » : resumeProf part d'un parcours vierge. Le total
  // est celui de la carte du moteur, jamais écrit ici.
  //
  // Lot « splat-suivi-5 » : quand la classe n'a pas tous ses mondes ouverts, les
  // comptes (étapes réussies, Bonus, séries en cours, carte de classe) ne portent
  // que sur les mondes ouverts — « 9 / 9 » quand les mondes 1 et 2 sont finis —
  // et les pastilles des mondes fermés sont grises. Le Détail, lui, garde tout le
  // travail de l'élève (les états de TOUTES les étapes).
  //
  // Lot « Qui voit quoi » (22/10/2026) : les mondes sont ceux de L'ÉLÈVE
  // (mondesDeLEleve : classe + ce qu'on lui a ouvert en plus) — un monde en
  // plus se montre en couleur et compte dans son « N / M ». `faitsClasse`
  // garde le compte sur les mondes de la CLASSE : c'est lui que la carte de
  // classe additionne (objectifSplat), son total restant celui de la classe.
  function lireSplat(brut, eleve) {
    const vide = {faits: 0, faitsClasse: 0, total: 0, bonus: 0, cours: 0, mondes: [], etats: {}, lisible: false};
    if (!SPLAT) return vide;
    try {
      const ouverts = mondesDeLEleve(eleve);
      const ouvert = numero => !ouverts || ouverts.includes(numero);
      const deLaClasse = mondesOuverts();
      const parLaClasse = numero => !deLaClasse || deLaClasse.includes(numero);
      const resumeSur = garder => SPLAT.resumeProf(brut || null, SPLAT.CARTE.ETAPES.filter(etape => garder(etape[4])),
        SPLAT.CARTE.BONUS.filter(etape => garder(etape[4])));
      const tout = SPLAT.resumeProf(brut || null);
      const resume = ouverts ? resumeSur(ouvert) : tout;
      const resumeClasse = String(deLaClasse) === String(ouverts) ? resume : (deLaClasse ? resumeSur(parLaClasse) : tout);
      return {faits: resume.faits, faitsClasse: resumeClasse.faits, total: resume.total, bonus: resume.bonus.faits,
              cours: resume.cours + resume.bonus.cours,
              mondes: tout.mondes.map(monde => (ouvert(monde.numero)
                ? (parLaClasse(monde.numero) ? monde : Object.assign({}, monde, {enPlus: true}))
                : Object.assign({}, monde, {etat: "ferme"}))),
              etats: tout.etapes, lisible: true};
    } catch (_) { return vide; }
  }

  // Les mondes de SPLAT! ouverts à la classe ouverte (classe.reglages, lot
  // « splat-suivi-5 ») : null quand ils le sont tous — le cas de toute classe où
  // personne n'a rien choisi. NOMBRE_MONDES : les mondes de la carte (un test le
  // compare au moteur, et aux six cases de « Activités de la classe »).
  const NOMBRE_MONDES = 6;
  function mondesOuverts() {
    const reglages = classe && classe.reglages;
    const liste = reglages && reglages.splat && reglages.splat.mondes;
    if (!Array.isArray(liste)) return null;
    const ouverts = liste.filter(numero => Number.isInteger(numero) && numero >= 1 && numero <= NOMBRE_MONDES);
    return ouverts.length && ouverts.length < NOMBRE_MONDES ? ouverts : null;
  }

  // Lot « Qui voit quoi » : les mondes ouverts à UN élève — ceux que le
  // serveur a calculés (eleve.acces : classe + ajouts, lot 2), null quand il
  // les a tous. Sans `acces` (un élève lu par un serveur d'avant le lot 2),
  // ceux de la classe. On n'enlève jamais à un élève : ce que la classe a, il
  // l'a — un `acces` qui dirait moins que la classe est complété par elle.
  function mondesDeLEleve(eleve) {
    const deLaClasse = mondesOuverts();
    const acces = eleve && eleve.acces;
    if (!acces || !Array.isArray(acces.applis)) return deLaClasse;
    // La classe les a tous : lui aussi.
    if (!deLaClasse) return null;
    const reglages = acces.reglages;
    const liste = reglages && reglages.splat && reglages.splat.mondes;
    // Rien d'écrit pour lui (SPLAT! entière en plus) : il les a tous.
    if (!Array.isArray(liste)) return null;
    const ouverts = [...new Set(liste.concat(deLaClasse))]
      .filter(numero => Number.isInteger(numero) && numero >= 1 && numero <= NOMBRE_MONDES).sort((a, b) => a - b);
    return ouverts.length && ouverts.length < NOMBRE_MONDES ? ouverts : null;
  }

  // Lot « Coffres magiques sur le suivi » (21/10/2026) : la ligne Coffres
  // d'un élève, lue par le moteur (prof/coffres-parcours.js) et par lui seul —
  // la page ne touche jamais aux compteurs du parcours. Un élève sans
  // parcours a ses trois niveaux à zéro : resumeProf part d'un parcours
  // vierge. Le moteur borne tout ce qu'il relit (une partie à 99 clés se lit
  // 10, un niveau 4 saute) : rien de ce qu'un appareil bricolé enverrait ne
  // déforme la page.
  function lireCoffres(brut) {
    const vide = {niveaux: [], operations: [], tresors: 0, parfaits: 0, dernier: null, partie: null, commence: false, lisible: false};
    if (!COFFRES) return vide;
    try {
      return Object.assign({}, COFFRES.resumeProf(brut || null), {lisible: true});
    } catch (_) { return vide; }
  }

  // Solèy (étape 3, 18/12/2026) : la ligne d'un élève, lue par le moteur
  // (prof/soley-parcours.js, resumeProf) et par lui seul. Le moteur relit et
  // borne tout ; un élève sans parcours n'a rien de commencé.
  function lireSoley(brut) {
    const vide = {reussis: 0, total: 0, soleils: 0, soleilsMax: 0, dernierReussi: null, bloqueSur: null,
      derniereActivite: null, mondes: [], cours: [], commence: false, lisible: false};
    if (!SOLEY) return vide;
    try {
      const r = SOLEY.resumeProf(brut || null);
      return Object.assign({}, r, {commence: r.reussis > 0 || Boolean(r.derniereActivite), lisible: true});
    } catch (_) { return vide; }
  }

  // Lot « Qui voit quoi », lot 4b (24/10/2026) : la ligne Anzan d'un élève,
  // lue par le moteur (prof/flash_anzan_parcours.js) et par lui seul — la page
  // ne touche jamais aux séances du parcours. resumeProf rend le compte (les
  // calculs faits, les jours d'entraînement), le jour de la dernière séance et
  // les dix dernières séances ; il relit et borne tout (une séance trafiquée
  // ne se lit pas). Un élève sans parcours : rien de commencé.
  function lireAnzan(brut) {
    const vide = {calculs: 0, justes: 0, jours: 0, seances: 0, premier: null, dernier: null, texte: "", dernieres: [],
      historique: [], commence: false, lisible: false};
    if (!ANZAN) return vide;
    try {
      // « historique » : toutes les séances gardées (500 au plus), la plus
      // récente en haut — pour « Voir les séances précédentes » du Parcours.
      return Object.assign({}, ANZAN.resumeProf(brut || null), {historique: ANZAN.historique(brut || null), lisible: true});
    } catch (_) { return vide; }
  }

  // Défi calcul (lot 2b, 31/10/2026) : la ligne d'un élève, lue par le moteur
  // (prof/defi_calcul_mon_parcours.js, resumeProf) et par lui seul, sur la
  // carte du noyau (prof/defi_calcul_core.js) — la page ne touche jamais aux
  // boîtes. Le moteur renormalise tout ce qu'il relit (un x à 9 redevient 0,
  // une liste trop longue est coupée) : rien de ce qu'un appareil bricolé
  // enverrait ne déforme la page. Un élève sans parcours : rien de commencé.
  function lireCalcul(brut) {
    const vide = {lisible: false, commence: false, sues: 0, entrees: 0, total: 0, paliers: [], modules: [], revoir: [],
      aVoir: 0, rouges: 0, causes: [], seances: {semaine: 0, quatreSemaines: 0, total: 0, jours: []}, dernier: null};
    if (!CALCUL || !CALCUL_CORE) return vide;
    try {
      return CALCUL.resumeProf(brut || null, CALCUL_CORE.carte(), CALCUL.jourLocal());
    } catch (_) { return vide; }
  }

  // Défi conversions (lot 5, 06/12/2026) : lu par son moteur seul
  // (carteEleve, resumeSuivi), sur la carte servie d'ici — le moteur
  // renormalise tout ce qu'il relit. Un élève sans parcours : rien de commencé.
  function lireConversions(brut) {
    const vide = {lisible: false, commence: false, tenues: 0, total: 0, ceintures: [], courant: null, portee: 0, dues: 0, dernier: null,
      parEtoile: new Map(), semaine: 0, joursSemaine: 0, seances: [], coupure: null, rates: [], ceQuIlRate: null};
    if (!CONV || !CONV_CARTE) return vide;
    try {
      const aujourdhui = CONV.jourLocal();
      const parcours = CONV.normaliser(brut || null);
      const carte = CONV.carteEleve(parcours, CONV_CARTE, {aujourdhui});
      const suivi = CONV.resumeSuivi(parcours, {aujourdhui});
      // Lot A de l'audit du 12/12/2026 : chaque étoile, lue par le moteur
      // (etoileDe) — rien de plus que ce que le parcours garde déjà.
      const etoiles = new Map();
      // Correctif après Codex : un compteur ou une date que le moteur a dû
      // redresser (hors bornes, illisible) ne compte pas dans « Qui bloque ».
      const bruts = brut && typeof brut === "object" && brut.etoiles && typeof brut.etoiles === "object" ? brut.etoiles : {};
      // (2e relecture Codex du lot F : les 63 étoiles lues en une fois.)
      const lues = typeof CONV.etoilesDe === "function" ? CONV.etoilesDe(parcours) : null;
      CONV.CODES.forEach(code => {
        const cru = Object.prototype.hasOwnProperty.call(bruts, code) ? bruts[code] : null;
        etoiles.set(code, etoileConv(lues ? lues[code] : CONV.etoileDe(parcours, code), douteuxConv(cru, parcours.etoiles[code] || null)));
      });
      const lundi = lundiDuJour(aujourdhui);
      const semaine = (suivi.feliciter || []).filter(x => x.type === "etoiles" && Number.isInteger(x.etoiles)).reduce((t, x) => t + x.etoiles, 0);
      const joursSemaine = (suivi.jours || []).filter(j => j.jour >= lundi && j.jour <= aujourdhui).length;
      // Lot B (fiche élève, 12/12/2026) : toutes ses séances gardées (150 au
      // plus, l'année), lues par le moteur (listes, I) ; seulement celles où
      // il a travaillé, jusqu'à aujourd'hui, de la plus ancienne à la plus
      // récente. `coupure` : la borne atteinte, les séances d'avant ce jour
      // ne sont plus connues.
      const I = CONV.I;
      const toutes = CONV.listes(parcours);
      const seances = toutes.map(s => ({jour: s[I.jour], posees: s[I.posees], justes: s[I.justes], tentes: s[I.tentes], reussis: s[I.reussis],
        lecons: s[I.lecons], gagnees: s[I.gagnees], perdues: s[I.perdues], secondes: s[I.secondes]}))
        .filter(s => s.jour && s.jour <= aujourdhui && (s.posees > 0 || s.tentes > 0 || s.lecons > 0 || s.gagnees > 0 || s.secondes >= 60))
        .sort((x, y) => (x.jour < y.jour ? -1 : x.jour > y.jour ? 1 : 0));
      // (Relecture Codex du lot B : la coupure se lit sur TOUTES les séances
      // gardées, avec ou sans travail — la plus ancienne qui reste.)
      const joursGardes = toutes.map(s => s[I.jour]).filter(Boolean).sort();
      const coupure = toutes.length >= CONV.SEUILS.seances && joursGardes.length ? joursGardes[0] : null;
      // Lot F (12/12/2026) : ses réponses fausses (les 100 dernières, de la
      // plus récente), récrites par le moteur (rates, ceQuIlRate) ; un
      // moteur d'avant le lot n'en a pas.
      const rates = typeof CONV.rates === "function" ? CONV.rates(parcours).filter(r => r.jour <= aujourdhui) : [];
      // (Correctif après Codex : le résumé se fait sur cette même liste, sans
      // les jours à venir — il comptait ce que la liste ne montrait pas.)
      const ceQuIlRate = typeof CONV.ceQuIlRate === "function" && rates.length ? CONV.ceQuIlRate(rates) : null;
      return {lisible: true, commence: Boolean(carte.tenues || carte.portee || suivi.dernier || rates.length || [...etoiles.values()].some(e => e.etat !== "vide")),
        tenues: carte.tenues, total: carte.total, ceintures: carte.ceintures, courant: carte.courant,
        portee: carte.portee, dues: carte.dues, dernier: suivi.dernier || null, parEtoile: etoiles, semaine, joursSemaine, seances, coupure, rates, ceQuIlRate};
    } catch (_) { return vide; }
  }

  // Une étoile de Défi conversions, pour le professeur (lot A, 12/12/2026) :
  // `e`, le tableau du moteur (CONV.E). Six états, du plus fort au plus
  // faible :
  //   « tenu »    gagnée et déjà revue (un retour réussi : boîte 3 ou plus) ;
  //   « gagnee »  gagnée, pas encore revue ;
  //   « bloque »  jamais gagnée, et « Je tente » raté 2 fois ou plus, ou la
  //               leçon arrêtée 3 fois (« à voir en classe » du moteur) ;
  //               ou gagnée puis partie 2 fois ou plus ;
  //   « perdue »  gagnée, partie au retour une fois : à regagner ;
  //   « essai »   commencée (un « Je tente » raté, une leçon ouverte) ;
  //   « vide »    pas encore.
  // Les compteurs du moteur s'arrêtent à 9 (SEUILS.compteur, apprends.max).
  const BLOQUE_CONV = Object.freeze({tentes: 2, arrets: 3, perdues: 2});

  // Correctif après Codex : ce que le moteur a dû redresser en relisant le
  // parcours envoyé (`cru`, tel que reçu ; `lu`, après CONV.normaliser).
  // Un compteur hors bornes ou qui n'est pas un entier n'est pas un vrai
  // compte : on l'écarte. Une date de premier gain illisible : on ne sait
  // pas ce qui s'est passé avant ou après le gain, ses compteurs d'essais
  // sont écartés aussi.
  function douteuxConv(cru, lu) {
    const douteux = new Set();
    if (!Array.isArray(cru)) return douteux;
    const E = CONV.E;
    const S = CONV.SEUILS || {};
    const bornes = [[E.tentes, "tentes", S.compteur || 9], [E.perdue, "perdues", S.compteur || 9], [E.arrets, "arrets", (S.apprends && S.apprends.max) || 9]];
    bornes.forEach(([i, nom, max]) => {
      const v = cru[i];
      const n = typeof v === "string" && /^\d+$/.test(v) ? Number(v) : v;
      if (v === undefined || v === null || v === 0) return;
      if (!Number.isInteger(n) || n < 0 || n > max) douteux.add(nom);
    });
    const date = cru[E.gagnee];
    if (date && (!lu || lu[E.gagnee] !== date)) { douteux.add("tentes"); douteux.add("arrets"); douteux.add("gagnee"); }
    return douteux;
  }

  function etoileConv(e, douteux = new Set()) {
    const E = CONV.E;
    const boite = Number(e[E.boite]) || 0;
    const tentes = douteux.has("tentes") ? 0 : Number(e[E.tentes]) || 0;
    const arrets = douteux.has("arrets") ? 0 : Number(e[E.arrets]) || 0;
    const perdues = douteux.has("perdues") ? 0 : Number(e[E.perdue]) || 0;
    const lecon = Number(e[E.lecon]) || 0;
    const gagneeLe = e[E.gagnee] || null;
    let etat = "vide";
    if (boite >= 3) etat = "tenu";
    else if (boite > 0) etat = "gagnee";
    else if (gagneeLe) etat = perdues >= BLOQUE_CONV.perdues ? "bloque" : "perdue";
    else if (arrets >= BLOQUE_CONV.arrets || tentes >= BLOQUE_CONV.tentes) etat = "bloque";
    else if (tentes || arrets || lecon) etat = "essai";
    // Une étoile gagnée puis partie : ses « Je tente » ratés d'avant ne
    // comptent plus (le moteur ne les remet pas à zéro).
    const avantGain = !gagneeLe;
    return {etat, boite, tentes: avantGain ? tentes : 0, arrets: avantGain ? arrets : 0, perdues, lecon, gagneeLe, geste: e[E.geste] || null,
      retours: Number(e[E.retours]) || 0, echeance: e[E.echeance] || null};
  }

  // « 9 fois ou plus » : les compteurs du moteur s'arrêtent à 9.
  const foisConv = n => (n >= 9 ? "9 fois ou plus" : `${n} fois`);

  // Pourquoi une étoile bloque, en mots : « « Je tente » raté 4 fois · leçon
  // arrêtée 1 fois », « leçon arrêtée 3 fois », « partie 2 fois au retour ».
  function raisonBloqueConv(x) {
    if (x.gagneeLe) return `gagnée puis partie ${foisConv(x.perdues)} au retour`;
    const morceaux = [];
    if (x.tentes) morceaux.push(`« Je tente » raté ${foisConv(x.tentes)}`);
    if (x.arrets) morceaux.push(`leçon arrêtée ${foisConv(x.arrets)}`);
    return morceaux.join(" · ");
  }
  // Le poids d'un blocage, pour choisir la raison la plus forte d'un élève :
  // la leçon arrêtée 3 fois d'abord, puis le plus d'essais ratés.
  const poidsBloqueConv = x => (x.arrets >= BLOQUE_CONV.arrets ? 100 : 0) + x.tentes + x.perdues * 2;

  // Les étoiles de la carte, ceinture par ceinture et ligne par ligne, dans
  // l'ordre de l'élève (conversions_carte.js) : [{n, nom, couleur, lignes:
  // [{nom, cases: [{cle, nom}]}]}]. Seules les ceintures prêtes.
  let planConvLu = null;
  function planConv() {
    if (planConvLu) return planConvLu;
    if (!CONV_CARTE || !Array.isArray(CONV_CARTE.PALIERS)) return [];
    try {
      planConvLu = CONV_CARTE.PALIERS.filter(p => typeof CONV_CARTE.palierPret !== "function" || CONV_CARTE.palierPret(p.n)).map(p => ({
        n: p.n, nom: p.ceinture, couleur: p.couleur,
        lignes: CONV_CARTE.lignesDuPalier(p.n).map(l => ({nom: l.nom, cases: l.etoiles.map(e => {
          const fiche = CONV_CARTE.etoile(e.code) || {};
          return {cle: e.code, nom: fiche.nomCourt || fiche.nom || e.nom || e.code, long: fiche.nom || e.nom || "", exemple: fiche.exemple || "", palier: p.n, ceinture: p.ceinture};
        })}))
      }));
    } catch (_) { planConvLu = []; }
    return planConvLu;
  }
  const etoilesConv = () => planConv().flatMap(p => p.lignes.flatMap(l => l.cases));

  // Les étoiles où un élève bloque, la plus forte d'abord, dans l'ordre de
  // la carte ensuite : [{etoile, x}].
  function blocagesConv(lu) {
    if (!lu || !lu.lisible || !lu.commence || !lu.parEtoile) return [];
    return etoilesConv().map((etoile, rang) => ({etoile, x: lu.parEtoile.get(etoile.cle), rang}))
      .filter(o => o.x && o.x.etat === "bloque")
      .sort((p, q) => poidsBloqueConv(q.x) - poidsBloqueConv(p.x) || p.rang - q.rang);
  }
  // La ceinture en cours d'un élève lu : {n, nom, classes, total, tenues}.
  // Une ceinture de Défi conversions, la forme de l'appli (AIDES.ceinture) :
  // le tour de taille, le nœud, les deux pans. `rempli` : la part peinte,
  // de gauche à droite (0 : blanche, en pointillés gris). Couleur vérifiée
  // (#rrggbb), sinon gris. (Même dessin que Mon espace, index.php.)
  let numeroCeintureConv = 0;
  function dessinCeintureConv(couleur, {rempli = 1, taille = 34} = {}) {
    const NS = "http://www.w3.org/2000/svg";
    const teinte = /^#[0-9a-f]{6}$/i.test(couleur || "") ? couleur : "#9aa7b1";
    const part = Math.max(0, Math.min(1, Number.isFinite(Number(rempli)) ? Number(rempli) : 0));
    const creer = (nom, attributs) => {
      const n = document.createElementNS(NS, nom);
      Object.keys(attributs).forEach(k => n.setAttribute(k, attributs[k]));
      return n;
    };
    const svg = creer("svg", {"class": "ceinture", viewBox: "-3 1 70 41", width: String(taille), height: String(Math.round(taille * 41 / 70)), "aria-hidden": "true", focusable: "false"});
    const formes = () => [creer("path", {d: "M27 17L33 18.5L23.5 37.5L16.5 35.5Z"}), creer("path", {d: "M31 18.5L37 17L47.5 35.5L40.5 37.5Z"}),
      creer("rect", {x: "2", y: "9", width: "60", height: "9", rx: "2.2"}), creer("rect", {x: "24.5", y: "5.5", width: "15", height: "15.5", rx: "3"})];
    const groupe = attributs => { const g = creer("g", attributs); formes().forEach(f => g.append(f)); svg.append(g); };
    groupe({fill: "#ffffff"});
    if (part > 0) {
      const id = `mgcp${(numeroCeintureConv = (numeroCeintureConv + 1) % 1000000)}`;
      const clip = creer("clipPath", {id});
      // (Relecture Codex de #1404 : la part se prend sur la largeur PEINTE,
      // de x = 2 à x = 62 ; pleine, tout le dessin.)
      clip.append(creer("rect", part >= 1 ? {x: "-3", y: "0", width: "70", height: "42"} : {x: "2", y: "0", width: (60 * part).toFixed(2), height: "42"}));
      const defs = creer("defs", {});
      defs.append(clip);
      svg.append(defs);
      groupe({fill: teinte, "clip-path": `url(#${id})`});
    }
    groupe(part > 0 ? {fill: "none", stroke: "#143451", "stroke-width": "1.7", "stroke-linejoin": "round"}
      : {fill: "none", stroke: "#a9bccb", "stroke-width": "1.7", "stroke-linejoin": "round", "stroke-dasharray": "3 2.4"});
    return svg;
  }
  function ceintureConversions(lu) {
    return lu && Array.isArray(lu.ceintures) ? lu.ceintures.find(c => c.n === lu.courant) || null : null;
  }

  // L'élève est passé aussi : SPLAT! compte sur SES mondes (lot « Qui voit
  // quoi » : classe + ajouts, eleve.acces), les autres lecteurs l'ignorent.
  function elevesLus(cle, liste) {
    const lire = cle === "splat" ? lireSplat : cle === "coffres" ? lireCoffres : cle === "flash-anzan" ? lireAnzan
      : cle === "defi-calcul" ? lireCalcul : cle === "defi-conversions" ? lireConversions : cle === "soley" ? lireSoley : lireProgression;
    return (liste || []).map(eleve => Object.assign({}, eleve, {lu: lire(eleve.parcours, eleve)}));
  }

  // « ven. 02/10 » : le jour de la semaine dit plus vite qu'une année si
  // l'élève est venu cette semaine (lot 2b) ; à l'heure de La Réunion, comme
  // les journées du serveur.
  function dateLisible(iso) {
    if (!iso) return "";
    const date = new Date(iso);
    if (isNaN(date)) return "";
    return date.toLocaleDateString("fr-FR",
      {timeZone: "Indian/Reunion", weekday: "short", day: "2-digit", month: "2-digit"});
  }

  // Depuis combien de jours l'élève n'a rien fait : null tant que ce n'est
  // pas à signaler (jamais venu, ou venu il y a moins d'une semaine).
  function joursSansRien(eleve) {
    if (!PARCOURS || !eleve.maj_le) return null;
    const date = new Date(eleve.maj_le);
    if (isNaN(date)) return null;
    const jour = date.toLocaleDateString("en-CA", {timeZone: "Indian/Reunion"});
    const ecart = PARCOURS.ecartJours(jour, PARCOURS.jourLocal());
    return ecart >= PARCOURS.SEUILS.prof.absenceJours ? ecart : null;
  }

  // « mardi 8 septembre » : le jour tel que l'élève et le professeur l'ont
  // vécu. Le serveur découpe les journées à minuit HEURE DE LA RÉUNION
  // (lib/bd.php) ; l'affichage doit suivre le même fuseau, sinon un travail du
  // 8 au soir s'annoncerait « mercredi 9 » sur un ordinateur réglé sur Paris.
  function jourLisible(jour) {
    const date = new Date(String(jour) + "T12:00:00Z");
    if (isNaN(date)) return String(jour);
    return date.toLocaleDateString("fr-FR",
      {timeZone: "Indian/Reunion", weekday: "long", day: "numeric", month: "long"});
  }

  function nomAffiche(eleve) {
    if (!eleve.prenom) return "";
    return eleve.initiale ? `${eleve.prenom} ${eleve.initiale}.` : eleve.prenom;
  }

  // ---------------------------------------------------------------- tableau de la classe

  // Le tri « Prénom » (lot « Ma classe : tri et bandelette », 21/10/2026) :
  // de A à Z, exactement l'ordre de la feuille prénom ↔ code et de l'onglet
  // Élèves (ordreDeLaFeuille, comparaison à la française : Léa avant Lina,
  // Maëlys avant Manon) ; de Z à A, le même à l'envers. Les élèves sans prénom
  // restent en bas dans les deux sens. Avant, les prénoms se comparaient
  // caractère par caractère : Léa passait après Lucas.
  function trierEleves() {
    if (tri.colonne === "prenom") {
      const ordre = ordreDeLaFeuille(eleves);
      const avecPrenom = ordre.filter(eleve => eleve.prenom);
      const sansPrenom = ordre.filter(eleve => !eleve.prenom);
      if (tri.sens !== 1) avecPrenom.reverse();
      eleves.splice(0, eleves.length, ...avecPrenom, ...sansPrenom);
      return;
    }
    const clef = eleve => {
      // SPLAT! : les étapes réussies, puis les Bonus, puis une série en
      // cours, pour départager.
      if (tri.colonne === "etapes") return (eleve.lu.faits || 0) * 10000 + (eleve.lu.bonus || 0) * 10 + (eleve.lu.cours ? 1 : 0);
      // Coffres magiques : les trésors, puis les parfaits, puis une partie en cours.
      if (tri.colonne === "tresors") return (eleve.lu.tresors || 0) * 10000 + (eleve.lu.parfaits || 0) * 10 + (eleve.lu.partie ? 1 : 0);
      // Lot 5c : chaque niveau trie sur ses trésors, puis ses parfaits.
      if (/^niveau[123]$/.test(tri.colonne)) {
        const niveau = (eleve.lu.niveaux || []).find(n => n.numero === Number(tri.colonne.slice(-1)));
        return niveau ? (niveau.tresors || 0) * 10000 + (niveau.parfaits || 0) : -1;
      }
      // Anzan, « Jours » : les jours d'entraînement, puis les calculs.
      if (tri.colonne === "jours") return (eleve.lu.jours || 0) * 100000 + (eleve.lu.calculs || 0);
      // « Dernier trésor » : le jour du dernier trésor, pas la dernière activité.
      if (tri.colonne === "date" && appliAffichee === "coffres") return eleve.lu.dernier || "";
      // Lot S4c : Coffres, « Cette semaine ».
      if (/^s-/.test(tri.colonne)) {
        const semaine = semaineCoffres(eleve);
        return semaine ? semaine[tri.colonne.slice(2)] : -1;
      }
      // Anzan (lot 4b) : les calculs faits, puis les jours d'entraînement ;
      // « Dernière séance » : le jour de la dernière séance.
      if (tri.colonne === "calculs") return (eleve.lu.calculs || 0) * 1000 + (eleve.lu.jours || 0);
      // Lot S4c : Flash, Colonne — le plus haut grade du mode, puis ses calculs.
      if (tri.colonne === "flash" || tri.colonne === "colonne") {
        const grade = tri.colonne === "flash" ? eleve.lu.grade : eleve.lu.gradeColonne;
        return (grade || 0) * 1e7 + calculsParModeAnzan(eleve.lu || {})[tri.colonne];
      }
      if (tri.colonne === "date" && appliAffichee === "flash-anzan") return eleve.lu.dernier || "";
      // Défi calcul (lot 2b) : les compétences sues, puis les entrées ; « À
      // revoir » : à voir en classe d'abord, puis les rouges ; les séances
      // des 4 dernières semaines ; « Dernière activité » : le dernier jour
      // de travail lu dans le parcours.
      if (tri.colonne === "ceinture") return eleve.lu.ceintures ? eleve.lu.ceintures.porte * 10 + eleve.lu.ceintures.barrettes : -1;
      // Lot K2 : « Étoiles » — les étoiles gagnées, puis celles qui ont
      // réussi un retour ; « À surveiller » — les étoiles qui ont une raison
      // d'« À aider », celles à voir en classe d'abord.
      if (tri.colonne === "etoiles") { const c = compteEtoiles(eleve.lu); return c.gagnees * 1000 + c.tenues; }
      if (tri.colonne === "surveiller") { const r = raisonsAider(eleve.lu).filter(x => x.etoile); return r.filter(x => x.rang === 1).length * 1000 + r.length; }
      if (tri.colonne === "seances") return ((eleve.lu.seances && eleve.lu.seances.quatreSemaines) || 0) * 1000 + ((eleve.lu.seances && eleve.lu.seances.total) || 0);
      if (tri.colonne === "date" && appliAffichee === "defi-calcul") return eleve.lu.dernier || "";
      // Défi conversions (lot 5) : la ceinture en cours, puis ses étoiles ;
      // les étoiles tenues ; ce qui revient aujourd'hui ; le dernier jour.
      if (tri.colonne === "c-ceinture") { const c = ceintureConversions(eleve.lu); return eleve.lu.commence && c ? c.n * 1000 + c.tenues : -1; }
      if (tri.colonne === "c-etoiles") return eleve.lu.commence ? eleve.lu.tenues : -1;
      if (tri.colonne === "c-revoir") return eleve.lu.commence ? eleve.lu.dues : -1;
      if (tri.colonne === "date" && appliAffichee === "defi-conversions") return eleve.lu.dernier || "";
      // Solèy (étape 3) : les niveaux réussis, puis les soleils ; le dernier
      // jour de jeu lu dans le parcours.
      if (tri.colonne === "soley-reussis") return eleve.lu.commence ? (eleve.lu.reussis || 0) * 1000 + (eleve.lu.soleils || 0) : -1;
      if (tri.colonne === "soley-soleils") return eleve.lu.commence ? eleve.lu.soleils || 0 : -1;
      if (tri.colonne === "date" && appliAffichee === "soley") return eleve.lu.derniereActivite || "";
      if (tri.colonne === "acquises") return eleve.lu.acquises.length;
      if (tri.colonne === "encours") return eleve.lu.enCours.ordre;
      if (tri.colonne === "semaine") return eleve.lu.ordreSemaines;
      if (tri.colonne === "retard") return eleve.lu.retard ? eleve.lu.retard.length : -1;
      return eleve.maj_le || "";
    };
    eleves.sort((a, b) => {
      const x = clef(a), y = clef(b);
      if (x < y) return -1 * tri.sens;
      if (x > y) return 1 * tri.sens;
      return (a.code || "").localeCompare(b.code || "");
    });
  }

  // Le menu « ⋯ » d'une ligne : sous son bouton, ou au-dessus quand il
  // sortirait par le bas de l'écran ; un seul ouvert à la fois.
  function placerMenu(plus, poignee, menu) {
    if (!plus.open) return;
    document.querySelectorAll("details.plus[open]").forEach(autre => { if (autre !== plus) autre.open = false; });
    const cadre = poignee.getBoundingClientRect();
    const hauteur = menu.getBoundingClientRect().height;
    const dessous = cadre.bottom + 4 + hauteur <= window.innerHeight;
    menu.style.top = `${dessous ? cadre.bottom + 4 : Math.max(4, cadre.top - 4 - hauteur)}px`;
    menu.style.right = `${Math.max(4, window.innerWidth - cadre.right)}px`;
  }

  function fermerMenus(evenement) {
    document.querySelectorAll("details.plus[open]").forEach(plus => {
      if (!evenement || !plus.contains(evenement.target)) plus.open = false;
    });
  }

  // Le prénom à saisir (lot « splat-suivi-4 ») — depuis le lot « Ma classe :
  // élèves » (18/10/2026), seulement dans la liste de l'onglet Élèves.
  function celluleNom(eleve, ecriture) {
    const cNom = document.createElement("td");
    const champ = document.createElement("input");
    champ.type = "text";
    champ.value = nomAffiche(eleve);
    // « Prénom » seul (21/10/2026) : l'initiale du nom (« Léa B. ») reste
    // possible pour départager deux Léa, mais rien ne l'impose.
    champ.placeholder = ecriture ? "Prénom" : "—";
    champ.maxLength = 44;
    if (ecriture) champ.addEventListener("change", () => nommer(eleve, champ));
    else { champ.readOnly = true; champ.tabIndex = -1; }
    cNom.appendChild(champ);
    return cNom;
  }

  // Dans les tableaux des applis, le prénom est du texte (lot « Ma classe :
  // élèves ») : un tableau projeté ne se modifie pas par mégarde, et il se
  // lit comme une liste, pas comme un formulaire.
  function celluleNomTexte(eleve) {
    const cNom = document.createElement("td");
    const nom = nomAffiche(eleve);
    cNom.className = nom ? "nom" : "nom sans";
    cNom.textContent = nom || "sans prénom";
    return cNom;
  }

  // Le code : seulement dans la liste de l'onglet Élèves.
  function celluleCode(eleve) {
    const cCode = document.createElement("td");
    cCode.className = "code";
    cCode.textContent = eleve.code || "";
    return cCode;
  }

  function celluleDate(eleve) {
    const cDate = document.createElement("td");
    const quand = dateLisible(eleve.maj_le);
    cDate.textContent = quand || "rien reçu";
    if (!quand) cDate.className = "sans";
    return cDate;
  }

  // Les gestes rares d'une ligne, derrière « ⋯ » (lot 2b) : un menu, un seul
  // ouvert à la fois. Sans geste, pas de « ⋯ ».
  function boutonGeste(texte, classeCss, action, titre) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = classeCss;
    bouton.textContent = texte;
    if (titre) bouton.title = titre;
    bouton.addEventListener("click", action);
    return bouton;
  }

  function menuGestes(cActions, boutons) {
    if (!boutons.length) return;
    const plus = document.createElement("details");
    plus.className = "plus";
    const poignee = document.createElement("summary");
    poignee.textContent = "⋯";
    poignee.setAttribute("aria-label", "Autres actions");
    poignee.title = "Autres actions";
    const menu = document.createElement("div");
    menu.append(...boutons);
    plus.append(poignee, menu);
    menu.addEventListener("click", () => { plus.open = false; });
    plus.addEventListener("toggle", () => placerMenu(plus, poignee, menu));
    cActions.append(plus);
  }

  // Dans le tableau d'une appli : « Revenir à… », qui revient dans l'activité
  // affichée — il concerne sa progression, pas l'élève lui-même.
  // « Revenir à… », derrière le « ⋯ » au bout de sa ligne (serveur pro, lot
  // 5f — au lot 5c, il était en bas de la fenêtre de l'élève : « des gens
  // risquent de cliquer dessus »). Le serveur garde la version d'avant
  // le dernier enregistrement ET la fin de chacune des sept dernières
  // journées : un écrasement (par quelqu'un qui avait le code, ou un
  // « Recommencer à zéro » malheureux) se répare même si on ne s'en aperçoit
  // que le lendemain. Pas en lecture seule.
  function peutRevenir(eleve) {
    return droitClasse !== "lecture" && Boolean(eleve && (eleve.restaurable || (eleve.journees || []).length));
  }

  // Dans la liste de l'onglet Élèves : ce qui concerne l'élève lui-même.
  function poserGestesEleve(eleve, cActions) {
    // Serveur pro, lot 5b : plus de « Ce que voit Léa… » ici — ce qu'un élève
    // voit en plus se règle dans l'onglet de l'appli (« Régler … »).
    const boutons = [];
    boutons.push(
      // Choix de Gwenaël (18/10/2026) : l'élève qui a perdu son code, ou qui
      // en a un nouveau, repart avec SA bandelette, et rien à l'écran.
      boutonGeste("Imprimer sa bandelette", "secondaire", () => imprimer("bandelettes", eleve),
        "Sa bandelette seule, avec son numéro de la feuille"),
      boutonGeste("Nouveau code", "secondaire", () => regenerer(eleve))
    );
    // Supprimer un élève efface sa progression pour de bon : depuis le lot 11,
    // c'est au propriétaire de la classe, comme la supprimer. Un collègue en
    // écriture prépare et dépanne, il n'efface pas.
    if (droitClasse === "proprietaire") {
      boutons.push(boutonGeste("Supprimer", "danger", () => supprimerEleve(eleve)));
    }
    menuGestes(cActions, boutons);
  }

  // La liste de l'onglet Élèves : la feuille prénom ↔ code à l'écran — même
  // ordre et mêmes numéros que la feuille imprimée et les bandelettes
  // (ordreDeLaFeuille). Une saisie de prénom ne la redessine pas (nommer) :
  // la ligne ne saute pas sous le doigt ; l'ordre suit au prochain dessin.
  // En lecture seule, rien : ni l'onglet, ni les codes (le serveur ne les
  // envoie pas).
  function dessinerOngletEleves(ecriture) {
    const corps = $("corps-eleves");
    corps.textContent = "";
    $("liste-eleves").hidden = !ecriture || !eleves.length;
    // Une classe sans élève : « Ajouter des élèves » seul — rien à coller ni
    // à imprimer tant qu'il n'y a pas de code.
    ["coller-prenoms", "imprimer-bandelettes", "imprimer-recap"].forEach(id => { $(id).hidden = !ecriture || !eleves.length; });
    if (!ecriture) return;
    ordreDeLaFeuille(eleves).forEach((eleve, index) => {
      const ligne = document.createElement("tr");
      const cNumero = document.createElement("td");
      cNumero.className = "numero";
      cNumero.textContent = String(index + 1);
      const cNom = celluleNom(eleve, true);
      const cCode = celluleCode(eleve);
      const cActions = document.createElement("td");
      cActions.className = "actions-eleve";
      poserGestesEleve(eleve, cActions);
      ligne.dataset.eleve = String(eleve.id);
      ligne.append(cNumero, cNom, cCode, cActions);
      corps.appendChild(ligne);
    });
  }

  // ------------------------------------------------ qui voit quoi (lot 3, 22/10/2026)
  //
  // Conception validée par Gwenaël (qui-voit-quoi, lot 1, planches 1 à 4) :
  // ce qu'un élève voit = ce que voit sa classe + ce qu'on lui a ouvert EN
  // PLUS ; on n'enlève jamais rien à un élève. Depuis le serveur pro, lot 5b,
  // une seule porte : « Régler … » en haut de l'onglet de l'appli (la classe
  // ET les élèves en plus, plus bas). Le serveur range les ajouts
  // (eleve.ajouts) et CALCULE ce que voit l'élève (eleve.acces : la règle
  // « classe + ajouts » n'est écrite qu'une fois, en PHP, lib/applis.php) ;
  // la page lit `acces` pour montrer, et n'écrit que `ajouts`
  // (eleves.acces, propriétaire seulement). Tout est construit par
  // createElement et textContent : un prénom n'est jamais du HTML, et aucun
  // code d'élève n'est écrit ici.

  // Ce qu'un élève peut recevoir en plus à l'intérieur d'une appli : les
  // listes de numéros qu'elle déclare au catalogue (lib/applis.php,
  // « reglages » entiers). `titre` : le titre de ses cases dans « Régler … » ;
  // `mot` : comment on nomme un numéro (« seulement : monde 3 »).
  const LISTES_PAR_ELEVE = {
    "coffres": [
      {nom: "niveaux", titre: "Niveaux ouverts", mot: "niveau {n}",
       numeros: [[1, "Niveau 1"], [2, "Niveau 2"], [3, "Niveau 3"]]},
      {nom: "operations", titre: "Opérations ouvertes", mot: "opération {nom}",
       numeros: [[1, "Addition"], [2, "Soustraction"], [3, "Multiplication"], [4, "Division"]]}
    ],
    "splat": [
      {nom: "mondes", titre: "Mondes ouverts", mot: "monde {n}",
       numeros: [[1, "Petit"], [2, "Classique"], [3, "Enquête"], [4, "Système"], [5, "Équations"], [6, "Relatifs"]]}
    ]
  };

  // « Léa » (le prénom seul, comme sur les planches), ou « cet élève ».
  function prenomCourt(eleve) {
    return (eleve && eleve.prenom) || "cet élève";
  }

  // « les accès de Léa », « les accès d’Axel », « en tant qu’Inès » : devant un
  // nom qui commence par une voyelle, « de » et « que » s’élident (Y suivi
  // d’une consonne aussi : d’Yves, mais de Yanis). Devant un H, on garde
  // « de » : pour un prénom, les deux se disent.
  function seElide(mot) {
    return /^(?:[aeiouàâäéèêëîïôöùûüœæ]|y(?![aeiouàâäéèêëîïôöùûü]))/iu.test(String(mot || "").trim());
  }

  function deNom(nom) {
    return (seElide(nom) ? "d’" : "de ") + nom;
  }

  function queNom(nom) {
    return (seElide(nom) ? "qu’" : "que ") + nom;
  }

  // « monde 3 », « niveau 2 », « opération Division ».
  function motDe(liste, numero) {
    const trouve = liste.numeros.find(([n]) => n === numero);
    return liste.mot.replace("{n}", String(numero)).replace("{nom}", trouve ? trouve[1] : String(numero));
  }

  // Les numéros d'une liste ouverts d'après des réglages ({splat: {mondes:
  // [1, 2]}}) : null quand ils le sont tous (rien d'écrit, la convention du
  // serveur), bornés à la liste déclarée.
  function numerosOuverts(reglages, cle, liste) {
    const valeurs = reglages && reglages[cle] && reglages[cle][liste.nom];
    if (!Array.isArray(valeurs)) return null;
    const max = liste.numeros.length;
    const ouverts = [...new Set(valeurs.filter(numero => Number.isInteger(numero) && numero >= 1 && numero <= max))]
      .sort((a, b) => a - b);
    return ouverts.length && ouverts.length < max ? ouverts : null;
  }

  // Ce que voit l'élève, calculé par le serveur (eleve.acces) ; sans lui (un
  // serveur d'avant le lot 2), ce que voit sa classe.
  function accesDe(eleve) {
    const acces = eleve && eleve.acces;
    if (acces && Array.isArray(acces.applis)) return {applis: acces.applis, reglages: acces.reglages || {}};
    return {applis: (classe && classe.applis) || [], reglages: (classe && classe.reglages) || {}};
  }

  // Les ajouts après un geste — l'état COMPLET que la page envoie
  // (eleves.acces remplace la colonne entière). Jamais de liste vide, jamais
  // « [] » : pour le serveur (PHP), {"splat": []} et {"splat": {}} sont la
  // même chose — SPLAT! ENTIÈRE (relevé par Code à l'application du lot 2 de
  // « Qui voit quoi »). Donc :
  //  - une appli entière s'ouvre par un objet vide {} et se retire en
  //    SUPPRIMANT sa clé ;
  //  - un numéro décoché qui vide sa liste supprime la liste ; une appli
  //    qui n'a plus aucune liste perd sa clé (sinon elle deviendrait
  //    « entière ») ;
  //  - décocher un numéro d'une appli donnée entière ({}) : chaque liste est
  //    d'abord écrite en entier (« tout, sauf ce numéro »).
  // geste : {cle, ouvre} pour l'appli ; {cle, liste, numero, ouvre} pour un numéro.
  function ajoutsApres(ajouts, geste) {
    const suite = {};
    Object.keys(ajouts || {}).forEach(cle => {
      const ajout = ajouts[cle];
      if (!ajout || typeof ajout !== "object" || Array.isArray(ajout)) return;
      const copie = {};
      Object.keys(ajout).forEach(nom => { if (Array.isArray(ajout[nom]) && ajout[nom].length) copie[nom] = ajout[nom].slice(); });
      // Rien de lisible dans un ajout qui nommait des listes : on ne le
      // change pas en « appli entière ».
      if (Object.keys(ajout).length && !Object.keys(copie).length) return;
      suite[cle] = copie;
    });
    // Lot « cours-appli-3 » : un chapitre du livret en plus ({cle: "cours",
    // chapitre, ouvre}) — rangé dans l'ordre du livret ; plus aucun
    // chapitre : la clé part (jamais « cours: {} », que le serveur refuse).
    if (geste.chapitre !== undefined) {
      const avant = suite.cours && Array.isArray(suite.cours.chapitres) ? suite.cours.chapitres : [];
      const voulus = new Set(avant);
      if (geste.ouvre) voulus.add(geste.chapitre); else voulus.delete(geste.chapitre);
      const chapitres = COURS.map(ch => ch.id).filter(id => voulus.has(id));
      if (chapitres.length) suite.cours = {chapitres};
      else delete suite.cours;
      return suite;
    }
    if (geste.liste === undefined) {
      if (geste.ouvre) suite[geste.cle] = {};
      else delete suite[geste.cle];
      return suite;
    }
    let ajout = suite[geste.cle];
    if (ajout && !Object.keys(ajout).length) {
      (LISTES_PAR_ELEVE[geste.cle] || []).forEach(liste => { ajout[liste.nom] = liste.numeros.map(([numero]) => numero); });
    }
    if (!ajout) ajout = suite[geste.cle] = {};
    const numeros = new Set(ajout[geste.liste] || []);
    if (geste.ouvre) numeros.add(geste.numero);
    else numeros.delete(geste.numero);
    if (numeros.size) ajout[geste.liste] = [...numeros].sort((a, b) => a - b);
    else delete ajout[geste.liste];
    if (!Object.keys(ajout).length) delete suite[geste.cle];
    return suite;
  }

  // --------------------------------- « Aujourd'hui, dans Mon espace » (lot B2, 21/11/2026)
  //
  // Choix de Gwenaël (planches B2-1 et B2-2, questions à choix du 21/11) : en
  // tête des Réglages, ce que le grand bouton de Mon espace propose. Deux
  // choix : « Automatique » (le lot B1 : Défi tables, sinon la première
  // activité, puis Mes cours) ou « Ma liste, dans l'ordre » — D'abord / Puis /
  // Puis, parmi les portes ouvertes à la classe, avec les noms que voit
  // l'élève (« Mes cours »). Mes cours toujours en dernier : la choisir vide
  // et grise les listes qui suivent (le serveur refuse le reste). Rien n'est
  // envoyé avant « Enregistrer » : la carte travaille sur un brouillon. À
  // l'enregistrement, classes.modifier avec la liste et « avant » (la liste
  // rangée telle que la page la connaît : si un autre onglet l'a changée, 409
  // et la carte se remet sur l'état vrai). Même verrou que « Régler … ».
  // Tout est construit par createElement et textContent.
  let jourBrouillon = null;   // {classeId, depart, mode: "auto" | "liste" | "aucun", liste}

  function nomPourLEleve(cle) {
    return cle === "cours" ? "Mes cours" : nomDeLAppli(cle);
  }
  // Les portes ouvertes à la classe, dans l'ordre du catalogue (celui de Mon
  // espace). Correctif (Codex, point 9) : Mes cours seulement quand un
  // chapitre est ouvert à la classe — sinon les élèves ne la voient pas, et
  // l'aperçu la promettrait à tort.
  //
  // Lot B3 (21/11/2026, décision de Gwenaël après son groupe mixte 4e/3e, où
  // chaque élève a SES chapitres) : aussi les portes que seuls quelques élèves
  // ont — une appli « en plus », et Mes cours dès qu'un élève a au moins un
  // chapitre (de la classe ou en plus). Un élève qui n'a pas une porte de la
  // liste la saute.
  //
  // Correctif après la relecture Codex (points 1, 4 et 6) : les portes
  // viennent TOUTES du serveur, qui seul tient la règle (Mes cours : un
  // chapitre vraiment affichable). classe.portes : les portes possibles (la
  // classe et quelques élèves) ; classe.portes_classe : celles de la classe
  // seule ; eleve.acces.portes : celles de chaque élève. Elles arrivent avec
  // le tableau, avec chaque réponse de classes.modifier (200 et 409) et de
  // eleves.acces (« classe_portes ») ; la page les prend telles quelles et ne
  // fait que compter. Après un refus dont la relecture a échoué, les élèves de
  // la page peuvent être en retard : classe.effectifsPerimes, et la carte dit
  // « quelques élèves » au lieu d'un compte faux.
  const JOUR_AUCUN = "@aucun";
  function jourSansBloc(liste) {
    return Array.isArray(liste) && liste.length === 1 && liste[0] === JOUR_AUCUN;
  }
  function clesLues(liste) {
    return Array.isArray(liste) ? liste.filter(cle => typeof cle === "string") : [];
  }
  function porteDeLaClasse(cle) {
    return Boolean(classe) && clesLues(classe.portes_classe).includes(cle);
  }
  function eleveALaPorte(eleve, cle) {
    return Boolean(eleve && eleve.acces) && clesLues(eleve.acces.portes).includes(cle);
  }
  // null = toute la classe ; {avec, total} : la porte de quelques élèves ;
  // {inconnu: true} : une porte que le serveur dit possible alors qu'aucun
  // élève de la page ne l'a — ses élèves sont en retard (relecture ratée) :
  // « quelques élèves », jamais un « 0 élève » faux.
  function partDeLaPorte(cle) {
    const liste = eleves || [];
    if (porteDeLaClasse(cle) || !liste.length) return null;
    const avec = liste.filter(eleve => eleveALaPorte(eleve, cle)).length;
    if (!avec) return {inconnu: true};
    return avec >= liste.length ? null : {avec, total: liste.length};
  }
  function texteDeLaPart(part) {
    if (part.inconnu) return "quelques élèves";
    // Un nombre et son nom ne se séparent pas en fin de ligne (espaces insécables).
    return `${part.avec} élève${part.avec > 1 ? "s" : ""} sur ${part.total}`;
  }
  // (Relecture Codex n°2 de Solèy, B2, 18/12/2026 : Solèy est une
  // récompense, jamais une étape — le serveur ne le propose plus, et la page
  // ne le montre pas même si une réponse ancienne le nommait.)
  const HORS_DU_JOUR = ["soley"];
  function portesDuJour() {
    const portes = classe ? clesLues(classe.portes) : [];
    return APPLIS.filter(appli => portes.includes(appli.cle) && !HORS_DU_JOUR.includes(appli.cle)).map(appli => appli.cle);
  }
  // Les portes d'une réponse du serveur (tableau, classes.modifier, le
  // « classe_portes » de eleves.acces), posées sur la classe de la page.
  function poserPortesDeClasse(donnees) {
    if (!classe || !donnees) return;
    if (Array.isArray(donnees.portes)) classe.portes = clesLues(donnees.portes);
    if (Array.isArray(donnees.portes_classe)) classe.portes_classe = clesLues(donnees.portes_classe);
  }
  // Le mode automatique, comme Mon espace le calcule (etapesDuJour, lot B1).
  function jourAutomatique(portes) {
    // Lot B3 : l'activité est une porte de TOUTE la classe ; Mes cours suit
    // pour les élèves qui l'ont.
    const activites = portes.filter(cle => cle !== "cours" && porteDeLaClasse(cle));
    const liste = [];
    if (activites.includes("defi-tables")) liste.push("defi-tables");
    else if (activites.length) liste.push(activites[0]);
    if (portes.includes("cours")) liste.push("cours");
    return liste;
  }
  function jourDeLaClasse() {
    return classe && Array.isArray(classe.jour) ? classe.jour.filter(cle => typeof cle === "string") : [];
  }
  function memeListe(a, b) {
    return a.length === b.length && a.every((cle, i) => cle === b[i]);
  }
  // Une liste possible : des portes de la classe, sans doublon, trois au
  // plus ; rien après Mes cours.
  function listeDuJourPropre(liste, portes) {
    const propre = [];
    for (const cle of liste) {
      if (propre.length >= 3 || propre.includes("cours")) break;
      if (portes.includes(cle) && !propre.includes(cle)) propre.push(cle);
    }
    return propre;
  }

  function poserJourClasse(force) {
    if (!classe) return;
    const depart = jourDeLaClasse();
    const meme = jourBrouillon && jourBrouillon.classeId === classe.id && memeListe(jourBrouillon.depart, depart);
    if (force || !meme) {
      const aucun = jourSansBloc(depart);
      jourBrouillon = {classeId: classe.id, depart: depart.slice(), mode: aucun ? "aucun" : depart.length ? "liste" : "auto",
        liste: depart.length && !aucun ? depart.slice() : jourAutomatique(portesDuJour())};
      messager("message-jour", "", "");
    }
    dessinerJourClasse();
  }

  // Correctif (Codex, point 5) : rien de la carte d'une classe ne reste dans
  // une autre, ni après la déconnexion — brouillon, listes, aperçu, message.
  // Correctif après la relecture Codex (point 13) : aussi les trois ronds, la
  // valeur des listes et leur bloc — l'ancien choix ne reste pas lisible dans
  // le document (une fin de session sans rechargement). Appelée par
  // viderLaClasse et viderZones.
  function viderCarteJour() {
    jourBrouillon = null;
    ["jour-1", "jour-2", "jour-3", "jour-apercu", "jour-auto-texte"].forEach(id => { $(id).textContent = ""; });
    ["jour-1", "jour-2", "jour-3"].forEach(id => { $(id).value = ""; });
    ["jour-auto", "jour-liste", "jour-aucun"].forEach(id => { $(id).checked = false; });
    $("jour-etapes").hidden = true;
    messager("message-jour", "", "");
  }

  // Correctif (Codex, point 7) : le verrou des réglages rendu, les commandes
  // de la vue affichée se remettent à jour (elles ont pu être dessinées
  // grisées pendant l'attente, dans un autre onglet de la page).
  function rafraichirApresVerrou() {
    if (!classe) return;
    if (vue === "appli") poserQuiVoit();
    if (vue === "reglages") dessinerJourClasse();
  }

  function dessinerJourClasse() {
    const b = jourBrouillon;
    if (!b || !classe || b.classeId !== classe.id) return;
    const portes = portesDuJour();
    b.liste = listeDuJourPropre(b.liste, portes);
    const occupe = reglageEnCours;
    $("jour-auto").checked = b.mode === "auto";
    $("jour-liste").checked = b.mode === "liste";
    $("jour-aucun").checked = b.mode === "aucun";
    const auto = jourAutomatique(portes);
    const nomEtPart = cle => { const part = partDeLaPorte(cle); return part ? `${nomPourLEleve(cle)} (${texteDeLaPart(part)})` : nomPourLEleve(cle); };
    $("jour-auto-texte").textContent = auto.length ? `${auto.map(nomEtPart).join(", puis ")}.` : "aucune activité.";
    $("jour-etapes").hidden = b.mode !== "liste";
    [1, 2, 3].forEach(n => {
      const i = n - 1;
      const liste = $(`jour-${n}`);
      liste.textContent = "";
      if (i > 0) {
        const rien = document.createElement("option");
        rien.value = "";
        rien.textContent = "— rien —";
        liste.append(rien);
      }
      portes.forEach(cle => {
        const option = document.createElement("option");
        option.value = cle;
        const part = partDeLaPorte(cle);
        option.textContent = part ? `${nomPourLEleve(cle)} · ${texteDeLaPart(part)}` : nomPourLEleve(cle);
        option.disabled = b.liste.slice(0, i).includes(cle);
        liste.append(option);
      });
      liste.value = b.liste[i] || "";
      // Après « — rien — » ou après Mes cours : rien à choisir.
      liste.disabled = occupe || (i > 0 && (b.liste.length < i || b.liste[i - 1] === "cours"));
    });
    // Ce que voient les élèves.
    const voulue = b.mode === "liste" && b.liste.length ? b.liste : auto;
    const apercu = $("jour-apercu");
    apercu.textContent = "";
    if (b.mode === "aucun") apercu.append("Ce que voient les élèves : pas de grand bouton. Leur espace commence par Ma semaine et leurs activités.");
    else if (!voulue.length) apercu.append("Ce que voient les élèves : rien en haut de leur espace (aucune activité ouverte).");
    else {
      // Une liste vide : les élèves ont le choix automatique, et on le dit.
      apercu.append(b.mode === "liste" && !b.liste.length ? "Liste vide, donc automatique : " : "Ce que voient les élèves : ");
      voulue.forEach((cle, i) => {
        if (i) apercu.append(" → ");
        const nom = document.createElement("b");
        nom.textContent = nomPourLEleve(cle);
        apercu.append(nom);
      });
      apercu.append(voulue[voulue.length - 1] === "cours" ? " (Mes cours reste jusqu’au soir)." : ", puis « C’est fait ! ».");
      // Lot B3 : dit honnêtement les étapes que seuls quelques élèves ont.
      const partielles = voulue.map(cle => [cle, partDeLaPorte(cle)]).filter(([, part]) => part);
      if (partielles.length) {
        const saut = document.createElement("span");
        saut.className = "jour-saut";
        saut.textContent = `${partielles.map(([cle, part]) => `${nomPourLEleve(cle)} : pour ${texteDeLaPart(part)} seulement`).join(" ; ")}. `
          + (partielles.length > 1 ? "Les autres sautent ces étapes." : "Les autres sautent cette étape.");
        apercu.append(saut);
        if (b.mode === "liste" && !classe.effectifsPerimes) {
          const sans = (eleves || []).filter(eleve => !voulue.some(cle => eleveALaPorte(eleve, cle))).length;
          if (sans) {
            const reste = document.createElement("span");
            reste.className = "jour-saut";
            reste.textContent = `${sans} élève${sans > 1 ? "s n’ont" : " n’a"} aucune de ces étapes : le mode automatique à la place.`;
            apercu.append(reste);
          }
        }
        // Correctif (Codex, point 1) : les élèves n'ont pas pu être relus.
        if (classe.effectifsPerimes) {
          const relire = document.createElement("span");
          relire.className = "jour-saut";
          relire.textContent = "Le nombre d’élèves n’a pas pu être relu : recharge la page pour le voir.";
          apercu.append(relire);
        }
      }
    }
    ["jour-auto", "jour-liste", "jour-aucun", "jour-enregistrer"].forEach(id => { $(id).disabled = occupe; });
  }

  // Une liste déroulante changée : la suite se recolle derrière (sans
  // doublon) ; « — rien — » ou Mes cours ferment la liste à cet endroit.
  function choisirEtapeDuJour(i, valeur) {
    const b = jourBrouillon;
    if (!b || reglageEnCours) return;
    const ancienne = b.liste.slice();
    let liste = ancienne.slice(0, i);
    if (valeur) {
      liste.push(valeur);
      if (valeur !== "cours") liste = liste.concat(ancienne.slice(i + 1).filter(cle => cle !== valeur));
    }
    b.liste = listeDuJourPropre(liste, portesDuJour());
    messager("message-jour", "", "");
    dessinerJourClasse();
  }

  function choisirModeDuJour(mode) {
    const b = jourBrouillon;
    if (!b || reglageEnCours) return;
    b.mode = mode;
    if (mode === "liste" && !b.liste.length) b.liste = jourAutomatique(portesDuJour());
    messager("message-jour", "", "");
    dessinerJourClasse();
  }

  // Correctif après la relecture Codex (point 7) : la confirmation dit le
  // CHOIX enregistré, sans promettre une étape à toute la classe (Anzan pour
  // Noa seul) ; l'aperçu, juste au-dessus, dit qui voit quoi — relu après
  // l'envoi.
  function texteJourEnregistre(libelle, liste) {
    if (jourSansBloc(liste)) return `Enregistré : pas de grand bouton pour les élèves de la ${libelle}.`;
    if (!liste.length) return `Enregistré : la ${libelle} est en automatique.`;
    return `Enregistré : la liste de la ${libelle}.`;
  }

  async function enregistrerJour() {
    if (!classe || droitClasse !== "proprietaire" || !jourBrouillon || jourBrouillon.classeId !== classe.id) return;
    if (reglageEnCours) { messager("message-jour", "Un autre enregistrement est en route : réessaie dans un instant.", "info"); return; }
    const b = jourBrouillon;
    const voulue = b.mode === "liste" ? b.liste.slice() : b.mode === "aucun" ? [JOUR_AUCUN] : [];
    const classeId = classe.id;
    const libelle = classe.libelle;
    if (memeListe(voulue, b.depart)) { messager("message-jour", "Aucune modification dans cet onglet.", "info"); return; }
    const applisConnues = Array.isArray(classe.applis) ? classe.applis.slice() : [];
    const portesProposees = portesDuJour();
    const session = generation;
    const encoreLa = () => generation === session && Boolean(jeton);
    const memeClasse = () => Boolean(classe) && classe.id === classeId;
    // Correctif (Codex, point 5) : la navigation au départ de l'écriture. Une
    // autre classe (ou un autre onglet) demandée pendant l'envoi a la
    // priorité : la carte ne relit pas sa classe par-dessus — ce serait annuler
    // la navigation (ouvrirClasse avance demandeAppli).
    const navigation = demandeAppli;
    const relireSiPermis = async () => {
      const relu = demandeAppli === navigation && await relireBornee(classeId);
      if (!relu && memeClasse()) classe.effectifsPerimes = true;
      return relu;
    };
    reglageEnCours = true;
    dessinerJourClasse();
    messager("message-jour", "Enregistrement…", "info");
    try {
      let reponse = null;
      let erreur = null;
      try {
        // Correctif (Codex, point 1) : « avant » dit aussi les portes que la
        // carte connaît — une porte fermée dans un autre onglet donne 409 et
        // la carte se remet sur l'état vrai. Lot B3 : et celles qu'elle
        // PROPOSE (portes : la classe et quelques élèves) — une porte retirée
        // ailleurs au dernier élève qui l'avait donne 409 aussi.
        reponse = await appelBorne("classes.modifier", {classe_id: classeId, jour: voulue, avant: {jour: b.depart.slice(), applis: applisConnues, portes: portesProposees}});
      } catch (e) {
        erreur = e;
      }
      if (!encoreLa()) return;
      if (erreur && erreur.statut === 401) { surErreur(erreur, "message-jour"); return; }
      if (!memeClasse()) return;
      if (!erreur) {
        const ecrite = reponse && Array.isArray(reponse.jour) ? clesLues(reponse.jour) : voulue;
        classe.jour = ecrite;
        poserPortesDeClasse(reponse);
        // Correctif (Codex, point 7) : un autre onglet a pu donner Anzan à un
        // deuxième élève pendant l'envoi — les comptes sont relus avant d'être
        // montrés comme actuels.
        await relireSiPermis();
        if (!encoreLa() || !memeClasse()) return;
        if (!memeListe(jourDeLaClasse(), ecrite)) classe.jour = ecrite;
        reglageEnCours = false;
        poserJourClasse(true);
        messager("message-jour", texteJourEnregistre(libelle, ecrite), "ok");
        return;
      }
      if (erreur.statut === 409) {
        poserEtatDeClasse(erreur.donnees);
        // Lot B3 : ce que voit chaque élève a pu changer aussi (les comptes
        // « 1 élève sur 4 » en viennent) — la classe est relue. Correctif
        // (Codex, point 1) : si la lecture échoue, la carte tient l'état du
        // refus TEL QUEL — sa liste et ses portes, jamais recoupées avec les
        // élèves d'avant — et dit que les comptes sont à relire.
        await relireSiPermis();
        if (!encoreLa() || !memeClasse()) return;
        reglageEnCours = false;
        poserJourClasse(true);
        messager("message-jour", `La ${libelle} a été changée ailleurs : la carte montre l’état actuel, refais ton choix.`, "erreur");
        return;
      }
      // Correctif (Codex, point 8) : une réponse reçue mais illisible (un 200
      // tronqué, une page d'erreur de l'hébergeur) ne dit pas si c'est écrit —
      // comme une absence de réponse, on relit.
      if (erreur.statut && erreur.donnees) {
        messager("message-jour", erreur.message, "erreur");
        return;
      }
      // Sans réponse lisible : on relit la classe pour savoir ce qui est en place.
      const relu = await relireSiPermis();
      if (!encoreLa() || !memeClasse()) return;
      reglageEnCours = false;
      if (relu && memeListe(jourDeLaClasse(), voulue)) {
        poserJourClasse(true);
        messager("message-jour", texteJourEnregistre(libelle, voulue), "ok");
      } else if (relu) {
        poserJourClasse(true);
        messager("message-jour", "Pas enregistré : le serveur ne répond pas. La carte montre ce qui est en place : réessaie.", "erreur");
      } else {
        messager("message-jour", `Peut-être enregistré (le serveur n’a pas répondu). ${SANS_VERIFICATION}`, "erreur");
      }
    } finally {
      if (encoreLa()) {
        reglageEnCours = false;
        rafraichirApresVerrou();
      }
    }
  }

  // ------------------------------------------- « Régler … » (serveur pro, lot 5b)
  //
  // Choix de Gwenaël (étape 4, planches 2, 3 et 7 du 25/10/2026) : chaque
  // appli se règle DANS SON ONGLET. Une ligne en haut de l'onglet dit qui la
  // voit ; « Régler Défi tables » ouvre une fenêtre avec la case de la classe,
  // les élèves en plus et les réglages de l'appli pour la classe. C'est la
  // seule porte : les cases ont quitté Réglages, « Élèves › ⋯ › Ce que
  // voit… » et la colonne « En plus » ont disparu. Règle du 22/10 gardée :
  // pour un élève, on ne fait qu'AJOUTER (ce que la classe a, il l'a).
  //
  // Propriétaire seulement, comme le serveur (classes.modifier et
  // eleves.acces). Rien n'est envoyé avant « Enregistrer » : la fenêtre
  // travaille sur un brouillon. À l'enregistrement, la classe d'abord
  // (classes.modifier : la liste des applis, puis les réglages de CETTE
  // appli), puis chaque élève dont les ajouts changent (eleves.acces, avec
  // « avant », l'état rangé tel que la page le connaît : si un autre onglet
  // l'a changé, le serveur refuse au lieu d'écraser — lot 3c). Un refus
  // n'arrête pas les autres élèves ; la fenêtre dit ce qui est passé et ce
  // qui ne l'est pas, et se remet sur l'état relu du serveur.
  //
  // Tout est construit par createElement et textContent : un prénom n'est
  // jamais du HTML, et aucun code d'élève n'est écrit ici.
  let reglage = null;          // le brouillon de la fenêtre ouverte, ou null
  let reglageEnCours = false;  // un « Enregistrer » est en route

  // ------------------------------------------------ l'appli Cours (lot « cours-appli », 08/11/2026)
  //
  // Le catalogue du livret (lib/cours.json, posé dans la page par PHP) et le
  // réglage de la classe (classes.reglages.cours) : les chapitres ouverts, les
  // fiches fermées (« sans »), les fiches du nouveau programme ouvertes
  // (« avec »). Rien d'ouvert au départ (choix de Gwenaël du 08/11/2026).
  // Une fiche commune à deux chapitres (4e-TRI-03 en 4e et en 3e) a un seul
  // identifiant : la fermer la ferme dans les deux.
  const COURS = (() => {
    try {
      const brut = JSON.parse(document.getElementById("cours-catalogue").textContent || "[]");
      return Array.isArray(brut) ? brut.filter(c => c && typeof c.id === "string" && Array.isArray(c.fiches)) : [];
    } catch (_) { return []; }
  })();
  const NIVEAUX_COURS = ["CM2", "6e", "5e", "4e", "3e"].filter(n => COURS.some(c => c.niveau === n));

  function coursDeLaClasse() {
    const brut = (classe && classe.reglages && classe.reglages.cours) || {};
    const liste = nom => new Set(Array.isArray(brut[nom]) ? brut[nom].filter(x => typeof x === "string") : []);
    return {chapitres: liste("chapitres"), sans: liste("sans"), avec: liste("avec")};
  }
  function copierCours(c) {
    return {chapitres: new Set(c.chapitres), sans: new Set(c.sans), avec: new Set(c.avec)};
  }
  // Les listes dans l'ordre du catalogue (celui que range le serveur).
  function coursEnvoye(c) {
    const chapitres = COURS.map(ch => ch.id).filter(id => c.chapitres.has(id));
    const fiches = [];
    COURS.forEach(ch => {
      ch.fiches.forEach(f => { if (!fiches.includes(f.id)) fiches.push(f.id); });
      if (ch.brevet && !fiches.includes(ch.brevet.id)) fiches.push(ch.brevet.id);
    });
    return {chapitres, sans: fiches.filter(id => c.sans.has(id)), avec: fiches.filter(id => c.avec.has(id))};
  }
  function memesCours(a, b) {
    if (!a || !b) return a === b;
    return JSON.stringify(coursEnvoye(a)) === JSON.stringify(coursEnvoye(b));
  }
  function ficheOuverte(c, fiche) {
    return fiche.nouveau ? c.avec.has(fiche.id) : !c.sans.has(fiche.id);
  }
  function texteCoursOuverts(c) {
    const n = COURS.filter(ch => c.chapitres.has(ch.id)).length;
    if (!n) return "aucun chapitre ouvert : la tuile « Mes cours » n’apparaît pas encore";
    return `${n} chapitre${n > 1 ? "s" : ""} ouvert${n > 1 ? "s" : ""}`;
  }
  // Le niveau proposé en premier dans la fenêtre : celui du premier chapitre
  // ouvert, sinon le chiffre du nom de la classe (« 306 » → 3e), sinon le
  // premier niveau du livret. Ce n'est qu'un filtre d'affichage.
  function niveauDeDepart(c) {
    const ouvert = COURS.find(ch => c.chapitres.has(ch.id));
    if (ouvert) return ouvert.niveau;
    const chiffre = /^\s*([3-6])/.exec((classe && classe.libelle) || "");
    if (chiffre && NIVEAUX_COURS.includes(`${chiffre[1]}e`)) return `${chiffre[1]}e`;
    return NIVEAUX_COURS[NIVEAUX_COURS.length - 1] || "";
  }
  // « 4e-TRI-01 » ne se coupe pas au tiret (trait d'union insécable).
  function insecable(texte) {
    return String(texte || "").replace(/-/g, "\u2011");
  }
  function lienVoir(url) {
    const lien = el("a", "", "Voir ↗");
    lien.href = url;
    lien.target = "_blank";
    lien.rel = "noopener";
    return lien;
  }
  function etiquetteCoursNiveau(niveau) {
    return el("span", "cours-niv", niveau);
  }

  // L'onglet Cours, à chaque changement d'onglet, de vue ou de classe : seuls
  // y restent la ligne « qui voit », la carte d'un onglet grisé, le message
  // et le panneau des cours (le reste de la vue de l'activité est caché par
  // la feuille de style, classe « vue-cours »).
  function poserCours() {
    $("vue-appli").classList.toggle("vue-cours", appliAffichee === "cours");
    dessinerCoursProf();
  }

  // L'onglet Cours : ce que voient les élèves, chapitre par chapitre (les
  // fiches fermées en gris, « Voir ↗ » ouvre la fiche dans un nouvel onglet).
  //
  // Lot « cours-appli-2 » (13/11/2026, choix de Gwenaël : la grille élèves ×
  // fiches devenait illisible) : un RÉSUMÉ. En tête, combien d'élèves ont
  // ouvert au moins une fiche cette semaine (depuis lundi, jour de La
  // Réunion) ; puis une ligne par chapitre, « ouvert par N élèves sur M »
  // (au moins une de ses fiches, ou son Entraînement brevet, depuis qu'on
  // les note), qui se déplie : ses fiches, chacune avec le nombre d'élèves
  // qui l'ont ouverte ; puis la grille complète (« Élève par élève »), à
  // déplier encore. Rien n'est déplié au départ ; ce qui l'est le reste tant
  // que la page est ouverte (par classe). « Ouvert » n'est ni « lu » ni
  // « compris » : la page ne dit jamais « lu ».
  // Lot « cours-appli-3 » (14/11/2026) : la vue ne change pas, mais un
  // élève qui a un chapitre EN PLUS y est compté sur ce chapitre — et
  // seulement les élèves qui voient un chapitre comptent pour lui (« ouvert
  // par 1 élève sur 2 » pour un chapitre ouvert à deux élèves). Qui voit
  // quoi vient du serveur (eleve.acces, classe + ajouts) : la page ne refait
  // pas la règle.
  const coursDeplies = new Set();
  const coursGrilles = new Set();
  function elevesDuCours() {
    return appliAffichee === "cours" ? ordreDeLaFeuille(eleves || []).filter(eleve => accesDe(eleve).applis.includes("cours")) : [];
  }
  function chapitresVusPar(eleve) {
    const cours = accesDe(eleve).reglages.cours;
    return new Set(cours && Array.isArray(cours.chapitres) ? cours.chapitres : []);
  }
  // Combien de ces élèves ont ouvert au moins une de ces fiches (un jour
  // `depuis` ou après, si on le donne).
  function combienOntOuvert(liste, fiches, depuis) {
    return liste.filter(eleve => fiches.some(id => {
      const jour = jourOuvert(eleve, id);
      return Boolean(jour) && (!depuis || jour >= depuis);
    })).length;
  }
  function ouvertesDeLEleve(eleve) {
    return eleve && eleve.ouvertes && typeof eleve.ouvertes === "object" ? Object.keys(eleve.ouvertes) : [];
  }
  function dessinerCoursProf() {
    const panneau = $("cours-prof");
    const montrer = Boolean(classe) && vue === "appli" && appliAffichee === "cours" && (parLaClasse("cours") || elevesDuCours().length > 0);
    panneau.hidden = !montrer;
    panneau.textContent = "";
    if (!montrer) return;
    const c = coursDeLaClasse();
    const liste = elevesDuCours();
    const total = liste.length;
    const deLaClasse = ch => parLaClasse("cours") && c.chapitres.has(ch.id);
    const quiVoit = ch => (deLaClasse(ch) ? liste : liste.filter(eleve => chapitresVusPar(eleve).has(ch.id)));
    panneau.append(el("h2", "", `Ce que voient les élèves de la ${classe.libelle}`));
    if (total) {
      const lundi = lundiDuJour(aujourdhuiSuivi());
      const semaine = liste.filter(eleve => ouvertesDeLEleve(eleve).some(id => {
        const jour = jourOuvert(eleve, id);
        return Boolean(jour) && jour >= lundi;
      })).length;
      const phrase = el("p", "cours-semaine");
      if (semaine) phrase.append("Cette semaine, ", el("b", "", `${semaine} élève${semaine > 1 ? "s" : ""} sur ${total}`),
        semaine > 1 ? " ont ouvert au moins une fiche." : " a ouvert au moins une fiche.");
      else phrase.append("Cette semaine, personne n’a encore ouvert de fiche.");
      panneau.append(phrase);
    }
    panneau.append(el("p", "sous", "Pour chaque élève et chaque fiche, seul le dernier jour où la fiche a été ouverte depuis « Mes cours » est gardé. Ouvrir une fiche n’est pas la lire."));
    const ouverts = COURS.filter(ch => deLaClasse(ch) || quiVoit(ch).length > 0);
    if (!ouverts.length) {
      panneau.append(el("p", "", droitClasse === "proprietaire"
        ? "Aucun chapitre ouvert. « Régler les cours » pour en ouvrir un."
        : "Aucun chapitre ouvert."));
      return;
    }
    ouverts.forEach(ch => {
      const cleChap = `${classe.id}:${ch.id}`;
      const deplie = coursDeplies.has(cleChap);
      const bloc = el("div", "cours-chap");
      const nb = ch.fiches.length;
      const vus = ch.fiches.filter(f => ficheOuverte(c, f)).length;
      // Les fiches que voit la classe, sous le numéro que voient les élèves.
      const colonnes = ch.fiches.filter(f => ficheOuverte(c, f)).map(f => ({id: f.id, n: String(f.n), titre: f.h1}));
      if (ch.brevet && !c.sans.has(ch.brevet.id)) colonnes.push({id: ch.brevet.id, n: "🎯", titre: nomBrevetProf(ch)});
      const tete = el("button", "cours-chap-tete");
      tete.type = "button";
      tete.setAttribute("aria-expanded", String(deplie));
      const nom = el("span", "nom");
      const voient = quiVoit(ch);
      const surCombien = voient.length;
      const enPlus = deLaClasse(ch) ? "" : ` · en plus pour ${surCombien} élève${surCombien > 1 ? "s" : ""}`;
      nom.append(etiquetteCoursNiveau(ch.niveau), ch.chapitre || ch.titre, " ", el("small", "", `· ${vus} fiche${vus > 1 ? "s" : ""} sur ${nb}${enPlus}`));
      tete.append(nom);
      if (surCombien) {
        const combien = el("span", "combien");
        const n = combienOntOuvert(voient, colonnes.map(col => col.id));
        if (n) combien.append("ouvert par ", el("b", "", `${n} élève${n > 1 ? "s" : ""}`), ` sur ${surCombien}`);
        else combien.append("pas encore ouvert");
        tete.append(combien);
      }
      tete.addEventListener("click", () => {
        if (coursDeplies.has(cleChap)) coursDeplies.delete(cleChap); else coursDeplies.add(cleChap);
        dessinerCoursProf();
      });
      bloc.append(tete);
      if (deplie) {
        const corps = el("div", "cours-chap-corps");
        if (ch.titre && ch.titre !== ch.chapitre) corps.append(el("p", "titre-long", ch.titre));
        const rangees = ch.fiches.map(f => ({id: f.id, titre: `${f.n}. ${f.h1}`, ids: insecable(f.ids), type: f.type, nouveau: f.nouveau, url: f.url, ouverte: ficheOuverte(c, f)}));
        if (ch.brevet) rangees.push({id: ch.brevet.id, titre: `🎯 ${nomBrevetProf(ch)}`, ids: "", type: "", nouveau: false, url: ch.brevet.url, ouverte: !c.sans.has(ch.brevet.id)});
        rangees.forEach(r => {
          const rangee = el("div", `cours-fiche${r.ouverte ? "" : " fermee"}`);
          const marque = el("span", "marque", r.ouverte ? "✓" : "–");
          marque.setAttribute("aria-label", r.ouverte ? "ouverte à la classe" : "fermée à la classe");
          const t = el("span", "t", r.titre);
          if (r.nouveau) t.append(el("span", "cours-nouveau", "Nouveau programme"));
          const precision = [r.type, r.ids].filter(Boolean).join(" · ");
          if (precision) t.append(" ", el("small", "", `· ${precision}`));
          rangee.append(marque, t);
          if (r.ouverte && surCombien) {
            const n = combienOntOuvert(voient, [r.id]);
            rangee.append(el("span", `ouvreurs${n ? "" : " personne"}`, n ? `${n} élève${n > 1 ? "s" : ""}` : "personne"));
          }
          rangee.append(lienVoir(r.url));
          corps.append(rangee);
        });
        if (surCombien && colonnes.length && combienOntOuvert(voient, colonnes.map(col => col.id))) {
          const grille = coursGrilles.has(cleChap);
          const bouton = el("button", "secondaire cours-grille-bouton", grille ? "Élève par élève ▴" : "Élève par élève ▾");
          bouton.type = "button";
          bouton.setAttribute("aria-expanded", String(grille));
          bouton.addEventListener("click", () => {
            if (coursGrilles.has(cleChap)) coursGrilles.delete(cleChap); else coursGrilles.add(cleChap);
            dessinerCoursProf();
          });
          corps.append(bouton);
          if (grille) {
            const ouvertures = tableauOuvertures(colonnes, voient);
            if (ouvertures) corps.append(ouvertures);
          }
        }
        bloc.append(corps);
      }
      panneau.append(bloc);
    });
  }
  // En 4e, pas de brevet : « Exercices type » (comme l'espace élève, 09/11/2026).
  function nomBrevetProf(ch) {
    return ch.niveau === "4e" ? "Exercices type" : "Entraînement brevet";
  }

  // Lot « cours-ouvertures » (10/11/2026, décidé par Gwenaël) : pour chaque
  // élève et chaque fiche, « ouverte le … » (le jour de la dernière
  // ouverture depuis « Mes cours ») ou rien — ni nombre de fois, ni durée,
  // jamais « lue ». Le jour vient du serveur (tableau, champ « ouvertes »),
  // c'est celui de La Réunion. Personne dans le chapitre : une phrase, pas
  // une grille vide.
  const JOUR_ISO = /^\d{4}-\d{2}-\d{2}$/;
  function jourOuvert(eleve, fiche) {
    const jour = eleve && eleve.ouvertes && typeof eleve.ouvertes === "object" ? eleve.ouvertes[fiche] : null;
    return typeof jour === "string" && JOUR_ISO.test(jour) ? jour : null;
  }
  function tableauOuvertures(colonnes, liste) {
    if (!liste.length || !colonnes.length) return null;
    if (!liste.some(eleve => colonnes.some(col => jourOuvert(eleve, col.id)))) {
      return el("p", "cours-personne", "Personne n’a encore ouvert de fiche de ce chapitre.");
    }
    const enveloppe = el("div", "cours-ouv-env");
    const table = el("table", "cours-ouv");
    const tete = el("tr", "");
    const coin = el("th", "", "Ouverte le");
    coin.scope = "col";
    tete.append(coin);
    colonnes.forEach(col => {
      const th = el("th", "", col.n);
      th.scope = "col";
      th.title = col.n === "🎯" ? col.titre : `${col.n}. ${col.titre}`;
      th.setAttribute("aria-label", col.n === "🎯" ? col.titre : `Fiche ${col.n}`);
      tete.append(th);
    });
    const thead = el("thead", "");
    thead.append(tete);
    const tbody = el("tbody", "");
    liste.forEach(eleve => {
      const ligne = el("tr", "");
      const nom = el("th", "", nomAffiche(eleve) || "sans prénom");
      nom.scope = "row";
      ligne.append(nom);
      colonnes.forEach(col => {
        const jour = jourOuvert(eleve, col.id);
        const td = el("td", "");
        if (jour) {
          td.append(el("span", "", `${jour.slice(8, 10)}/${jour.slice(5, 7)}`));
          td.title = `ouverte le ${jourLisible(jour)}`;
        }
        ligne.append(td);
      });
      tbody.append(ligne);
    });
    table.append(thead, tbody);
    enveloppe.append(table);
    return enveloppe;
  }

  // Le niveau (un filtre d'affichage) : vaut pour les chapitres de la
  // classe ET pour ceux en plus. Le nombre sur un bouton : les chapitres de
  // ce niveau ouverts à la classe (rien quand elle n'a pas l'appli).
  function dessinerNiveauxCours(corps, b) {
    const c = b.cours;
    const niveau = reglage.niveauCours;
    if (NIVEAUX_COURS.length > 1) {
      corps.append(el("h3", "", "Niveau"));
      const rangee = el("div", "cours-niveaux");
      rangee.setAttribute("role", "group");
      rangee.setAttribute("aria-label", "Niveau");
      NIVEAUX_COURS.forEach(n => {
        const bouton = el("button", "secondaire", n);
        bouton.type = "button";
        bouton.setAttribute("aria-pressed", String(n === niveau));
        const ouverts = b.classeOuverte ? COURS.filter(ch => ch.niveau === n && c.chapitres.has(ch.id)).length : 0;
        if (ouverts) bouton.textContent = `${n} · ${ouverts}`;
        bouton.addEventListener("click", () => { reglage.niveauCours = n; dessinerRegler(); });
        rangee.append(bouton);
      });
      corps.append(rangee);
    }
  }

  // La fenêtre « Régler les cours » : le niveau (un filtre), puis les
  // chapitres de ce niveau, chacun avec ses fiches à déplier. Rien ne part
  // avant « Enregistrer ».
  function dessinerReglerCours(corps, b) {
    const c = b.cours;
    const niveau = reglage.niveauCours;
    dessinerNiveauxCours(corps, b);
    const chapitres = COURS.filter(ch => ch.niveau === niveau);
    // Lot « cours-appli-2 » (choix de Gwenaël du 13/11/2026) : « Tout ouvrir »
    // et « Tout fermer » cochent ou décochent les chapitres du niveau affiché
    // — les cases des fiches ne bougent pas (celles du nouveau programme
    // restent à cocher une par une) ; rien ne part avant « Enregistrer ».
    const tous = el("div", "cours-tous");
    tous.append(el("h3", "", `Chapitres de ${niveau}`));
    if (chapitres.length) {
      const ouverts = chapitres.filter(ch => c.chapitres.has(ch.id)).length;
      [["Tout ouvrir", true, ouverts === chapitres.length], ["Tout fermer", false, ouverts === 0]].forEach(([mot, ouvrir, inutile]) => {
        const bouton = el("button", "secondaire", mot);
        bouton.type = "button";
        bouton.disabled = inutile;
        bouton.addEventListener("click", () => {
          chapitres.forEach(ch => { if (ouvrir) c.chapitres.add(ch.id); else c.chapitres.delete(ch.id); });
          dessinerRegler();
        });
        tous.append(bouton);
      });
    }
    corps.append(tous);
    if (!chapitres.length) corps.append(el("p", "aide", "Pas encore de chapitre écrit pour ce niveau."));
    chapitres.forEach(ch => corps.append(boiteCours(b, ch, true)));
    corps.append(el("p", "aide", "Un chapitre coché s’ouvre avec toutes ses fiches, sauf celles du nouveau programme (à cocher une par une). "
      + "« Tout ouvrir » et « Tout fermer » ne changent que les chapitres de ce niveau. "
      + "Une fiche commune à la 4e et à la 3e se ferme dans les deux chapitres."));
  }

  // La boîte d'un chapitre : sa case (pour la classe, si `avecCase`) ou son
  // nom seul, et « Les fiches ▾ » qui déplie ses fiches à cocher (« sans » /
  // « avec » de la classe). Correctif de cours-appli-3 (relecture Codex,
  // point 2) : sorti de dessinerReglerCours pour servir aussi quand la classe
  // n'a pas Cours (« Leurs fiches »). Les fiches d'un chapitre fermé à la
  // classe sont grisées, sauf si des élèves l'ont en plus (elles valent pour eux).
  function boiteCours(b, ch, avecCase) {
    const c = b.cours;
    const boite = el("div", "cours-boite");
    const tete = el("div", "cours-boite-tete");
    const vus = ch.fiches.filter(f => ficheOuverte(c, f)).length;
    const precision = `${insecable(ch.id)} · ${vus} fiche${vus > 1 ? "s" : ""} sur ${ch.fiches.length}`;
    // Lot « cours-appli-2 » : le nom court du chapitre, celui que voient les élèves.
    let nom;
    if (avecCase) {
      nom = caseACocher(ch.chapitre || ch.titre, c.chapitres.has(ch.id), coche => {
        if (coche) c.chapitres.add(ch.id); else c.chapitres.delete(ch.id);
        dessinerRegler();
      }, precision);
    } else {
      nom = el("p", "cours-boite-nom", ch.chapitre || ch.titre);
      nom.append(el("small", "", precision));
    }
    const deplie = reglage.deplies.has(`cours:${ch.id}`);
    const bouton = el("button", "secondaire", deplie ? "Les fiches ▴" : "Les fiches ▾");
    bouton.type = "button";
    bouton.setAttribute("aria-expanded", String(deplie));
    bouton.addEventListener("click", () => {
      if (deplie) reglage.deplies.delete(`cours:${ch.id}`); else reglage.deplies.add(`cours:${ch.id}`);
      dessinerRegler();
    });
    tete.append(nom, bouton);
    boite.append(tete);
    if (deplie) {
      const vivantes = (b.classeOuverte && c.chapitres.has(ch.id)) || (b.coursPlus && b.coursPlus.get(ch.id) && b.coursPlus.get(ch.id).size > 0);
      const fiches = el("div", `cours-fiches${vivantes ? "" : " eteintes"}`);
      const rangees = ch.fiches.map(f => ({id: f.id, nouveau: f.nouveau, titre: `${f.n}. ${f.h1}`, precision: [f.type, insecable(f.ids)].filter(Boolean).join(" · "), url: f.url}));
      if (ch.brevet) rangees.push({id: ch.brevet.id, nouveau: false, titre: `🎯 ${nomBrevetProf(ch)}`, precision: "", url: ch.brevet.url});
      rangees.forEach(r => {
        const rangee = el("div", "cours-fiche");
        const texte = document.createDocumentFragment();
        texte.append(r.titre);
        if (r.nouveau) texte.append(" ", el("span", "cours-nouveau", "Nouveau programme"));
        const ouverte = r.nouveau ? c.avec.has(r.id) : !c.sans.has(r.id);
        rangee.append(caseACocher(texte, ouverte, coche => {
          if (r.nouveau) { if (coche) c.avec.add(r.id); else c.avec.delete(r.id); }
          else if (coche) c.sans.delete(r.id); else c.sans.add(r.id);
          dessinerRegler();
        }, r.precision), lienVoir(r.url));
        fiches.append(rangee);
      });
      boite.append(fiches);
    }
    return boite;
  }

  // Correctif de cours-appli-3 (relecture Codex, point 2) : la classe n'a
  // pas Cours, des élèves en ont des chapitres en plus — leurs fiches se
  // règlent ici (les mêmes listes « sans » / « avec » que pour la classe,
  // envoyées seules, sans rouvrir l'appli à la classe). Seuls les chapitres
  // du niveau affiché qu'au moins un élève a en plus (dans le brouillon).
  function dessinerFichesEnPlus(corps, b) {
    const niveau = reglage.niveauCours;
    const leurs = COURS.filter(ch => ch.niveau === niveau && b.coursPlus.get(ch.id) && b.coursPlus.get(ch.id).size > 0);
    if (!leurs.length) return;
    corps.append(el("h3", "", "Leurs fiches"));
    corps.append(el("p", "aide", "Toutes les fiches de ces chapitres sont ouvertes, sauf celles du nouveau programme (à cocher une par une)."));
    leurs.forEach(ch => corps.append(boiteCours(b, ch, false)));
  }

  // ------------------------------- des chapitres en plus pour quelques élèves (lot « cours-appli-3 »)
  //
  // Choix de Gwenaël (question à choix du 14/11/2026) : « En plus pour
  // quelques élèves », comme SPLAT! et Coffres — sous ce qui est ouvert à
  // toute la classe, une ligne par chapitre fermé à la classe (du niveau
  // affiché), « Choisir… » déplie les élèves ; et un raccourci, « Tout le
  // niveau 4e », qui coche ou décoche d'un coup tous ces chapitres pour un
  // élève. On ajoute, on ne retire jamais rien : un chapitre ouvert à la
  // classe n'a pas de ligne, et l'ajout d'un élève qu'il recouvre est gardé
  // (D4). Rien ne part avant « Enregistrer » (eleves.acces, avec « avant »).
  // Les fiches fermées et les fiches du nouveau programme ouvertes de la
  // classe valent aussi pour ces chapitres (le serveur, acces_de_l_eleve).
  //
  // L'état : b.coursPlus, Map chapitre → Set des élèves qui l'ont en plus.
  function coursPlusDesEleves() {
    const parChapitre = new Map(COURS.map(ch => [ch.id, new Set()]));
    (eleves || []).forEach(eleve => {
      const ajout = ajoutDe(eleve, "cours");
      (ajout && Array.isArray(ajout.chapitres) ? ajout.chapitres : []).forEach(id => {
        if (parChapitre.has(id)) parChapitre.get(id).add(eleve.id);
      });
    });
    return parChapitre;
  }
  function coursPlusDe(b, id) {
    if (!b.coursPlus.has(id)) b.coursPlus.set(id, new Set());
    return b.coursPlus.get(id);
  }
  function dessinerCoursEnPlus(corps, b) {
    const niveau = reglage.niveauCours;
    const fermes = COURS.filter(ch => ch.niveau === niveau && !(b.classeOuverte && b.cours.chapitres.has(ch.id)));
    corps.append(el("h3", "", b.classeOuverte ? "En plus pour quelques élèves" : "Ou seulement pour quelques élèves"));
    if (!COURS.some(ch => ch.niveau === niveau)) return;
    if (!fermes.length) {
      corps.append(el("p", "aide", `Tous les chapitres de ${niveau} sont ouverts à la ${classe.libelle} : rien à ajouter.`));
      return;
    }
    corps.append(el("p", "aide", b.classeOuverte
      ? `Les chapitres de ${niveau} fermés à la ${classe.libelle}. Rien n’est retiré à un élève : on ajoute.`
      : `Ils ont « Mes cours » dans leur espace, avec les chapitres choisis ici.`));
    if (fermes.length > 1) corps.append(ligneNiveauCours(niveau, fermes));
    fermes.forEach(ch => corps.append(ligneChapitrePlus(ch)));
  }
  // Une ligne : « Les puissances · Rania, Lucas · Choisir… ».
  function ligneCoursPlus(cleLigne, quoi, qui, quandChange) {
    const ligne = el("details", "plus-ligne cours-plus");
    ligne.open = reglage.deplies.has(cleLigne);
    ligne.addEventListener("toggle", () => {
      if (ligne.open) reglage.deplies.add(cleLigne); else reglage.deplies.delete(cleLigne);
    });
    const resume = document.createElement("summary");
    const quiTexte = el("span", "qui");
    const noms = ordreDeLaFeuille(eleves || []).filter(eleve => qui.has(eleve.id));
    quiTexte.textContent = noms.length ? listeDePrenoms(noms) : "personne";
    quiTexte.classList.toggle("quelquun", noms.length > 0);
    resume.append(quoi, quiTexte, el("span", "choisir", "Choisir…"));
    const grille = grilleDesEleves(qui, () => {
      const touchee = document.activeElement;
      const idTouche = touchee && touchee.dataset ? touchee.dataset.eleve : null;
      quandChange();
      // Redessinée (le raccourci du niveau et les lignes se suivent), la
      // fenêtre rend le focus à la case touchée.
      if (idTouche) dessinerReglerEnGardant(cleLigne, idTouche); else dessinerRegler();
    });
    grille.querySelectorAll("input").forEach((uneCase, index) => {
      const eleve = ordreDeLaFeuille(eleves || [])[index];
      uneCase.dataset.ligne = cleLigne;
      if (eleve) uneCase.dataset.eleve = String(eleve.id);
    });
    ligne.append(resume, grille);
    return ligne;
  }
  function ligneChapitrePlus(ch) {
    const b = reglage.brouillon;
    const quoi = el("span", "quoi", ch.chapitre || ch.titre);
    return ligneCoursPlus(`cours-plus:${ch.id}`, quoi, coursPlusDe(b, ch.id), () => {});
  }
  // Le raccourci : un élève y est coché s'il a TOUS ces chapitres en plus ;
  // le cocher les lui donne tous, le décocher les lui retire tous.
  function ligneNiveauCours(niveau, fermes) {
    const b = reglage.brouillon;
    const aTout = eleve => fermes.every(ch => coursPlusDe(b, ch.id).has(eleve.id));
    const qui = new Set((eleves || []).filter(aTout).map(eleve => eleve.id));
    const quoi = el("span", "quoi", `Tout le niveau ${niveau}`);
    return ligneCoursPlus(`cours-plus-niveau:${niveau}`, quoi, qui, () => {
      (eleves || []).forEach(eleve => {
        const avait = aTout(eleve);
        const veut = qui.has(eleve.id);
        if (veut && !avait) fermes.forEach(ch => coursPlusDe(b, ch.id).add(eleve.id));
        if (!veut && avait) fermes.forEach(ch => coursPlusDe(b, ch.id).delete(eleve.id));
      });
    });
  }
  // Les élèves qui ont au moins un chapitre en plus de ce que la classe a
  // (pour la ligne du haut : « · en plus pour 2 élèves »).
  function elevesCoursEnPlus() {
    const c = coursDeLaClasse();
    const ouverteALaClasse = parLaClasse("cours");
    return (eleves || []).filter(eleve => {
      const ajout = ajoutDe(eleve, "cours");
      return Boolean(ajout) && Array.isArray(ajout.chapitres)
        && ajout.chapitres.some(id => COURS.some(ch => ch.id === id) && !(ouverteALaClasse && c.chapitres.has(id)));
    });
  }


  function nomDeLAppli(cle) {
    return (APPLIS.find(appli => appli.cle === cle) || {nom: cle}).nom;
  }

  // Un élève a-t-il un ajout pour cette appli (rangé par le serveur) ?
  function ajoutDe(eleve, cle) {
    const ajouts = eleve && eleve.ajouts;
    const ajout = ajouts && ajouts[cle];
    return ajout && typeof ajout === "object" && !Array.isArray(ajout) ? ajout : null;
  }

  // Ce numéro lui est-il ajouté ? Oui si l'appli lui est donnée entière ({}),
  // ou si la liste le nomme.
  function numeroAjoute(eleve, cle, liste, numero) {
    const ajout = ajoutDe(eleve, cle);
    if (!ajout) return false;
    if (!Object.keys(ajout).length) return true;
    return Array.isArray(ajout[liste.nom]) && ajout[liste.nom].includes(numero);
  }

  // L'état réel, d'après la classe et les élèves déjà lus : le point de
  // départ du brouillon, et ce à quoi on le compare à l'enregistrement.
  function etatReglage(cle) {
    const listes = {};
    (LISTES_PAR_ELEVE[cle] || []).forEach(liste => {
      listes[liste.nom] = new Set(numerosOuverts(classe.reglages, cle, liste) || liste.numeros.map(([numero]) => numero));
    });
    const entiers = new Set();
    const parNumero = {};
    (eleves || []).forEach(eleve => {
      if (ajoutDe(eleve, cle)) entiers.add(eleve.id);
      (LISTES_PAR_ELEVE[cle] || []).forEach(liste => liste.numeros.forEach(([numero]) => {
        const cleNumero = `${liste.nom}:${numero}`;
        if (!parNumero[cleNumero]) parNumero[cleNumero] = new Set();
        if (numeroAjoute(eleve, cle, liste, numero)) parNumero[cleNumero].add(eleve.id);
      }));
    });
    return {
      cle,
      classeOuverte: parLaClasse(cle),
      records: cle === "defi-tables" ? recordsOuvertsPourLaClasse() : null,
      // Lot 1 « la séance » (planche 7) : la durée et le palier de la classe,
      // puis ceux que le professeur a donnés à quelques élèves (eleve.reglages).
      calcul: cle === "defi-calcul" ? calculDeLaClasse() : null,
      cours: cle === "cours" ? coursDeLaClasse() : null,
      coursPlus: cle === "cours" ? coursPlusDesEleves() : null,
      // Solèy (étape 3, 18/12/2026) : quand il s'ouvre (0 à 3, voir
      // OUVERTURES_SOLEY).
      soley: cle === "soley" ? ouvertureDeLaClasse() : null,
      listes, entiers, parNumero
    };
  }

  // Solèy (étape 3, 18/12/2026, idée de Gwenaël) : QUAND le jeu s'ouvre aux
  // élèves de la classe — une seule question, trois choix. Rangé dans
  // classes.reglages.soley.ouverture (lib/applis.php, soley_fermeture : c'est
  // le SERVEUR qui applique la règle — tuile fermée, pas de billet, pas
  // d'écriture). 0 « toujours ouvert » (le défaut : rien d'écrit) ; 1 « après
  // une séance de Défi calcul » (le jour où l'élève en a fini une, heure de
  // La Réunion) ; « à la main » : 2 fermé, 3 ouvert, jusqu'à ce que le
  // professeur change.
  const SOLEY_TOUJOURS = 0, SOLEY_APRES_CALCUL = 1, SOLEY_MANUEL_FERME = 2, SOLEY_MANUEL_OUVERT = 3;
  function ouvertureDeLaClasse() {
    const r = (classe && classe.reglages && classe.reglages.soley) || {};
    return [SOLEY_APRES_CALCUL, SOLEY_MANUEL_FERME, SOLEY_MANUEL_OUVERT].includes(r.ouverture) ? r.ouverture : SOLEY_TOUJOURS;
  }
  // La ligne de l'onglet : en mots courts.
  function texteOuvertureSoley(valeur) {
    if (valeur === SOLEY_APRES_CALCUL) return "s’ouvre après une séance de Défi calcul";
    if (valeur === SOLEY_MANUEL_FERME) return "fermé en ce moment";
    if (valeur === SOLEY_MANUEL_OUVERT) return "ouvert en ce moment";
    return "toujours ouvert";
  }
  function choixOuvertureSoley() {
    const b = reglage.brouillon;
    const manuel = b.soley === SOLEY_MANUEL_FERME || b.soley === SOLEY_MANUEL_OUVERT;
    const aide = b.soley === SOLEY_APRES_CALCUL
      ? "Le jour où l’élève a fini une séance de Défi calcul, Solèy s’ouvre jusqu’à minuit. Avant, sa tuile dit : « Solèy s’ouvre après ta séance de Défi calcul. »"
      : manuel
        ? "Solèy reste comme tu le laisses, jusqu’à ce que tu changes. Fermé, sa tuile dit : « Solèy est fermé pour l’instant. »"
        : "Solèy est dans l’espace des élèves à tout moment.";
    const morceaux = choixRonds("regler-soley-ouverture", "Quand Solèy s’ouvre",
      [[SOLEY_TOUJOURS, "Toujours ouvert"], [SOLEY_APRES_CALCUL, "Après une séance de Défi calcul"], [SOLEY_MANUEL_FERME, "Je l’ouvre et je le ferme moi-même"]],
      manuel ? SOLEY_MANUEL_FERME : b.soley,
      n => {
        // Choisir « à la main » le laisse FERMÉ (le plus prudent), sauf s'il
        // était déjà ouvert à la main.
        b.soley = n === SOLEY_MANUEL_FERME ? (reglage.depart.soley === SOLEY_MANUEL_OUVERT ? SOLEY_MANUEL_OUVERT : SOLEY_MANUEL_FERME) : n;
        dessinerReglerEnGardant("regler-soley-ouverture");
      }, aide);
    enColonne(morceaux);
    if (manuel) {
      const interrupteur = caseACocher("Ouvert en ce moment", b.soley === SOLEY_MANUEL_OUVERT, coche => {
        b.soley = coche ? SOLEY_MANUEL_OUVERT : SOLEY_MANUEL_FERME;
      }, "Décoché : la tuile reste grisée dans l’espace des élèves.");
      interrupteur.classList.add("soley-maintenant");
      morceaux.splice(2, 0, interrupteur);
    }
    // Une classe sans Défi calcul : personne ne finira de séance.
    if (b.soley === SOLEY_APRES_CALCUL && !parLaClasse("defi-calcul")) {
      morceaux.push(el("p", "aide attention", `La ${classe.libelle} n’a pas Défi calcul : Solèy restera fermé à ceux qui ne l’ont pas.`));
    }
    return morceaux;
  }

  function copierEtat(etat) {
    const listes = {};
    Object.keys(etat.listes).forEach(nom => { listes[nom] = new Set(etat.listes[nom]); });
    const parNumero = {};
    Object.keys(etat.parNumero).forEach(cle => { parNumero[cle] = new Set(etat.parNumero[cle]); });
    return {cle: etat.cle, classeOuverte: etat.classeOuverte, records: etat.records, calcul: etat.calcul ? copierCalcul(etat.calcul) : null,
            cours: etat.cours ? copierCours(etat.cours) : null, soley: etat.soley,
            coursPlus: etat.coursPlus ? new Map([...etat.coursPlus].map(([id, qui]) => [id, new Set(qui)])) : null,
            listes, entiers: new Set(etat.entiers), parNumero};
  }

  // La ligne en haut de l'onglet : « ● Ouvert à toute la 405 · … » ou
  // « ● Ouvert à quelques élèves · Rania ». Un onglet que personne ne voit n'a
  // pas cette ligne : il a la carte « … est fermé à la 405 ». « Régler … »
  // pour le propriétaire seulement ; un collègue lit la ligne.
  function poserQuiVoit() {
    const ligne = $("qui-voit");
    const fermee = $("appli-fermee");
    const bouton = $("regler-appli");
    if (!classe || vue !== "appli") { ligne.hidden = true; fermee.hidden = true; $("cours-prof").hidden = true; return; }
    const cle = appliAffichee;
    // Lot S2 : « Ouvrir Défi calcul en mode professeur » (rien n'y est
    // enregistré : tous les droits l'ont).
    $("dc-mode-prof").hidden = cle !== "defi-calcul";
    const nom = nomDeLAppli(cle);
    const proprietaire = droitClasse === "proprietaire";
    const etat = $("qui-voit-etat");
    etat.textContent = "";
    $("regler-appli-mot").textContent = cle === "cours" ? "Régler les cours" : `Régler ${nom}`;
    bouton.setAttribute("aria-label", cle === "cours" ? "Régler les cours" : `Régler ${nom}`);
    bouton.hidden = !proprietaire;
    const point = el("i", "point");
    point.setAttribute("aria-hidden", "true");
    if (parLaClasse(cle)) {
      fermee.hidden = true;
      ligne.hidden = false;
      // Solèy (relecture Codex n°3, B8) : « Visible par toute la 405 · fermé
      // en ce moment » — la tuile est dans l'espace de chacun, et l'ouverture
      // du jeu se dit après (« Ouvert à toute la 405 · fermé » se contredisait).
      const fort = el("strong", "", cle === "soley" ? `Visible par toute la ${classe.libelle}` : `Ouvert à toute la ${classe.libelle}`);
      etat.append(point, fort);
      const details = detailsDeLaClasse(cle);
      if (details.length) etat.append(" ", el("span", "", `· ${details.join(" · ")}`));
      return;
    }
    const qui = ordreDeLaFeuille(eleves || []).filter(eleve => accesDe(eleve).applis.includes(cle));
    if (qui.length) {
      fermee.hidden = true;
      ligne.hidden = false;
      point.classList.add("quelques");
      etat.append(point, el("strong", "", "Ouvert à quelques élèves"), " ",
        el("span", "", `· ${listeDePrenoms(qui)}`));
      return;
    }
    // Personne : l'onglet est grisé, et dedans la carte (planche 7).
    ligne.hidden = true;
    fermee.hidden = false;
    $("af-titre").textContent = `${nom} est fermé à la ${classe.libelle}`;
    $("af-texte").textContent = proprietaire
      ? `Aucun élève de la ${classe.libelle} ne le voit dans son espace. Ouvre-le à toute la classe, ou seulement à quelques élèves.`
      : `Aucun élève de la ${classe.libelle} ne le voit dans son espace.`;
    $("af-toute").textContent = `Ouvrir à toute la ${classe.libelle}`;
    $("af-actions").hidden = !proprietaire;
    // Lot « cours-appli-3 » : Cours aussi, chapitre par chapitre.
    $("af-quelques").hidden = false;
    if (cle === "cours") $("af-texte").textContent = `Les élèves de la ${classe.libelle} n’ont pas « Mes cours » dans leur espace.`;
    // Pendant un enregistrement (le raccourci lui-même, ou la fenêtre), les
    // deux boutons attendent (correctif, point 2 : une seule écriture à la fois).
    ["af-toute", "af-quelques"].forEach(id => { $(id).disabled = reglageEnCours; });
  }

  // « Rania, Lucas, Alice et 2 autres » : trois prénoms au plus, sur une ligne.
  function listeDePrenoms(liste) {
    const noms = liste.map(eleve => nomAffiche(eleve) || "un élève sans prénom");
    if (noms.length <= 3) return noms.join(", ");
    const reste = noms.length - 3;
    return `${noms.slice(0, 3).join(", ")} et ${reste} autre${reste > 1 ? "s" : ""}`;
  }

  // Ce que dit la ligne après « Ouvert à toute la 405 » : les réglages de la
  // classe qui ne sont pas « tout », et combien d'élèves ont quelque chose en
  // plus — en mots courts.
  function detailsDeLaClasse(cle) {
    const details = [];
    if (cle === "defi-tables") details.push(recordsOuvertsPourLaClasse() ? "les records sont ouverts" : "sans les records");
    if (cle === "defi-calcul") details.push(...texteCalcul(calculDeLaClasse()));
    if (cle === "soley") details.push(texteOuvertureSoley(ouvertureDeLaClasse()));
    // Cours (lot « cours-appli-3 ») : rien pour la classe mais des élèves
    // en plus — la tuile apparaît pour eux, la ligne ne dit plus le contraire.
    const coursEnPlus = cle === "cours" ? elevesCoursEnPlus().length : 0;
    if (cle === "cours") {
      const c = coursDeLaClasse();
      details.push(coursEnPlus && !COURS.some(ch => c.chapitres.has(ch.id)) ? "aucun chapitre pour toute la classe" : texteCoursOuverts(c));
    }
    (LISTES_PAR_ELEVE[cle] || []).forEach(liste => {
      const ouverts = numerosOuverts(classe.reglages, cle, liste);
      if (!ouverts) return;
      if (liste.nom === "operations") {
        details.push(ouverts.map(numero => libelleDe(liste, numero).toLocaleLowerCase("fr")).join(", "));
      } else {
        // « mondes 1, 2, 5 », mais « niveau 2 » quand il n'y en a qu'un.
        details.push(ouverts.length > 1 ? `${liste.nom} ${ouverts.join(", ")}` : motDe(liste, ouverts[0]));
      }
    });
    const enPlus = (eleves || []).filter(eleve => (LISTES_PAR_ELEVE[cle] || []).some(liste => {
      const ouverts = numerosOuverts(classe.reglages, cle, liste);
      return ouverts && liste.numeros.some(([numero]) => !ouverts.includes(numero) && numeroAjoute(eleve, cle, liste, numero));
    })).length + coursEnPlus;
    if (enPlus) details.push(`en plus pour ${enPlus} élève${enPlus > 1 ? "s" : ""}`);
    return details;
  }

  // « Enquête », « Division » : le libellé d'un numéro.
  function libelleDe(liste, numero) {
    const trouve = liste.numeros.find(([n]) => n === numero);
    return trouve ? trouve[1] : String(numero);
  }

  function ouvrirRegler(cle) {
    if (!classe || droitClasse !== "proprietaire" || reglageEnCours) return;
    const depart = etatReglage(cle);
    reglage = {depart, brouillon: copierEtat(depart), classeId: classe.id, deplies: new Set()};
    messager("regler-message", "", "");
    dessinerRegler();
    occuperRegler(false);
    const boite = $("regler");
    if (!boite.open) boite.showModal();
  }

  // Fermée (Annuler, ✕ ou Échap), la fenêtre oublie son brouillon et ses
  // prénoms. Pendant un enregistrement, elle ne se ferme pas.
  function fermerRegler() {
    // (Lot « Autrement, élève par élève » : l'événement « close » peut
    // arriver après une réouverture — Safari le fait attendre : il ne vide
    // pas la fenêtre rouverte.)
    if ($("regler").open) return;
    reglage = null;
    ["regler-titre", "regler-sous", "regler-corps"].forEach(id => { $(id).textContent = ""; });
    messager("regler-message", "", "");
  }

  function caseACocher(texte, coche, quandChange, petit) {
    const etiquette = el("label", "case-a-cocher");
    const uneCase = document.createElement("input");
    uneCase.type = "checkbox";
    uneCase.checked = Boolean(coche);
    uneCase.addEventListener("change", () => quandChange(uneCase.checked, uneCase));
    // Le texte et sa précision dans un seul bloc, l'une sous l'autre (dans
    // l'étiquette en flex, la précision passait à droite du texte).
    const mots = el("span", "mots");
    mots.append(texte);
    if (petit) mots.append(el("small", "", petit));
    etiquette.append(uneCase, mots);
    return etiquette;
  }

  // La grille des élèves (ordre et numéros de la feuille prénom ↔ code).
  function grilleDesEleves(coches, quandChange, precision) {
    const grille = el("div", "grille-cases");
    ordreDeLaFeuille(eleves || []).forEach((eleve, index) => {
      const nom = nomAffiche(eleve);
      const texte = nom ? document.createTextNode(nom) : el("span", "sans-prenom", `n° ${index + 1} (sans prénom)`);
      grille.append(caseACocher(texte, coches.has(eleve.id), coche => {
        if (coche) coches.add(eleve.id); else coches.delete(eleve.id);
        quandChange();
      }, precision ? precision(eleve) : ""));
    });
    return grille;
  }

  // Le dessin de la fenêtre, d'après le brouillon (redessinée à chaque case
  // qui change ce qu'on montre : la case de la classe, un monde).
  function dessinerRegler() {
    if (!reglage || !classe) return;
    const b = reglage.brouillon;
    const cle = b.cle;
    const nom = nomDeLAppli(cle);
    const listes = LISTES_PAR_ELEVE[cle] || [];
    $("regler-titre").textContent = cle === "cours" ? "Régler les cours" : `Régler ${nom}`;
    $("regler-sous").textContent = cle === "cours"
      ? `Les chapitres et les fiches que trouvent les élèves de la ${classe.libelle} dans « Mes cours ».`
      : `Ce que trouvent les élèves de la ${classe.libelle} dans leur espace.`;
    const corps = $("regler-corps");
    corps.textContent = "";
    corps.append(caseACocher(`Ouvert à toute la ${classe.libelle}`, b.classeOuverte, coche => {
      b.classeOuverte = coche;
      dessinerRegler();
    }));
    corps.lastChild.classList.add("case-classe");
    // L'appli Cours : chapitres et fiches, pour la classe seulement.
    // Lot « cours-appli-3 » : puis les chapitres en plus pour quelques
    // élèves (ou seulement pour eux, quand la classe n'a pas l'appli).
    if (cle === "cours") {
      messager("regler-message", "", "");
      if (!reglage.niveauCours) reglage.niveauCours = niveauDeDepart(b.cours);
      if (b.classeOuverte) dessinerReglerCours(corps, b);
      else {
        // Correctif (relecture Codex, point 3) : vrai même quand quelques
        // élèves l'ont en plus — le pied dit qui le voit.
        corps.append(el("p", "aide", `« Mes cours » n’est pas ouvert à toute la ${classe.libelle}.`));
        dessinerNiveauxCours(corps, b);
      }
      dessinerCoursEnPlus(corps, b);
      if (!b.classeOuverte) {
        dessinerFichesEnPlus(corps, b);
        direQuiVoit();
      }
      return;
    }
    if (!b.classeOuverte) {
      // La classe ne l'a pas : l'appli ENTIÈRE pour quelques élèves (D3).
      corps.append(el("h3", "", "Ou seulement pour quelques élèves"));
      corps.append(el("p", "aide", `Ils ont ${nom} dans leur espace.`));
      corps.append(grilleDesEleves(b.entiers, direQuiVoit, eleve => {
        // Un ajout gardé alors que la classe a perdu l'appli (D4) peut ne
        // nommer que certains numéros : on le dit.
        const ajout = ajoutDe(eleve, cle);
        if (!ajout || !Object.keys(ajout).length || !b.entiers.has(eleve.id)) return "";
        const seulement = listes.map(liste => (ajout[liste.nom] || []).map(numero => motDe(liste, numero)).join(", ")).filter(Boolean);
        return seulement.length ? `seulement : ${seulement.join(" · ")}` : "";
      }));
      direQuiVoit();
      // Relecture Codex (point 3) : Défi calcul ouvert à quelques élèves
      // seulement — leur durée et leur palier se voient et se changent ici
      // (sinon, ceux de la classe).
      if (cle === "defi-calcul") {
        const c = b.calcul;
        // Fermée à la classe, sa durée et son palier ne se changent pas ici :
        // ceux du départ (les lignes se lisent par rapport à eux).
        c.minutes = reglage.depart.calcul.minutes;
        c.palier = reglage.depart.calcul.palier;
        corps.append(...autrementPourQuelquesEleves());
        corps.append(el("p", "aide", `Les autres : ${c.minutes} minutes, ${PALIERS_CALCUL[c.palier - 1][2].replace(/^J/, "j")}.`));
      }
      return;
    }
    messager("regler-message", "", "");
    // La classe l'a : ses réglages pour la classe, puis ce qui est fermé à la
    // classe, à ouvrir en plus à quelques élèves.
    if (cle === "defi-tables" || cle === "defi-calcul" || cle === "soley" || listes.length) corps.append(el("h3", "", "Pour la classe"));
    // Solèy (étape 3) : une seule question, quand il s'ouvre.
    if (cle === "soley") { corps.append(...choixOuvertureSoley()); return; }
    if (cle === "defi-tables") {
      corps.append(caseACocher("🏆 Les records", b.records, coche => { b.records = coche; },
        `Le concours de temps des Légendes des tables. Décoché : la ${classe.libelle} ne le voit pas et n’y apparaît pas.`));
    }
    if (cle === "defi-calcul") corps.append(...choixCalcul());
    listes.forEach(liste => corps.append(...casesDeLaClasse(cle, liste)));
    const fermes = [];
    listes.forEach(liste => liste.numeros.forEach(([numero]) => {
      if (!b.listes[liste.nom].has(numero)) fermes.push({liste, numero});
    }));
    if (cle === "defi-calcul") { corps.append(...autrementPourQuelquesEleves()); return; }
    if (!listes.length) {
      corps.append(el("p", "deja", `Toute la ${classe.libelle} le voit déjà.`));
      return;
    }
    corps.append(el("h3", "", cle === "splat" ? "Un monde en plus pour quelques élèves" : "En plus pour quelques élèves"));
    if (!fermes.length) {
      corps.append(el("p", "aide", cle === "splat"
        ? `Tous les mondes sont ouverts à la ${classe.libelle} : rien à ajouter.`
        : `Tout est ouvert à la ${classe.libelle} : rien à ajouter.`));
      return;
    }
    corps.append(el("p", "aide", `${cle === "splat" ? "Les mondes fermés" : "Ce qui est fermé"} à la ${classe.libelle}. Rien n’est retiré à un élève : on ajoute.`));
    fermes.forEach(({liste, numero}) => corps.append(lignePlus(cle, liste, numero)));
  }

  // Les cases de la classe pour une liste (les mondes en puces, comme
  // avant dans Réglages ; les niveaux et opérations en cases). La dernière
  // case cochée ne se décoche pas : une classe garde au moins un monde.
  function casesDeLaClasse(cle, liste) {
    const b = reglage.brouillon;
    const ouverts = b.listes[liste.nom];
    const titre = el("p", "titre-liste", liste.titre);
    titre.id = `regler-${cle}-${liste.nom}`;
    const groupe = el("div", cle === "splat" ? "puces-mondes" : "cases-ligne");
    groupe.setAttribute("role", "group");
    groupe.setAttribute("aria-labelledby", titre.id);
    liste.numeros.forEach(([numero, libelle]) => {
      const changer = (coche, uneCase) => {
        if (!coche && ouverts.size === 1) {
          uneCase.checked = true;
          messager("regler-message", DERNIER_NUMERO[liste.nom] || "Il en faut au moins un.", "erreur");
          return;
        }
        if (coche) ouverts.add(numero); else ouverts.delete(numero);
        messager("regler-message", "", "");
        dessinerRegler();
        const pareil = $("regler-corps").querySelector(`input[data-liste="${liste.nom}"][data-numero="${numero}"]`);
        if (pareil) pareil.focus();
      };
      if (cle === "splat") {
        const puce = el("label", `puce-monde${ouverts.has(numero) ? "" : " ferme"}`);
        puce.dataset.monde = String(numero);
        const uneCase = document.createElement("input");
        uneCase.type = "checkbox";
        uneCase.checked = ouverts.has(numero);
        uneCase.dataset.liste = liste.nom;
        uneCase.dataset.numero = String(numero);
        uneCase.addEventListener("change", () => changer(uneCase.checked, uneCase));
        const rond = el("i", "", String(numero));
        rond.setAttribute("aria-hidden", "true");
        puce.append(uneCase, rond, libelle);
        groupe.append(puce);
      } else {
        const etiquette = caseACocher(libelle, ouverts.has(numero), changer);
        const uneCase = etiquette.querySelector("input");
        uneCase.dataset.liste = liste.nom;
        uneCase.dataset.numero = String(numero);
        groupe.append(etiquette);
      }
    });
    return [titre, groupe];
  }

  // Lot 1 « la séance » de Défi calcul (12/11/2026, planche 7 validée) :
  // « Pour la classe », la durée d'une séance (10 ou 15 minutes) et jusqu'où
  // va l'appli (les bases, CM1, CM2, vers la 6e) ; puis « Autrement pour
  // quelques élèves » : une ligne par valeur différente de celle de la
  // classe, sur le modèle de lignePlus. Le choix de l'élève l'emporte.
  // « Nouveautés par séance » (lot F1) n'existe plus.
  const MINUTES_CALCUL = [10, 15];
  // Lot K1b « les bases en trois classes » (26/11/2026) : l'appli a six
  // étages, un par classe. Le réglage part au serveur sous le nom « etage »
  // (1 le CP … 6 vers la 6e : tout) ; l'ancien « palier » (1 à 4), encore dans
  // une ligne de la base, nous revient déjà traduit (lib/applis.php,
  // reglages_anciens_repris). Dans ce fichier, l'état de la fenêtre garde son
  // nom d'avant (`palier`, `elevePalier`) : c'est le numéro de l'étage.
  // Lot K2 « le professeur » (28/11/2026, planche K2-6) : le réglage se dit
  // en ceintures (« Jusqu'à quelle ceinture »), la classe à côté. Les
  // données ne changent pas : c'est toujours l'étage, de 1 à 6.
  const PALIERS_CALCUL = [[1, "Ceinture blanche-jaune · CP", "Ceinture blanche-jaune · CP"],
    [2, "Ceinture jaune · CE1", "Ceinture jaune · CE1"], [3, "Ceinture jaune-orange · CE2", "Ceinture jaune-orange · CE2"],
    [4, "Ceinture orange · CM1", "Ceinture orange · CM1"], [5, "Ceinture verte · CM2", "Ceinture verte · CM2"],
    [6, "Ceinture bleue · 6e", "Ceinture bleue · 6e"],
    // Lot 5e-A (02/12/2026) : « La 5e » s'est construite cachée. Lot « le
    // jour validé » (04/12/2026, choix de Gwenaël) : elle est finie, tout le
    // monde la voit — c'est le défaut.
    [7, "Ceinture violette · 5e", "Ceinture violette · 5e"],
    // Lot 4e-A1 (04/12/2026) : « La 4e » s'est construite cachée (une ligne
    // « en préparation » porte `true` en 4e place). Lot « ouvrir la 4e »
    // (06/12/2026, choix de Gwenaël) : elle est finie, tout le monde la
    // voit — c'est le défaut.
    [8, "Ceinture marron · 4e", "Ceinture marron · 4e"],
    // Lot 3e-A (08/12/2026) : « La 3e » se construit cachée, comme la 4e
    // l'a été — à choisir pour un élève (un compte d'essai) ou une classe ;
    // le défaut reste la 4e. Lot « ajouts de la 3e » (09/12/2026, choix de
    // Gwenaël) : elle est finie, tout le monde la voit — c'est le défaut.
    [9, "Ceinture noire · 3e", "Ceinture noire · 3e"],
    // Lot « la seconde » (09-10/12/2026) : « La seconde » se construit
    // cachée, comme la 3e l'a été ; le défaut reste la 3e. Lot « un seul ?
    // dans les flèches » (10/12/2026, choix de Gwenaël) : elle s'ouvre,
    // tout le monde la voit — c'est le défaut.
    [10, "Ceinture noire, 1er dan · seconde", "Ceinture noire, 1er dan · seconde"],
    // Lot « la première » (16/12/2026) : « La première » (spécialité) se
    // construit cachée, comme la seconde l'a été ; le défaut reste la
    // seconde.
    [11, "Ceinture noire, 2e dan · première", "Ceinture noire, 2e dan · première", true]];
  const minutesValable = n => (MINUTES_CALCUL.includes(n) ? n : 10);
  // Le plus haut réglage : la dernière ligne de la liste. Le défaut (« rien
  // d'écrit ») : le plus haut étage qui n'est pas en préparation — tout ce
  // qui est ouvert à tous. Pour ouvrir la 4e : retirer `true` de sa ligne,
  // 8 en tête des choix d'« etage » dans lib/applis.php, SEUILS.seance
  // .paliers à 8 dans defi_calcul_mon_parcours.js.
  const PALIER_CALCUL_HAUT = PALIERS_CALCUL.length;
  const PALIER_CALCUL_DEFAUT = Math.max(...PALIERS_CALCUL.filter(ligne => !ligne[3]).map(([n]) => n));
  const palierValable = n => (Number.isInteger(n) && n >= 1 && n <= PALIER_CALCUL_HAUT ? n : PALIER_CALCUL_DEFAUT);

  // Ce que la classe a (classe.reglages), et ce que chaque élève a de
  // différent (eleve.reglages, rangé à part par le serveur) : deux tables
  // élève → valeur. Un élève dont le choix est celui de la classe la suit.
  function calculDeLaClasse() {
    const r = (classe && classe.reglages && classe.reglages["defi-calcul"]) || {};
    const minutes = minutesValable(r.minutes);
    const palier = palierValable(r.etage);
    const eleveMinutes = new Map();
    const elevePalier = new Map();
    (eleves || []).forEach(eleve => {
      const propre = (eleve.reglages && eleve.reglages["defi-calcul"]) || {};
      if (MINUTES_CALCUL.includes(propre.minutes) && propre.minutes !== minutes) eleveMinutes.set(eleve.id, propre.minutes);
      if (Number.isInteger(propre.etage) && propre.etage >= 1 && propre.etage <= PALIER_CALCUL_HAUT && propre.etage !== palier) elevePalier.set(eleve.id, propre.etage);
    });
    // Lot « Je fais le point, sur réglage » (20/12/2026) : 1 ouvert, sinon
    // fermé (le défaut, rien d'écrit) — pour toute la classe seulement.
    const point = r.point === 1 ? 1 : 0;
    return {minutes, palier, point, eleveMinutes, elevePalier};
  }

  function copierCalcul(c) {
    return {minutes: c.minutes, palier: c.palier, point: c.point, eleveMinutes: new Map(c.eleveMinutes), elevePalier: new Map(c.elevePalier)};
  }

  // Les élèves réglés autrement que la classe (dans un état de la fenêtre).
  function autrementQueLaClasse(c) {
    const ids = new Set();
    c.eleveMinutes.forEach((valeur, id) => { if (valeur !== c.minutes) ids.add(id); });
    c.elevePalier.forEach((valeur, id) => { if (valeur !== c.palier) ids.add(id); });
    return ids;
  }

  // La ligne de l'onglet : « 10 minutes · jusqu'à la 6e · autrement pour 2 élèves ».
  function texteCalcul(c) {
    const morceaux = [`${c.minutes} minutes`, PALIERS_CALCUL[c.palier - 1][2].replace(/^J/, "j")];
    if (c.point === 1) morceaux.push("« Je fais le point » ouvert");
    const autrement = autrementQueLaClasse(c).size;
    if (autrement) morceaux.push(`autrement pour ${autrement} élève${autrement > 1 ? "s" : ""}`);
    return morceaux;
  }

  // Un groupe de boutons ronds (un seul choix), son titre et son aide.
  function choixRonds(id, titreTexte, options, valeur, quandChange, aideTexte) {
    const titre = el("p", "titre-liste", titreTexte);
    titre.id = id;
    const groupe = el("div", "cases-ligne choix-nombre");
    groupe.setAttribute("role", "radiogroup");
    groupe.setAttribute("aria-labelledby", id);
    options.forEach(([nombre, libelle]) => {
      const etiquette = el("label", "case-a-cocher");
      const rond = document.createElement("input");
      rond.type = "radio";
      rond.name = id;
      rond.value = String(nombre);
      rond.checked = valeur === nombre;
      rond.addEventListener("change", () => { if (rond.checked) quandChange(nombre); });
      etiquette.append(rond, el("span", "mots", libelle));
      groupe.append(etiquette);
    });
    return [titre, groupe, el("p", "aide", aideTexte)];
  }

  // Les six ceintures, l'une sous l'autre (planche K2-6).
  function enColonne(morceaux) {
    morceaux[1].classList.add("choix-colonne");
    return morceaux;
  }

  function choixCalcul() {
    const c = reglage.brouillon.calcul;
    // Changer la valeur de la classe redessine : les lignes « autrement »
    // sont les valeurs différentes de la nouvelle.
    return [
      ...choixRonds("regler-defi-calcul-minutes", "Durée d’une séance", MINUTES_CALCUL.map(n => [n, `${n} minutes`]), c.minutes,
        n => { c.minutes = n; dessinerReglerEnGardant("regler-defi-calcul-minutes"); },
        "15 minutes : plus de temps pour apprendre, pour une classe qui en a besoin."),
      ...enColonne(choixRonds("regler-defi-calcul-palier", "Jusqu’à quelle ceinture", PALIERS_CALCUL.map(([n, libelle]) => [n, libelle]), c.palier,
        n => { c.palier = n; dessinerReglerEnGardant("regler-defi-calcul-palier"); },
        "Tout est ouvert jusqu’à cette ceinture. Au-delà, l’élève ne voit pas les étages, et ce qu’il y a déjà gagné ne revient pas dans ses calculs du jour.")),
      ...choixRonds("regler-defi-calcul-point", "« Je fais le point »", [[0, "Fermé"], [1, "Ouvert"]], c.point,
        n => { c.point = n; dessinerReglerEnGardant("regler-defi-calcul-point"); },
        c.point === 1
          ? "À côté de « Commencer », l’élève (10 étoiles gagnées au moins) peut se lancer 10, 20 ou 30 calculs sans aide. Rien ne se gagne ni ne se perd. Tu vois ses points sur sa fiche."
          : "L’élève reste sur sa carte : pas de bouton « Je fais le point ».")
    ];
  }

  // Redessine la fenêtre et rend le focus au rond (ou à la case) touché.
  function dessinerReglerEnGardant(nom, valeur = null) {
    const actif = document.activeElement;
    const valeurActive = actif && actif.value;
    dessinerRegler();
    const selecteur = valeur !== null ? `input[data-ligne="${nom}"][data-eleve="${valeur}"]` : `input[name="${nom}"][value="${valeurActive}"]`;
    const pareil = $("regler-corps").querySelector(selecteur);
    if (pareil) pareil.focus();
  }

  // Lot « Autrement, élève par élève » (étape 5 du plan, planche C-1,
  // variante A, choix de Gwenaël du 15/12) : une ligne PAR ÉLÈVE réglé
  // autrement que la classe — « Dylan · jusqu’à la 4e · Changer… ».
  // « Changer… » déplie ses deux choix (sa ceinture, sa durée), la valeur
  // de la classe marquée « (la classe) » ; « Comme la classe » le rend à la
  // classe. Avant, une ligne par valeur DIFFÉRENTE de la classe : la
  // ceinture de la classe n'y était pas, et pour rendre un élève à la
  // classe il fallait le décocher dans une autre ligne, ce que rien ne
  // disait.
  const classeCourte = n => PALIERS_CALCUL[n - 1][1].split(" · ")[1];
  const auClasse = n => (/^C/.test(classeCourte(n)) ? `au ${classeCourte(n)}` : `à la ${classeCourte(n)}`);

  // « jusqu’à la 4e · 15 minutes » : ce que l'élève a de différent.
  function resumeEleve(c, id) {
    const morceaux = [];
    const palier = valeurPropre(c, "palier", id);
    const minutes = valeurPropre(c, "minutes", id);
    if (palier !== undefined) morceaux.push(`jusqu’${auClasse(palier)}`);
    if (minutes !== undefined) morceaux.push(`${minutes} minutes`);
    return morceaux.length ? morceaux.join(" · ") : "comme la classe";
  }

  // Redessine, puis rend le focus à ce qui portait la même marque.
  function dessinerReglerPuisFocus(marque) {
    dessinerRegler();
    const pareil = $("regler-corps").querySelector(`[data-focus="${marque}"]`);
    if (pareil) pareil.focus();
  }

  // La liste des ceintures d'un élève (« Jusqu’à »).
  function choixCeintureEleve(c, eleve) {
    const etiquette = el("label", "choix-eleve");
    etiquette.append(el("span", "titre-choix", "Jusqu’à quelle ceinture"));
    const liste = document.createElement("select");
    liste.dataset.focus = `palier-${eleve.id}`;
    const actuelle = valeurPropre(c, "palier", eleve.id) ?? c.palier;
    PALIERS_CALCUL.forEach(([n, libelle]) => {
      const option = document.createElement("option");
      option.value = String(n);
      option.textContent = `${libelle.replace(/^Ceinture /, "")}${n === c.palier ? " (la classe)" : ""}`;
      option.selected = n === actuelle;
      liste.append(option);
    });
    liste.addEventListener("change", () => {
      const n = Number(liste.value);
      if (n === c.palier) c.elevePalier.delete(eleve.id); else c.elevePalier.set(eleve.id, n);
      dessinerReglerPuisFocus(`palier-${eleve.id}`);
    });
    etiquette.append(liste);
    return etiquette;
  }

  // Les deux ronds de la durée d'un élève.
  function choixDureeEleve(c, eleve) {
    const titre = el("p", "titre-choix", "Durée d’une séance");
    titre.id = `regler-duree-${eleve.id}`;
    const groupe = el("div", "cases-ligne choix-nombre");
    groupe.setAttribute("role", "radiogroup");
    groupe.setAttribute("aria-labelledby", titre.id);
    const actuelle = valeurPropre(c, "minutes", eleve.id) ?? c.minutes;
    MINUTES_CALCUL.forEach(n => {
      const etiquette = el("label", "case-a-cocher");
      const rond = document.createElement("input");
      rond.type = "radio";
      rond.name = `regler-duree-${eleve.id}`;
      rond.value = String(n);
      rond.checked = actuelle === n;
      rond.dataset.focus = `minutes-${eleve.id}-${n}`;
      rond.addEventListener("change", () => {
        if (!rond.checked) return;
        if (n === c.minutes) c.eleveMinutes.delete(eleve.id); else c.eleveMinutes.set(eleve.id, n);
        dessinerReglerPuisFocus(`minutes-${eleve.id}-${n}`);
      });
      etiquette.append(rond, el("span", "mots", `${n} minutes${n === c.minutes ? " (la classe)" : ""}`));
      groupe.append(etiquette);
    });
    return [titre, groupe];
  }

  function autrementPourQuelquesEleves() {
    const c = reglage.brouillon.calcul;
    if (!reglage.ouvertsEleves) reglage.ouvertsEleves = new Set();
    // Les élèves réglés autrement, et ceux qu'on vient d'ajouter (encore
    // « comme la classe » tant qu'on n'a rien changé).
    const ids = autrementQueLaClasse(c);
    reglage.ouvertsEleves.forEach(id => ids.add(id));
    const lignes = ordreDeLaFeuille(eleves || []).filter(eleve => ids.has(eleve.id)).map(eleve => {
      const cleLigne = `eleve:${eleve.id}`;
      const ligne = el("details", "plus-ligne calcul-plus ligne-eleve");
      ligne.open = reglage.deplies.has(cleLigne);
      ligne.addEventListener("toggle", () => {
        if (ligne.open) reglage.deplies.add(cleLigne); else reglage.deplies.delete(cleLigne);
      });
      const resume = document.createElement("summary");
      const texte = resumeEleve(c, eleve.id);
      const qui = el("span", "qui", texte);
      qui.classList.toggle("quelquun", texte !== "comme la classe");
      resume.append(el("span", "quoi", nomAffiche(eleve)), qui, el("span", "choisir", "Changer…"));
      const rendre = el("button", "lien-rendre", "Comme la classe");
      rendre.type = "button";
      rendre.addEventListener("click", () => {
        c.eleveMinutes.delete(eleve.id);
        c.elevePalier.delete(eleve.id);
        reglage.ouvertsEleves.delete(eleve.id);
        reglage.deplies.delete(cleLigne);
        dessinerReglerPuisFocus("ajouter");
      });
      const corps = el("div", "choix-d-un-eleve");
      corps.append(choixCeintureEleve(c, eleve), ...choixDureeEleve(c, eleve), rendre);
      ligne.append(resume, corps);
      return ligne;
    });
    // « + Régler un élève autrement… » : les prénoms des autres élèves ; en
    // toucher un ouvre sa ligne.
    const ajouter = el("details", "plus-ligne ajouter-eleve");
    ajouter.open = reglage.deplies.has("ajouter");
    ajouter.addEventListener("toggle", () => {
      if (ajouter.open) reglage.deplies.add("ajouter"); else reglage.deplies.delete("ajouter");
    });
    const resumeAjout = document.createElement("summary");
    resumeAjout.dataset.focus = "ajouter";
    resumeAjout.append(el("span", "choisir", "+ Régler un élève autrement…"));
    const prenoms = el("div", "grille-prenoms");
    ordreDeLaFeuille(eleves || []).filter(eleve => !ids.has(eleve.id)).forEach(eleve => {
      const bouton = el("button", "prenom", nomAffiche(eleve));
      bouton.type = "button";
      bouton.addEventListener("click", () => {
        reglage.ouvertsEleves.add(eleve.id);
        reglage.deplies.add(`eleve:${eleve.id}`);
        reglage.deplies.delete("ajouter");
        dessinerReglerPuisFocus(`palier-${eleve.id}`);
      });
      prenoms.append(bouton);
    });
    if (!prenoms.childElementCount) prenoms.append(el("p", "aide", "Tous les élèves sont déjà dans la liste."));
    ajouter.append(resumeAjout, prenoms);
    const aide = lignes.length ? "Le choix de l’élève l’emporte sur celui de la classe." : "Tous les élèves suivent la classe.";
    return [el("h3", "", "Autrement pour quelques élèves"), el("p", "aide", aide), ...lignes, ajouter];
  }

  // La valeur propre d'un élève dans un état de la fenêtre (undefined : il
  // suit la classe).
  function valeurPropre(c, nom, id) {
    const table = nom === "minutes" ? c.eleveMinutes : c.elevePalier;
    return table.has(id) && table.get(id) !== c[nom] ? table.get(id) : undefined;
  }

  // Ce que la fenêtre envoie pour un élève : le paquet complet de sa colonne.
  // Relecture Codex (point 1) : seul ce que la fenêtre a CHANGÉ (brouillon
  // différent du départ) part, posé sur ses réglages ACTUELS (eleve.reglages,
  // remis à jour par un 409) — un palier donné dans un autre onglet n'est
  // pas effacé par une fenêtre qui ne touchait que la durée.
  function reglagesVoulus(eleve, c, d) {
    const actuels = eleve.reglages && typeof eleve.reglages === "object" && !Array.isArray(eleve.reglages) ? eleve.reglages : {};
    const propre = Object.assign({}, actuels["defi-calcul"] && typeof actuels["defi-calcul"] === "object" ? actuels["defi-calcul"] : {});
    // (Lot K1b : l'étage part sous le nom « etage ».)
    [["minutes", "minutes"], ["palier", "etage"]].forEach(([nom, envoye]) => {
      const voulu = valeurPropre(c, nom, eleve.id);
      if (voulu === valeurPropre(d, nom, eleve.id)) return;
      if (voulu === undefined) delete propre[envoye]; else propre[envoye] = voulu;
    });
    const tout = Object.assign({}, actuels);
    if (Object.keys(propre).length) tout["defi-calcul"] = propre; else delete tout["defi-calcul"];
    return tout;
  }

  function reglagesCanoniques(r) {
    const sortie = {};
    Object.keys(r || {}).sort().forEach(cle => {
      const reglage = r[cle];
      if (!reglage || typeof reglage !== "object") return;
      const copie = {};
      Object.keys(reglage).sort().forEach(nom => { copie[nom] = reglage[nom]; });
      if (Object.keys(copie).length) sortie[cle] = copie;
    });
    return JSON.stringify(sortie);
  }

  const DERNIER_NUMERO = {
    mondes: "Une classe garde au moins un monde ouvert.",
    niveaux: "Une classe garde au moins un niveau ouvert.",
    operations: "Une classe garde au moins une opération ouverte."
  };

  // Une ligne « ③ Enquête · Alice, Lucas · Choisir… » ; « Choisir… » déplie
  // les élèves dessous (un <details> : le clavier et le lecteur d'écran le
  // connaissent). Une ligne dépliée le reste quand la fenêtre se redessine.
  function lignePlus(cle, liste, numero) {
    const b = reglage.brouillon;
    const cleNumero = `${liste.nom}:${numero}`;
    if (!b.parNumero[cleNumero]) b.parNumero[cleNumero] = new Set();
    const qui = b.parNumero[cleNumero];
    const ligne = el("details", "plus-ligne");
    ligne.open = reglage.deplies.has(cleNumero);
    ligne.addEventListener("toggle", () => {
      if (ligne.open) reglage.deplies.add(cleNumero); else reglage.deplies.delete(cleNumero);
    });
    const resume = document.createElement("summary");
    const quoi = el("span", "quoi");
    if (cle === "splat") {
      const rond = el("span", "rond-monde", String(numero));
      rond.setAttribute("aria-hidden", "true");
      rond.style.background = COULEURS_MONDES[numero] || "#0b67b2";
      quoi.append(rond, libelleDe(liste, numero));
    } else {
      quoi.textContent = liste.nom === "niveaux" ? `Niveau ${numero}` : libelleDe(liste, numero);
    }
    const quiTexte = el("span", "qui");
    const poserQui = () => {
      const noms = ordreDeLaFeuille(eleves || []).filter(eleve => qui.has(eleve.id));
      quiTexte.textContent = noms.length ? listeDePrenoms(noms) : "personne";
      quiTexte.classList.toggle("quelquun", noms.length > 0);
    };
    poserQui();
    resume.append(quoi, quiTexte, el("span", "choisir", "Choisir…"));
    ligne.append(resume, grilleDesEleves(qui, poserQui));
    return ligne;
  }

  // Le pied, quand la classe n'a pas l'appli : qui la verra après
  // « Enregistrer ».
  function direQuiVoit() {
    if (!reglage) return;
    const b = reglage.brouillon;
    if (b.classeOuverte) return;
    // Cours (lot « cours-appli-3 ») : ceux qui ont au moins un chapitre en plus.
    const qui = ordreDeLaFeuille(eleves || []).filter(eleve => (b.cle === "cours"
      ? [...b.coursPlus.values()].some(ids => ids.has(eleve.id)) : b.entiers.has(eleve.id)));
    const nom = nomDeLAppli(b.cle);
    if (!qui.length) {
      messager("regler-message", `Personne ne verra ${nom}.`, "info");
      return;
    }
    const noms = qui.map(eleve => nomAffiche(eleve) || "un élève sans prénom");
    const sujet = noms.length === 1 ? noms[0]
      : noms.length <= 3 ? `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}` : `${noms.length} élèves`;
    messager("regler-message", `${sujet} ${noms.length > 1 ? "le voient" : "le voit"} dans ${noms.length > 1 ? "leur" : "son"} espace.`, "info");
  }

  // Ce qui part au serveur pour la classe : {applis?, reglages?, avant}, ou
  // null quand rien de la classe ne change. Les réglages de l'appli ne
  // partent que si la classe l'a (cachés, ils sont gardés tels quels).
  // Correctif (relecture Codex du 30/10, point 1) : « avant » — la liste des
  // applis et les réglages de CETTE appli tels que la page les croit rangés.
  // Un autre onglet les a changés entre-temps ? Le serveur refuse (409) au
  // lieu d'écraser (un monde refermé ailleurs serait rouvert, un Anzan
  // ajouté ailleurs retiré) : comme eleves.acces depuis le lot 3c.
  function changementsDeLaClasse(depart, b) {
    const charge = {};
    if (b.classeOuverte !== depart.classeOuverte) {
      const autres = ((classe && classe.applis) || []).filter(cle => cle !== b.cle);
      charge.applis = b.classeOuverte ? autres.concat([b.cle]) : autres;
    }
    if (b.classeOuverte) {
      const pourLAppli = {};
      if (b.cle === "defi-tables" && b.records !== depart.records) pourLAppli.records = b.records;
      if (b.cle === "defi-calcul" && b.calcul.minutes !== depart.calcul.minutes) pourLAppli.minutes = b.calcul.minutes;
      if (b.cle === "defi-calcul" && b.calcul.palier !== depart.calcul.palier) pourLAppli.etage = b.calcul.palier;
      if (b.cle === "defi-calcul" && b.calcul.point !== depart.calcul.point) pourLAppli.point = b.calcul.point;
      if (b.cle === "soley" && b.soley !== depart.soley) pourLAppli.ouverture = b.soley;
      // L'appli Cours : les trois listes partent ensemble dès que l'une change.
      if (b.cle === "cours" && !memesCours(b.cours, depart.cours)) Object.assign(pourLAppli, coursEnvoye(b.cours));
      (LISTES_PAR_ELEVE[b.cle] || []).forEach(liste => {
        const avant = [...depart.listes[liste.nom]].sort((x, y) => x - y);
        const apres = [...b.listes[liste.nom]].sort((x, y) => x - y);
        if (avant.join(",") !== apres.join(",")) pourLAppli[liste.nom] = apres;
      });
      if (Object.keys(pourLAppli).length) charge.reglages = {[b.cle]: pourLAppli};
    }
    // Correctif de cours-appli-3 (relecture Codex, point 2) : la classe sans
    // Cours, les fiches de ses élèves « en plus » — « sans » et « avec »
    // partent seuls (les chapitres de la classe ne sont pas touchés).
    if (!b.classeOuverte && b.cle === "cours" && !memesCours(b.cours, depart.cours)) {
      const {sans, avec} = coursEnvoye(b.cours);
      charge.reglages = {cours: {sans, avec}};
    }
    if (!Object.keys(charge).length) return null;
    charge.avant = avantDeLaClasse(b.cle);
    return charge;
  }

  // L'état de la classe tel que la page le connaît, pour « avant » : sa
  // liste d'applis, et les réglages d'une appli (« {} » quand tout est
  // ouvert, comme tableau les rend).
  function avantDeLaClasse(cle) {
    const reglages = (classe && classe.reglages) || {};
    const reglage = reglages[cle];
    return {
      applis: ((classe && classe.applis) || []).slice(),
      reglages: {[cle]: reglage && typeof reglage === "object" && !Array.isArray(reglage) ? reglage : {}}
    };
  }

  // Un 409 de la classe porte son état vrai (applis, reglages) : posé tout
  // de suite dans la page — même si la relecture qui suit ne passe pas, le
  // prochain « avant » sera juste.
  function poserEtatDeClasse(donnees) {
    if (!classe || !donnees) return;
    if (Array.isArray(donnees.applis)) classe.applis = donnees.applis.filter(cle => typeof cle === "string");
    if (donnees.reglages && typeof donnees.reglages === "object" && !Array.isArray(donnees.reglages)) classe.reglages = donnees.reglages;
    // Lot B2 : la liste du jour vraie, qui part avec un 409.
    if (Array.isArray(donnees.jour)) classe.jour = donnees.jour.filter(cle => typeof cle === "string");
    // Lot B3 : les portes possibles vraies (celles de la classe et celles de
    // quelques élèves), et celles de la classe seule — voir portesDuJour.
    poserPortesDeClasse(donnees);
  }

  // Un 409 d'un élève porte ses ajouts vrais (et ce qu'il voit) : posés sur
  // l'élève de la page (relecture Codex, point 5 : avant, le contenu du 409
  // n'était pas appliqué, et une relecture en panne laissait l'ancien).
  //
  // Correctif après la relecture Codex (point 6) : aussi la réponse d'un envoi
  // RÉUSSI (avant, elle était jetée : une relecture ratée laissait l'ancien
  // accès), sur toutes les listes déjà lues ; et les portes du jour de sa
  // classe (« classe_portes »), seulement si c'est encore la classe ouverte.
  function poserAccesDeLEleve(eleve, donnees) {
    if (!eleve || !donnees) return;
    if (donnees.ajouts && typeof donnees.ajouts === "object" && !Array.isArray(donnees.ajouts)) eleve.ajouts = donnees.ajouts;
    if (donnees.acces && typeof donnees.acces === "object" && Array.isArray(donnees.acces.applis)) eleve.acces = donnees.acces;
    reporterAccesDeLaListe([eleve]);
    const portes = donnees.classe_portes;
    if (classe && portes && typeof portes === "object" && portes.classe_id === classe.id) poserPortesDeClasse(portes);
  }

  // Deux états d'ajouts disent-ils la même chose ? Lus comme ajoutsApres
  // les lit (listes triées, vides écartées), clés rangées.
  function ajoutsCanoniques(ajouts) {
    const sortie = {};
    Object.keys(ajouts || {}).sort().forEach(cle => {
      const ajout = ajouts[cle];
      if (!ajout || typeof ajout !== "object" || Array.isArray(ajout)) return;
      const copie = {};
      Object.keys(ajout).sort().forEach(nom => {
        // Des numéros (mondes, niveaux) ou des chapitres du livret (Cours) :
        // « a - b » ne range pas des textes.
        if (Array.isArray(ajout[nom]) && ajout[nom].length) copie[nom] = [...new Set(ajout[nom])].sort((a, b) => (typeof a === "number" && typeof b === "number" ? a - b : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0));
      });
      if (Object.keys(ajout).length && !Object.keys(copie).length) return;
      sortie[cle] = copie;
    });
    return JSON.stringify(sortie);
  }

  function memesAjouts(a, b) {
    return ajoutsCanoniques(a) === ajoutsCanoniques(b);
  }

  // Après une relecture : ce que la fenêtre voulait pour la classe est-il
  // en place ? (La case de la classe si la liste des applis est partie ;
  // les records et chaque liste envoyés.) Sert quand la réponse de l'écriture
  // s'est perdue (point 6) : en place = enregistré, sinon à refaire.
  function classeConforme(pourLaClasse, b, neuf) {
    if (pourLaClasse.applis && neuf.classeOuverte !== b.classeOuverte) return false;
    const voulu = pourLaClasse.reglages && pourLaClasse.reglages[b.cle];
    if (!voulu) return true;
    if ("records" in voulu && neuf.records !== b.records) return false;
    if ("minutes" in voulu && neuf.calcul.minutes !== b.calcul.minutes) return false;
    if ("etage" in voulu && neuf.calcul.palier !== b.calcul.palier) return false;
    if ("point" in voulu && neuf.calcul.point !== b.calcul.point) return false;
    if ("ouverture" in voulu && neuf.soley !== b.soley) return false;
    if (("chapitres" in voulu || "sans" in voulu || "avec" in voulu) && !memesCours(neuf.cours, b.cours)) return false;
    return Object.keys(voulu).every(nom => {
      if (nom === "records" || nom === "minutes" || nom === "etage" || nom === "point" || nom === "ouverture" || nom === "chapitres" || nom === "sans" || nom === "avec") return true;
      const a = [...b.listes[nom]].sort((x, y) => x - y).join(",");
      const c = [...(neuf.listes[nom] || [])].sort((x, y) => x - y).join(",");
      return a === c;
    });
  }

  // Les gestes d'un élève (ce que le brouillon change pour lui), dans la
  // partie de la fenêtre qu'on voit : l'appli entière quand la classe ne
  // l'a pas ; sinon, les numéros fermés à la classe (dans le brouillon).
  // Ce qu'on ne voit pas n'est pas touché : un ajout « rattrapé » par la
  // classe est gardé (D4).
  function gestesDe(eleve, depart, b) {
    const gestes = [];
    // Lot « cours-appli-3 » : les chapitres fermés à la classe (tous, si elle
    // n'a pas l'appli), tous niveaux confondus — le niveau affiché n'est
    // qu'un filtre. Un chapitre ouvert à la classe n'est pas touché (D4).
    if (b.cle === "cours") {
      COURS.forEach(ch => {
        if (b.classeOuverte && b.cours.chapitres.has(ch.id)) return;
        const avait = Boolean(depart.coursPlus && depart.coursPlus.get(ch.id) && depart.coursPlus.get(ch.id).has(eleve.id));
        const veut = Boolean(b.coursPlus && b.coursPlus.get(ch.id) && b.coursPlus.get(ch.id).has(eleve.id));
        if (avait !== veut) gestes.push({cle: "cours", chapitre: ch.id, ouvre: veut});
      });
      return gestes;
    }
    if (!b.classeOuverte) {
      const avait = depart.entiers.has(eleve.id);
      const veut = b.entiers.has(eleve.id);
      if (avait !== veut) gestes.push({cle: b.cle, ouvre: veut});
      return gestes;
    }
    (LISTES_PAR_ELEVE[b.cle] || []).forEach(liste => liste.numeros.forEach(([numero]) => {
      if (b.listes[liste.nom].has(numero)) return;
      const cleNumero = `${liste.nom}:${numero}`;
      const avait = Boolean(depart.parNumero[cleNumero] && depart.parNumero[cleNumero].has(eleve.id));
      const veut = Boolean(b.parNumero[cleNumero] && b.parNumero[cleNumero].has(eleve.id));
      if (avait !== veut) gestes.push({cle: b.cle, liste: liste.nom, numero, ouvre: veut});
    }));
    return gestes;
  }

  function occuperRegler(occupe) {
    const corps = $("regler-corps");
    corps.setAttribute("aria-busy", String(occupe));
    corps.querySelectorAll("input, summary").forEach(champ => {
      if (champ.tagName === "INPUT") champ.disabled = occupe;
      else champ.tabIndex = occupe ? -1 : 0;
    });
    ["regler-enregistrer", "regler-annuler", "regler-croix"].forEach(id => { $(id).disabled = occupe; });
  }

  // Un appel borné dans le temps : passé DELAI_ACCES_MS, l'attente s'arrête
  // et la page dit que le serveur ne répond pas (il a peut-être écrit :
  // tout est relu après).
  // Correctif 5e-A (relecture de Codex du 02/12) : quand un envoi touche
  // l'étage de Défi calcul, il dit combien de ceintures cette page sait
  // afficher (« etages ») ; le serveur refuse qu'une page qui ne le dit pas
  // (d'avant le lot 5e-A) change un étage au-delà de la 6e.
  function avecEtages(...reglages) {
    const touche = reglages.some(r => r && r["defi-calcul"] && r["defi-calcul"].etage !== undefined);
    return touche ? {etages: PALIER_CALCUL_HAUT} : {};
  }
  async function appelBorne(action, corps) {
    const garde = new AbortController();
    const minuteur = setTimeout(() => garde.abort(), DELAI_ACCES_MS);
    try {
      return await api(action, corps, {signal: garde.signal});
    } catch (erreur) {
      if (erreur.name === "AbortError" || erreur.name === "TypeError") {
        const muet = new Error("Le serveur ne répond pas.");
        muet.statut = 0;
        throw muet;
      }
      throw erreur;
    } finally {
      clearTimeout(minuteur);
    }
  }

  // La relecture qui suit un enregistrement, bornée elle aussi (correctif,
  // point 4) : avant, un « tableau » qui ne répondait pas laissait la fenêtre
  // grisée pour toujours. Vrai si la classe est relue, faux sinon.
  async function relireBornee(classeId) {
    const garde = new AbortController();
    const minuteur = setTimeout(() => garde.abort(), DELAI_ACCES_MS);
    try {
      return Boolean(await ouvrirClasse(classeId, {signal: garde.signal}));
    } catch (_) {
      return false;
    } finally {
      clearTimeout(minuteur);
    }
  }

  // Le mot de la fin, quand la relecture n'a pas pu se faire (point 4).
  const SANS_VERIFICATION = "La vérification n’a pas pu se faire : recharge la page pour voir l’état.";

  async function enregistrerRegler() {
    if (!reglage || reglageEnCours || !classe || droitClasse !== "proprietaire") return;
    const {depart, brouillon: b, classeId} = reglage;
    const nom = nomDeLAppli(b.cle);
    const libelle = classe.libelle;
    const pourLaClasse = changementsDeLaClasse(depart, b);
    const aChanger = (eleves || []).map(eleve => ({eleve, gestes: gestesDe(eleve, depart, b)}))
      .filter(({gestes}) => gestes.length);
    // Lot 1 « la séance » : les élèves de Défi calcul réglés autrement (ou
    // rendus à la classe) — eleves.reglages, un appel chacun.
    // Relecture Codex (point 3) : aussi quand l'appli n'est ouverte qu'à
    // quelques élèves.
    const aRegler = b.cle === "defi-calcul"
      ? (eleves || []).map(eleve => ({eleve, reglages: reglagesVoulus(eleve, b.calcul, depart.calcul)}))
        .filter(({eleve, reglages}) => reglagesCanoniques(reglages) !== reglagesCanoniques(eleve.reglages))
      : [];
    if (!pourLaClasse && !aChanger.length && !aRegler.length) { $("regler").close(); return; }
    if (pourLaClasse && pourLaClasse.applis && !lesApplisConnues(pourLaClasse.applis).length) {
      messager("regler-message", "Une classe garde au moins une activité.", "erreur");
      return;
    }
    if (pourLaClasse && pourLaClasse.applis && !b.classeOuverte && !await demander(
      `Retirer ${nom} de la classe ${libelle} ? La tuile disparaît de l’espace des élèves`
      + `${aChanger.length || depart.entiers.size ? " (sauf ceux qui l’ont en plus)" : ""}. `
      + (b.cle === "cours" ? "" : `Leur travail reste enregistré : rien n’est effacé.`),
      null, {oui: "Retirer de la classe"})) {
      return;
    }
    // La fenêtre a pu être fermée, ou la classe changée, pendant la question.
    if (!reglage || reglage.brouillon !== b || !classe || classe.id !== classeId) return;
    const session = generation;
    const encoreLa = () => generation === session && Boolean(jeton);
    // La classe ouverte est-elle toujours celle de la fenêtre ? (Supprimée
    // ou plus partagée pendant l'envoi : quitterLaClasse l'a refermée.)
    const memeClasse = () => Boolean(classe) && classe.id === classeId;
    reglageEnCours = true;
    occuperRegler(true);
    messager("regler-message", "Enregistrement…", "info");
    // Le verrou est rendu dans un finally gardé par la génération (point 4) :
    // quoi qu'il arrive, la fenêtre se libère — sauf si la page a changé de
    // session entre-temps (oublierEtat l'a déjà rendu, pour la session neuve).
    try {
      let classeEcrite = false;
      let erreurClasse = null;   // refusée (statut reçu) ou sans réponse (statut 0)
      let coupe = null;          // un 401 : la session est finie
      const reussis = [];        // écrits, réponse reçue
      const rates = [];          // {eleve, erreur} : refusés, ou sans réponse (statut 0)
      if (pourLaClasse) {
        try {
          // (Correctif 5e-A : « etages », le nombre de ceintures que cette page sait
          // afficher, quand elle change l'étage de Défi calcul — une page qui ne
          // le dit pas ne peut pas changer un étage qu'elle ne montre pas.)
          const reponse = await appelBorne("classes.modifier", Object.assign({classe_id: classeId}, pourLaClasse, avecEtages(pourLaClasse.reglages)));
          classeEcrite = true;
          // Correctif B3 (Codex, point 6) : les portes du jour d'après l'écriture.
          if (encoreLa() && memeClasse()) poserPortesDeClasse(reponse);
        } catch (erreur) {
          if (erreur.statut === 401) coupe = erreur;
          else {
            erreurClasse = erreur;
            if (erreur.statut === 409 && encoreLa() && memeClasse()) poserEtatDeClasse(erreur.donnees);
          }
        }
      }
      // La classe refusée : on n'envoie rien pour les élèves (le brouillon
      // formait un tout — « seulement pour Rania » n'a de sens que si la
      // classe est bien fermée).
      if (!coupe && !erreurClasse) {
        for (const {eleve, gestes} of aChanger) {
          if (!encoreLa() || !memeClasse()) break;
          let ajouts = eleve.ajouts || {};
          gestes.forEach(geste => { ajouts = ajoutsApres(ajouts, geste); });
          try {
            const reponse = await appelBorne("eleves.acces", {eleve_id: eleve.id, avant: eleve.ajouts || {}, ajouts});
            reussis.push(eleve);
            // Correctif B3 (Codex, point 6) : la réponse n'est plus jetée — ce
            // que voit l'élève, et les portes du jour de sa classe, tiennent même
            // si la relecture qui suit échoue. Vérifié APRÈS l'attente : la
            // classe ouverte est-elle toujours la sienne ?
            if (encoreLa() && memeClasse()) poserAccesDeLEleve(eleve, reponse);
          } catch (erreur) {
            if (erreur.statut === 401) { coupe = erreur; break; }
            if (erreur.statut === 409 && encoreLa() && memeClasse()) poserAccesDeLEleve(eleve, erreur.donnees);
            rates.push({eleve, erreur, ajouts});
          }
        }
        for (const {eleve, reglages} of aRegler) {
          if (coupe || !encoreLa() || !memeClasse()) break;
          try {
            await appelBorne("eleves.reglages", Object.assign({eleve_id: eleve.id, avant: eleve.reglages || {}, reglages}, avecEtages(eleve.reglages, reglages)));
            if (!reussis.includes(eleve)) reussis.push(eleve);
          } catch (erreur) {
            if (erreur.statut === 401) { coupe = erreur; break; }
            if (erreur.statut === 409 && encoreLa() && erreur.donnees && erreur.donnees.reglages) eleve.reglages = erreur.donnees.reglages;
            rates.push({eleve, erreur, reglages});
          }
        }
      }
      // Déconnecté (et peut-être reconnecté) pendant l'envoi : cette réponse
      // n'est plus à cette page. Elle ne touche ni la fenêtre, ni l'état, ni
      // la session neuve — un vieux 401 ne la déconnecte pas (relecture du
      // lot 3d). oublierEtat a déjà remis reglageEnCours à faux.
      if (!encoreLa()) return;
      if (coupe) { surErreur(coupe, "regler-message"); return; }
      if (!memeClasse()) return;
      // Tout relire : la classe, ses élèves, ce que chacun voit (le serveur a
      // pu ranger autrement, un autre onglet a pu écrire). Bornée (point 4) ;
      // et si elle ne passe pas, rien n'est redessiné dessus (point 5).
      const relu = await relireBornee(classeId);
      if (!encoreLa()) return;
      if (!memeClasse()) return;
      const neuf = relu ? etatReglage(b.cle) : null;
      // Le bilan (point 6) : « refusé » (un statut reçu) n'est pas
      // « sans réponse » (statut 0). Sans réponse mais relu : ce qui est en
      // place est enregistré, le reste est à refaire ; pas relu : peut-être.
      const fait = [];
      const manques = [];
      let incertain = false;
      let finDite = false;   // la phrase de la classe changée ailleurs dit déjà « la fenêtre montre l'état actuel »
      const phrase = texte => (/[.!?…]$/.test(texte) ? texte : `${texte}.`);
      const prenomDe = eleve => nomAffiche(eleve) || "un élève sans prénom";
      if (pourLaClasse) {
        const sansReponse = erreurClasse && !erreurClasse.statut;
        if (classeEcrite) fait.push(`la ${libelle}`);
        else if (sansReponse && neuf && classeConforme(pourLaClasse, b, neuf)) {
          // Écrite, la réponse perdue : confirmée par la relecture. Les
          // élèves, eux, n'ont pas été envoyés (la classe n'avait pas
          // répondu) : ils restent à faire, la fenêtre le dit.
          fait.push(`la ${libelle}`);
          // Relecture Codex (point 2) : les réglages des élèves aussi.
          const pasEnvoyes = [];
          aChanger.concat(aRegler).forEach(({eleve}) => { if (!pasEnvoyes.includes(eleve)) pasEnvoyes.push(eleve); });
          if (pasEnvoyes.length) manques.push(`Pas enregistré pour ${pasEnvoyes.map(prenomDe).join(", ")} : la ${libelle} n’avait pas répondu.`);
        }
        else if (erreurClasse && erreurClasse.statut === 409) {
          // Un autre onglet a changé la classe (point 1) : rien n'est parti,
          // ni pour elle ni pour les élèves ; la fenêtre, relue, le dit.
          finDite = relu;
          manques.push(relu
            ? `La ${libelle} a été changée ailleurs : la fenêtre montre l’état actuel, refais ton réglage.`
            : `La ${libelle} a été changée ailleurs : rien n’est enregistré.`);
        }
        else if (!sansReponse) manques.push(phrase(`Rien d’enregistré pour la ${libelle} : ${raisonDe(erreurClasse)}`));
        else if (neuf) manques.push(phrase(`Pas enregistré pour la ${libelle} : ${raisonDe(erreurClasse)}`));
        else { incertain = true; manques.push(`Peut-être enregistré pour la ${libelle} (le serveur n’a pas répondu).`); }
      }
      const confirmes = reussis.slice();
      rates.forEach(({eleve, erreur, ajouts, reglages}) => {
        const sansReponse = !erreur.statut;
        if (sansReponse && neuf) {
          const relue = (eleves || []).find(autre => autre.id === eleve.id);
          const enPlace = relue && (reglages ? reglagesCanoniques(relue.reglages) === reglagesCanoniques(reglages) : memesAjouts(relue.ajouts || {}, ajouts));
          if (enPlace) { if (!confirmes.includes(eleve)) confirmes.push(eleve); return; }
        }
        if (!sansReponse) {
          manques.push(phrase(`Pas enregistré pour ${prenomDe(eleve)} : ${erreur.statut === 409 ? "un autre onglet l’a changé entre-temps" : raisonDe(erreur)}`));
        } else if (neuf) {
          manques.push(phrase(`Pas enregistré pour ${prenomDe(eleve)} : ${raisonDe(erreur)}`));
        } else {
          incertain = true;
          manques.push(`Peut-être enregistré pour ${prenomDe(eleve)} (le serveur n’a pas répondu).`);
        }
      });
      if (confirmes.length) fait.push(confirmes.length === 1 ? prenomDe(confirmes[0]) : `${confirmes.length} élèves`);
      if (!manques.length && relu) {
        occuperRegler(false);
        if ($("regler").open) $("regler").close();
        messager("message-appli", `${nom} : réglages enregistrés (${fait.join(" et ")}).`, "ok");
        return;
      }
      // Quelque chose n'est pas passé, ou n'a pas pu être vérifié : la
      // fenêtre reste et dit ce qui est enregistré et ce qui ne l'est pas.
      // Relue : sur l'état relu. Pas relue : telle quelle (jamais un
      // brouillon « actuel » sur des données qui ne le sont pas) ; son
      // prochain « Enregistrer » part avec « avant », le serveur tranche.
      if ($("regler").open && reglage && reglage.brouillon === b) {
        if (neuf) {
          const depliees = reglage.deplies;
          reglage = {depart: neuf, brouillon: copierEtat(neuf), classeId, deplies: depliees};
          dessinerRegler();
        }
        occuperRegler(false);
        const morceaux = [];
        if (fait.length) morceaux.push(phrase(`Enregistré : ${fait.join(" et ")}`));
        morceaux.push(...manques);
        if (!finDite) morceaux.push(relu ? "La fenêtre montre ce qui est enregistré maintenant : refais ce qui manque." : SANS_VERIFICATION);
        messager("regler-message", morceaux.join(" "), incertain || !relu || manques.length ? "erreur" : "ok");
      }
    } finally {
      if (encoreLa()) {
        reglageEnCours = false;
        // La ligne du haut (et les boutons de la carte, grisés pendant
        // l'enregistrement par poserQuiVoit) suivent le verrou rendu — et
        // la carte des Réglages (lot B2, correctif Codex, point 7).
        rafraichirApresVerrou();
      }
    }
  }

  // « Ouvrir à toute la 306 », depuis la carte d'un onglet grisé : un geste
  // sans perte (rien n'est effacé, un autre geste le retire), comme cocher
  // la case dans « Régler … ». Correctif (points 2, 3, 4) : il prend le même
  // verrou que la fenêtre (reglageEnCours — « Choisir quelques élèves » et
  // « Régler » attendent qu'il ait fini), il est borné, il envoie « avant »,
  // et une réponse d'une ancienne session ou d'une autre classe ne fait rien.
  async function ouvrirATouteLaClasse() {
    if (!classe || droitClasse !== "proprietaire" || reglageEnCours) return;
    const cle = appliAffichee;
    const nom = nomDeLAppli(cle);
    const classeId = classe.id;
    const session = generation;
    const encoreLa = () => generation === session && Boolean(jeton);
    const memeClasse = () => Boolean(classe) && classe.id === classeId;
    reglageEnCours = true;
    ["af-toute", "af-quelques"].forEach(id => { $(id).disabled = true; });
    try {
      const applis = ((classe.applis) || []).filter(autre => autre !== cle).concat([cle]);
      let erreur = null;
      try {
        await appelBorne("classes.modifier", {classe_id: classeId, applis, avant: {applis: ((classe.applis) || []).slice()}});
      } catch (e) {
        erreur = e;
      }
      if (!encoreLa()) return;
      if (erreur && erreur.statut === 401) { surErreur(erreur, "message-appli"); return; }
      if (!memeClasse()) return;
      if (erreur && erreur.statut === 409) poserEtatDeClasse(erreur.donnees);
      const relu = await relireBornee(classeId);
      if (!encoreLa() || !memeClasse()) return;
      const ouverte = ((classe.applis) || []).includes(cle);
      if (relu && ouverte) {
        messager("message-appli", cle === "cours"
          ? `Cours ouvert à toute la ${classe.libelle} : coche maintenant les chapitres dans « Régler les cours ».`
          : `${nom} ouvert à toute la ${classe.libelle} : la tuile apparaît dans l’espace des élèves.`, "ok");
      } else if (erreur && erreur.statut === 409) {
        messager("message-appli", relu
          ? `La ${classe.libelle} a été changée ailleurs : l’onglet montre l’état actuel, réessaie.`
          : `La ${classe.libelle} a été changée ailleurs : rien n’est enregistré. ${SANS_VERIFICATION}`, "erreur");
      } else if (erreur && erreur.statut) {
        messager("message-appli", erreur.message, "erreur");
      } else if (erreur) {
        messager("message-appli", relu
          ? `${nom} : pas enregistré pour la ${classe.libelle}. ${raisonDe(erreur)}`
          : `${nom} : peut-être ouvert à la ${classe.libelle} (le serveur n’a pas répondu). ${SANS_VERIFICATION}`, "erreur");
      } else {
        messager("message-appli", `${nom} ouvert à toute la ${classe.libelle}. ${SANS_VERIFICATION}`, "erreur");
      }
    } finally {
      // Les boutons se libèrent toujours (poserQuiVoit les suit aussi) ; le
      // verrou, seulement pour la session qui l'a pris.
      ["af-toute", "af-quelques"].forEach(id => { $(id).disabled = false; });
      if (encoreLa()) { reglageEnCours = false; rafraichirApresVerrou(); }
    }
  }

  function dessinerTableau() {
    trierEleves();
    const ecriture = droitClasse !== "lecture";
    // La liste de l'onglet Élèves suit chaque dessin du tableau (lot « Ma
    // classe : élèves ») : un nouveau code, un élève ajouté ou supprimé.
    dessinerOngletEleves(ecriture);
    const corps = $("corps");
    corps.textContent = "";
    // Lot « Qui voit quoi », lot 4b : les lignes de l'onglet — toute la
    // classe, ou, pour une appli que la classe n'a pas, les élèves qui l'ont
    // en plus (elevesDeLOnglet).
    const toutes = elevesDeLOnglet();
    // Serveur pro, lot 5c : la recherche ne garde que les prénoms cherchés ;
    // la ligne du haut et les cartes parlent toujours de toute la classe.
    const lignes = filtrerRecherche(toutes);
    idsAffiches = lignes.map(eleve => eleve.id);
    poserTris();
    $("outils-tableau").hidden = !toutes.length;
    const fin = () => {
      finirOnglet(toutes);
      direAucun(corps, toutes, lignes);
      // Lot S2 : « La classe » se redessine avec le tableau (un prénom
      // changé, une liste relue) ; ‹ › suivent alors SON ordre.
      // Correctif après Codex (point 1) : hors de La classe, ses zones sont
      // vidées — un élève supprimé, une autre classe ne laissent aucun
      // prénom dans le tableau ni dans les cartes cachés. De même pour les
      // cartes de Défi calcul hors de son onglet.
      if (vue === "classe") dessinerLaClasse();
      else viderZonesClasse();
      if (appliAffichee !== "defi-calcul") viderZonesCalcul();
      // Correctif après Codex (bloquant) : la grille et « Qui bloque » ne
      // gardent leurs prénoms que dans l'onglet Défi conversions lui-même ;
      // « La classe », « Élèves », « Réglages » les vident.
      if (vue !== "appli" || appliAffichee !== "defi-conversions") viderZonesConv();
      // Une fenêtre ouverte suit le nouveau dessin (un prénom changé, un
      // élève parti) ; elle se ferme si son élève n'est plus là.
      if (fenetreEleveId !== null) dessinerFenetreEleve();
    };
    // Lot « splat-suivi-4 » : l'onglet SPLAT! a ses colonnes et sa carte.
    if (appliAffichee === "splat") { dessinerTableauSplat(corps, ecriture, lignes); fin(); return; }
    // Lot « Coffres magiques sur le suivi » : l'onglet Coffres et ses niveaux.
    if (appliAffichee === "coffres") { dessinerTableauCoffres(corps, ecriture, lignes); fin(); return; }
    // Lot 4b : l'onglet Anzan et son compte.
    if (appliAffichee === "flash-anzan") { dessinerTableauAnzan(corps, ecriture, lignes); fin(); return; }
    // Lot 2b de Défi calcul : son onglet, ses cartes.
    if (appliAffichee === "defi-calcul") { dessinerTableauCalcul(corps, ecriture, lignes); fin(); return; }
    // Défi conversions (lot 5) : son onglet simple.
    if (appliAffichee === "defi-conversions") { if (vue === "appli") dessinerTableauConversions(corps, ecriture, lignes); fin(); return; }
    // Solèy (étape 3) : son onglet simple.
    if (appliAffichee === "soley") { dessinerTableauSoley(corps, ecriture, lignes); fin(); return; }

    lignes.forEach(eleve => {
      const ligne = document.createElement("tr");

      const cNom = celluleNomTexte(eleve);

      const cAcquises = document.createElement("td");
      const nombre = eleve.lu.acquises.length;
      cAcquises.innerHTML = `<span class="pastille ${nombre ? "p-vert" : "p-gris"}">${nombre} / 9</span>`;
      // La liste s'écrit (lot 2b) : une info-bulle ne se lit ni au téléphone
      // ni sur une feuille. Les 9 tables : le compte suffit.
      if (nombre && nombre < 9) {
        const liste = document.createElement("span");
        liste.className = "acquises-liste";
        // Au-delà de la moitié, ce qui reste est plus court à lire.
        const reste = PARCOURS.TABLES.filter(table => !eleve.lu.acquises.includes(table));
        liste.textContent = reste.length <= 3 ? `reste ${reste.join(", ")}` : eleve.lu.acquises.join(", ");
        cAcquises.append(liste);
      }

      // « En cours » : une ligne courte (décision du 03/10), et la table qui
      // dure juste à côté.
      const cEnCours = document.createElement("td");
      const enCours = eleve.lu.enCours;
      const texte = document.createElement("span");
      texte.className = `en-cours ${enCours.type}`;
      if (enCours.type === "table") {
        const table = document.createElement("b");
        table.textContent = `table de ${enCours.tables[0]}`;
        const cases = document.createElement("span");
        cases.className = "cases";
        cases.textContent = ` · ${enCours.pleines} sur ${enCours.total}`;
        texte.append(table, cases);
      } else if (enCours.type === "tables") {
        const tables = document.createElement("b");
        tables.textContent = enCours.texte;
        texte.append(tables);
      } else {
        texte.textContent = enCours.texte;
        if (enCours.type === "rien") texte.style.color = "var(--muted)";
        if (enCours.type === "expert" && eleve.lu.couronne) texte.title = "Légende des tables";
      }
      cEnCours.append(texte);
      // Lot « Les records » : le record de la Légende à côté de sa couronne.
      if (eleve.record && Number.isInteger(eleve.record.meilleur) && PARCOURS.formatTemps) {
        const temps = document.createElement("span");
        temps.className = "rec-temps";
        temps.textContent = PARCOURS.formatTemps(eleve.record.meilleur);
        temps.title = "Son record aux 25 questions";
        cEnCours.append(temps);
      }
      if (eleve.lu.longue) {
        const alerte = document.createElement("span");
        alerte.className = "alerte";
        alerte.textContent = `${eleve.lu.longue.seances} séances dessus`;
        cEnCours.append(alerte);
      }

      // Les séances des 4 dernières semaines (lot 5g), et l'élève qu'on ne
      // voit plus.
      const cSemaine = document.createElement("td");
      cSemaine.append(celluleSemaines(eleve.lu));
      const absence = joursSansRien(eleve);
      if (absence !== null) {
        const alerte = document.createElement("span");
        alerte.className = "alerte";
        alerte.textContent = `rien depuis ${absence} jours`;
        cSemaine.append(alerte);
      }

      const cRetard = document.createElement("td");
      const retard = eleve.lu.retard ? eleve.lu.retard.length : null;
      if (retard === null) {
        cRetard.innerHTML = '<span class="pastille p-gris">—</span>';
      } else {
        cRetard.innerHTML = `<span class="pastille ${retard ? "p-orange" : "p-vert"}">${retard}</span>`;
        if (retard) cRetard.title = eleve.lu.retard.map(cle => PARCOURS.libelleFait(cle)).join(" · ");
      }

      const cDate = celluleDate(eleve);

      // Serveur pro, lot 5c : plus de bouton « Parcours » sur la ligne ; lot
      // 5f : à l'ordinateur, la ligne entière ouvre l'écran Mon parcours
      // (voirFiche, billet de lecture) ; au téléphone, la fenêtre de l'élève,
      // où « Voir son parcours » l'ouvre. Au téléphone, trois colonnes :
      // l'élève, les tables passées, le jour.
      [cEnCours, cSemaine, cRetard].forEach(large);
      ligne.append(cNom, cAcquises, cEnCours, cSemaine, cRetard, cDate);
      finirLigne(ligne, eleve, cNom);
      // Lot S4a : au téléphone, « En cours » est caché — sa ligne courte
      // passe sous le prénom (« table de 7 »), avec les séances qui durent.
      indiceTelephone(cNom, enCours.type === "table" ? `table de ${enCours.tables[0]}` : enCours.type === "rien" ? "" : enCours.texte, "");
      if (eleve.lu.longue) indiceTelephone(cNom, `${eleve.lu.longue.seances} séances dessus`, "fort");
      corps.appendChild(ligne);
    });

    dessinerObjectif();
    dessinerFragiles();

    $("resume-classe").textContent = resumeDeLaClasse(eleves);
    fin();
    if (!PARCOURS) {
      messager("message-appli",
        "La progression ne peut pas être détaillée : le moteur de Défi tables (prof/defi_tables_mon_parcours.js) n’a pas pu être chargé — vérifie qu’il est bien déposé sur le serveur.",
        "erreur");
    }
    dessinerPapier();
  }

  // ------------------------------------------------ lot 5c : lignes, recherche

  // Serveur pro, lot 5g : « 2 · 0 · 1 · 3 » — les séances finies de chacune
  // des 4 dernières semaines, la plus ancienne à gauche, la semaine en cours
  // à droite et en gras. « 16+ » : au moins (le moteur ne garde que les 60
  // dernières séances) ; « ? » : plus connu. Rien enregistré : tout est lu
  // dans le parcours (resumeProf).
  function celluleSemaines(lu) {
    const zone = document.createElement("span");
    zone.className = "semaines";
    if (!lu.parcours || !Array.isArray(lu.semaines) || !lu.semaines.length) {
      zone.classList.add("zero");
      zone.textContent = "—";
      return zone;
    }
    const derniere = lu.semaines.length - 1;
    const dates = [];
    lu.semaines.forEach((semaine, index) => {
      if (index) {
        const separateur = document.createElement("span");
        separateur.className = "sep-semaine";
        separateur.textContent = "\u00a0·\u00a0";
        zone.append(separateur);
      }
      const nombre = document.createElement(index === derniere ? "b" : "span");
      nombre.textContent = PARCOURS.texteSemaine(semaine);
      if (semaine.seances === 0 || semaine.seances === null) nombre.className = "zero";
      zone.append(nombre);
      dates.push(`${index === derniere ? "cette semaine" : `semaine du ${dateCourteSemaine(semaine.lundi)}`}\u00a0: ${PARCOURS.texteSemaine(semaine)}`);
    });
    // Lot S4b : l'unité, comme « jours » dans La classe — ici, des séances
    // (deux séances le même jour comptent deux).
    const unite = document.createElement("span");
    unite.className = "lc-unite";
    unite.textContent = " séances";
    zone.append(unite);
    zone.title = `Séances finies — ${dates.join(" · ")}`;
    return zone;
  }

  // « 5 oct. » : le lundi d'une semaine, sans l'année.
  function dateCourteSemaine(jour) {
    const d = new Date(`${jour}T12:00:00`);
    if (Number.isNaN(d.getTime())) return jour;
    return d.toLocaleDateString("fr-FR", {day: "numeric", month: "short"});
  }

  // Une cellule cachée au téléphone (le tableau compact garde trois colonnes).
  function large(cellule) {
    cellule.className = cellule.className ? `${cellule.className} large` : "large";
  }

  // La fin de chaque ligne d'élève, dans les quatre applis : la ligne entière
  // s'ouvre (choix de Gwenaël, planche 4 du 25/10/2026). Le prénom devient un
  // bouton — le clavier y arrive, Entrée l'ouvre — et une flèche « › » dit
  // qu'on peut entrer (cachée au téléphone). Le prénom reste posé par
  // textContent.
  // Serveur pro, lot 5f (retours de Gwenaël des 25, 26 et 28/10/2026) :
  //  - la ligne ouvre la fenêtre de l'élève, dans les quatre applis, au
  //    téléphone comme à l'ordinateur ; dans Défi tables, cette fenêtre
  //    montre son écran Mon parcours lui-même (montrerParcours) — aussi pour
  //    un élève qui n'a rien envoyé : son parcours vierge ;
  //  - « Revenir à… » retourne dans un « ⋯ » discret au bout de la ligne,
  //    avant la flèche : en écriture, et s'il y a une version à restaurer
  //    (peutRevenir). Toucher le « ⋯ » ou son menu n'ouvre pas la ligne.
  // Lot 8 (retours du 31/10/2026) : le « ⋯ » dans sa propre case (vide sur
  // les lignes qui n'en ont pas), la flèche seule dans la dernière : elle
  // est au même endroit sur toutes les lignes.
  function finirLigne(ligne, eleve, cNom) {
    ligne.className = "cliquable";
    ligne.dataset.eleve = String(eleve.id);
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "lien-eleve";
    bouton.textContent = cNom.textContent;
    cNom.textContent = "";
    cNom.append(bouton);
    const geste = document.createElement("td");
    geste.className = "geste";
    const gestes = [];
    if (peutRevenir(eleve)) {
      gestes.push(boutonGeste("Revenir à…", "secondaire", () => revenirA(eleve),
        "Revenir à une version précédente de sa progression"));
    }
    // Lot K2 de Défi calcul (28/11/2026, planche K2-6) : « Recommencer Défi
    // calcul à zéro », sous « Revenir à… » — qui le défait pendant 7 jours.
    // (Dans l'onglet Défi calcul, pour qui peut écrire dans la classe, comme
    // « Revenir à… », et un élève qui a déjà envoyé quelque chose.)
    if (appliAffichee === "defi-calcul" && droitClasse !== "lecture" && eleve.maj_le) {
      gestes.push(boutonGeste("Recommencer Défi calcul à zéro", "danger", () => recommencerCalcul(eleve),
        "Ses étoiles, sa ceinture et ses séances repartent de zéro"));
    }
    menuGestes(geste, gestes);
    const va = document.createElement("td");
    va.className = "va";
    const fleche = document.createElement("span");
    fleche.className = "fleche";
    fleche.setAttribute("aria-hidden", "true");
    fleche.textContent = "›";
    va.append(fleche);
    ligne.append(geste, va);
    ligne.addEventListener("click", evenement => {
      const cible = evenement && evenement.target;
      if (cible && typeof cible.closest === "function" && cible.closest(".plus")) return;
      ouvrirFenetreEleve(eleve);
    });
  }

  // La recherche (lot 5c) : sans majuscules ni accents — « lea » trouve Léa,
  // « mae » Maëlys. Un élève sans prénom se trouve par « sans prénom ».
  function sansAccents(texte) {
    return String(texte || "").toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function filtrerRecherche(liste) {
    const voulu = sansAccents(recherche).trim();
    if (!voulu) return liste;
    return liste.filter(eleve => sansAccents(nomAffiche(eleve) || "sans prénom").includes(voulu));
  }

  function oublierRecherche() {
    recherche = "";
    const champ = $("chercher-eleve");
    if (champ) champ.value = "";
  }

  // Lot S4a (08/11/2026) : au téléphone, une colonne cachée garde une ligne
  // courte sous le prénom (« table de 7 », « 1 à voir en classe ») ; à
  // l'ordinateur, rien (la colonne est là). Posé par textContent.
  function indiceTelephone(cNom, texte, genre) {
    if (!texte) return;
    cNom.append(el("span", `indice-tel${genre ? ` ${genre}` : ""}`, texte));
  }

  // Personne ne correspond : une ligne le dit, sous les titres de colonnes.
  function direAucun(corps, toutes, lignes) {
    if (lignes.length || !toutes.length) return;
    const ligne = document.createElement("tr");
    const cellule = document.createElement("td");
    cellule.className = "aucun";
    const entete = document.querySelector("#tableau thead tr:not([hidden])");
    cellule.colSpan = entete ? entete.children.length : 7;
    cellule.textContent = `Aucun élève ne correspond à « ${recherche.trim()} ».`;
    ligne.append(cellule);
    corps.append(ligne);
  }

  // ------------------------------------------------ lot 5c : la fenêtre de l'élève
  //
  // Choix de Gwenaël (planche 4 du 25/10/2026) : UNE fenêtre, la même dans les
  // quatre applis, ‹ › pour l'élève précédent ou suivant dans l'ordre du
  // tableau à l'écran. Coffres, SPLAT! et Anzan : tout est lu dans le tableau
  // déjà chargé, aucun appel au serveur. Rien de ce que renvoie le serveur ne
  // devient du HTML ; aucun code d'élève. Lot 5f : plus de « Revenir à… »
  // dedans (il est dans le « ⋯ » de la ligne), un ✕ en haut ; dans Défi
  // tables (choix de Gwenaël du 28/10/2026), la fenêtre montre son écran Mon
  // parcours dans un cadre, par le billet de lecture d'avant (montrerParcours).

  // Lot S2 : la FICHE de l'élève, la même depuis n'importe quel onglet. Elle
  // s'ouvre sur l'onglet de l'appli d'où l'on vient (« Vue d'ensemble »
  // depuis La classe).
  function ouvrirFenetreEleve(eleve, onglet) {
    if (!classe || !eleve) return;
    ongletFiche = onglet || (vue === "classe" ? "ensemble" : appliAffichee);
    joursFiche = 6;
    jourChoisiFiche = null;
    fenetreEleveId = eleve.id;
    messager("fe-message", "", "");
    dessinerFenetreEleve();
    const boite = $("fenetre-eleve");
    if (fenetreEleveId !== null && !boite.open) boite.showModal();
  }

  // Fermée (bouton, Échap, une autre classe, la déconnexion), elle oublie
  // l'élève.
  function fermerFenetreEleve() {
    const boite = $("fenetre-eleve");
    if (boite && boite.open) { try { boite.close(); } catch (_) {} }
    surFermetureFenetre();
  }

  function surFermetureFenetre() {
    fenetreEleveId = null;
    fermerParcoursAnzan();
    ["fe-titre", "fe-sous", "fe-contenu", "fe-onglets"].forEach(id => { const zone = $(id); if (zone) zone.textContent = ""; });
    // Lot 5f : le cadre du parcours part avec le reste (plus aucun prénom
    // dans la fenêtre) ; un billet encore en route ne rouvre rien
    // (montrerParcours regarde fenetreEleveId).
    delete $("fe-contenu").dataset.eleve;
    messager("fe-message", "", "");
  }

  function eleveDeLaFenetre() {
    return eleveParId(fenetreEleveId);
  }

  // Un élève, dans la liste regardée ou dans n'importe quelle liste lue (lot
  // S2 : la fiche réunit toutes les applis).
  function eleveParId(id) {
    if (id === null || id === undefined) return null;
    const dans = liste => (liste || []).find(eleve => eleve.id === id);
    return dans(eleves) || APPLIS.map(appli => dans(tableaux[appli.cle])).find(Boolean) || null;
  }

  // ‹ (pas = -1) et › (pas = +1) : l'élève voisin dans le tableau à l'écran.
  function voisinDeLaFenetre(pas) {
    const rang = idsAffiches.indexOf(fenetreEleveId);
    if (rang < 0) return null;
    const id = idsAffiches[rang + pas];
    return id === undefined ? null : eleveParId(id);
  }

  function changerEleveDeLaFenetre(pas) {
    const autre = voisinDeLaFenetre(pas);
    if (!autre) return;
    const touche = document.activeElement;
    fenetreEleveId = autre.id;
    joursFiche = 6;
    jourChoisiFiche = null;
    messager("fe-message", "", "");
    dessinerFenetreEleve();
    // Au bout du tableau, la flèche qui a le focus se désactive : le focus
    // passe à l'autre flèche, sinon il sort de la fenêtre et le clavier
    // ne la fait plus défiler.
    if (touche && touche.disabled && (touche.id === "fe-precedent" || touche.id === "fe-suivant")) {
      $(touche.id === "fe-precedent" ? "fe-suivant" : "fe-precedent").focus();
    }
  }

  function dessinerFenetreEleve() {
    const base = eleveDeLaFenetre();
    if (!base || !classe) { fermerFenetreEleve(); return; }
    const onglets = ongletsDeLaFiche(base.id);
    if (!onglets.includes(ongletFiche)) ongletFiche = "ensemble";
    const cle = ongletFiche;
    $("fe-titre").textContent = nomAffiche(base) || "Élève sans prénom";
    const rang = idsAffiches.indexOf(base.id);
    $("fe-sous").textContent = classe.libelle
      + (rang >= 0 && idsAffiches.length > 1 ? ` · ${rang + 1} sur ${idsAffiches.length}` : "");
    $("fe-precedent").disabled = !voisinDeLaFenetre(-1);
    $("fe-suivant").disabled = !voisinDeLaFenetre(1);
    dessinerOngletsFiche(onglets);
    const zone = $("fe-contenu");
    // L'élève dans la liste de l'appli de l'onglet (lue au besoin, sans
    // rappeler le serveur pour une liste déjà là).
    const appli = cle === "ensemble" ? null : cle;
    // Sa liste pas encore lue : la lecture de la classe (une seule, partagée
    // avec La classe et la Vue d'ensemble ; correctif après Codex, points 3
    // et 5) ; la fiche se redessine quand elle finit. Après une panne : la
    // phrase reste, rien n'est relancé tout seul.
    if (appli && listesManquantes().includes(appli)) {
      const lecture = lectureDeLaClasse();
      zone.textContent = "";
      delete zone.dataset.eleve;
      demandeParcours += 1;
      fermerParcoursAnzan();
      $("fe-anzan").hidden = true;
      $("fe-parcours").hidden = true;
      $("fenetre-eleve").classList.remove("avec-parcours");
      $("dc-imprimer").hidden = true;
      $("pa-imprimer").hidden = true;
      zone.append(paragrapheVide(lecture && lecture.fini
        ? `${textePanne([appli], lecture)}. Recharge la page pour réessayer.` : "Lecture de l’appli…"));
      poserPiedFiche();
      return;
    }
    const eleve = appli ? (eleveDe(appli, base.id) || base) : base;
    const anzan = appli === "flash-anzan" && Boolean(ANZAN);
    // Lot 5f : Défi tables, la grande fenêtre et son parcours — même sans
    // rien reçu (correctif des lots 5, point 8 : Mon parcours s'ouvre alors
    // vierge, avec son prénom et sa classe, et sa fiche s'imprime).
    const avecParcours = appli === "defi-tables";
    $("fenetre-eleve").classList.toggle("avec-parcours", avecParcours);
    $("fe-anzan").hidden = !anzan;
    $("fe-parcours").hidden = !avecParcours;
    $("pa-imprimer").hidden = true;
    // Défi calcul (lot 2b) : « Imprimer sa fiche », quand il y a quelque
    // chose à imprimer.
    $("dc-imprimer").hidden = !(appli === "defi-calcul" && CALCUL && CALCUL_CORE && eleve.lu && eleve.lu.commence);
    // Le tableau redessiné (un prénom changé, un autre élève enregistré)
    // redessine la fenêtre : le parcours déjà montré reste, sans nouveau
    // billet ni rechargement.
    if (avecParcours && zone.dataset.eleve === String(eleve.id)) { poserPiedFiche(); return; }
    zone.textContent = "";
    delete zone.dataset.eleve;
    if (anzan) {
      // Un autre élève : sa liste repart à 10 séances.
      if (!parcoursAnzanEleve || parcoursAnzanEleve.id !== eleve.id) ouvrirParcoursAnzan(eleve);
      else { parcoursAnzanEleve = eleve; dessinerParcoursAnzan(); }
    } else {
      fermerParcoursAnzan();
      if (!appli) zone.append(contenuEnsemble(base.id));
      else if (appli === "splat") zone.append(contenuSplat(eleve));
      else if (appli === "coffres") zone.append(contenuCoffres(eleve));
      else if (appli === "defi-calcul") zone.append(contenuCalcul(eleve));
      else if (appli === "defi-conversions") zone.append(contenuConversions(eleve));
      else if (appli === "soley") zone.append(contenuSoley(eleve));
      else if (appli === "flash-anzan") zone.append(paragrapheVide("Le moteur d’Anzan n’a pas pu être chargé."));
      else montrerParcours(eleve, zone);
    }
    poserPiedFiche();
  }

  // Le pied de la fiche : seulement quand il y a quelque chose à imprimer
  // (Défi calcul, Anzan) ; sinon ✕ suffit. La fenêtre garde sa taille.
  function poserPiedFiche() {
    const imprimer = !$("dc-imprimer").hidden || !$("pa-imprimer").hidden;
    $("fenetre-eleve").classList.toggle("sans-pied", !imprimer);
  }

  // Lot 5f (choix de Gwenaël du 28/10/2026) : l'écran Mon parcours de l'élève
  // DANS la fenêtre — la page de mathsgo.re, dans un cadre, ouverte par le
  // même billet de lecture qu'avant (eleves.fiche : usage unique, deux
  // minutes ; la classe en lecture suffit). Le temps du billet, une phrase
  // « Ouverture du parcours… ». Refusé : le message dans la fenêtre, au-dessus
  // du cadre (jamais dans un écran caché). Session terminée : la fenêtre se
  // ferme, la page le dit.
  // Le cadre est enfermé (sandbox) : la page du parcours garde ses scripts et
  // son adresse (mathsgo.re, pour parler au serveur et imprimer la fiche),
  // mais ne peut ni changer l'adresse de cette page-ci, ni la lire — c'est un
  // autre site pour le navigateur.
  async function montrerParcours(eleve, zone) {
    demandeParcours += 1;
    const demande = demandeParcours;
    const nom = deNom(nomAffiche(eleve) || "cet élève");
    zone.dataset.eleve = String(eleve.id);
    const cadre = document.createElement("div");
    cadre.className = "fe-cadre";
    const attente = document.createElement("p");
    attente.className = "fe-attente";
    attente.textContent = `Ouverture du parcours ${nom}…`;
    cadre.append(attente);
    zone.append(cadre);
    const session = generation;
    const encore = () => demande === demandeParcours && fenetreEleveId === eleve.id
      && ongletFiche === "defi-tables" && session === generation && Boolean(jeton);
    try {
      const reponse = await api("eleves.fiche", {eleve_id: eleve.id});
      if (!encore()) return;
      const vue = document.createElement("iframe");
      vue.title = `Mon parcours ${nom}`;
      vue.setAttribute("sandbox", "allow-scripts allow-same-origin allow-modals allow-popups allow-popups-to-escape-sandbox");
      vue.src = `https://mathsgo.re/outils/calcul_mental/defi_tables.html#b=${encodeURIComponent(reponse.billet)}&vue=fiche`;
      cadre.textContent = "";
      cadre.append(vue);
    } catch (erreur) {
      if (!encore()) return;
      if (erreur.statut === 401) { fermerFenetreEleve(); surErreur(erreur, "message-appli"); return; }
      // Rien gardé : ‹ › ou une nouvelle ouverture redemandent un billet.
      delete zone.dataset.eleve;
      attente.textContent = "";
      messager("fe-message", `Le parcours ${nom} n’a pas pu s’ouvrir. ${raisonDe(erreur)}`, "erreur");
    }
  }

  // Les chiffres d'un élève : [libellé, valeur, précision dessous (facultative)].
  function ficheChiffres(lignes) {
    const liste = document.createElement("dl");
    liste.className = "fiche-chiffres";
    lignes.forEach(([libelle, valeur, precision]) => {
      const bloc = document.createElement("div");
      const terme = document.createElement("dt");
      terme.textContent = libelle;
      const donnee = document.createElement("dd");
      donnee.append(document.createTextNode(valeur));
      if (precision) {
        const petit = document.createElement("small");
        petit.textContent = precision;
        donnee.append(petit);
      }
      bloc.append(terme, donnee);
      liste.append(bloc);
    });
    return liste;
  }

  function paragrapheVide(texte) {
    const p = document.createElement("p");
    p.className = "fe-vide";
    p.textContent = texte;
    return p;
  }

  // Lot « Qui voit quoi », lot 4b (24/10/2026) : une appli ouverte EN PLUS à
  // un élève a son onglet même quand la classe ne l'a pas (Anzan, donné à
  // Rania seule : sans ça, son travail ne se voyait nulle part). Dans cet
  // onglet, la classe ne compte pas : seulement les élèves qui voient l'appli
  // (eleve.acces, calculé par le serveur), et ceux qui y ont déjà du travail
  // enregistré (un ajout retiré n'efface rien : on continue de le voir).
  function parLaClasse(cle) {
    return ((classe && classe.applis) || []).includes(cle);
  }

  function elevesDeLOnglet() {
    if (parLaClasse(appliAffichee)) return eleves;
    return eleves.filter(eleve => voitLOnglet(eleve) || aDuTravail(eleve));
  }

  function voitLOnglet(eleve) {
    return accesDe(eleve).applis.includes(appliAffichee);
  }

  // Lot 4b-bis (relecture Codex) : « du travail », c'est ce que le moteur de
  // l'appli dit quand il en a l'idée (Anzan, Coffres : lu.commence — des
  // réglages enregistrés sans un calcul ne comptent pas) ; sinon, une
  // progression enregistrée.
  function aDuTravail(eleve) {
    const lu = eleve && eleve.lu;
    if (lu && typeof lu.commence === "boolean") return lu.commence;
    return Boolean(eleve && eleve.maj_le);
  }

  // Après le dessin d'un onglet d'appli que la classe n'a pas : la ligne
  // au-dessus du tableau le dit, et les cartes « de la classe » (Notre classe,
  // ensemble ; les calculs qui coincent) se taisent — elles parlent de toute
  // la classe, qui n'a pas cette activité.
  // Serveur pro, lot 5b : un onglet grisé (personne ne voit l'appli) sans
  // aucun travail reçu n'a ni tableau ni note dessous — seulement sa carte
  // « … est fermé à la 405 » (poserQuiVoit).
  function finirOnglet(lignes) {
    const vide = !parLaClasse(appliAffichee) && !lignes.length;
    // Défi conversions (lot A, choix de Gwenaël du 12/12/2026) : la grille
    // remplace le tableau.
    $("enveloppe-tableau").hidden = vide || appliAffichee === "defi-conversions";
    if (vide) viderZonesConv();
    $("note-tableau").hidden = vide;
    if (vide) {
      $("bloc-imprimer").hidden = true;
      $("note-coffres").hidden = true;
      // La carte dit déjà que l'appli est fermée : la ligne du haut compte
      // seulement les élèves de la classe.
      $("objectif").hidden = true;
      $("fragiles").hidden = true;
      $("dc-reprendre").hidden = true;
      const n = (eleves || []).length;
      $("resume-classe").textContent = n ? `${n} élève${n > 1 ? "s" : ""}` : "Aucun élève. Commence par en ajouter.";
      return;
    }
    if (parLaClasse(appliAffichee)) return;
    $("objectif").hidden = true;
    $("fragiles").hidden = true;
    $("dc-reprendre").hidden = true;
    // Lot 4b-bis (remarque de Codex) : ceux qui l'ont encore, et ceux qui ne
    // l'ont plus mais dont le travail reste — comptés à part.
    const n = lignes.filter(voitLOnglet).length;
    const anciens = lignes.length - n;
    const debut = n
      ? `${n} élève${n > 1 ? "s" : ""} · en plus de la classe, qui n’a pas cette activité`
      : "Personne ne l’a en plus pour l’instant · la classe n’a pas cette activité";
    const fin = anciens
      ? ` · ${anciens} n’y ${anciens > 1 ? "ont" : "a"} plus accès (${anciens > 1 ? "leur" : "son"} travail reste)`
      : "";
    $("resume-classe").textContent = debut + fin;
  }

  // La ligne au-dessus du tableau : combien d'élèves, et combien n'ont encore
  // rien fait. Quand tout le monde a commencé, elle le DIT — « 6 élèves ·
  // 0 n'a encore rien fait » (lot 7) était faux de forme exactement le jour
  // où la carte de classe se tait (toute la classe a ouvert l'appli, personne
  // n'a encore acquis de table), alors que cette ligne est ce qui reste pour
  // le dire. Trouvé par Claude Code le 09/09/2026.
  // `aCommence` (lot 4b-bis) : ce qui compte comme « a commencé » — par
  // défaut une progression enregistrée ; pour Anzan, au moins un calcul.
  //
  // Lot « textes justes » (24/10/2026) : le serveur ne sait pas qui n'a « rien
  // fait » — il sait de qui il n'a RIEN REÇU (l'élève a pu travailler hors
  // ligne). La phrase dit donc ce que le serveur sait. `quoi` : « rien reçu »
  // par défaut, « aucun calcul reçu » pour Anzan.
  function resumeDeLaClasse(liste, aCommence = e => Boolean(e.maj_le), quoi = "rien reçu") {
    if (!liste.length) return "Aucun élève. Commence par en ajouter.";
    const sans = liste.filter(e => !aCommence(e)).length;
    const reste = sans === 0
      ? "tout le monde a commencé"
      : `${quoi} pour ${sans}`;
    return `${liste.length} élève${liste.length > 1 ? "s" : ""} · ${reste}`;
  }

  // L'objectif COMMUN de la classe, calculé sur les progressions déjà chargées :
  // aucun appel de plus, et surtout aucun élève désigné. Deux nombres, tous
  // deux additionnés : les tables acquises de tout le monde, et combien ont
  // travaillé cette semaine.
  function objectifDeLaClasse() {
    const lus = eleves.map(eleve => eleve.lu).filter(lu => lu.parcours);
    if (!PARCOURS || !eleves.length) return null;
    const total = eleves.length * PARCOURS.TABLES.length;
    return {
      eleves: eleves.length,
      fait: lus.reduce((somme, lu) => somme + lu.acquises.length, 0),
      total,
      semaine: lus.filter(lu => lu.semaine > 0).length
    };
  }

  function dessinerObjectif() {
    const bloc = $("objectif");
    const objectif = objectifDeLaClasse();
    // La carte ne s'affiche pas tant qu'AUCUNE TABLE n'est acquise dans la
    // classe. « Ensemble : 0 table acquise sur 54 » n'est pas un objectif :
    // c'est la phrase « 12 élèves · 12 n'ont encore rien fait », déjà écrite
    // juste au-dessus, redite sous une forme moins claire — et c'est exactement
    // ce qu'on refuse à l'élève (une barre vide ressemble à un reproche). La
    // carte « les calculs qui coincent » se tait déjà de la même façon.
    //
    // Le seuil porte sur les TABLES, pas sur les parcours enregistrés (essayé
    // le 09/09/2026, corrigé le jour même) : le jour de la distribution des
    // codes, toute la classe ouvre l'appli sans acquérir une table dans
    // l'heure — acquérir demande 20 questions en 1 min 30 avec 2 erreurs au
    // plus. Compter les parcours ramenait donc la barre à zéro exactement le
    // jour qu'on voulait éviter. Ce que la carte perd alors — « N élèves ont
    // travaillé cette semaine » — est déjà dit au-dessus du tableau, et de
    // façon plus utile (« 12 élèves · 2 n'ont encore rien fait »).
    if (!objectif || !objectif.total || !objectif.fait) { bloc.hidden = true; return; }
    const part = Math.max(0, Math.min(1, objectif.fait / objectif.total));
    $("objectif-barre").style.width = `${Math.round(part * 100)}%`;
    // Le singulier, comme sur la tuile de l'élève et sur l'accueil de l'appli :
    // « 1 table acquise », jamais « 1 tables acquises ». Cas rare mais réel —
    // c'est l'état d'une classe le lendemain de la distribution des codes.
    const pluriel = objectif.fait > 1 ? "s" : "";
    $("objectif-compte").textContent =
      `Ensemble : ${objectif.fait} table${pluriel} passée${pluriel} sur ${objectif.total}`;
    // Une seule petite ligne, et c'est le SIGNE DE VIE de la semaine : est-ce
    // que ça tourne, ou pas. « N élèves ont réussi leur mélange » a été écarté
    // le 08/09/2026 : ce nombre DESCEND quand un élève acquiert une table (son
    // mélange repasse « à refaire »), et un objectif de classe qui recule
    // pendant que la classe travaille est un mauvais chiffre.
    const lignes = $("objectif-lignes");
    lignes.textContent = "";
    const li = document.createElement("li");
    const b = document.createElement("b");
    b.textContent = `${objectif.semaine} élève${objectif.semaine > 1 ? "s" : ""}`;
    li.append(b, document.createTextNode(
      objectif.semaine > 1 ? " ont travaillé cette semaine" : " a travaillé cette semaine"));
    lignes.appendChild(li);
    bloc.hidden = false;
  }

  // Ce qu'il faut revoir au tableau lundi matin. Aucune donnée de plus n'est
  // enregistrée : c'est un comptage sur les progressions déjà chargées.
  // Choix de Gwenaël (18/10/2026) : un calcul ne « coince dans cette classe »
  // qu'à partir de 3 élèves. Raté par un ou deux, il se voit dans leur fiche ;
  // avant, un calcul raté par un seul élève pouvait s'afficher ici.
  const SEUIL_FRAGILES = 3;
  function dessinerFragiles() {
    const bloc = $("fragiles");
    const liste = $("fragiles-liste");
    liste.textContent = "";
    garderPopEleves();
    if (!PARCOURS || !PARCOURS.fragilesDeLaClasse) { bloc.hidden = true; return; }
    const parcoursDeLaClasse = eleves.map(eleve => eleve.lu.parcours).filter(Boolean);
    const fragiles = PARCOURS.fragilesDeLaClasse(parcoursDeLaClasse, {max: Infinity})
      .filter(fragile => fragile.eleves >= SEUIL_FRAGILES).slice(0, 6);
    if (!fragiles.length) { bloc.hidden = true; return; }
    $("fragiles-sous").textContent =
      `Sur ${parcoursDeLaClasse.length} élèves qui ont commencé · ${SEUIL_FRAGILES} élèves au moins par calcul.`;
    // Lot S4b : « 5 élèves » se touche — les prénoms, chacun ouvre sa fiche.
    // Le même moteur, élève par élève (rien de plus n'est lu).
    const aTravailler = eleves.filter(eleve => eleve.lu.parcours).map(eleve => ({eleve,
      cles: new Set(PARCOURS.fragilesDeLaClasse([eleve.lu.parcours], {max: Infinity}).map(f => f.cle))}));
    fragiles.forEach(fragile => {
      const li = document.createElement("li");
      const nom = document.createElement("b");
      nom.textContent = fragile.libelle;
      const qui = ordreDeLaFeuille(aTravailler.filter(a => a.cles.has(fragile.cle)).map(a => a.eleve));
      const combien = boutonNombre(`${fragile.eleves} élève${fragile.eleves > 1 ? "s" : ""}`, pop => {
        pop.append(el("strong", "", `${fragile.libelle} · à travailler`));
        pop.append(prenomsEnLiens(qui));
      });
      li.append(nom, combien);
      liste.appendChild(li);
    });
    bloc.hidden = false;
  }

  // ---------------------------------------------------------------- l'onglet SPLAT!
  //
  // Lot « splat-suivi-4 » (08/10/2026, conception D8, planche 4 validée) : une
  // ligne par élève — les six mondes en pastilles, les étapes réussies (« ✨ N »
  // pour les Bonus, comptés à part : choix Q3), la dernière activité —, et un
  // « Détail » qui déplie ses étapes, monde par monde. Tout est construit par
  // createElement et textContent : rien de ce que renvoie le serveur ne
  // devient du HTML. C'est le moteur qui lit le parcours (lireSplat).

  // Les couleurs des six mondes, celles de la carte des mondes et de la tuile
  // de l'espace élève (index.php) — le même dessin partout.
  const COULEURS_MONDES = {1: "#d9690c", 2: "#0b67b2", 3: "#be185d", 4: "#92400e", 5: "#08857f", 6: "#7b42b4"};
  const ETATS_MONDE = {vide: "pas commencé", cours: "en cours", fini: "fini", ferme: "fermé pour la classe"};
  // Un monde fermé à la classe (lot « splat-suivi-5 ») : anneau gris en pointillés,
  // chiffre gris, quel que soit le travail fait — le Détail le montre.
  const GRIS_FERME = "#949eaa";
  // L'état d'une étape (moteur) → la case du Détail.
  const CASES_ETAPE = {reussie: "ok", aide: "aide", cours: "cours", vide: ""};
  const SVG = "http://www.w3.org/2000/svg";

  function elementSvg(nom, attributs) {
    const element = document.createElementNS(SVG, nom);
    Object.keys(attributs).forEach(cle => element.setAttribute(cle, attributs[cle]));
    return element;
  }

  // La pastille d'un monde, dessinée comme dans l'espace élève (index.php,
  // pastilleMonde) : un rond de 24 px — vide, à moitié (en cours), plein
  // (fini) —, le numéro au centre (pied 0,35 em sous le centre), blanc cerné
  // de la couleur sur la moitié. Au survol : « Monde 3 · SPLAT! Enquête : 4 / 15 ».
  function pastilleMonde(monde) {
    const etat = Object.prototype.hasOwnProperty.call(ETATS_MONDE, monde.etat) ? monde.etat : "vide";
    const couleur = COULEURS_MONDES[monde.numero] || "#063f86";
    const dessin = elementSvg("svg", {class: `monde-p ${etat}`, width: "24", height: "24", viewBox: "0 0 24 24",
      focusable: "false"});
    const titre = elementSvg("title", {});
    // Lot « Qui voit quoi » : un monde ouvert à cet élève en plus de sa classe le dit au survol.
    titre.textContent = `Monde ${monde.numero} · ${monde.nom} : ${etat === "ferme" ? ETATS_MONDE.ferme : `${monde.faits} / ${monde.total}`}`
      + (monde.enPlus && etat !== "ferme" ? " · ouvert en plus de la classe" : "");
    dessin.append(titre);
    if (etat === "ferme") {
      dessin.append(elementSvg("circle", {cx: "12", cy: "12", r: "11", fill: "#fff", stroke: GRIS_FERME,
        "stroke-width": "2", "stroke-dasharray": "3.2 2.4"}));
      const chiffreFerme = elementSvg("text", {x: "12", y: "16.375", "text-anchor": "middle", "font-size": "12.5",
        "font-weight": "800", fill: GRIS_FERME});
      chiffreFerme.textContent = String(monde.numero);
      dessin.append(chiffreFerme);
      return dessin;
    }
    dessin.append(elementSvg("circle", {cx: "12", cy: "12", r: "11", fill: etat === "fini" ? couleur : "#fff",
      stroke: couleur, "stroke-width": "2"}));
    if (etat === "cours") dessin.append(elementSvg("path", {d: "M12 1A11 11 0 0 0 12 23Z", fill: couleur}));
    const chiffre = elementSvg("text", {x: "12", y: "16.375", "text-anchor": "middle", "font-size": "12.5",
      "font-weight": "800", fill: etat === "vide" ? couleur : "#fff"});
    if (etat === "cours") {
      chiffre.setAttribute("stroke", couleur);
      chiffre.setAttribute("stroke-width", "3");
      chiffre.setAttribute("stroke-linejoin", "round");
      chiffre.setAttribute("paint-order", "stroke");
    }
    chiffre.textContent = String(monde.numero);
    dessin.append(chiffre);
    return dessin;
  }

  // Les cases du Détail : une rangée par monde (numéros de la carte), puis une
  // rangée de Bonus par monde qui en a, puis la légende.
  // SPLAT! dans la fenêtre de l'élève (serveur pro, lot 5c ; avant, le
  // « Détail ▾ » déplié sous la ligne) : ses chiffres, puis une rangée de
  // cases par monde, les Bonus, la légende.
  // Lot S4c : ce que le parcours garde d'une étape (une date, les séries
  // commencées, les cartes réussies du premier coup, les réponses vues) — le
  // relevé des jours ne dit pas QUELLE étape a été jouée : la bulle s'en
  // tient à l'étape. Réussie : le jour de la première réussite ; en cours :
  // le dernier jour joué et la carte atteinte.
  function texteEtapeSplat(numero, bonus, etat, etape) {
    const nom = bonus ? `Bonus ${numero}` : `Étape ${numero}`;
    if (!etape || etat === "vide" || !etat) return `${nom} · pas encore commencée`;
    const morceaux = [];
    const series = etape.essais > 0 ? pluriel(etape.essais, "série") : "";
    const vues = etape.vues > 0 ? pluriel(etape.vues, "réponse vue", "réponses vues") : "";
    if (etat === "reussie" || etat === "aide") {
      morceaux.push(`${nom} · réussie${etape.date ? ` le ${jourCourtSemaine(etape.date)}` : ""}`);
      if (etape.cartes > 0) morceaux.push(`${etape.etoiles} sur ${etape.cartes} du premier coup`);
    } else {
      morceaux.push(`${nom} · en cours${etape.idx && etape.cartes ? ` : carte ${Math.min(etape.idx, etape.cartes)} sur ${etape.cartes}` : ""}`);
      if (etape.date) morceaux.push(`le ${jourCourtSemaine(etape.date)}`);
    }
    if (series) morceaux.push(series);
    if (vues) morceaux.push(vues);
    return morceaux.join(" · ");
  }

  // « mer. 04/11 » : un jour du parcours, sans heure.
  function jourCourtSemaine(jour) {
    const d = new Date(`${jour}T12:00:00Z`);
    return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", {timeZone: "UTC", weekday: "short", day: "2-digit", month: "2-digit"});
  }

  function contenuSplat(eleve) {
    const cellule = document.createElement("div");
    const lu = eleve.lu || {};
    if (!lu.lisible || !eleve.maj_le) { cellule.append(paragrapheVide("Rien reçu pour l’instant.")); return cellule; }
    cellule.append(ficheChiffres([
      ["Étapes réussies", `${lu.faits} / ${lu.total}`],
      ["Bonus", lu.bonus ? `✨ ${lu.bonus}` : "—"],
      ["Dernière activité", dateLisible(eleve.maj_le) || "rien reçu"]
    ]));
    const titre = document.createElement("h3");
    titre.textContent = "Ses étapes";
    cellule.append(titre);
    const etats = lu.etats || {};
    // Les mondes de L'ÉLÈVE (lot « Qui voit quoi ») : un monde ouvert à lui
    // seul n'a ni cadenas ni pâleur.
    const ouverts = mondesDeLEleve(eleve);
    // Lot S4c : chaque case se touche (ou se survole) — ce que le parcours
    // garde de l'étape, dans une bulle au-dessus de sa rangée (rien ne bouge).
    // Le parcours est relu par le moteur (normaliser : bornes, champs connus)
    // avant qu'on y lise l'étape.
    const normalise = SPLAT.normaliser(eleve.parcours || null);
    const rangee = (titre, etapes, bonus) => {
      if (!etapes.length) return;
      const div = document.createElement("div");
      // un monde fermé à la classe : sa rangée reste (le travail est là), plus pâle
      const ferme = Boolean(ouverts) && !ouverts.includes(etapes[0][4]);
      div.className = ferme ? "detail-monde ferme" : "detail-monde";
      const nom = document.createElement("b");
      nom.textContent = ferme ? `🔒 ${titre}` : titre;
      if (ferme) nom.title = "Monde fermé pour la classe";
      div.append(nom);
      etapes.forEach(etape => {
        const caseEtape = document.createElement("button");
        caseEtape.type = "button";
        caseEtape.className = ["et", bonus ? "bonus" : "", CASES_ETAPE[etats[etape[0]]] || ""].filter(Boolean).join(" ");
        caseEtape.textContent = String(etape[1]);
        const texte = texteEtapeSplat(etape[1], bonus, etats[etape[0]], normalise.etapes[etape[0]]);
        caseEtape.setAttribute("aria-label", texte);
        caseEtape.addEventListener("click", evenement => { evenement.stopPropagation(); montrerBulleCase(caseEtape, texte, true); });
        caseEtape.addEventListener("mouseenter", () => montrerBulleCase(caseEtape, texte, false));
        caseEtape.addEventListener("mouseleave", () => { if (!caseEtape.classList.contains("choisie")) cacherBulleCase(); });
        div.append(caseEtape);
      });
      cellule.append(div);
    };
    // CARTE : [parcours, numéro sur la carte, titre (vide), monde, numéro du monde].
    SPLAT.CARTE.MONDES.forEach(([numero, nom]) =>
      rangee(`Monde ${numero} · ${nom}`, SPLAT.CARTE.ETAPES.filter(etape => etape[4] === numero), false));
    SPLAT.CARTE.MONDES.forEach(([numero]) =>
      rangee(`✨ Bonus du monde ${numero}`, SPLAT.CARTE.BONUS.filter(etape => etape[4] === numero), true));
    const legende = document.createElement("div");
    legende.className = "legende-detail";
    [["et ok", "réussie"], ["et aide", "réussie avec des réponses vues"], ["et cours", "en cours"],
     ["et", "pas encore faite"], ["et bonus ok", "bonus"]].forEach(([classe, texte]) => {
      const morceau = document.createElement("span");
      const pastille = document.createElement("i");
      pastille.className = classe;
      morceau.append(pastille, document.createTextNode(texte));
      legende.append(morceau);
    });
    legende.append(el("span", "", "· toucher une étape : son détail"));
    cellule.append(legende);
    return cellule;
  }

  function dessinerTableauSplat(corps, ecriture, lignes = eleves) {
    $("fragiles").hidden = true;
    lignes.forEach(eleve => {
      const ligne = document.createElement("tr");
      const cNom = celluleNomTexte(eleve);

      const cMondes = document.createElement("td");
      const mondes = document.createElement("span");
      mondes.className = "mondes";
      mondes.setAttribute("role", "img");
      mondes.setAttribute("aria-label", eleve.lu.mondes
        .map(monde => `Monde ${monde.numero} : ${ETATS_MONDE[monde.etat] || ETATS_MONDE.vide}`).join(", "));
      eleve.lu.mondes.forEach(monde => mondes.append(pastilleMonde(monde)));
      cMondes.append(mondes);

      const cEtapes = document.createElement("td");
      const compte = document.createElement("span");
      compte.className = `pastille ${eleve.lu.faits ? "p-vert" : "p-gris"}`;
      compte.textContent = eleve.lu.lisible ? `${eleve.lu.faits} / ${eleve.lu.total}` : "—";
      cEtapes.append(compte);
      if (eleve.lu.bonus) {
        const bonus = document.createElement("span");
        bonus.className = "bonus-compte";
        bonus.textContent = `✨ ${eleve.lu.bonus}`;
        cEtapes.append(bonus);
      }

      const cDate = celluleDate(eleve);

      // Lot 5c : plus de « Détail ▾ » — la ligne ouvre la fenêtre de l'élève
      // (contenuSplat). Au téléphone, les mondes se cachent.
      large(cMondes);
      ligne.append(cNom, cMondes, cEtapes, cDate);
      finirLigne(ligne, eleve, cNom);
      corps.appendChild(ligne);
    });

    dessinerObjectifSplat();
    dessinerMondesSplat();

    $("resume-classe").textContent = resumeDeLaClasse(eleves);
    if (!SPLAT) {
      messager("message-appli",
        "La progression SPLAT! ne peut pas être détaillée : le moteur (prof/splat-parcours.js) n’a pas pu être chargé — vérifie qu’il est bien déposé sur le serveur.",
        "erreur");
    }
    dessinerPapier();
  }

  // Solèy (étape 3, 18/12/2026) : une ligne par élève — ses niveaux réussis
  // sur ceux du jeu, ses petits soleils, le niveau où il bloque (le moteur
  // le dit : plusieurs jours sans le réussir), son dernier jour de jeu.
  // Rien de plus : pas d'heure, pas de temps passé.
  function jourSoley(jour) {
    if (typeof jour !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(jour)) return "";
    return dateLisible(`${jour}T12:00:00+04:00`);
  }
  function nomNiveauSoley(niveau) {
    if (!niveau || typeof niveau !== "object") return "";
    // « Le lagon 2 · Zigzag dans le corail » : le monde et la place, puis le nom.
    const monde = typeof niveau.nomMonde === "string" && niveau.nomMonde
      ? `${niveau.nomMonde}${Number.isInteger(niveau.place) ? ` ${niveau.place}` : ""}` : "";
    const morceaux = [monde, niveau.nom].filter(x => typeof x === "string" && x);
    return morceaux.length ? morceaux.join(" · ") : (typeof niveau.id === "string" ? niveau.id : "");
  }

  function dessinerTableauSoley(corps, ecriture, lignes = eleves) {
    $("fragiles").hidden = true;
    $("objectif").hidden = true;
    lignes.forEach(eleve => {
      const ligne = document.createElement("tr");
      const cNom = celluleNomTexte(eleve);
      const lu = eleve.lu || {};

      const cReussis = document.createElement("td");
      const compte = document.createElement("span");
      compte.className = `pastille ${lu.reussis ? "p-vert" : "p-gris"}`;
      compte.textContent = lu.lisible && lu.commence ? `${lu.reussis} / ${lu.total}` : "—";
      cReussis.append(compte);

      const cSoleils = document.createElement("td");
      cSoleils.textContent = lu.lisible && lu.commence ? `☀ ${lu.soleils}` : "—";

      const cBloque = document.createElement("td");
      const bloque = nomNiveauSoley(lu.bloqueSur);
      cBloque.textContent = bloque || "—";
      if (!bloque) cBloque.className = "sans";

      const cDate = document.createElement("td");
      const quand = jourSoley(lu.derniereActivite);
      cDate.textContent = quand || "rien reçu";
      if (!quand) cDate.className = "sans";

      large(cSoleils);
      large(cBloque);
      ligne.append(cNom, cReussis, cSoleils, cBloque, cDate);
      finirLigne(ligne, eleve, cNom);
      corps.appendChild(ligne);
    });
    $("resume-classe").textContent = resumeDeLaClasse(lignes, aDuTravail, "rien reçu");
    if (!SOLEY) {
      messager("message-appli",
        "La progression Solèy ne peut pas être détaillée : le moteur (prof/soley-parcours.js) n’a pas pu être chargé — vérifie qu’il est bien déposé sur le serveur.",
        "erreur");
    }
  }

  // La fiche d'un élève, onglet Solèy : ses chiffres, puis chaque monde et
  // ses niveaux (réussi, soleils, coup de pouce), puis les points de cours vus.
  function contenuSoley(eleve) {
    const cellule = document.createElement("div");
    const lu = eleve.lu || {};
    if (!SOLEY) { cellule.append(paragrapheVide("Le moteur de Solèy n’a pas pu être chargé.")); return cellule; }
    if (!lu.lisible || !lu.commence) { cellule.append(paragrapheVide("Rien reçu pour l’instant.")); return cellule; }
    cellule.append(ficheChiffres([
      ["Niveaux réussis", `${lu.reussis} / ${lu.total}`],
      ["Soleils", `☀ ${lu.soleils} / ${lu.soleilsMax}`],
      ["Dernier jour", jourSoley(lu.derniereActivite) || "rien reçu"]
    ]));
    if (lu.bloqueSur) cellule.append(el("p", "aide", `Bloque sur : ${nomNiveauSoley(lu.bloqueSur)}`));
    (lu.mondes || []).forEach(monde => {
      const joues = (monde.niveaux || []).filter(n => n.reussi || n.jours > 0 || n.dernierPassage);
      if (!joues.length) return;
      const titre = el("h3", "", `${monde.nom} · ${monde.reussis} / ${monde.niveaux.length}`);
      cellule.append(titre);
      const liste = el("ul", "liste-soley", "");
      joues.forEach(n => {
        const morceaux = [Number.isInteger(n.place) ? `${n.place}. ${n.nom || n.id}` : (n.nom || n.id)];
        morceaux.push(n.reussi ? `réussi${n.soleils ? ` · ${"☀".repeat(Math.max(0, Math.min(3, n.soleils)))}` : ""}` : "pas encore réussi");
        if (n.coupDePouce) morceaux.push("coup de pouce");
        if (n.dernierPassage) morceaux.push(`dernier passage ${jourSoley(n.dernierPassage)}`);
        liste.append(el("li", "", morceaux.join(" · ")));
      });
      cellule.append(liste);
    });
    if (Array.isArray(lu.cours) && lu.cours.length) {
      cellule.append(el("h3", "", "Points de cours vus"));
      const liste = el("ul", "liste-soley", "");
      // (Relecture Codex n°2, C6 : l'intitulé que l'élève a lu dans le jeu,
      // fourni par le moteur — « Le sixième », plus « sixieme ».)
      lu.cours.forEach(c => liste.append(el("li", "", `${typeof c.intitule === "string" && c.intitule ? c.intitule : (typeof c.cours === "string" ? c.cours : c.id)} · ${jourSoley(c.vu)}`)));
      cellule.append(liste);
    }
    return cellule;
  }

  // « Notre classe, ensemble », version SPLAT! : les étapes réussies de tout
  // le monde, et combien d'élèves ont fini chaque monde. Comme pour Défi
  // tables : calculée sur ce qui est déjà chargé, aucun nom, aucun chiffre par
  // élève, et CACHÉE tant qu'aucune étape n'est réussie dans la classe (une
  // barre vide n'est pas un objectif). Les Bonus n'y entrent pas : ils sont
  // comptés à part (Q3).
  function objectifSplat() {
    if (!SPLAT || !eleves.length) return null;
    const lus = eleves.map(eleve => eleve.lu).filter(lu => lu.lisible);
    // Lot « splat-suivi-5 » : seulement les mondes ouverts à la classe.
    const ouverts = mondesOuverts();
    const ouvert = numero => !ouverts || ouverts.includes(numero);
    // Lot « Qui voit quoi » : les mondes ouverts à un élève en plus ne
    // comptent pas ici — la carte reste celle de la classe (faitsClasse).
    return {
      fait: lus.reduce((somme, lu) => somme + (typeof lu.faitsClasse === "number" ? lu.faitsClasse : lu.faits), 0),
      total: eleves.length * SPLAT.CARTE.ETAPES.filter(etape => ouvert(etape[4])).length,
      mondes: SPLAT.CARTE.MONDES.filter(([numero]) => ouvert(numero)).map(([numero]) => ({
        numero,
        finis: lus.filter(lu => lu.mondes.some(monde => monde.numero === numero && monde.etat === "fini")).length
      }))
    };
  }

  // Lot S4c « les onglets d'appli » : « Par monde ». Pour chaque monde ouvert
  // à la classe : combien l'ont fini, combien l'ont en cours, combien ne l'ont
  // pas commencé — chaque nombre se touche (les prénoms, par-dessus la page,
  // chacun ouvre sa fiche sur SPLAT!). Dessous : qui a vu des réponses cette
  // semaine (les jours de SPLAT!, lot S1). Rien de plus n'est lu.
  function dessinerMondesSplat() {
    const bloc = $("splat-mondes");
    const liste = $("splat-mondes-liste");
    const vues = $("splat-mondes-vues");
    liste.textContent = "";
    vues.textContent = "";
    garderPopEleves();
    const lus = elevesDeLOnglet().filter(eleve => eleve.lu && eleve.lu.lisible);
    if (!SPLAT || !lus.some(eleve => eleve.lu.faits || eleve.lu.cours)) { bloc.hidden = true; return; }
    const ouverts = mondesOuverts();
    SPLAT.CARTE.MONDES.filter(([numero]) => !ouverts || ouverts.includes(numero)).forEach(([numero, nom]) => {
      const groupes = {fini: [], cours: [], vide: []};
      lus.forEach(eleve => {
        const monde = eleve.lu.mondes.find(m => m.numero === numero);
        const etat = monde && (monde.etat === "fini" || monde.etat === "cours") ? monde.etat : "vide";
        groupes[etat].push(eleve);
      });
      const li = document.createElement("li");
      const titre = el("b", "", `Monde ${numero}`);
      titre.title = nom;
      li.append(titre);
      [["fini", "fini"], ["cours", "en cours"], ["vide", "pas commencé"]].forEach(([etat, mot]) => {
        const qui = ordreDeLaFeuille(groupes[etat]);
        const morceau = el("span", "");
        morceau.append(document.createTextNode(`${mot} `));
        if (qui.length) {
          morceau.append(boutonNombre(String(qui.length), pop => {
            pop.append(el("strong", "", `Monde ${numero} · ${mot}`));
            pop.append(prenomsEnLiens(qui, "splat"));
          }));
        } else morceau.append(el("b", "", "0"));
        li.append(morceau);
      });
      liste.append(li);
    });
    // Les réponses vues cette semaine (le lundi : celles du jour).
    const aujourdhui = aujourdhuiSuivi();
    const lundi = lundiDuJour(aujourdhui);
    const aides = [];
    lus.forEach(eleve => {
      const suivi = suiviApp("splat", eleve, aujourdhui);
      if (!suivi) return;
      const n = suivi.jours.filter(j => j.jour >= lundi).reduce((t, j) => t + j.lignes.reduce((u, l) => u + (l.vues > 0 ? l.vues : 0), 0), 0);
      if (n > 0) aides.push({eleve, n});
    });
    if (aides.length) {
      const qui = ordreDeLaFeuille(aides.map(a => a.eleve));
      vues.append(document.createTextNode("Des réponses vues cette semaine : "), boutonNombre(pluriel(aides.length, "élève"), pop => {
        pop.append(el("strong", "", "Réponses vues cette semaine"));
        const p = el("p", "");
        qui.forEach((eleve, i) => {
          if (i) p.append(document.createTextNode(", "));
          p.append(lienFiche(eleve, "splat"), document.createTextNode(` (${aides.find(a => a.eleve === eleve).n})`));
        });
        pop.append(p);
      }));
    } else vues.textContent = "Aucune réponse vue cette semaine.";
    bloc.hidden = false;
  }

  function dessinerObjectifSplat() {
    const bloc = $("objectif");
    const objectif = objectifSplat();
    const lignes = $("objectif-lignes");
    lignes.textContent = "";
    if (!objectif || !objectif.total || !objectif.fait) { bloc.hidden = true; return; }
    const part = Math.max(0, Math.min(1, objectif.fait / objectif.total));
    $("objectif-barre").style.width = `${Math.round(part * 100)}%`;
    const pluriel = objectif.fait > 1 ? "s" : "";
    $("objectif-compte").textContent =
      `Ensemble : ${objectif.fait} étape${pluriel} réussie${pluriel} sur ${objectif.total}`;
    // « Monde 1 fini par 6 élèves · monde 2 par 4 · … » — les mondes que
    // personne n'a finis ne sont pas cités.
    const finis = objectif.mondes.filter(monde => monde.finis > 0);
    if (finis.length) {
      const li = document.createElement("li");
      finis.forEach((monde, rang) => {
        // Un morceau par monde, qui ne se coupe pas en fin de ligne.
        const morceau = document.createElement("span");
        morceau.className = "insecable";
        const b = document.createElement("b");
        if (rang === 0) {
          morceau.append(document.createTextNode(`Monde ${monde.numero} fini par `));
          b.textContent = `${monde.finis} élève${monde.finis > 1 ? "s" : ""}`;
        } else {
          li.append(document.createTextNode(" · "));
          morceau.append(document.createTextNode(`monde ${monde.numero} par `));
          b.textContent = String(monde.finis);
        }
        morceau.append(b);
        li.append(morceau);
      });
      lignes.appendChild(li);
    }
    bloc.hidden = false;
  }

  // ------------------------------------------------------- l'onglet Coffres magiques
  //
  // Lot « Coffres magiques sur le suivi » (21/10/2026, maquette 01 validée par
  // Gwenaël) : une ligne par élève — un niveau par colonne (« 5 trésors », et
  // dessous « dont 3 parfaits » seulement au-dessus de zéro ; « — » si rien),
  // le jour du dernier trésor — et un « Détail » qui déplie la partie en cours
  // (« niveau 2 · addition et multiplication · 6 clés sur 10 ») puis un tableau
  // par opération : clés gagnées, aides ouvertes, solutions montrées, erreurs.
  // Pas de trésors par opération (Gwenaël a refusé : ça trompait), pas de carte
  // de classe. Tout est construit par createElement et textContent : rien de ce
  // que renvoie le serveur ne devient du HTML. C'est le moteur qui lit le
  // parcours (lireCoffres).

  // « 20 oct. 2026 » : le jour du dernier trésor, une date du parcours (jamais
  // une heure), telle que la maquette l'écrit.
  function jourCourt(jour) {
    if (!jour) return "";
    const date = new Date(String(jour) + "T12:00:00Z");
    if (isNaN(date)) return "";
    return date.toLocaleDateString("fr-FR", {timeZone: "Indian/Reunion", day: "numeric", month: "short", year: "numeric"});
  }

  // Lot « le chemin des coffres et le cadeau Gloubi » (09/11/2026, choix A
  // de Gwenaël) : au-dessus de « 5 trésors », les trois coffres du niveau
  // (bronze, argent, or : ses trois premiers trésors), le dessin de l'appli ;
  // à gagner, en pointillés. Rien de Gloubi côté professeur (choix du 09/11).
  const COULEURS_COFFRES = [["#c98446", "#7a4520", "#e7a96b"], ["#c4ccd6", "#5d6b7a", "#eef2f6"], ["#f6c13d", "#9a5b06", "#ffe08a"]];
  function coffresDuNiveau(gagnes, taille = 24) {
    const groupe = document.createElement("span");
    groupe.className = "coffres-niveau";
    groupe.setAttribute("role", "img");
    groupe.setAttribute("aria-label", `${gagnes} coffre${gagnes > 1 ? "s" : ""} sur 3`);
    COULEURS_COFFRES.forEach(([fond, bord, clair], index) => {
      const dessin = elementSvg("svg", {width: String(taille), height: String(taille), viewBox: "0 0 46 46", "aria-hidden": "true", focusable: "false"});
      if (index >= gagnes) {
        const trait = {fill: "#f4f7fb", stroke: "#b7c3d1", "stroke-width": "1.8", "stroke-dasharray": "3 2.4", "stroke-linejoin": "round"};
        dessin.append(elementSvg("path", Object.assign({d: "M9 20a14 9 0 0 1 28 0Z"}, trait)));
        dessin.append(elementSvg("rect", Object.assign({x: "9", y: "20", width: "28", height: "16", rx: "2.5"}, trait)));
      } else {
        dessin.append(elementSvg("path", {d: "M9 20a14 9 0 0 1 28 0Z", fill: fond, stroke: bord, "stroke-width": "1.8", "stroke-linejoin": "round"}));
        dessin.append(elementSvg("rect", {x: "9", y: "20", width: "28", height: "16", rx: "2.5", fill: fond, stroke: bord, "stroke-width": "1.8"}));
        dessin.append(elementSvg("rect", {x: "9", y: "18.5", width: "28", height: "4", fill: clair, stroke: bord, "stroke-width": "1.4"}));
        dessin.append(elementSvg("rect", {x: "19.5", y: "20.5", width: "7", height: "9", rx: "1.6", fill: clair, stroke: bord, "stroke-width": "1.4"}));
        dessin.append(elementSvg("path", {d: "M23 23.4v3.2", stroke: bord, "stroke-width": "1.8", "stroke-linecap": "round"}));
      }
      groupe.append(dessin);
    });
    return groupe;
  }

  function celluleNiveau(niveau) {
    const cellule = document.createElement("td");
    cellule.className = "tresors";
    if (!niveau || !niveau.tresors) {
      cellule.textContent = "—";
      cellule.classList.add("sans");
      return cellule;
    }
    cellule.append(coffresDuNiveau(Math.min(3, niveau.tresors)));
    const compte = document.createElement("b");
    compte.textContent = `${niveau.tresors} trésor${niveau.tresors > 1 ? "s" : ""}`;
    cellule.append(compte);
    if (niveau.parfaits > 0) {
      const parfaits = document.createElement("small");
      parfaits.textContent = `dont ${niveau.parfaits} parfait${niveau.parfaits > 1 ? "s" : ""}`;
      cellule.append(parfaits);
    }
    return cellule;
  }

  // Coffres dans la fenêtre de l'élève (serveur pro, lot 5c ; avant, le
  // Détail déplié sous la ligne) : ses trésors et ses trois niveaux, la partie
  // en cours (à partir d'une clé), puis les quatre opérations, dans l'ordre de
  // l'appli, même à zéro.
  function contenuCoffres(eleve) {
    const cellule = document.createElement("div");
    const lu = eleve.lu || {};
    if (!lu.lisible || !eleve.maj_le) { cellule.append(paragrapheVide("Rien reçu pour l’instant.")); return cellule; }
    const niveaux = lu.niveaux || [];
    const tresors = lu.tresors || 0;
    // Lot S4c : d'abord sa semaine (ses jours), puis tout depuis le début.
    const semaine = semaineCoffres(eleve);
    cellule.append(el("h3", "fe-periode", "Cette semaine"));
    if (semaine && semaine.jours) {
      cellule.append(ficheChiffres([
        ["Trésors", String(semaine.tresors), semaine.parfaits ? `dont ${semaine.parfaits} parfait${semaine.parfaits > 1 ? "s" : ""}` : ""],
        ["Aides", String(semaine.aides)],
        ["Solutions vues", String(semaine.solutions)],
        ["Jours", String(semaine.jours)]
      ]));
    } else cellule.append(paragrapheVide("Rien cette semaine."));
    cellule.append(el("h3", "fe-periode", "Depuis le début"));
    const depuis = ficheChiffres([
      ["Trésors", `${tresors} trésor${tresors > 1 ? "s" : ""}`, lu.parfaits ? `dont ${lu.parfaits} parfait${lu.parfaits > 1 ? "s" : ""}` : ""],
      ...[1, 2, 3].map(numero => {
        const niveau = niveaux.find(n => n.numero === numero);
        if (!niveau || !niveau.tresors) return [`Niveau ${numero}`, "—"];
        return [`Niveau ${numero}`, `${niveau.tresors} trésor${niveau.tresors > 1 ? "s" : ""}`,
          niveau.parfaits > 0 ? `dont ${niveau.parfaits} parfait${niveau.parfaits > 1 ? "s" : ""}` : ""];
      }),
      ["Dernier trésor", jourCourt(lu.dernier) || "—"]
    ]);
    // Les coffres de chaque niveau commencé, au-dessus de « 5 trésors » (lot du 09/11/2026).
    Array.from(depuis.children).forEach(bloc => {
      const m = /^Niveau ([1-3])$/.exec(bloc.children[0] && bloc.children[0].textContent || "");
      const niveau = m ? niveaux.find(n => n.numero === Number(m[1])) : null;
      if (niveau && niveau.tresors) bloc.children[1].prepend(coffresDuNiveau(Math.min(3, niveau.tresors), 28));
    });
    cellule.append(depuis);
    if (lu.partie) {
      const partie = document.createElement("p");
      partie.className = "partie-en-cours";
      const titre = document.createElement("b");
      titre.textContent = "Partie en cours : ";
      const cles = document.createElement("b");
      cles.textContent = `${lu.partie.cles} clé${lu.partie.cles > 1 ? "s" : ""} sur ${lu.partie.total}`;
      partie.append(titre, document.createTextNode(`niveau ${lu.partie.niveau} · ${lu.partie.operations} · `), cles);
      cellule.append(partie);
    }
    const table = document.createElement("table");
    table.className = "tableau-operations";
    const thead = document.createElement("thead");
    const enTete = document.createElement("tr");
    ["Opération", "Clés gagnées", "Aides ouvertes", "Solutions montrées", "Erreurs"].forEach(texte => {
      const th = document.createElement("th");
      th.textContent = texte;
      enTete.append(th);
    });
    thead.append(enTete);
    const tbody = document.createElement("tbody");
    (lu.operations || []).forEach(operation => {
      const tr = document.createElement("tr");
      const nom = document.createElement("td");
      nom.textContent = operation.nom[0].toUpperCase() + operation.nom.slice(1);
      tr.append(nom);
      [operation.cles, operation.aides, operation.solutions, operation.erreurs].forEach(valeur => {
        const td = document.createElement("td");
        td.className = "nombre";
        td.textContent = String(valeur);
        tr.append(td);
      });
      tbody.append(tr);
    });
    table.append(thead, tbody);
    cellule.append(table);
    const note = document.createElement("p");
    note.className = "aide";
    note.textContent = "Parfait : sans erreur ni solution montrée.";
    if (lu.parfaits) cellule.append(note);
    return cellule;
  }

  // Lot S4c « les onglets d'appli » : ce que Coffres note jour par jour (lot S1)
  // garde depuis lundi — trésors, parfaits, aides, solutions vues, jours.
  // null : rien de connu (l'appli ne rend aucun jour).
  let periodeCoffres = "debut";
  function semaineCoffres(eleve, aujourdhui = aujourdhuiSuivi()) {
    const suivi = suiviApp("coffres", eleve, aujourdhui);
    if (!suivi) return null;
    const lundi = lundiDuJour(aujourdhui);
    const jours = suivi.jours.filter(j => j.jour >= lundi && j.jour <= aujourdhui);
    const somme = {tresors: 0, parfaits: 0, aides: 0, solutions: 0, jours: jours.length};
    jours.forEach(j => j.lignes.forEach(l => {
      ["tresors", "parfaits", "aides", "solutions"].forEach(champ => { if (l[champ] > 0) somme[champ] += l[champ]; });
    }));
    return somme;
  }

  function choisirPeriodeCoffres(periode) {
    if (periode === periodeCoffres) return;
    periodeCoffres = periode;
    document.querySelectorAll("#periode-coffres button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.periode === periode)));
    poserAppli();
    dessinerTableau();
  }

  function dessinerTableauCoffres(corps, ecriture, lignes = eleves) {
    $("fragiles").hidden = true;
    $("objectif").hidden = true;
    if (periodeCoffres === "semaine") {
      lignes.forEach(eleve => {
        const ligne = document.createElement("tr");
        const cNom = celluleNomTexte(eleve);
        const semaine = semaineCoffres(eleve);
        const cellules = ["tresors", "parfaits", "aides", "solutions", "jours"].map(champ => {
          const td = document.createElement("td");
          const n = semaine ? semaine[champ] : 0;
          if (n > 0) td.append(el(champ === "tresors" ? "b" : "span", "", String(n)));
          else { td.textContent = "—"; td.className = "sans"; }
          return td;
        });
        [cellules[1], cellules[2], cellules[4]].forEach(large);
        ligne.append(cNom, ...cellules);
        finirLigne(ligne, eleve, cNom);
        corps.appendChild(ligne);
      });
      $("resume-classe").textContent = resumeDeLaClasse(eleves);
      dessinerPapier();
      return;
    }
    lignes.forEach(eleve => {
      const ligne = document.createElement("tr");
      const cNom = celluleNomTexte(eleve);
      const niveaux = eleve.lu.niveaux || [];
      const cNiveaux = [1, 2, 3].map(numero => celluleNiveau(niveaux.find(n => n.numero === numero)));

      const cDate = document.createElement("td");
      const quand = jourCourt(eleve.lu.dernier);
      cDate.textContent = quand || "—";
      if (!quand) cDate.className = "sans";

      // Lot 5c : plus de « Détail » — la ligne ouvre la fenêtre de l'élève
      // (contenuCoffres). Au téléphone, les trois niveaux laissent la place à
      // leur total, « Trésors ». Correctif des lots 5 (point 7) : « Trésors »
      // aussi à l'ordinateur — c'était le seul tri de l'ancien « Trier par »
      // que plus aucun titre ne donnait (le total, devant les trois niveaux).
      const cTresors = document.createElement("td");
      const tresors = eleve.lu.tresors || 0;
      if (eleve.lu.lisible && tresors) cTresors.textContent = `${tresors} trésor${tresors > 1 ? "s" : ""}`;
      else { cTresors.textContent = "—"; cTresors.className = "sans"; }
      cNiveaux.forEach(large);
      ligne.append(cNom, cTresors, ...cNiveaux, cDate);
      finirLigne(ligne, eleve, cNom);
      corps.appendChild(ligne);
    });

    $("resume-classe").textContent = resumeDeLaClasse(eleves);
    if (!COFFRES) {
      messager("message-appli",
        "La progression Coffres magiques ne peut pas être détaillée : le moteur (prof/coffres-parcours.js) n’a pas pu être chargé — vérifie qu’il est bien déposé sur le serveur.",
        "erreur");
    }
    dessinerPapier();
  }

  // ------------------------------------------------------------ l'onglet Anzan
  //
  // Lot « Qui voit quoi », lot 4b (24/10/2026, décisions de Gwenaël des 22 et
  // 23/10) : une ligne par élève — le compte en CALCULS (une séance en fait 5,
  // 10 ou 20 : compter les séances ne disait rien), les jours d'entraînement,
  // le jour de la dernière séance — et « Parcours », qui ouvre ses dix
  // dernières séances : l'écran « Mon historique » de l'élève, en lecture
  // seule. Pas de carte de classe (pas d'objectif commun à Anzan), aucun
  // bouton qui lance une activité. Tout est lu par le moteur (lireAnzan) et
  // posé par createElement et textContent : rien de ce que renvoie le serveur
  // ne devient du HTML, et aucun code d'élève n'est écrit ici.

  function dessinerTableauAnzan(corps, ecriture, lignes = eleves) {
    $("fragiles").hidden = true;
    $("objectif").hidden = true;
    lignes.forEach(eleve => {
      const ligne = document.createElement("tr");
      const cNom = celluleNomTexte(eleve);
      const lu = eleve.lu || {};
      // Lot S4c « les onglets d'appli » : par mode. Chaque colonne dit les
      // calculs faits dans ce mode (passages et entraînements aux grades
      // compris) et, dessous, le plus haut grade réussi dans ce mode (lots
      // « grades » et « grades-colonne » du 07/11/2026), puis le grade et
      // l'étape en cours (barème révisé du 22/11/2026 : un grade se gagne
      // étape par étape ; les mots viennent du moteur, resumeProf).
      const parMode = calculsParModeAnzan(lu);
      // Relecture Codex du 29/11/2026 : un mode sans calcul gardé (ses séances
      // sont sorties des 500, après beaucoup de séances dans l'autre mode) mais
      // avec des étapes réussies montre quand même son grade.
      const etapes = lu.etapesReussies || {};
      const cellule = (calculs, grade, enCours, etape) => {
        const td = document.createElement("td");
        if (!lu.commence || (!calculs && !etape)) { td.textContent = "—"; td.className = "sans"; return td; }
        if (calculs) td.append(el("b", "", `${calculs} calcul${calculs > 1 ? "s" : ""}`));
        if (grade && ANZAN && ANZAN.nomGrade) td.append(el("small", "anzan-grade", `🥋 ${ANZAN.nomGrade(grade)}`));
        if (enCours) td.append(el("small", "anzan-grade en-cours", `En\u00a0cours\u00a0: ${enCours.split(" · ").map(m => m.replace(/ /g, "\u00a0")).join(" · ")}`));
        return td;
      };
      const cFlash = cellule(parMode.flash, lu.grade, lu.enCours, etapes.flash);
      const cColonne = cellule(parMode.colonne, lu.gradeColonne, lu.enCoursColonne, etapes.colonne);
      const cJours = document.createElement("td");
      if (lu.commence) cJours.textContent = `${lu.jours} jour${lu.jours > 1 ? "s" : ""}`;
      else { cJours.textContent = "—"; cJours.className = "sans"; }
      const cDate = document.createElement("td");
      const quand = jourCourt(lu.dernier);
      cDate.textContent = quand || "—";
      if (!quand) cDate.className = "sans";

      // Lot 5c : plus de « Parcours » — la ligne ouvre la fenêtre de l'élève,
      // avec ses dernières séances. Au téléphone, les jours et le jour de la
      // dernière séance se cachent ; le jour passe sous le prénom (lot S4c).
      large(cJours);
      large(cDate);
      ligne.append(cNom, cFlash, cColonne, cJours, cDate);
      finirLigne(ligne, eleve, cNom);
      if (lu.commence && lu.dernier) indiceTelephone(cNom, jourAnzan(lu.dernier), "");
      corps.appendChild(ligne);
    });

    $("resume-classe").textContent = resumeDeLaClasse(eleves, aDuTravail, "aucun calcul reçu");
    if (!ANZAN) {
      messager("message-appli",
        "La progression Anzan ne peut pas être détaillée : le moteur (prof/flash_anzan_parcours.js) n’a pas pu être chargé — vérifie qu’il est bien déposé sur le serveur.",
        "erreur");
    }
    dessinerPapier();
  }

  // Défi conversions (lot 5, 06/12/2026) : une ligne par élève — sa
  // ceinture en cours et ses étoiles tenues dans cette ceinture, toutes ses
  // étoiles tenues, combien reviennent aujourd'hui, son dernier jour. Les
  // noms viennent de la carte (jamais un code d'étoile), tout est écrit par
  // textContent.
  // ------------------------------------------- l'onglet Défi conversions
  //
  // Lot A de l'audit du 12/12/2026 (maquette 1, « ça vaut le coup
  // d'essayer » ; choix de Gwenaël : la grille remplace le tableau). Trois
  // questions, dans cet ordre :
  //  1. Qui bloque ? un élève par ligne, l'étoile où il bloque le plus et
  //     pourquoi, avec les autres en nombre ; s'il n'est pas venu depuis une
  //     semaine, on le dit.
  //  2. Qu'est-ce qu'on reprend en classe ? les étoiles où 2 élèves ou plus
  //     bloquent en même temps (« N élèves » ouvre les prénoms).
  //  3. Où en est chacun ? la grille, ceinture par ceinture.
  // Tout vient du moteur (lireConversions → etoileDe) ; rien de nouveau
  // n'est demandé au serveur ni à l'appli. Tout est posé par createElement
  // et textContent ; aucun code d'élève n'est écrit ici.
  const JOURS_ABSENT_CONV = 7;
  const MOTS_CONV = {tenu: "gagnée et revue", gagnee: "gagnée", perdue: "partie, à regagner", bloque: "bloque", essai: "commencée", vide: "pas encore"};
  const ORDRE_ETATS_CONV = ["tenu", "gagnee", "perdue", "bloque", "essai", "vide"];
  let ceintureGrilleConv = 0;

  function dessinerTableauConversions(corps, ecriture, lignes = eleves) {
    $("fragiles").hidden = true;
    $("objectif").hidden = true;
    garderPopEleves();
    const toutes = elevesDeLOnglet();
    if (!CONV || !CONV_CARTE) {
      dessinerSecoursConv(lignes, toutes, ecriture);
      messager("message-appli",
        "La progression Défi conversions ne peut pas être détaillée : ses fichiers (prof/conversions_carte.js, prof/defi_conversions_parcours.js) n’ont pas pu être chargés — vérifie qu’ils sont bien déposés sur le serveur.",
        "erreur");
    } else {
      dessinerBloqueConv(toutes);
      dessinerReprendreConv(toutes);
      dessinerGrilleConv(lignes, toutes, ecriture);
    }
    // Correctif après Codex : une bulle ouverte sur une case que la
    // recherche vient de retirer se ferme avec elle.
    garderPopEleves();
    const commences = toutes.filter(eleve => eleve.lu && eleve.lu.commence);
    const semaine = commences.filter(eleve => eleve.lu.joursSemaine > 0).length;
    $("resume-classe").textContent = resumeDeLaClasse(toutes, aDuTravail, "aucune étoile reçue")
      + (toutes.length && commences.length ? ` · ${semaine} au travail cette semaine` : "");
    dessinerPapier();
  }

  // Correctif après Codex : le moteur de Défi conversions n'a pas pu être
  // chargé. Le message le dit ; les prénoms (la fiche) et « Revenir à… »
  // restent là, comme dans l'ancien tableau.
  function dessinerSecoursConv(lignes, toutes, ecriture) {
    viderZonesConv();
    if (!toutes.length) return;
    const table = el("table", "dc-table cv-table cv-secours");
    const tbody = el("tbody", "");
    lignes.forEach(eleve => {
      const tr = el("tr", "");
      const th = el("th", "dc-g-nom");
      th.scope = "row";
      th.append(lienFiche(eleve));
      const geste = el("td", "geste cv-geste");
      if (ecriture && peutRevenir(eleve)) {
        menuGestes(geste, [boutonGeste("Revenir à…", "secondaire", () => revenirA(eleve), "Revenir à une version précédente de sa progression")]);
      }
      tr.append(th, geste);
      tbody.append(tr);
    });
    if (!lignes.length) {
      const tr = el("tr", "");
      const td = el("td", "sans", "Aucun élève ne correspond à la recherche.");
      td.colSpan = 2;
      tr.append(td);
      tbody.append(tr);
    }
    table.append(tbody);
    $("cv-grille").append(table);
    $("cv-legende").textContent = "Les étoiles ne peuvent pas être lues pour l’instant : les prénoms ouvrent la fiche, et « Revenir à… » reste au bout de la ligne.";
    $("cv-grille-carte").hidden = false;
  }

  // Depuis combien de jours l'élève n'est pas venu (null : venu il y a
  // moins d'une semaine, ou jamais rien reçu).
  function absenceConv(lu) {
    if (!lu || !lu.dernier) return null;
    const n = joursEntre(lu.dernier, aujourdhuiSuivi());
    return n >= JOURS_ABSENT_CONV ? n : null;
  }

  // « La demi-heure, le quart d'heure » — le nom d'une étoile, avec sa
  // ceinture quand on n'est pas dans la grille.
  const nomEtoileConv = etoile => etoile.long || etoile.nom;

  // ----- 1. Qui bloque (avec les prénoms : à ne pas projeter)
  function dessinerBloqueConv(toutes) {
    const liste = $("cv-bloque-liste");
    const pied = $("cv-bloque-pied");
    liste.textContent = "";
    pied.textContent = "";
    const qui = ordreDeLaFeuille(toutes).map(eleve => ({eleve, blocages: blocagesConv(eleve.lu)})).filter(o => o.blocages.length);
    // La raison la plus forte d'abord (leçon arrêtée 3 fois), puis le plus
    // d'étoiles bloquées, puis l'ordre de la feuille.
    qui.sort((p, q) => poidsBloqueConv(q.blocages[0].x) - poidsBloqueConv(p.blocages[0].x) || q.blocages.length - p.blocages.length);
    const recus = toutes.filter(eleve => eleve.lu && eleve.lu.commence).length;
    $("cv-haut").hidden = !recus;
    if (!qui.length) {
      liste.append(el("li", "cv-personne", "Personne ne bloque en ce moment : ni « Je tente » raté deux fois, ni leçon arrêtée trois fois, ni étoile partie deux fois."));
      return;
    }
    qui.forEach(({eleve, blocages}) => {
      const li = el("li", "");
      li.append(lienFiche(eleve));
      const {etoile, x} = blocages[0];
      const dit = el("span", "dc-raison");
      dit.append(el("span", "cv-pastille", raisonBloqueConv(x)), document.createTextNode(" "), el("b", "", nomEtoileConv(etoile)));
      const absent = absenceConv(eleve.lu);
      const sous = [`ceinture ${etoile.ceinture}`,
        x.geste ? `dernier essai ${jourCourtConv(x.geste)}` : "",
        blocages.length > 1 ? `et ${blocages.length - 1} autre${blocages.length > 2 ? "s" : ""} étoile${blocages.length > 2 ? "s" : ""} : voir la grille` : ""].filter(Boolean).join(" · ");
      dit.append(el("small", "", sous));
      if (absent) dit.append(el("small", "cv-absent", `rien depuis ${absent} jours`));
      li.append(dit);
      liste.append(li);
    });
    pied.append(boutonCopier(() => qui.map(({eleve, blocages}) => `${nomAffiche(eleve) || "sans prénom"} : ${nomEtoileConv(blocages[0].etoile)} (${raisonBloqueConv(blocages[0].x)})`).join("\n")),
      el("span", "sous", "toucher un prénom : sa fiche"));
  }

  // ----- 2. À reprendre en classe : les étoiles où 2 élèves ou plus
  // bloquent ; les plus partagées d'abord, puis l'ordre de la carte ; 4 au
  // plus. Les étoiles parties une fois sont dites à côté (elles se regagnent
  // seules, à « Je tente »).
  // « Projeter » (demande du 12/12/2026) : l'étoile dans Défi conversions,
  // en mode professeur (rien d'enregistré), son panneau déjà ouvert :
  // J'apprends (la leçon « On te montre »), ou une série et ses réponses.
  const APPLI_CONVERSIONS = "https://mathsgo.re/outils/conversions/defi_conversions.html";
  function lienProjeterConv(etoile) {
    const lien = document.createElement("a");
    lien.className = "cv-projeter";
    lien.href = `${APPLI_CONVERSIONS}?prof=1&etoile=${encodeURIComponent(etoile.cle)}`;
    lien.target = "_blank";
    lien.rel = "noopener";
    lien.textContent = "Projeter ↗";
    lien.title = `« ${etoile.long || etoile.nom} » dans Défi conversions, en mode professeur, dans un nouvel onglet`;
    lien.setAttribute("aria-label", `Projeter « ${etoile.long || etoile.nom} » (nouvel onglet)`);
    return lien;
  }

  function dessinerReprendreConv(toutes) {
    const corps = $("cv-reprendre-corps");
    corps.textContent = "";
    const liste = toutes.filter(eleve => eleve.lu && eleve.lu.commence);
    const lignesEtoiles = etoilesConv().map((etoile, rang) => {
      const bloquent = liste.filter(eleve => { const x = eleve.lu.parEtoile.get(etoile.cle); return x && x.etat === "bloque"; });
      const parties = liste.filter(eleve => { const x = eleve.lu.parEtoile.get(etoile.cle); return x && x.etat === "perdue"; });
      return {etoile, rang, bloquent, parties};
    }).filter(o => o.bloquent.length >= 2)
      .sort((p, q) => q.bloquent.length - p.bloquent.length || p.rang - q.rang);
    if (!lignesEtoiles.length) {
      corps.append(el("p", "cv-personne", "Aucune étoile ne bloque plusieurs élèves en même temps."));
      return;
    }
    const ul = el("ul", "dc-cartes-erreurs cv-reprendre-liste");
    lignesEtoiles.slice(0, 4).forEach(o => {
      const li = el("li", "");
      const tete = el("div", "dc-tete-erreur");
      const quoi = el("span", "");
      quoi.append(el("b", "", nomEtoileConv(o.etoile)),
        el("small", "", [`ceinture ${o.etoile.ceinture}`, o.etoile.exemple].filter(Boolean).join(" · ")));
      const groupes = [["Bloquent", o.bloquent], ["Partie une fois, à regagner", o.parties]];
      const droite = el("span", "cv-reprendre-gestes");
      droite.append(boutonNombre(`${o.bloquent.length} élèves`, popPrenoms(nomEtoileConv(o.etoile), groupes)), lienProjeterConv(o.etoile));
      tete.append(quoi, droite);
      li.append(tete);
      ul.append(li);
    });
    corps.append(ul);
    const reste = lignesEtoiles.length - 4;
    if (reste > 0) corps.append(el("p", "sous dc-note-bas", `et ${reste} autre${reste > 1 ? "s" : ""} étoile${reste > 1 ? "s" : ""} : voir la grille, ligne « Bloquent »`));
    corps.append(el("p", "sous dc-note-bas", "toucher « … élèves » : les prénoms, et « Copier la liste » ; « Projeter » : l’étoile dans l’appli, pour la reprendre au tableau"));
  }

  // « ven. 05/12 », ou « aujourd'hui », « hier ».
  function jourCourtConv(jour) {
    if (!jour) return "";
    const auj = aujourdhuiSuivi();
    if (jour === auj) return "aujourd’hui";
    if (jour === jourPlus(auj, -1)) return "hier";
    return `le ${jourCourtCalcul(jour)}`;
  }

  // ----- 3. La grille : un onglet par ceinture (celle où sont la plupart
  // des élèves d'abord), une ligne par élève (l'ordre et la recherche du
  // tableau), une colonne par étoile, son nom au-dessus de sa case.
  function ceintureParDefautConv(toutes) {
    const plan = planConv();
    const compte = new Map();
    toutes.forEach(eleve => {
      const lu = eleve.lu;
      if (lu && lu.commence && lu.courant) compte.set(lu.courant, (compte.get(lu.courant) || 0) + 1);
    });
    let meilleure = plan.length ? plan[0].n : 0;
    let n = 0;
    plan.forEach(p => { if ((compte.get(p.n) || 0) > n) { n = compte.get(p.n); meilleure = p.n; } });
    return meilleure;
  }

  function dessinerGrilleConv(lignes, toutes, ecriture) {
    const carte = $("cv-grille-carte");
    const zone = $("cv-grille");
    const choix = $("cv-ceintures");
    const legende = $("cv-legende");
    zone.textContent = "";
    choix.textContent = "";
    legende.textContent = "";
    const plan = planConv();
    if (!plan.length || !toutes.length) { carte.hidden = true; return; }
    if (!plan.some(p => p.n === ceintureGrilleConv)) ceintureGrilleConv = ceintureParDefautConv(toutes);
    const palier = plan.find(p => p.n === ceintureGrilleConv) || plan[0];

    // Les onglets des ceintures : « Jaune · 10 ».
    plan.forEach(p => {
      const total = p.lignes.reduce((t, l) => t + l.cases.length, 0);
      const bouton = el("button", "cv-ceinture-choix");
      bouton.type = "button";
      bouton.setAttribute("aria-pressed", String(p.n === palier.n));
      const pastille = el("i", "cv-ceinture-teinte");
      pastille.style.background = /^#[0-9a-f]{6}$/i.test(p.couleur || "") ? p.couleur : "#9aa7b1";
      pastille.setAttribute("aria-hidden", "true");
      bouton.append(pastille, document.createTextNode(`${p.nom.charAt(0).toUpperCase()}${p.nom.slice(1)} · ${total}`));
      bouton.addEventListener("click", () => {
        if (ceintureGrilleConv === p.n) return;
        ceintureGrilleConv = p.n;
        dessinerGrilleConv(filtrerRecherche(elevesDeLOnglet()), elevesDeLOnglet(), droitClasse !== "lecture");
      });
      choix.append(bouton);
    });

    const etoiles = palier.lignes.flatMap(l => l.cases);
    const table = el("table", "cv-table");
    const thead = el("thead", "");
    // Lignes 1 et 2 : le nom de chaque ligne de la carte, au-dessus de ses
    // étoiles, un rang sur deux en quinconce — une ligne d'une seule
    // étoile (« Les relations ») a un nom plus large que sa colonne : il
    // déborde sur la place laissée libre par sa voisine, jamais sur un autre
    // nom (rien n'est coupé en « Le… »).
    [0, 1].forEach(rangee => {
      const tr = el("tr", "cv-bandes");
      tr.append(el("th", "dc-g-nom cv-coin"));
      palier.lignes.forEach((l, i) => {
        if (i) tr.append(el("th", "dc-g-sep"));
        const th = el("th", i % 2 === rangee ? "cv-bande" : "cv-bande vide");
        th.colSpan = l.cases.length;
        if (i % 2 === rangee) th.append(el("span", "", l.nom));
        tr.append(th);
      });
      tr.append(el("th", "cv-resume-tete"));
      thead.append(tr);
    });
    // Ligne 2 : le nom de chaque étoile, tourné, centré au-dessus de SA case.
    const noms = el("tr", "cv-noms");
    noms.append(el("th", "dc-g-nom cv-coin", ""));
    palier.lignes.forEach((l, i) => {
      if (i) noms.append(el("th", "dc-g-sep"));
      l.cases.forEach(etoile => {
        const th = el("th", "cv-nom-col");
        th.scope = "col";
        th.title = etoile.long || etoile.nom;
        th.append(el("span", "cv-nom-tourne", etoile.nom));
        noms.append(th);
      });
    });
    noms.append(el("th", "cv-resume-tete", ""));
    thead.append(noms);
    table.append(thead);

    const tbody = el("tbody", "");
    const sur = etoiles.length;
    const ontGagne = new Map(etoiles.map(e => [e.cle, 0]));
    const bloquent = new Map(etoiles.map(e => [e.cle, 0]));
    lignes.forEach(eleve => {
      const lu = eleve.lu || {};
      const tr = el("tr", "");
      const th = el("th", "dc-g-nom");
      th.scope = "row";
      th.append(lienFiche(eleve));
      tr.append(th);
      let gagnees = 0;
      palier.lignes.forEach((l, i) => {
        if (i) tr.append(el("td", "dc-g-sep"));
        l.cases.forEach(etoile => {
          const x = lu.commence && lu.parEtoile ? lu.parEtoile.get(etoile.cle) : null;
          const etat = x ? x.etat : "vide";
          if (etat === "tenu" || etat === "gagnee") { gagnees += 1; ontGagne.set(etoile.cle, ontGagne.get(etoile.cle) + 1); }
          if (etat === "bloque") bloquent.set(etoile.cle, bloquent.get(etoile.cle) + 1);
          const td = el("td", "cv-c");
          const caseEl = el("button", `dc-g-case cv-case ${etat}`, etat === "bloque" ? "!" : "");
          caseEl.type = "button";
          const phrase = `${nomAffiche(eleve) || "sans prénom"} · ${etoile.long || etoile.nom} : ${texteEtatConv(x)}`;
          caseEl.setAttribute("aria-label", phrase);
          caseEl.title = phrase;
          caseEl.setAttribute("aria-expanded", "false");
          caseEl.addEventListener("click", evenement => {
            evenement.stopPropagation();
            ouvrirPopEleves(caseEl, pop => {
              pop.append(el("strong", "", etoile.long || etoile.nom));
              pop.append(el("p", "", `${nomAffiche(eleve) || "sans prénom"} : ${texteEtatConv(x)}.`));
              if (etoile.exemple) pop.append(el("p", "sous", `Par exemple : ${etoile.exemple}`));
              const p = el("p", "");
              const lien = lienFiche(eleve);
              lien.textContent = "Ouvrir sa fiche ›";
              p.append(lien, document.createTextNode(" · "), lienProjeterConv(etoile));
              pop.append(p);
            });
            // Correctif après Codex : ouverte au clavier (Entrée, Espace), la
            // bulle prend le focus sur « Ouvrir sa fiche » : Tab passe ensuite
            // à « Projeter », pas à l'étoile suivante.
            const pop = $("pop-eleves");
            if (evenement.detail === 0 && !pop.hidden && ancrePopEleves === caseEl) {
              const premier = pop.querySelector("button, a");
              if (premier) premier.focus();
            }
          });
          td.append(caseEl);
          tr.append(td);
        });
      });
      // À droite : ses étoiles de cette ceinture, puis cette semaine ou son
      // absence.
      const resume = el("td", "dc-g-compte cv-resume");
      if (!lu.commence) resume.append(el("span", "sans", "rien reçu"));
      else {
        resume.append(el("b", "", `${gagnees} sur ${sur}`));
        const absent = absenceConv(lu);
        // Cette semaine : ses jours de travail et ses étoiles gagnées ; s'il
        // n'a rien fait depuis une semaine, depuis quand.
        const cetteSemaine = lu.joursSemaine
          ? `${pluriel(lu.joursSemaine, "jour")} cette semaine${lu.semaine ? ` · +${pluriel(lu.semaine, "étoile")}` : ""}`
          : "rien cette semaine";
        const plus = absent ? el("span", "cv-absent", ` · rien depuis ${absent} jours`)
          : el("span", lu.joursSemaine ? "" : "cv-rien", ` · ${cetteSemaine}`);
        resume.append(plus);
      }
      tr.append(resume);
      // « Revenir à… » (le ⋯ du tableau qu'elle remplace).
      const geste = el("td", "geste cv-geste");
      if (ecriture && peutRevenir(eleve)) {
        menuGestes(geste, [boutonGeste("Revenir à…", "secondaire", () => revenirA(eleve), "Revenir à une version précédente de sa progression")]);
      }
      tr.append(geste);
      tbody.append(tr);
    });
    if (!lignes.length) {
      const tr = el("tr", "");
      const td = el("td", "sans", "Aucun élève ne correspond à la recherche.");
      td.colSpan = etoiles.length + palier.lignes.length + 3;
      tr.append(td);
      tbody.append(tr);
    }
    table.append(tbody);

    // En bas : combien l'ont gagnée, combien bloquent (sur les élèves
    // montrés).
    if (lignes.length) {
      const tfoot = el("tfoot", "");
      const pied = (titre, compte, classe) => {
        const tr = el("tr", `dc-g-bas ${classe}`);
        tr.append(el("th", "dc-g-nom dc-g-total", titre));
        palier.lignes.forEach((l, i) => {
          if (i) tr.append(el("td", "dc-g-sep"));
          l.cases.forEach(etoile => {
            const n = compte.get(etoile.cle);
            tr.append(el("td", "dc-g-n", classe === "cv-bloquent" && !n ? "" : String(n)));
          });
        });
        tr.append(el("td", "dc-g-compte", classe === "cv-ont" ? `sur ${lignes.length}` : ""), el("td", ""));
        return tr;
      };
      tfoot.append(pied("L’ont gagnée", ontGagne, "cv-ont"), pied("Bloquent", bloquent, "cv-bloquent"));
      table.append(tfoot);
    }
    zone.append(table);

    ORDRE_ETATS_CONV.forEach(etat => {
      const span = el("span", "");
      span.append(el("i", `dc-g-case cv-case ${etat}`, etat === "bloque" ? "!" : ""), document.createTextNode(etat === "bloque" ? "bloque (« Je tente » raté 2 fois, leçon arrêtée 3 fois, ou partie 2 fois)" : MOTS_CONV[etat]));
      legende.append(span);
    });
    carte.hidden = false;
  }

  // Ce qu'il en est d'une étoile, en une phrase.
  function texteEtatConv(x) {
    if (!x) return "pas encore commencée";
    const quand = x.geste ? `, ${jourCourtConv(x.geste)}` : "";
    if (x.etat === "tenu") return `gagnée et déjà revue${quand}`;
    if (x.etat === "gagnee") return `gagnée, pas encore revue${quand}`;
    if (x.etat === "perdue") return `gagnée, puis partie au retour${quand} : elle se regagne à « Je tente »`;
    if (x.etat === "bloque") return `bloque : ${raisonBloqueConv(x)}${quand}`;
    if (x.etat === "essai") {
      const morceaux = [];
      if (x.tentes) morceaux.push(`« Je tente » raté ${foisConv(x.tentes)}`);
      if (x.arrets) morceaux.push(`leçon arrêtée ${foisConv(x.arrets)}`);
      if (!morceaux.length) morceaux.push(x.lecon === 2 ? "leçon finie, pas encore gagnée" : "leçon commencée");
      return `${morceaux.join(" · ")}${quand}`;
    }
    return "pas encore commencée";
  }

  // La fiche d'un élève dans Défi conversions (lot B de l'audit du
  // 12/12/2026 ; maquette validée : image 6 de l'audit). Dans l'ordre :
  //  1. quatre chiffres : sa ceinture, sa semaine, sur combien d'étoiles il
  //     bloque, la dernière fois qu'il est venu ;
  //  2. « Où ça bloque » : une carte par étoile (rouge : il bloque ; orange :
  //     gagnée puis partie une fois), pourquoi, et « À faire » : ce que le
  //     professeur peut reprendre ensemble (A_FAIRE_CONV, une phrase par
  //     étoile, relue par Gwenaël) ;
  //  3. « Sa façon de travailler » : minutes par séance, jours de travail,
  //     « Je tente » réussis, questions du jour justes ;
  //  4. « Ses étoiles » : ceinture par ceinture, chaque étoile par son nom et
  //     son état (les ceintures pas commencées tiennent en une ligne) ;
  //  5. « Ses 14 derniers jours » : une case par jour, puis ses séances jour
  //     par jour ; les jours d'avant (toute l'année gardée) sont repliés.
  // Tout vient du parcours, lu par le moteur (lireConversions). Lot F
  // (12/12/2026, parcours v4) : sous « Où ça bloque », la dernière erreur de
  // chaque étoile ; puis « Ses erreurs » : ce qui revient (les grandeurs,
  // les décalages de virgule, « Je ne sais pas », les étoiles) et ses
  // dernières réponses fausses jour par jour (la question, ce qui a été
  // répondu, la bonne réponse). Tout est posé par createElement et
  // textContent ; aucun code d'élève n'est écrit ici.
  const JOURS_FICHE_CONV = 14;

  // « À faire », étoile par étoile : ce que le professeur reprend avec
  // l'élève qui bloque. Une phrase, des gestes de classe, les mots de
  // l'appli (« J'apprends », « Je tente ») ; des mots sans genre
  // (« ensemble », pas « avec lui » : règle de Gwenaël du 08/11). Relues par Gwenaël (liste à
  // part : a-relire/a-faire-par-etoile). La fin de la phrase dépend de la
  // raison (finAFaireConv).
  const A_FAIRE_CONV = Object.freeze({
    R1: "lui faire toucher ses repères en classe : la poignée de porte (1 m), sa main (1 dm), son petit doigt (1 cm), un trombone (1 g), un paquet de riz (1 kg), une brique de lait (1 L)",
    R2: "avec trois objets de la classe, lui faire dire d'abord ce qu'on mesure (une longueur, une masse, une contenance, une durée), puis choisir l'unité en comparant à un repère : un crayon, 15 cm, pas 15 m",
    P1: "reprendre les relations avec le matériel : la règle de 1 m et ses 100 cm, 1 kg = 1 000 g sur la balance, 1 L = 100 cL avec la brique de lait",
    C1: "lui faire dire « l'unité est plus petite, il en faut plus » avant de calculer, puis 3 m = 300 cm en reportant trois fois la règle de 1 m",
    C2: "lui faire dire « l'unité est plus grande, il en faut moins » avant de calculer : 500 cm, c'est 5 fois 100 cm, donc 5 m",
    E1: "manipuler des pièces : 100 centimes font 1 € ; lui faire écrire 3 € 50 c en centimes (350 c), puis lire l'étiquette 2,50 €",
    D1: "sur une horloge à aiguilles, faire faire un tour à la grande aiguille : 1 h = 60 min, pas 100 ; puis 1 h 10 min = 70 min",
    D2: "sur le cadran, partager l'heure en deux puis en quatre : une demi-heure = 30 min, un quart d'heure = 15 min, trois quarts d'heure = 45 min",
    D7: "dessiner ensemble l'axe du temps et faire les bonds par l'heure pile : de 8 h 30 à 9 h, puis à 10 h, puis à 10 h 50",
    Q1: "sur un problème court, lui faire écrire les deux mesures dans la même unité avant de calculer : 2 m − 50 cm = 200 cm − 50 cm",
    R3: "mesurer ensemble ses repères de longueur : son empan (15 cm), une feuille A4 (21 cm sur 29,7 cm), un très grand pas (1 m), le tour de piste (400 m)",
    R4: "lui faire soupeser ses repères de masse : une feuille A4 (5 g), une pièce de 1 € (7,5 g), une bouteille de 1 L d'eau (1 kg), une ramette (2,5 kg)",
    R5: "avec de l'eau, lui faire verser et comparer : une cuillère à café (5 mL), un verre (20 cL), une bouteille (1,5 L), un arrosoir (10 L)",
    R6: "lui lire des phrases fausses (« un lit de 2 cm », « un verre de 20 L ») et lui faire dire quel repère montre l'erreur d'unité",
    P2: "écrire ensemble le sens de chaque préfixe au-dessus du tableau des unités : kilo = 1 000, hecto = 100, déca = 10, déci = un dixième, centi = un centième, milli = un millième",
    P3: "sur la règle, montrer que 1 dm = 10 cm, donc 1 cm est un dixième de dm : 1 cm = 0,1 dm ; lui faire dire la relation dans les deux sens",
    P4: "refaire ensemble le tableau des unités, du mm au km, en disant « 10 fois » d'une case à l'autre, puis lire 1 t = 1 000 kg et 1 L = 1 000 mL",
    C3: "placer 3,5 m dans le tableau des unités (le 3 sous le m) et lire en cm : 350 cm ; la virgule repère le chiffre des unités",
    C4: "lui faire placer le chiffre des unités sous l'unité de la mesure, puis glisser jusqu'à l'unité demandée : 41 dg = 4,1 g, 75 L = 7 500 cL",
    C5: "écrire ensemble une mesure de trois façons (2,15 m = 2 m 15 cm = 215 cm), puis le piège du zéro : 2 m 5 cm = 2,05 m, pas 2,5 m",
    C6: "partager l'unité en vrai : 1 L versé dans 4 verres de 25 cL, donc 1⁄4 L = 25 cL, puis 3⁄4 L = 75 cL",
    C7: "lui faire écrire toutes les mesures dans la même unité avant de ranger, puis comparer les nombres : 3 m = 300 cm, donc 250 cm < 3 m",
    C8: "lui faire convertir d'abord pour n'avoir qu'une unité (1 L − 25 cL = 100 cL − 25 cL), puis calculer",
    A5: "sur du papier quadrillé, compter les carreaux ensemble, recoller les demi-carreaux, et comparer deux figures de formes différentes et de même aire",
    Q2: "faire le schéma en barres ensemble (le tout, les parties), puis tout écrire dans la même unité avant d'ajouter ou d'enlever",
    Q2b: "dessiner le rectangle coté, faire le tour avec le doigt, puis tout en cm : 2 × 300 cm + 2 × 45 cm = 690 cm ; en deux étapes, chercher d'abord la mesure qui manque",
    Q10: "dessiner l'axe du temps ensemble et faire les bonds par l'heure pile ; avec deux étapes, chercher d'abord l'heure du milieu",
    R7: "estimer ensemble une longueur de la cour en reportant un repère (un grand pas de 1 m, une voiture de 4 m), puis arrondir avant de calculer",
    R8: "lui faire voir ses repères d'aire : l'ongle du pouce (1 cm²), la paume de la main (1 dm²), une feuille A4 (6 dm²), une affiche A0 (1 m²)",
    R9: "sur une même figure, lui faire montrer le tour (le périmètre, une longueur), puis la surface (l'aire, en carreaux)",
    C9: "placer 18 mm dans le tableau des unités et lire 0,018 m ; lui faire écrire les zéros qui gardent les places",
    C9b: "écrire ensemble 2,007 kg de trois façons (2 kg 7 g = 2 007 g), et lui faire dire pourquoi 2,7 kg est faux",
    A1: "découper un carré de 1 dm de côté sur du papier millimétré : 10 rangées de 10 carreaux de 1 cm², donc 1 dm² = 100 cm²",
    A2: "partir du carré de 1 dm² = 100 cm², puis 3,7 dm² = 3,7 × 100 cm² = 370 cm² ; lui faire dire « fois 100, pas fois 10 »",
    D3: "avec un chronomètre, compter 60 secondes pour une minute (pas 100), puis 4 min 15 s = 4 × 60 s + 15 s = 255 s",
    D3b: "dessiner l'axe du temps avec les secondes : un bond jusqu'à la minute pile, puis jusqu'à l'heure pile",
    Q3: "faire le schéma en barres ensemble : plusieurs fois la même mesure, on multiplie ; partager ou chercher combien de fois, on divise ; tout dans la même unité",
    Q4: "avec une barre partagée en 5 parts égales, prendre 2⁄5 de 60 kg : 60 kg ÷ 5 = 12 kg, puis 2 × 12 kg = 24 kg",
    A3: "regrouper ensemble : 100 cm² font 1 dm², donc 2 450 cm² = 24,5 dm² ; lui faire dire « divisé par 100 »",
    V1: "construire un pavé avec des cubes de 1 cm³ et compter couche par couche, cubes cachés compris : 2 couches de 3 rangées de 4 cubes, 24 cm³",
    D4: "avec un calendrier, faire des paquets : 25 jours = 3 semaines et 4 jours ; puis 1 siècle = 100 ans, 1 millénaire = 1 000 ans",
    D5: "sur une horloge partagée en quarts : 0,25 h = 15 min, 0,5 h = 30 min, 0,75 h = 45 min ; et 1 h 30 min = 1,5 h, pas 1,3 h",
    Q5: "lui faire écrire les mesures dans la même unité, puis distinguer le tour (le périmètre) et longueur × largeur (l'aire), avec un ordre de grandeur",
    Q6: "pour chaque trajet, calculer la durée sur l'axe du temps en passant par l'heure pile, puis comparer les durées",
    Q11b: "sur une carte où « 1 cm représente 5 km », mesurer à la règle puis multiplier, et finir dans l'unité demandée",
    A4: "refaire ensemble le tableau des aires, deux cases par unité, et y placer une mesure ; d'une unité à sa voisine : fois 100",
    R10: "lui faire voir ses repères de volume : le petit cube de 1 cm³ (1 mL), la brique de lait (1 L = 1 dm³), la cuve de 1 m³ (1 000 L)",
    V2: "avec le cube de 1 dm³ démonté ou dessiné : 10 plaques de 10 barres de 10 cubes de 1 cm³, donc 1 dm³ = 1 000 cm³",
    V3: "verser 1 L d'eau dans un cube de 1 dm (ou le montrer) : 1 L = 1 dm³, 1 mL = 1 cm³, et 1 m³ = 1 000 L",
    V4: "lui faire passer par le pont 1 L = 1 dm³, puis fois 1 000 : 2,5 L = 2,5 dm³ = 2 500 cm³ ; le tableau des volumes a trois cases par unité",
    Q7: "lui faire mettre les longueurs dans la même unité, découper la figure en morceaux simples, puis donner l'aire dans l'unité demandée (20 000 m² = 2 ha)",
    Q8: "pavé : longueur × largeur × hauteur, dans la même unité ; en dm, le résultat est en dm³, donc en litres",
    Q11: "avec l'échelle 1/200 : 1 cm sur le plan, c'est 200 cm = 2 m en vrai ; aller dans les deux sens (fois pour le vrai, divisé pour le plan)",
    D6: "montrer que 0,1 h = 6 min, puis fois 60 pour passer en minutes : 0,35 h = 21 min ; et 3,2 h = 3 h 12 min, pas 3 h 20 min",
    G1: "faire la chaîne ensemble : 72 km/h, c'est 72 000 m en 1 h, 1 200 m en 1 min, 20 m en 1 s ; puis la règle « divisé par 3,6 »",
    P5: "écrire ensemble l'échelle des préfixes, de nano à giga, de 1 000 en 1 000, avec un exemple connu : 1 Go = 1 000 Mo",
    P6: "associer chaque préfixe à sa puissance de 10 (kilo = 10³, milli = 10⁻³, micro = 10⁻⁶, nano = 10⁻⁹), puis écrire 3 µL = 3 × 10⁻⁶ L",
    P6b: "lui faire écrire 45 000 g avec un seul chiffre avant la virgule, en comptant les rangs : 4,5 × 10⁴ g",
    Q9: "ranger les deux grandeurs dans un tableau, dans les mêmes unités (1 h = 60 min), puis multiplier ou diviser d'une colonne à l'autre",
    Q9b: "faire le tableau à deux lignes dans les mêmes unités : 1 m³ de béton pèse 2,4 t, donc 0,5 m³ pèse 1,2 t = 1 200 kg",
    Q9c: "sur un énoncé de brevet, lui faire souligner la conversion cachée (des m en km, des min en h) avant tout calcul",
    Q9d: "lui faire mettre les longueurs dans la même unité avant de calculer le volume, puis passer aux litres : 1 dm³ = 1 L, 1 m³ = 1 000 L",
    Q9e: "faire le tableau de proportionnalité dans les mêmes unités : 6 L pour 100 km, donc 24 L pour 400 km ; puis pareil avec des kg par m³"
  });
  // La fin de « À faire », selon ce qui bloque.
  function finAFaireConv(x) {
    if (x.gagneeLe) return "puis lui faire regagner l’étoile à « Je tente ».";
    if (x.arrets >= BLOQUE_CONV.arrets) return "puis refaire « J’apprends » ensemble.";
    return "puis lui faire refaire « J’apprends » avant un nouveau « Je tente ».";
  }
  function texteAFaireConv(code, x) {
    const debut = A_FAIRE_CONV[code];
    if (!debut) return "";
    return insecablesConv(`${debut.charAt(0).toUpperCase()}${debut.slice(1)}, ${finAFaireConv(x)}`.replace(/'/g, "’"));
  }
  // Les espaces qui ne se coupent pas : « 1 000 g », « 1 kg », « 3 fois »,
  // « « Je tente » » (au téléphone, une ligne ne commence jamais par « kg »
  // ou par « »).
  function insecablesConv(texte) {
    return String(texte)
      .replace(/(\d) (?=\d{3}\b)/g, "$1\u00a0")
      .replace(/(\d) (?=[A-Za-zµ€%°²³])/g, "$1\u00a0")
      .replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»")
      .replace(/ ([:;?!])/g, "\u00a0$1")
      .replace(/ ([×÷=<>−+]) /g, "\u00a0$1 ");
  }

  // « 12 min », « 1 h 10 », « 2 h » : une durée en minutes, en clair.
  function dureeConv(minutes) {
    const m = Math.max(0, Math.round(minutes));
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h} h ${String(r).padStart(2, "0")}` : `${h} h`;
  }
  // « 3 étoiles », « 1 étoile », « 0 étoile ».
  const etoilesMot = n => `${n} étoile${n > 1 ? "s" : ""}`;
  const SECONDES_JOUR_CONV = 24 * 3600;

  // Ses séances regroupées par jour, du plus récent au plus ancien :
  // [{jour, seances, minutes, posees, justes, tentes, reussis, lecons,
  // gagnees, perdues}].
  function joursConv(lu) {
    const parJour = new Map();
    (lu.seances || []).forEach(s => {
      const j = parJour.get(s.jour) || {jour: s.jour, seances: 0, secondes: 0, posees: 0, justes: 0, tentes: 0, reussis: 0, lecons: 0, gagnees: 0, perdues: 0};
      j.seances += 1;
      ["secondes", "posees", "justes", "tentes", "reussis", "lecons", "gagnees", "perdues"].forEach(k => { j[k] += Number(s[k]) || 0; });
      parJour.set(s.jour, j);
    });
    // (Relecture Codex du lot B : 150 séances le même jour pouvaient dire
    // « 300 h ». Une journée compte au plus 24 h.)
    return [...parJour.values()].map(j => Object.assign(j, {secondes: Math.min(j.secondes, SECONDES_JOUR_CONV), minutes: Math.round(Math.min(j.secondes, SECONDES_JOUR_CONV) / 60)}))
      .sort((a, b) => (a.jour < b.jour ? 1 : a.jour > b.jour ? -1 : 0));
  }

  // Son travail d'un jour, en mots courts.
  function ceQuIlAFaitConv(j) {
    const morceaux = [];
    if (j.posees) morceaux.push(`conversions du jour ${j.justes}/${j.posees}`);
    if (j.tentes) morceaux.push(j.reussis === j.tentes ? `« Je tente » réussi${j.tentes > 1 ? ` ${j.tentes} fois` : ""}`
      : j.reussis ? `« Je tente » réussi ${j.reussis} fois sur ${j.tentes}` : `« Je tente » raté${j.tentes > 1 ? ` ${j.tentes} fois` : ""}`);
    if (j.lecons) morceaux.push(`${j.lecons} leçon${j.lecons > 1 ? "s" : ""} finie${j.lecons > 1 ? "s" : ""}`);
    if (j.gagnees) morceaux.push(`+${etoilesMot(j.gagnees)}`);
    if (j.perdues) morceaux.push(`${j.perdues} partie${j.perdues > 1 ? "s" : ""}`);
    return insecablesConv(morceaux.join(" · ")) || "—";
  }

  // Le tableau des séances, jour par jour (les jours donnés, du plus récent
  // au plus ancien).
  function tableJoursConv(jours) {
    const table = el("table", "dc-seances cv-jours");
    const thead = document.createElement("thead");
    const tete = document.createElement("tr");
    ["Jour", "Temps", "Son travail"].forEach(t => tete.append(el("th", "", t)));
    thead.append(tete);
    const tbody = document.createElement("tbody");
    jours.forEach(j => {
      const tr = document.createElement("tr");
      const fait = el("td", "", ceQuIlAFaitConv(j));
      if (j.posees >= 4 && j.justes * 2 < j.posees) fait.classList.add("faible");
      tr.append(el("td", "", jourCourtCalcul(j.jour)), el("td", "", j.minutes ? dureeConv(j.minutes) : "—"), fait);
      tbody.append(tr);
    });
    table.append(thead, tbody);
    return table;
  }

  // Une étoile de « Ses étoiles » : sa case (couleur de la grille), son nom,
  // son état en mots courts.
  function ligneEtoileFicheConv(etoile, x) {
    const etat = x ? x.etat : "vide";
    const li = el("li", `cv-fe-etoile ${etat}`);
    li.append(el("i", `dc-g-case cv-case ${etat}`, etat === "bloque" ? "!" : ""), el("span", "cv-fe-nom", nomEtoileConv(etoile)));
    let mot = MOTS_CONV[etat] || "";
    if (etat === "tenu") mot = x.retours > 1 ? `revue ${x.retours} fois` : "gagnée et revue";
    else if (etat === "gagnee" && x.gagneeLe) mot = `gagnée ${jourCourtConv(x.gagneeLe)}`;
    else if (etat === "bloque") mot = raisonBloqueConv(x);
    else if (etat === "perdue") mot = "partie, à regagner";
    else if (etat === "essai") mot = x.tentes ? `« Je tente » raté ${foisConv(x.tentes)}` : x.lecon === 2 ? "leçon finie" : "leçon commencée";
    li.append(el("span", "cv-fe-mot", insecablesConv(mot)));
    return li;
  }

  function contenuConversions(eleve) {
    const cellule = document.createElement("div");
    cellule.className = "cv-fiche";
    const lu = eleve.lu || {};
    if (!lu.lisible || !lu.commence) { cellule.append(paragrapheVide(lu.lisible ? "Rien reçu pour l’instant." : "Le moteur de Défi conversions n’a pas pu être chargé.")); return cellule; }
    const plan = CONV && CONV_CARTE ? planConv() : [];
    const blocages = plan.length ? blocagesConv(lu) : [];
    const parties = plan.length ? etoilesConv().filter(etoile => { const x = lu.parEtoile && lu.parEtoile.get(etoile.cle); return x && x.etat === "perdue"; }) : [];
    const jours = joursConv(lu);
    const auj = aujourdhuiSuivi();

    // 1. Les chiffres.
    const ceinture = ceintureConversions(lu);
    const dernierJour = jours[0] || null;
    cellule.append(ficheChiffres([
      ["Ceinture", ceinture ? `${ceinture.nom} · ${ceinture.tenues} sur ${ceinture.total}` : "—"],
      ["Cette semaine", `+${etoilesMot(lu.semaine || 0)} · ${lu.joursSemaine || 0} jour${lu.joursSemaine > 1 ? "s" : ""}`],
      ["Bloque sur", blocages.length ? etoilesMot(blocages.length) : "rien", parties.length ? `${parties.length} à regagner` : ""],
      ["Dernière fois", dernierJour ? `${jourCourtConv(dernierJour.jour)}${dernierJour.minutes ? `, ${dureeConv(dernierJour.minutes)}` : ""}` : (jourCourtConv(lu.dernier) || "—")]
    ]));

    // 2. Où ça bloque, et quoi faire.
    if (blocages.length || parties.length) {
      cellule.append(el("h3", "fe-periode", "Où ça bloque"));
      const ul = el("ul", "dc-alerte cv-fe-alerte");
      const carte = (etoile, x, revoir) => {
        const li = el("li", revoir ? "dc-revoir" : "");
        // (Le « Projeter » du lot A : l'étoile ouverte en mode professeur,
        // dans un nouvel onglet, pour la reprendre au tableau.)
        li.append(el("b", "", nomEtoileConv(etoile)), document.createTextNode(" "), lienProjeterConv(etoile));
        li.append(el("span", "dc-detail", insecablesConv(`Ceinture ${etoile.ceinture}${etoile.exemple ? ` · ${etoile.exemple}` : ""}`)));
        li.append(el("span", "cv-fe-pourquoi", insecablesConv(revoir
          ? `Gagnée${x.gagneeLe ? ` ${jourCourtConv(x.gagneeLe)}` : ""}, puis partie au retour${x.geste ? ` ${jourCourtConv(x.geste)}` : ""}. Elle se regagne à « Je tente ».`
          : `${raisonBloqueConv(x).replace(/^./, c => c.toUpperCase())}${x.geste ? `, la dernière fois ${jourCourtConv(x.geste)}` : ""}.`)));
        // (Lot F : sa dernière réponse fausse dans cette étoile.)
        const derniere = (lu.rates || []).find(r => r.etoile === etoile.cle);
        if (derniere) {
          const p = el("span", "cv-fe-derniere");
          p.append(el("b", "", "Dernière erreur : "), contenuRateConv(derniere));
          li.append(p);
        }
        const aFaire = revoir ? "" : texteAFaireConv(etoile.cle, x);
        if (aFaire) {
          const p = el("span", "cv-fe-afaire");
          p.append(el("b", "", "À faire : "), document.createTextNode(aFaire));
          li.append(p);
        }
        ul.append(li);
      };
      blocages.forEach(({etoile, x}) => carte(etoile, x, false));
      parties.forEach(etoile => carte(etoile, lu.parEtoile.get(etoile.cle), true));
      cellule.append(ul);
    }

    // 2 bis. Ses erreurs (lot F) : ce qui revient, puis les dernières.
    if ((lu.rates || []).length) cellule.append(blocErreursConv(lu));

    // 3. Comment il travaille (sur toutes ses séances gardées).
    if (jours.length) {
      const seances = lu.seances || [];
      // (Les journées bornées à 24 h, comme le tableau des jours.)
      const minutes = jours.reduce((t, j) => t + j.secondes, 0) / 60;
      const parSeance = seances.length ? minutes / seances.length : 0;
      const debut14 = jourPlus(auj, -(JOURS_FICHE_CONV - 1));
      const recents = jours.filter(j => j.jour >= debut14);
      const tentes = seances.reduce((t, s) => t + s.tentes, 0);
      const reussis = seances.reduce((t, s) => t + s.reussis, 0);
      const posees = seances.reduce((t, s) => t + s.posees, 0);
      const justes = seances.reduce((t, s) => t + s.justes, 0);
      const premier = jours[jours.length - 1].jour;
      const h3 = el("h3", "fe-periode", "Sa façon de travailler ");
      h3.append(el("small", "", `· depuis le ${jourCourtCalcul(premier)}`));
      cellule.append(h3);
      cellule.append(ficheChiffres([
        ["Par séance", parSeance >= 1 ? `≈ ${dureeConv(parSeance)}` : "moins d’1 min", `${pluriel(seances.length, "séance")} · ${dureeConv(minutes)} en tout`],
        ["Jours de travail", `${recents.length} sur ${JOURS_FICHE_CONV} jours`, `${pluriel(jours.length, "jour")} depuis le début`],
        ["« Je tente »", tentes ? `${reussis} réussi${reussis > 1 ? "s" : ""} sur ${tentes}` : "pas encore", ""],
        ["Conversions du jour", posees ? `${Math.round(100 * justes / posees)} % justes` : "pas encore", posees ? `${justes} sur ${posees} questions` : (lu.dues ? `${etoilesMot(lu.dues)} à revoir aujourd’hui` : "")]
      ]));
    }

    // 4. Ses étoiles, ceinture par ceinture.
    if (plan.length) {
      const h3 = el("h3", "fe-periode", "Ses étoiles");
      cellule.append(h3);
      const pasCommencees = [];
      plan.forEach(palier => {
        const cases = palier.lignes.flatMap(l => l.cases);
        const etats = cases.map(etoile => lu.parEtoile && lu.parEtoile.get(etoile.cle));
        const touchee = etats.some(x => x && x.etat !== "vide");
        const cein = (lu.ceintures || []).find(c => c.n === palier.n);
        if (!touchee && !(lu.courant === palier.n)) { pasCommencees.push(palier.nom); return; }
        const tete = el("h4", "dc-palier cv-fe-ceinture", "");
        tete.append(dessinCeintureConv(palier.couleur, {rempli: cein && cein.total ? cein.tenues / cein.total : 0, taille: 28}),
          document.createTextNode(` Ceinture ${palier.nom}`));
        tete.append(el("small", "", ` · ${cein ? `${cein.tenues} sur ${cein.total}` : ""}${cein && cein.gagnee ? ` · gagnée ${jourCourtConv(cein.jour)}` : ""}`));
        cellule.append(tete);
        const blocs = el("div", "cv-fe-lignes");
        palier.lignes.forEach(ligne => {
          const bloc = el("div", "cv-fe-ligne");
          bloc.append(el("p", "cv-fe-titre", ligne.nom));
          const ul = el("ul", "cv-fe-liste");
          ligne.cases.forEach(etoile => ul.append(ligneEtoileFicheConv(etoile, lu.parEtoile && lu.parEtoile.get(etoile.cle))));
          bloc.append(ul);
          blocs.append(bloc);
        });
        cellule.append(blocs);
      });
      if (pasCommencees.length) {
        const noms = pasCommencees.length > 1 ? `${pasCommencees.slice(0, -1).join(", ")} et ${pasCommencees[pasCommencees.length - 1]}` : pasCommencees[0];
        cellule.append(el("p", "fe-note", `Ceinture${pasCommencees.length > 1 ? "s" : ""} ${noms} : pas commencée${pasCommencees.length > 1 ? "s" : ""}.`));
      }
    }

    // 5. Ses 14 derniers jours, puis toute l'année repliée.
    const h3j = el("h3", "fe-periode", `Ses ${JOURS_FICHE_CONV} derniers jours`);
    cellule.append(h3j);
    const debut = jourPlus(auj, -(JOURS_FICHE_CONV - 1));
    const parJour = new Map(jours.map(j => [j.jour, j]));
    const bande = el("div", "cv-fe-bande");
    const cases = el("ol", "cv-fe-jours");
    cases.setAttribute("aria-label", `Ses ${JOURS_FICHE_CONV} derniers jours`);
    let secondes14 = 0;
    let travailles14 = 0;
    for (let k = 0; k < JOURS_FICHE_CONV; k += 1) {
      const jour = jourPlus(debut, k);
      const j = parJour.get(jour);
      const d = new Date(`${jour}T12:00:00Z`);
      const lettre = "DLMMJVS".charAt(d.getUTCDay());
      const li = el("li", j ? "oui" : "", lettre);
      li.title = `${jourEnClair(jour)} : ${j ? `${j.minutes ? dureeConv(j.minutes) : "moins d’1 min"} · ${ceQuIlAFaitConv(j)}` : "rien"}`;
      // (Relecture Codex du lot B : les secondes d'abord, un seul arrondi.)
      if (j) { travailles14 += 1; secondes14 += j.secondes; }
      cases.append(li);
    }
    bande.append(cases, el("span", "cv-fe-total", travailles14
      ? `${pluriel(travailles14, "jour")} de travail · ${dureeConv(secondes14 / 60)} en tout` : "aucun jour de travail"));
    cellule.append(bande);
    const recents = jours.filter(j => j.jour >= debut);
    const anciens = jours.filter(j => j.jour < debut);
    if (recents.length) cellule.append(tableJoursConv(recents));
    if (anciens.length) {
      const plus = el("details", "cv-fe-avant");
      const resume = el("summary", "");
      resume.append(el("b", "", "Avant"), el("span", "", ` · ${pluriel(anciens.length, "jour")} de travail depuis le ${jourCourtCalcul(anciens[anciens.length - 1].jour)}`));
      plus.append(resume, tableJoursConv(anciens));
      cellule.append(plus);
    }
    if (lu.coupure) cellule.append(el("p", "fe-note", `Les séances d’avant le ${jourCourtChiffres(lu.coupure)} ne sont plus gardées (150 au plus).`));
    return cellule;
  }

  // ----- Défi conversions, lot F « ses erreurs » (12/12/2026)
  //
  // Les réponses fausses de l'élève (les 100 dernières), telles que le
  // moteur les récrit (CONV.rates : {etoile, jour, activite, texte, donnee,
  // attendue, jnsp, nonEcrite, grandeur, decalage}) et leur résumé
  // (CONV.ceQuIlRate). Une question trop longue pour l'alphabet du moteur
  // (un problème) n'a pas de texte : l'étoile la dit. Mots sans genre.
  const ACTIVITES_CONV = {1: "« Je tente »", 2: "J’apprends", 3: "« Je m’entraîne »", 4: "Conversions du jour"};
  const GRANDEURS_CONV = {longueur: ["les longueurs", "longueur"], masse: ["les masses", "masse"], contenance: ["les contenances", "contenance"],
    aire: ["les aires", "aire"], volume: ["les volumes", "volume"], "durée": ["les durées", "durée"], argent: ["l’argent", "argent"], vitesse: ["les vitesses", "vitesse"]};
  const RATES_CONV_VISIBLES = 12;
  // « 2000 » → « 2 000 » (espace fine), sans toucher aux décimales.
  // (Correctif après Codex : « 10^9 » → « 10⁹ » ; le moteur garde les
  // puissances à plat, son alphabet n'a pas les chiffres en exposant.)
  const EXPOSANTS_CONV = {"0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "−": "⁻"};
  function grouperConv(texte) {
    return String(texte || "").replace(/(^|[^\d,^−])(\d{4,})/g, (m, avant, n) => avant + n.replace(/\B(?=(\d{3})+$)/g, " "))
      .replace(/10\^(−?\d+)/g, (m, e) => "10" + [...e].map(c => EXPOSANTS_CONV[c]).join(""));
  }
  // « 4,7 L = … cL · a répondu 47 cL · bonne réponse 470 cL ».
  function contenuRateConv(r) {
    const f = document.createDocumentFragment();
    const groupe = (...enfants) => { const m = el("span", "dc-rate-groupe"); m.append(...enfants); return m; };
    f.append(el("span", "dc-rate-calcul", r.texte ? grouperConv(r.texte) : r.nonEcrite ? "une question à relier, ranger ou cocher" : "une question de l’étoile"), el("span", "dc-rate-mot", " · "));
    if (r.jnsp) f.append(el("span", "dc-rate-faux dc-rate-groupe", "« Je ne sais pas »"));
    else if (r.donnee) f.append(groupe(el("span", "dc-rate-mot", "a répondu "), el("span", "dc-rate-faux", grouperConv(r.donnee))));
    else f.append(el("span", "dc-rate-faux dc-rate-groupe", "réponse fausse"));
    if (r.attendue) f.append(el("span", "dc-rate-mot", " · "), groupe(el("span", "dc-rate-mot", "bonne réponse "), el("span", "dc-rate-bon", grouperConv(r.attendue))));
    return f;
  }
  function ligneRateConv(r, parCode) {
    const li = el("li", "");
    li.append(contenuRateConv(r));
    const etoile = parCode.get(r.etoile);
    const sous = [etoile ? nomEtoileConv(etoile) : r.etoile, ACTIVITES_CONV[r.activite] || ""];
    if (r.decalage) sous.push("décalage de virgule");
    li.append(el("small", "", insecablesConv(sous.filter(Boolean).join(" · "))));
    return li;
  }
  function listeRatesConv(rates, parCode) {
    const f = document.createDocumentFragment();
    let jour = null;
    let ul = null;
    rates.forEach(r => {
      if (r.jour !== jour) {
        jour = r.jour;
        f.append(el("p", "dc-rates-jour", jourCourtConv(r.jour)));
        ul = el("ul", "dc-rates");
        f.append(ul);
      }
      ul.append(ligneRateConv(r, parCode));
    });
    return f;
  }
  function blocErreursConv(lu) {
    const bloc = el("div", "cv-fe-erreurs");
    const rates = lu.rates || [];
    const resume = lu.ceQuIlRate || {total: rates.length, depuis: null, parGrandeur: [], parEtoile: [], jnsp: 0, ecrites: 0, decalages: 0};
    const parCode = new Map(etoilesConv().map(e => [e.cle, e]));
    const h3 = el("h3", "fe-periode", "Ses erreurs ");
    h3.append(el("small", "", `· ${pluriel(rates.length, "réponse fausse", "réponses fausses")}${resume.depuis ? ` depuis le ${jourCourtCalcul(resume.depuis)}` : ""}`));
    bloc.append(h3);
    // Ce qui revient : seulement ce qui se répète (deux fois ou plus).
    const constats = [];
    const grandeurs = (resume.parGrandeur || []).filter(g => GRANDEURS_CONV[g.cle]);
    const avecGrandeur = grandeurs.reduce((t, g) => t + g.n, 0);
    if (grandeurs.length && grandeurs[0].n >= 2) {
      const tete = grandeurs[0];
      const suite = grandeurs.slice(1, 3).filter(g => g.n >= 2).map(g => `${GRANDEURS_CONV[g.cle][0]} (${g.n})`);
      constats.push(["Surtout", `${GRANDEURS_CONV[tete.cle][0]} : ${tete.n} sur ${avecGrandeur}${suite.length ? `, puis ${suite.join(", ")}` : ""}.`]);
    }
    if (resume.decalages >= 2) {
      constats.push(["Décalage de virgule", `${resume.decalages} réponse${resume.decalages > 1 ? "s" : ""} sur ${resume.ecrites} valent la bonne × ou ÷ 10, 100, 1 000… : le nombre est bon, pas la place de la virgule.`]);
    }
    if (resume.jnsp >= 2) constats.push(["« Je ne sais pas »", `${resume.jnsp} fois.`]);
    const etoiles = (resume.parEtoile || []).filter(x => x.n >= 2).slice(0, 3);
    if (etoiles.length) {
      constats.push(["Étoiles", etoiles.map(x => `${parCode.get(x.cle) ? nomEtoileConv(parCode.get(x.cle)) : x.cle} (${x.n})`).join(" · ")]);
    }
    if (constats.length) {
      const ul = el("ul", "cv-fe-constats");
      constats.forEach(([titre, texte]) => {
        const li = el("li", "");
        li.append(el("b", "", `${titre} : `), document.createTextNode(insecablesConv(texte)));
        ul.append(li);
      });
      bloc.append(ul);
    }
    bloc.append(listeRatesConv(rates.slice(0, RATES_CONV_VISIBLES), parCode));
    if (rates.length > RATES_CONV_VISIBLES) {
      const plus = el("details", "cv-fe-avant");
      const sommaire = el("summary", "");
      const reste = rates.length - RATES_CONV_VISIBLES;
      sommaire.append(el("b", "", "Les plus anciennes"), el("span", "", ` · ${pluriel(reste, "réponse fausse", "réponses fausses")}`));
      plus.append(sommaire, listeRatesConv(rates.slice(RATES_CONV_VISIBLES), parCode));
      bloc.append(plus);
    }
    return bloc;
  }

  // « 23 oct. » — l'année en plus quand ce n'est pas celle d'aujourd'hui :
  // comme « Mon historique » de l'élève. Le jour est une date du parcours
  // (jamais une heure), lue à l'heure de La Réunion.
  function jourAnzan(jour, aujourdhui = new Date()) {
    const date = new Date(String(jour) + "T12:00:00Z");
    if (!jour || isNaN(date)) return "";
    const fuseau = {timeZone: "Indian/Reunion"};
    const annee = d => d.toLocaleDateString("fr-FR", Object.assign({year: "numeric"}, fuseau));
    const options = Object.assign({day: "numeric", month: "short"}, fuseau);
    if (annee(date) !== annee(aujourdhui)) options.year = "numeric";
    return date.toLocaleDateString("fr-FR", options);
  }

  // « + et − · 3 chiffres · 8 nombres · 20 s » (Colonne), « 2 à 3 chiffres ·
  // 10 nombres · 0,8 s par nombre · 8 s en tout » (Flash) : les réglages d'une séance,
  // les mots de MATHSGO_FLASH_ANZAN_CORE.resume(mode, reglages, {avecMode:
  // false}) — le noyau n'est pas servi par le suivi, la petite fonction est
  // recopiée ici ; un test la compare au noyau sur tous les réglages.
  function reglagesAnzan(mode, r) {
    const morceaux = [];
    if (r.operations === "plusmoins") morceaux.push("+ et −");
    // Les espaces insécables du noyau (\u00a0) : « 10 nombres » ne se coupe pas.
    morceaux.push(r.chiffresMin === r.chiffresMax
      ? `${r.chiffresMin}\u00a0chiffre${r.chiffresMin > 1 ? "s" : ""}`
      : `${r.chiffresMin} à ${r.chiffresMax}\u00a0chiffres`);
    morceaux.push(`${r.nombres}\u00a0nombres`);
    // Flash : le temps par nombre et le temps du calcul en entier (lot
    // « entraînement 5 ou 10 », 07/11/2026) — « 0,8 s par nombre · 8 s en tout ».
    const sec = v => `${String(Math.round(v * 10) / 10).replace(".", ",")}\u00a0s`;
    if (mode === "flash") morceaux.push(`${sec(r.temps / 10)}\u00a0par\u00a0nombre`, `${sec(r.nombres * (r.temps / 10))}\u00a0en\u00a0tout`);
    else if (r.limite) morceaux.push(`${r.limite}\u00a0s`);
    return morceaux.join("\u00a0· "); // le point collé au morceau d'avant, comme le noyau
  }

  // Ce que disent la fenêtre et sa feuille, lu une fois : le titre, le
  // compte (« 106 calculs · 10 jours d'entraînement », la phrase de la tuile
  // de l'élève, rendue par le moteur), les `combien` dernières séances (10 au
  // départ), combien il y en a en tout quand il y en a plus, et combien il en
  // reste à montrer.
  // Lot S4c « les onglets d'appli » : le mode d'une séance — « flash »,
  // « colonne », ou « grade » (un passage de grade ou un entraînement au
  // grade, Flash ou Colonne).
  const FILTRES_ANZAN = [["flash", "⚡ Flash"], ["colonne", "📝 Colonne"], ["grade", "🥋 Grades"]];
  function modeAnzan(s) {
    if (s.mode === "grade" || s.mode === "entrainement") return "grade";
    return s.mode === "colonne" ? "colonne" : "flash";
  }

  // Par mode, pour l'onglet de la classe : les calculs faits en Flash et en
  // Colonne, passages et entraînements aux grades compris (le grade dit son
  // mode), sur les séances gardées.
  function calculsParModeAnzan(lu) {
    const compte = {flash: 0, colonne: 0};
    (lu.historique || []).forEach(s => {
      const colonne = s.mode === "colonne" || ((s.mode === "grade" || s.mode === "entrainement") && ANZAN && ANZAN.estGradeColonne && ANZAN.estGradeColonne(s.grade));
      compte[colonne ? "colonne" : "flash"] += s.faits > 0 ? s.faits : 0;
    });
    return compte;
  }

  function parcoursAnzanDe(eleve, aujourdhui, combien = 10, filtre = null) {
    const lu = (eleve && eleve.lu) || {};
    const prenom = prenomCourt(eleve);
    const gardees = lu.historique || lu.dernieres || [];
    const toutes = filtre ? gardees.filter(s => modeAnzan(s) === filtre) : gardees;
    const seances = toutes.slice(0, combien).map(s => {
      // Un grade (lot « grades », 07/11/2026) : les mots du moteur,
      // « 🥋 12e kyu · Étape 2 sur 3 · réussie » ou « 🎯 12e kyu · Entraînement · étape 2 sur 3 ».
      const grade = ANZAN && ANZAN.libelleGrade ? ANZAN.libelleGrade(s) : null;
      return {
        jour: jourAnzan(s.jour, aujourdhui),
        mode: grade ? grade.mode : (s.mode === "flash" ? "⚡ Flash" : "📝 Colonne"),
        reglages: grade ? grade.details : reglagesAnzan(s.mode, s.reglages || {}),
        score: `${s.score}/${s.faits}`,
        arretee: Boolean(s.arretee)
      };
    });
    return {
      titre: `Le parcours ${deNom(prenom)}`,
      compte: lu.texte || `${prenom[0].toUpperCase()}${prenom.slice(1)} n’a pas encore fait de séance.`,
      grade: lu.texteGrade || "",
      seances,
      note: filtre
        ? (toutes.length > seances.length ? `Les ${seances.length} dernières, sur ${toutes.length}.` : "")
        : (lu.seances > seances.length ? `Les ${seances.length} dernières séances, sur ${lu.seances}.` : ""),
      reste: Math.max(0, toutes.length - seances.length),
      // Combien de séances gardées dans chaque mode (le filtre ne montre que
      // les modes où il y en a).
      parMode: FILTRES_ANZAN.map(([cle]) => [cle, gardees.filter(s => modeAnzan(s) === cle).length])
    };
  }

  // Serveur pro, lot 5c : les séances vivent dans la fenêtre de l'élève (le
  // bloc « fe-anzan ») ; ouvrir le parcours d'un élève, c'est repartir à ses
  // dix dernières séances. La fenêtre elle-même s'ouvre par sa ligne.
  function ouvrirParcoursAnzan(eleve) {
    if (!classe || !eleve || !ANZAN) return;
    parcoursAnzanEleve = eleve;
    parcoursAnzanAffiches = 10;
    parcoursAnzanFiltre = null;
    dessinerParcoursAnzan();
  }

  // « Voir les séances précédentes » : 10 de plus, la fenêtre redessinée.
  function plusDeSeancesAnzan() {
    if (!parcoursAnzanEleve) return;
    parcoursAnzanAffiches += 10;
    dessinerParcoursAnzan();
  }

  function dessinerParcoursAnzan() {
    const eleve = parcoursAnzanEleve;
    if (!eleve) return;
    const vu = parcoursAnzanDe(eleve, undefined, parcoursAnzanAffiches, parcoursAnzanFiltre);
    $("pa-compte").textContent = vu.compte;
    // Lot S4c : Toutes · ⚡ Flash · 📝 Colonne · 🥋 Grades — seulement quand
    // il y a au moins deux modes ; le choix garde la place (rien ne bouge
    // au-dessus de la liste).
    const filtres = $("pa-filtres");
    filtres.textContent = "";
    const modes = vu.parMode.filter(([, n]) => n > 0);
    filtres.hidden = modes.length < 2;
    if (modes.length >= 2) {
      [[null, "Toutes"], ...FILTRES_ANZAN.filter(([cle]) => modes.some(([m]) => m === cle))].forEach(([cle, mot]) => {
        const n = cle ? modes.find(([m]) => m === cle)[1] : null;
        const bouton = el("button", "", n === null ? mot : `${mot} (${n})`);
        bouton.type = "button";
        bouton.setAttribute("aria-pressed", String(cle === parcoursAnzanFiltre));
        bouton.addEventListener("click", () => { parcoursAnzanFiltre = cle; parcoursAnzanAffiches = 10; dessinerParcoursAnzan(); });
        filtres.append(bouton);
      });
    }
    $("pa-grade").textContent = vu.grade;
    $("pa-grade").hidden = !vu.grade;
    const liste = $("pa-liste");
    liste.textContent = "";
    liste.hidden = !vu.seances.length;
    vu.seances.forEach(s => {
      const item = document.createElement("li");
      const jour = document.createElement("span");
      jour.className = "pa-jour";
      jour.textContent = s.jour;
      const milieu = document.createElement("span");
      const mode = document.createElement("span");
      mode.className = "pa-mode";
      mode.textContent = s.mode;
      const reglages = document.createElement("span");
      reglages.className = "pa-reglages";
      reglages.textContent = s.reglages;
      milieu.append(mode, reglages);
      const score = document.createElement("span");
      score.className = "pa-score";
      score.textContent = s.score;
      if (s.arretee) {
        const arretee = document.createElement("small");
        arretee.textContent = "arrêtée";
        score.append(arretee);
      }
      item.append(jour, milieu, score);
      liste.append(item);
    });
    $("pa-note").textContent = vu.note;
    $("pa-plus").hidden = !vu.reste;
    $("pa-imprimer").hidden = !vu.seances.length;
    // Lot « textes justes » (24/10/2026) : le bouton dit ce qu'il imprime —
    // les séances affichées, 10 puis plus après « Voir les séances précédentes ».
    // Court : « Imprimer les 10 séances affichées » passait sur deux lignes en 390.
    $("pa-imprimer").textContent = vu.seances.length === 1
      ? "Imprimer cette séance"
      : `Imprimer ces ${vu.seances.length} séances`;
  }

  // Fermée (bouton ou Échap), ou passée à une autre appli, la fenêtre
  // oublie l'élève.
  function fermerParcoursAnzan() {
    parcoursAnzanEleve = null;
    parcoursAnzanAffiches = 10;
    parcoursAnzanFiltre = null;
    ["pa-compte", "pa-grade", "pa-liste", "pa-note"].forEach(id => { $(id).textContent = ""; });
    $("pa-grade").hidden = true;
    $("pa-plus").hidden = true;
    $("pa-imprimer").hidden = true;
  }

  // « Imprimer » : la feuille, seule (la fenêtre ne sort pas), remplie le
  // temps de l'impression puis vidée. Rien d'autre que ce que montre la
  // fenêtre, aucun code : un collègue « voir seulement » peut l'imprimer.
  function imprimerParcoursAnzan() {
    const eleve = parcoursAnzanEleve;
    if (!eleve) return false;
    quitterImpressions();
    const numero = ++numeroImpression;
    // Les séances que montre la fenêtre (10, ou plus après « Voir les séances
    // précédentes » ; lot S4c : du mode choisi).
    const vu = parcoursAnzanDe(eleve, undefined, parcoursAnzanAffiches, parcoursAnzanFiltre);
    $("fa-titre").textContent = vu.titre;
    $("fa-compte").textContent = vu.compte;
    $("fa-grade").textContent = vu.grade;
    const corps = $("fa-corps");
    corps.textContent = "";
    vu.seances.forEach(s => {
      const ligne = document.createElement("tr");
      [s.jour, s.mode, s.reglages, s.arretee ? `${s.score} · arrêtée` : s.score].forEach((valeur, i) => {
        const cellule = document.createElement("td");
        cellule.textContent = valeur;
        if (i === 3) cellule.className = "fa-score";
        ligne.append(cellule);
      });
      corps.append(ligne);
    });
    $("fa-note").textContent = vu.note;
    document.body.classList.add("imprime-anzan");
    let fait = false;
    const nettoyer = () => {
      if (fait) return;
      fait = true;
      window.removeEventListener("afterprint", nettoyer);
      if (numero !== numeroImpression) return;
      document.body.classList.remove("imprime-anzan");
      ["fa-titre", "fa-compte", "fa-grade", "fa-corps", "fa-note"].forEach(id => { $(id).textContent = ""; });
    };
    window.addEventListener("afterprint", nettoyer);
    setTimeout(nettoyer, 60000);
    window.print();
    return true;
  }

  // ------------------------------------------------------- l'onglet Défi calcul
  //
  // Lot K2 « le professeur » (28/11/2026, planches K2-3, K2-4 et K2-6,
  // choix de Gwenaël du 28/11 — remplace l'onglet du lot 2b, construit avant
  // les étoiles). L'onglet répond à quatre questions, dans cet ordre :
  //  1. Qui a besoin d'aide ? « À aider » (avec les prénoms : à ne pas
  //     projeter) — chaque élève une fois, pour sa raison la plus forte
  //     (raisonsAider) ; « Notre classe, ensemble » dessous.
  //  2. Qu'est-ce qui coince dans la classe ? « À reprendre en classe »
  //     (sans promesse de projection depuis le lot « le prof et le
  //     serveur », 29/11 : les prénoms d'« À aider » sont à côté) — les erreurs les plus
  //     fréquentes, avec un exemple REGÉNÉRÉ et ce que l'appli dit à
  //     l'élève ; les étoiles qui résistent chez 2 élèves ou plus.
  //  3. Où en est chacun ? La grille : une ligne par élève, une case par
  //     étoile, un onglet par étage, sept états lisibles en noir et blanc.
  //  4. Qui travaille ? « Qui s'entraîne ».
  // Puis le tableau (« Étoiles », « À surveiller »), la fenêtre de l'élève
  // (contenuCalcul) et ses feuilles imprimées, avec les mots de la grille.
  // Aucun temps n'est montré (choix du 07/11, redit le 28/11).
  // Tout est lu par le moteur (lireCalcul → resumeProf) et posé par
  // createElement et textContent : rien de ce que renvoie le serveur ne
  // devient du HTML, et aucun code d'élève n'est écrit ici. Aucun calcul
  // d'élève n'est enregistré : l'exemple d'une erreur est REGÉNÉRÉ depuis la
  // fiche du module (exempleErreur).

  const APPLI_CALCUL = "https://mathsgo.re/outils/calcul_mental/defi_calcul_modules.html";
  // Les sept états d'une étoile dans la grille (le moteur, etatGrille), leurs
  // mots, et leur signe sur une feuille en noir et blanc.
  const ETATS_GRILLE = ["tenu", "gagnee", "rate", "perdue", "essai", "classe", "vide"];
  const MOTS_GRILLE = {tenu: "a réussi un retour", gagnee: "gagnée", rate: "une sorte à revoir", perdue: "perdue, à regagner",
    essai: "essayée, pas encore gagnée", classe: "à voir en classe", vide: "pas encore"};
  const SIGNES_GRILLE = {tenu: "●", gagnee: "○", rate: "↻", perdue: "✗", essai: "◇", classe: "?", vide: "·"};
  // Une étoile que l'élève a (même ratée à son dernier retour : elle reste).
  const gagneeGrille = etat => etat === "tenu" || etat === "gagnee" || etat === "rate";
  // « CP », « CE1 », … « 6e » : la classe d'un étage, en un mot. Lot « le
  // jour validé » (04/12/2026) : la 5e (7) manquait — l'onglet de la grille
  // disait « 7 », le détail d'une étoile de 5e n'avait pas de classe. Les
  // étages du collège sont tous là d'avance (comme dans defi_calcul_core.js).
  const CLASSES_ETAGES = {1: "CP", 2: "CE1", 3: "CE2", 4: "CM1", 5: "CM2", 6: "6e", 7: "5e", 8: "4e", 9: "3e", 10: "2de", 11: "1re"}; // (lot « la seconde » : 2de) (lot « la première » : 1re)

  // « Compléments à 100 » : le nom court d'une compétence (le noyau), et le
  // nom du module.
  function nomCompetenceCalcul(id, niveau) {
    const nom = CALCUL_CORE ? CALCUL_CORE.nomCompetence(id, niveau) : "";
    return nom || `${nomModuleCalcul(id)} · niveau ${niveau}`;
  }

  function nomModuleCalcul(id) {
    const fiche = CALCUL_CORE ? CALCUL_CORE.moduleDe(id) : null;
    return fiche ? fiche.nom : id;
  }

  // « Le CP », « Le CE1 », … « La 6e » : les classes ne sont écrites que
  // là où le nom ne les dit pas (plus aucun depuis le lot K1b : un palier par
  // classe ; « Vers la 6e » est devenu « La 6e » au lot « la 6e complète »).
  function nomPalierCalcul(numero) {
    const palier = CALCUL_CORE ? CALCUL_CORE.PALIERS.find(p => p.n === numero) : null;
    if (!palier) return `Palier ${numero}`;
    return palier.nom.includes(palier.classes) || numero === CALCUL_CORE.PALIERS.length ? palier.nom : `${palier.nom} (${palier.classes})`;
  }
  // Les numéros des paliers du noyau (six depuis le lot K1b).
  const numerosDesPaliers = () => (CALCUL_CORE ? CALCUL_CORE.PALIERS.map(p => p.n) : []);
  // La ceinture portée, bornée à celles du noyau.
  const ceinturePortee = c => Math.max(0, Math.min(CALCUL_CORE.CEINTURES.length - 1, Math.floor(Number(c && c.porte) || 0)));

  // Le nom d'une cause d'erreur du module (« retour oublié »), ou "".
  function nomCauseCalcul(id, cause) {
    const fiche = CALCUL_CORE ? CALCUL_CORE.moduleDe(id) : null;
    const erreur = fiche && fiche.erreurs ? fiche.erreurs.find(e => e.c === cause) : null;
    return erreur ? erreur.nom : "";
  }

  // Un calcul d'exemple pour une cause d'erreur, REGÉNÉRÉ depuis la fiche du
  // module (jamais un calcul de l'élève : le serveur n'en garde aucun) : on
  // tire des calculs du niveau, puis on cherche la réponse fausse que la
  // cause reconnaît parmi des candidates tirées des nombres du calcul. Rend
  // {texte, reponse}, ou null. Un niveau donné d'abord (celui qui coince).
  const exemplesCalcul = new Map();
  function exempleErreur(id, cause, niveau = 0) {
    const cle = `${id}-${cause}-${niveau}`;
    if (exemplesCalcul.has(cle)) return exemplesCalcul.get(cle);
    let trouve = null;
    const fiche = CALCUL_CORE ? CALCUL_CORE.moduleDe(id) : null;
    if (fiche) {
      const niveaux = fiche.niveaux.map(n => n.n);
      const ordre = niveau && niveaux.includes(niveau) ? [niveau, ...niveaux.filter(n => n !== niveau)] : niveaux;
      // (Lot « couverture » de Défi calcul, 06/11/2026 : jusqu'à 6 écritures
      // par niveau — M10-1 en a 4, et la moitié-double est la 4e.)
      // (Lot « les manques du collège » : jusqu'à 12 tours — « Comparer des
      // fractions » a huit paires sorte + écriture, « même numérateur » vient au 7e.)
      boucle: for (const n of ordre) for (let graine = 1; graine <= 6; graine += 1) for (let tour = 0; tour < 12; tour += 1) {
        const calcul = CALCUL_CORE.genererUn(`${id}-${n}`, graine, {tour});
        if (!calcul) continue;
        for (const reponse of candidatsErreur(calcul)) {
          // (Lot « décomposition en deux cases » : une réponse à plusieurs
          // cases est une liste, [7, 3], tapée « 7/3 ».)
          const ecrit = Array.isArray(reponse) && CALCUL_CORE.ecrireReponse ? CALCUL_CORE.ecrireReponse(calcul, reponse) : "";
          const diagnostic = CALCUL_CORE.diagnostiquer(calcul, reponse, ecrit);
          // (Lot 6 « fraction à deux cases » : une réponse en fraction s'écrit
          // en fraction, « 6 × ?/? = 5 → 6/5 ».)
          // Lot K2 : et ce que l'appli DIT à l'élève pour cette réponse (le
          // retour de l'erreur dans la fiche du module) — "" s'il échoue.
          if (diagnostic && diagnostic.c === cause) {
            // (Lot « décomposition » : la réponse lue comme l'élève l'a écrite —
            // « 7 + 3/7 », « 3 et 3 » pour un encadrement, jamais « 3/3 ».)
            const ecrite = CALCUL_CORE.ecrireReponse ? CALCUL_CORE.ecrireReponse(calcul, reponse) : CALCUL_CORE.formaterNombre(reponse);
            // (Lot « les manques du collège » : comparer, le code 1, 5 ou 3 se lit < = >.)
            const lisible = CALCUL_CORE.reponseLisible && ((CALCUL_CORE.aPlusieursCases && CALCUL_CORE.aPlusieursCases(calcul)) || (CALCUL_CORE.caseDeComparaison && CALCUL_CORE.caseDeComparaison(calcul.texte, 0)));
            trouve = {texte: calcul.texte, reponse: lisible ? CALCUL_CORE.reponseLisible(calcul, ecrite) : ecrite,
              dit: retourDeLErreur(fiche, cause, calcul, reponse)};
            break boucle;
          }
        }
      }
    }
    exemplesCalcul.set(cle, trouve);
    return trouve;
  }

  // Le texte que l'appli montre à l'élève pour cette erreur (fiche du
  // module, `erreurs[].retour(calcul, reponse)`), en une ligne ; "" s'il
  // n'y en a pas ou s'il échoue.
  function retourDeLErreur(fiche, cause, calcul, reponse) {
    try {
      const erreur = (fiche.erreurs || []).find(e => e.c === cause);
      const texte = erreur && typeof erreur.retour === "function" ? erreur.retour(calcul, reponse) : "";
      return typeof texte === "string" ? texte.replace(/\s+/g, " ").trim() : "";
    } catch (_) { return ""; }
  }

  function candidatsErreur(calcul) {
    // Correctif du lot « la 6e complète » (relecture de Codex du 28/11) : une
    // réponse à choisir (« Où va la virgule ? ») ne peut être fausse que
    // d'une des deux autres cases — l'exemple n'en invente pas d'autre.
    if (Array.isArray(calcul.choix)) return calcul.choix.filter(v => !CALCUL_CORE.memeNombre(v, calcul.reponse));
    // (Lot « décomposition en deux cases » : des réponses à deux cases — les
    // deux inversées, un reste qui fait encore une part ou un paquet.)
    if (CALCUL_CORE.enPlusieursCases && CALCUL_CORE.enPlusieursCases(calcul)) {
      const [x, y] = calcul.attendus;
      const d = calcul.donnees && calcul.donnees.d;
      // (Jamais un quotient de 0 : « 21 = 0 × 3 + 7 » ne parle à personne.)
      const p = calcul.donnees && calcul.donnees.p;
      // (Lot 4e-B2 : « −2(𝑥 + 4) = □𝑥 + (□) », l'élève tape le signe — des
      // cases négatives ; un signe changé, ou le nombre de la parenthèse
      // recopié, sont des réponses fausses possibles.)
      const signe = calcul.attendus.some(v => v < 0) || calcul.texte.includes("(" + "□)");
      if (signe) {
        const sb = calcul.b2 && typeof calcul.b2.sb === "number" ? calcul.b2.sb : null;
        // (Lot 3e-B de Défi calcul : « 𝑥² = 16 ; 𝑥 = □ ou 𝑥 = □ » — une erreur
        // notée dans les données du calcul, « la moitié au lieu de la racine »,
        // se tape avec ses deux signes : −8 et 8.)
        // (Et « □𝑥² □𝑥 □ » : une réponse fausse notée en entier, trois nombres —
        // le double produit oublié, le carré mal développé.)
        const notees = [...Object.values(calcul.donnees || {}).filter(v => typeof v === "number" && v > 0 && v !== Math.abs(x) && v !== Math.abs(y)).map(v => [-v, v]),
          ...Object.values(calcul.donnees || {}).filter(v => Array.isArray(v) && v.length === calcul.attendus.length && v.every(n => typeof n === "number"))];
        return [[y, x], [-x, y], [x, -y], [-x, -y], ...(sb !== null ? [[x, sb], [x, -sb]] : []), ...notees].filter(r => !r.every((v, i) => v === calcul.attendus[i]));
      }
      // (Lot 3e-A : la notation scientifique, « □ × 10^□ » — le bon nombre
      // et les exposants multipliés ; l'exposant peut être négatif.)
      const m = calcul.donnees && calcul.donnees.exposantsMultiplies;
      if (typeof m === "number") return [[x, m], [x, -y]].filter(([a, b]) => !(a === x && b === y));
      // (Correctifs de la relecture 3e-B, Codex du 09/12 : « Partager selon un
      // ratio », trois cases — l'exemple montrait « 48, 64 et ? », deux nombres
      // pour trois cases, que la page de l'élève refuse. Une réponse a autant
      // de nombres que de cases ; une erreur notée en liste dans les données
      // (« 192 ÷ 4, 192 ÷ 3… », −1 là où la division ne tombe pas juste) est
      // complétée par la bonne valeur de la case.)
      const k = calcul.attendus.length;
      const pleines = Object.values(calcul.donnees || {}).filter(v => Array.isArray(v) && v.length === k && v.every(n => typeof n === "number"))
        .map(v => v.map((n, i) => (n > 0 ? n : calcul.attendus[i])));
      const autres = k === 2 ? [[y, x], ...(d ? [[x - 1, y + d], [x, y + d]] : []), ...(typeof p === "number" ? [[x, p], [p, y], [x + 1, y], [x - 1, y]] : [])] : [calcul.attendus.slice().reverse()];
      return [...autres, ...pleines].filter(r => r.length === k && r.every(v => Number.isFinite(v)) && r[0] > 0 && r.slice(1).every(v => v >= 0) && !r.every((v, i) => v === calcul.attendus[i]));
    }
    const valeurs = [calcul.reponse, ...Object.values(calcul.donnees || {}).filter(v => typeof v === "number")];
    const trouves = new Set();
    // (Lot 6 : une réponse en fraction à deux cases garde sa valeur exacte,
    // 6/5 ou 7/3 — arrondie au millième, 7/3 ne se reconnaîtrait plus.)
    const exacte = Boolean(CALCUL_CORE.aFractionACases && CALCUL_CORE.aFractionACases(calcul.texte));
    // (Lot « compléter le cycle 4 » : avec des relatifs, une réponse fausse
    // peut être négative — « −5 − (−3) » lu « −5 − 3 » donne −8.)
    // (Lot « ajouts de la 3e » : et un calcul dont la réponse est négative —
    // « 1 − 2𝑥 = 13 », l'opération à l'envers donne −7 ; avec la sorte
    // « 𝑥 des deux côtés », les tirages de l'exemple n'avaient plus de cas
    // où elle tombait positive.)
    // (Lot « la seconde » : et une erreur notée négative dans les données — « √((−7)²) = −7 ».)
    const relatif = /^R\d+$/.test(String(calcul.module)) || (typeof calcul.reponse === "number" && calcul.reponse < 0)
      || (calcul.donnees && typeof calcul.donnees.negatif === "number" && calcul.donnees.negatif < 0);
    const ajouter = v => { if (typeof v === "number" && Number.isFinite(v) && (v >= 0 || relatif) && v !== calcul.reponse) trouves.add(exacte ? v : Math.round(v * 1000) / 1000); };
    valeurs.forEach(v => {
      for (let k = -3; k <= 3; k += 1) ajouter(v * Math.pow(10, k));
      [1, 2, 10, 20, 100, 1000].forEach(d => { ajouter(v + d); ajouter(v - d); });
      ajouter(Math.trunc(v));
    });
    valeurs.forEach(a => valeurs.forEach(b => {
      ajouter(a + b); ajouter(a - b); ajouter(b - a); ajouter(a * b);
      if (b) ajouter(a / b);
      ajouter(Math.trunc(a) * b + (a - Math.trunc(a)));
    }));
    return [...trouves];
  }

  // « ouvrir en classe » : ce niveau dans l'appli, en mode professeur (tous
  // les menus, rien d'enregistré).
  function lienOuvrirEnClasse(id, niveau) {
    const lien = document.createElement("a");
    lien.href = `${APPLI_CALCUL}?prof=1&module=${encodeURIComponent(id)}&niveau=${encodeURIComponent(String(niveau))}`;
    lien.target = "_blank";
    lien.rel = "noopener";
    lien.textContent = "ouvrir en classe ↗";
    lien.title = "Ce niveau dans Défi calcul, en mode professeur, dans un nouvel onglet";
    return lien;
  }

  // Lot « les étoiles se touchent » (16/12/2026, demande de Gwenaël : « je
  // clique dessus et ça m'emmène sur cette étoile ») : le NOM d'une étoile,
  // partout où la liste de la classe et la fiche l'écrivent, ouvre cette
  // étoile dans Défi calcul, en mode professeur, dans un nouvel onglet.
  function lienEtoileCalcul(x) {
    const lien = lienOuvrirEnClasse(x.module, x.niveau);
    lien.className = "dc-etoile-lien";
    lien.textContent = nomCompetenceCalcul(x.module, x.niveau);
    lien.title = "Ouvrir cette étoile dans Défi calcul, en mode professeur (nouvel onglet)";
    return lien;
  }
  // « Table de 2 · Table de 5 » : les noms, chacun son lien.
  function liensEtoilesCalcul(liste) {
    const f = document.createDocumentFragment();
    liste.forEach((x, i) => { if (i) f.append(document.createTextNode(" · ")); f.append(lienEtoileCalcul(x)); });
    return f;
  }

  // ----- la carte, étoile par étoile

  // Les étages, leurs lignes et leurs étoiles, dans l'ordre de la carte de
  // l'élève (le moteur, carteEleve, sur un parcours vide : tout est montré,
  // aucun réglage). Lu une fois.
  // Lot 5e-A : la carte va jusqu'au plus haut réglage de la classe ou d'un
  // de ses élèves (« La 5e » ne se montre que si quelqu'un l'a) ; la 6e au
  // moins. Relue quand ce plus haut réglage change.
  let planGrilleCalcul = null;
  let planGrilleEtage = 0;
  function planCalcul() {
    let haut = 6;
    try {
      if (typeof calculDeLaClasse === "function") {
        const c = calculDeLaClasse();
        haut = Math.max(6, c.palier, ...c.elevePalier.values());
      }
    } catch (_) {
      haut = 6;
    }
    if (planGrilleCalcul && planGrilleEtage === haut) return planGrilleCalcul;
    planGrilleEtage = haut;
    if (!CALCUL || !CALCUL_CORE || typeof CALCUL.carteEleve !== "function") return [];
    try {
      const plan = CALCUL.carteEleve(CALCUL.creerParcours(), CALCUL_CORE.carte(), {aujourdhui: CALCUL.jourLocal(), palier: haut});
      planGrilleCalcul = plan.etages.map(e => ({etage: e.etage, total: e.total,
        // (Les étoiles d'une ligne s'appellent ici `cases`.)
        lignes: e.lignes.map(({nom, etoiles}) => ({nom, cases: etoiles.map(x => ({cle: x.cle, module: x.module, niveau: x.niveau, etage: e.etage, ligne: nom}))}))}));
    } catch (_) { planGrilleCalcul = []; }
    return planGrilleCalcul;
  }
  const etoilesDuPlan = () => planCalcul().flatMap(e => e.lignes.flatMap(l => l.cases));

  // Ce que le moteur dit de chaque étoile d'un élève (resumeProf, modules) :
  // une table « A1-2 » → {etat, tentes, arrets, perdues, tenteLe, echeance,
  // entree}. Gardée tant que la lecture de l'élève (lu) ne change pas.
  const grillesLues = new WeakMap();
  const ETOILE_VIDE = Object.freeze({etat: "vide", tentes: 0, arrets: 0, perdues: 0, tenteLe: null, echeance: null, entree: null});
  function grilleDe(lu) {
    if (!lu || typeof lu !== "object") return new Map();
    if (grillesLues.has(lu)) return grillesLues.get(lu);
    const table = new Map();
    if (lu.lisible && lu.commence) {
      (lu.modules || []).forEach(m => {
        if (!Array.isArray(m.grille)) return;
        m.grille.forEach((etat, i) => {
          table.set(`${m.id}-${i + 1}`, {
            etat: ETATS_GRILLE.includes(etat) ? etat : "vide",
            tentes: (m.tentes && m.tentes[i]) || 0, arrets: (m.arrets && m.arrets[i]) || 0, perdues: (m.perdues && m.perdues[i]) || 0,
            tenteLe: (m.tenteLe && m.tenteLe[i]) || null, echeance: (m.echeances && m.echeances[i]) || null, entree: (m.entrees && m.entrees[i]) || null
          });
        });
      });
    }
    grillesLues.set(lu, table);
    return table;
  }
  const etoileDe = (lu, cle) => grilleDe(lu).get(cle) || ETOILE_VIDE;

  // Les étoiles gagnées d'un élève : en tout, et étage par étage (`touchees` :
  // celles où quelque chose a été fait).
  function compteEtoiles(lu) {
    const etages = planCalcul().map(e => {
      let gagnees = 0, touchees = 0;
      e.lignes.forEach(l => l.cases.forEach(x => {
        const etat = etoileDe(lu, x.cle).etat;
        if (gagneeGrille(etat)) gagnees += 1;
        if (etat !== "vide") touchees += 1;
      }));
      return {etage: e.etage, total: e.total, gagnees, touchees};
    });
    return {etages, gagnees: etages.reduce((s, e) => s + e.gagnees, 0), total: etages.reduce((s, e) => s + e.total, 0),
      tenues: etoilesDuPlan().filter(x => etoileDe(lu, x.cle).etat === "tenu").length};
  }

  // ----- « À aider » : les raisons, de la plus forte à la plus faible
  //
  // Une raison par étoile (la plus forte), puis deux raisons sans étoile :
  //  1. à voir en classe (J'apprends arrêté 3 fois ou plus — le vrai
  //     nombre est dit —, ou perdue 3 fois) ;
  //  2. « Je tente » raté 2 fois sur une étoile pas gagnée ;
  //  3. perdue au retour (retour raté : deux calculs faux) ;
  //  4. J'apprends arrêté 2 fois ;
  //  5. rien gagné depuis 5 séances (et encore quelque chose à gagner
  //     JUSQU'À SA CEINTURE : le réglage « Jusqu'à quelle ceinture » de
  //     l'élève, ou de sa classe — lot « le prof et le serveur », G8 de
  //     l'audit du vieux code : avant, les étages qu'il ne voit pas
  //     comptaient, et un élève qui avait tout gagné jusqu'au CP réglé
  //     y apparaissait) ;
  //  6. calculs du jour : moins de 60 % de justes sur ses 3 dernières
  //     séances, avec au moins 8 calculs.
  // Rangées par force, puis dans l'ordre de la carte. [{rang, texte,
  // etoile}] — `etoile` : null pour 5 et 6.
  // `etageMax` : le dernier étage que l'élève voit (1 le CP … 6 la 6e) —
  // etageOuvertCalcul(eleve) ; sans lui, tous.
  const AIDER = Object.freeze({seancesSansGain: 5, seancesCalculs: 3, calculsMin: 8, partJustes: 0.6});
  function raisonsAider(lu, etageMax = 6) {
    if (!lu || !lu.lisible || !lu.commence) return [];
    const raisons = [];
    let resteAGagner = false;
    etoilesDuPlan().forEach(x => {
      const e = etoileDe(lu, x.cle);
      if (!gagneeGrille(e.etat) && x.etage <= etageMax) resteAGagner = true;
      let rang = 0, texte = "";
      if (e.etat === "classe") { rang = 1; texte = e.arrets >= 3 ? `J’apprends arrêté ${foisArrets(e.arrets)}` : `perdue ${foisPertes(e.perdues || 3)}`; }
      else if (e.etat === "essai" && e.tentes >= 2) { rang = 2; texte = "« Je tente » raté 2 fois"; }
      else if (e.etat === "perdue") { rang = 3; texte = "perdue au retour"; }
      else if (e.etat === "essai" && e.arrets >= 2) { rang = 4; texte = "J’apprends arrêté 2 fois"; }
      if (rang) raisons.push({rang, texte, etoile: x});
    });
    const connu = v => typeof v === "number" && v >= 0;
    const recentes = Array.isArray(lu.recentes) ? lu.recentes : [];
    const derniers = recentes.slice(-AIDER.seancesSansGain);
    if (resteAGagner && derniers.length === AIDER.seancesSansGain
      && derniers.every(s => connu(s.nouveautes) && connu(s.prouvees) && s.nouveautes === 0 && s.prouvees === 0)) {
      raisons.push({rang: 5, texte: `rien gagné depuis ${AIDER.seancesSansGain} séances`, etoile: null});
    }
    let calculs = 0, justes = 0, seancesComptees = 0;
    recentes.slice(-AIDER.seancesCalculs).forEach(s => { if (connu(s.calculs) && connu(s.justes)) { calculs += s.calculs; justes += Math.min(s.justes, s.calculs); seancesComptees += 1; } });
    if (calculs >= AIDER.calculsMin && justes < AIDER.partJustes * calculs) {
      // (Correctif du lot « le prof et le serveur », relecture Codex : le
      // nombre de séances vraiment comptées — « 3 dernières séances » pour
      // un élève qui n'en a qu'une était faux.)
      const quand = seancesComptees > 1 ? `${seancesComptees} dernières séances` : "dernière séance";
      raisons.push({rang: 6, texte: `calculs du jour : ${justes} juste${justes > 1 ? "s" : ""} sur ${calculs} (${quand})`, etoile: null});
    }
    return raisons.sort((p, q) => p.rang - q.rang);
  }

  // « J’apprends arrêté 3 fois : Additionner au-delà de 100 » — la raison,
  // avec une majuscule.
  const majuscule = texte => texte.charAt(0).toUpperCase() + texte.slice(1);
  function texteRaison(raison) {
    return majuscule(raison.etoile ? `${raison.texte} : ${majuscule(nomCompetenceCalcul(raison.etoile.module, raison.etoile.niveau))}` : raison.texte);
  }

  // ----- Défi calcul, lot « la classe, semaine par semaine » (15/12/2026,
  // planche A-2). UNE liste à la place de « À aider » et de « Qui
  // s'entraîne » : une ligne par élève, une case par semaine (ses
  // jours de travail), ses étoiles, et « À voir ensemble ». Ceux qui ont
  // besoin du professeur d'abord : qui bloque, qui n'a rien fait dans la
  // période, qui a une étoile à regagner, puis les autres. La période est
  // celle de la fiche (`periodeCalcul`, le même réglage). Tout vient de
  // `lireFicheCalcul` : la liste et la fiche disent la même chose.
  //   silence   : « Rien depuis… » aussi quand il n'y a plus rien depuis
  //               deux semaines pleines (sur une longue période) ;
  //   noms      : les étoiles nommées dans « À voir ensemble » ;
  //   feliciter : « à féliciter » à partir de 3 jours de travail par semaine
  //               finie de la période, en moyenne.
  const CLASSE_SEMAINES = Object.freeze({noms: 2, feliciter: 3, silence: 2, semainesMax: 53});
  const RANGS_CLASSE = Object.freeze({bloque: 0, rien: 1, regagner: 2, bien: 3});

  // Les lundis des colonnes : de la première semaine de la période (ou, sur
  // toute l'année, de la première semaine où quelqu'un a travaillé) à
  // celle-ci.
  function lundisClasseCalcul(lus, debut, aujourdhui) {
    const lundi = lundiDuJour(aujourdhui);
    let premier = debut ? lundiDuJour(debut) : lundi;
    if (!debut) lus.forEach(f => { if (f && f.semaines.length) { const l = f.semaines.reduce((m, s) => (s.jours.length && s.lundi < m ? s.lundi : m), lundi); if (l < premier) premier = l; } });
    const lundis = [];
    for (let l = lundi; l >= premier && lundis.length < CLASSE_SEMAINES.semainesMax; l = jourPlus(l, -7)) lundis.unshift(l);
    return lundis;
  }

  // « Passer 10 avec 7 et 6 · Les amis de 10 et 2 autres ».
  function nomsClasseCalcul(etoiles) {
    const noms = etoiles.slice(0, CLASSE_SEMAINES.noms).map(x => nomCompetenceCalcul(x.module, x.niveau)).join(" · ");
    const reste = etoiles.length - CLASSE_SEMAINES.noms;
    return reste > 0 ? `${noms} et ${reste} autre${reste > 1 ? "s" : ""}` : noms;
  }

  // La ligne d'un élève : {eleve, sorte, mots, jours (lundi → jours de
  // travail), travail (jours dans la période), gagnees, total, dernier}.
  // `debutDeSemaine` : un lundi, sur « Cette semaine », personne n'est encore
  // en retard.
  function ligneClasseCalcul(eleve, f, periode, lundis, debutDeSemaine) {
    const lu = eleve.lu || {};
    if (!f) return {eleve, sorte: "rien", mots: "Pas encore commencé", jours: new Map(), travail: 0, gagnees: 0, total: null, dernier: "", bloque: 0};
    const bilan = bilanPeriodeCalcul(f, periode.debut);
    const jours = new Map(f.semaines.map(s => [s.lundi, s.jours.length]));
    const dernier = f.jours.length ? f.jours[0].jour : (lu.dernier || "");
    const ligne = {eleve, jours, travail: bilan.jours, gagnees: bilan.gagnees, total: compteEtoiles(lu).gagnees, dernier, bloque: f.bloque.length};
    if (f.bloque.length) return Object.assign(ligne, {sorte: "bloque", mots: `Bloque : ${nomsClasseCalcul(f.bloque)}`, debut: "Bloque : ", aOuvrir: f.bloque});
    // Rien dans la période (sauf le lundi de « Cette semaine »), ou plus rien depuis deux semaines pleines.
    if ((!bilan.jours && !debutDeSemaine) || dernier < jourPlus(lundis[lundis.length - 1], -7 * CLASSE_SEMAINES.silence)) return Object.assign(ligne, {sorte: "rien", mots: dernier ? `Rien depuis ${jourCourtCalcul(dernier)}` : "Rien pour l’instant"});
    if (f.regagner.length) return Object.assign(ligne, {sorte: "regagner", mots: `À regagner : ${nomsClasseCalcul(f.regagner)}`, debut: "À regagner : ", aOuvrir: f.regagner});
    const finies = Math.max(1, lundis.length - 1);
    return Object.assign(ligne, {sorte: "bien", mots: bilan.jours >= CLASSE_SEMAINES.feliciter * finies ? "tout va bien · à féliciter" : "tout va bien"});
  }

  // Les lignes de la classe, rangées : qui bloque (le plus d'étoiles
  // d'abord), qui n'a rien fait (le plus ancien d'abord), qui a une étoile à
  // regagner, les autres — à égalité, l'ordre de la feuille.
  function lignesClasseCalcul(eleves, aujourdhui) {
    const periode = periodeDeCalcul(aujourdhui);
    const lus = eleves.map(eleve => (eleve.lu && eleve.lu.lisible && eleve.lu.commence ? lireFicheCalcul(eleve.lu, aujourdhui) : null));
    const lundis = lundisClasseCalcul(lus, periode.debut, aujourdhui);
    const debutDeSemaine = periodeCalcul.sorte === "semaine" && aujourdhui === lundiDuJour(aujourdhui);
    const lignes = eleves.map((eleve, i) => Object.assign(ligneClasseCalcul(eleve, lus[i], periode, lundis, debutDeSemaine), {ordre: i}));
    lignes.sort((p, q) => RANGS_CLASSE[p.sorte] - RANGS_CLASSE[q.sorte]
      || (p.sorte === "bloque" ? q.bloque - p.bloque : 0)
      || (p.sorte === "rien" ? (p.dernier < q.dernier ? -1 : p.dernier > q.dernier ? 1 : 0) : 0)
      || p.ordre - q.ordre);
    return {periode, lundis, lignes, debutDeSemaine};
  }

  // La phrase du haut : qui a travaillé dans la période, les étoiles
  // gagnées, et les prénoms de ceux qui n'ont rien fait.
  function phraseClasseCalcul(c) {
    const p = el("p", "dcf-bref");
    const presents = c.lignes.filter(l => l.travail > 0);
    const gagnees = c.lignes.reduce((t, l) => t + l.gagnees, 0);
    const sans = c.lignes.filter(l => !l.travail);
    p.append(el("b", "", c.periode.mots), document.createTextNode(" : "),
      el("b", "", !presents.length ? "personne n’a encore travaillé" : presents.length === c.lignes.length ? "tout le monde a travaillé" : `${pluriel(presents.length, "élève")} sur ${c.lignes.length}`),
      document.createTextNode(!presents.length ? ". " : `${presents.length === c.lignes.length ? "" : presents.length > 1 ? " ont travaillé" : " a travaillé"}, `));
    if (presents.length) p.append(el("b", "", gagnees ? pluriel(gagnees, "étoile gagnée", "étoiles gagnées") : "aucune étoile gagnée"), document.createTextNode(" en tout. "));
    if (c.debutDeSemaine) p.append(document.createTextNode("La semaine commence."));
    else if (sans.length) {
      p.append(el("b", "", sans.length > 1 ? `${sans.length} élèves sans aucun travail` : "1 élève sans aucun travail"),
        document.createTextNode(` : ${ordreDeLaFeuille(sans.map(l => l.eleve)).map(e => nomAffiche(e) || "sans prénom").join(", ")}.`));
    }
    return p;
  }

  function dessinerSemainesClasse() {
    const bloc = $("dc-semaines");
    const corps = $("dc-semaines-corps");
    corps.textContent = "";
    const eleves = CALCUL && CALCUL_CORE ? ordreDeLaFeuille(elevesDeLOnglet()) : [];
    if (!eleves.some(e => e.lu && e.lu.lisible && e.lu.commence)) { bloc.hidden = true; return; }
    const aujourdhui = aujourdhuiSuivi();
    const c = lignesClasseCalcul(eleves, aujourdhui);
    const cette = lundiDuJour(aujourdhui);
    corps.append(boutonsPeriodeCalcul(aujourdhui, dessinerSemainesClasse), phraseClasseCalcul(c));
    const table = el("table", "dcs");
    const tete = document.createElement("tr");
    const bandeTete = el("div", "dcs-bande");
    c.lundis.forEach(l => bandeTete.append(el("span", "", jourCourtChiffres(l))));
    const thSemaines = el("th", "dcs-sems");
    thSemaines.append(bandeTete);
    tete.append(el("th", "", "Élève"), thSemaines, el("th", "", "Étoiles"), el("th", "", "À voir ensemble"));
    const thead = document.createElement("thead");
    thead.append(tete);
    const tbody = document.createElement("tbody");
    c.lignes.forEach(l => {
      const tr = document.createElement("tr");
      const nom = el("td", "dcs-nom");
      nom.append(lienFiche(l.eleve));
      const bande = el("div", "dcs-bande");
      c.lundis.forEach(lundi => {
        const n = l.jours.get(lundi) || 0;
        const i = el("i", `${n >= 4 ? "n3" : n >= 2 ? "n2" : n ? "n1" : ""}${lundi === cette ? " cette" : ""}`.trim(), n ? String(n) : "");
        i.title = `Semaine du ${jourCourtChiffres(lundi)} : ${n ? pluriel(n, "jour") : "aucun jour"} de travail`;
        bande.append(i);
      });
      const semaines = el("td", "dcs-sems");
      semaines.append(bande);
      const etoiles = el("td", "dcs-e");
      if (l.total === null) etoiles.append(document.createTextNode("—"));
      else {
        etoiles.append(document.createTextNode(String(l.total)));
        // (Sur toute l'année, « + gagnées » redirait le total.)
        if (c.periode.debut) etoiles.append(document.createTextNode(" "), el("b", l.gagnees ? "" : "zero", `+${l.gagnees}`));
      }
      // (Lot « les étoiles se touchent » : les mêmes mots que `l.mots`, les noms en liens.)
      const voir = el("td", `dcs-v ${l.sorte}`, l.aOuvrir ? "" : l.mots);
      if (l.aOuvrir) {
        const reste = l.aOuvrir.length - CLASSE_SEMAINES.noms;
        voir.append(document.createTextNode(l.debut), liensEtoilesCalcul(l.aOuvrir.slice(0, CLASSE_SEMAINES.noms)));
        if (reste > 0) voir.append(document.createTextNode(` et ${reste} autre${reste > 1 ? "s" : ""}`));
      }
      tr.append(nom, semaines, etoiles, voir);
      tbody.append(tr);
    });
    table.append(thead, tbody);
    const enveloppe = el("div", "dcs-enveloppe");
    enveloppe.append(table);
    const pied = el("div", "dc-pied");
    pied.append(boutonCopier(() => c.lignes.map(l => `${nomAffiche(l.eleve) || "sans prénom"} : ${l.mots}`).join("\n")));
    corps.append(enveloppe,
      el("p", "dcs-legende", `Dans chaque case : le nombre de jours de travail de la semaine (plus c’est vert, plus il y en a) ; la case entourée : cette semaine. Étoiles : en tout${c.periode.debut ? `, et + gagnées ${c.periode.mots.charAt(0).toLowerCase()}${c.periode.mots.slice(1)}` : ""}.`),
      pied);
    // Beaucoup de semaines : la bande défile, la plus récente est en vue.
    requestAnimationFrame(() => { enveloppe.scrollLeft = enveloppe.scrollWidth; });
    bloc.hidden = false;
  }

  // Le dernier étage qu'un élève voit : son réglage « Jusqu'à quelle
  // ceinture » s'il en a un, sinon celui de sa classe (calculDeLaClasse :
  // les réglages enregistrés, pas ceux d'une fenêtre ouverte) ; 6 sans
  // classe.
  function etageOuvertCalcul(eleve) {
    if (typeof calculDeLaClasse !== "function") return 6;
    const c = calculDeLaClasse();
    return (eleve && c.elevePalier.get(eleve.id)) || c.palier;
  }

  // ----- « Ce qui résiste » (avant : « À reprendre en classe ») (aucun prénom écrit dans la carte : les
  // nombres les ouvrent par-dessus la page)

  // Lot « Ce qui résiste » : pour chaque étoile de la carte, ce que la
  // classe en a fait depuis le début (aucun DOM, aucun prénom) :
  // {etoile, rang, essayee, gagnee, accroc, sans, tente, arrete, partie
  // (listes d'élèves), fois (les départs, en tout), rates (ses vrais
  // calculs ratés gardés, le plus récent d'abord)}.
  // « Sans accroc » : gagnée sans « Je tente » raté ni J'apprends arrêté.
  // Sur une étoile GAGNÉE, le moteur remet à zéro son compte de « Je
  // tente » ratés : c'est la liste des gestes (depuis le 15/12/2026) qui
  // s'en souvient.
  const RESISTE = Object.freeze({essayee: 3, sansAccroc: 60, plusieurs: 2, montrees: 3});
  function bilanEtoilesClasse() {
    const liste = elevesDeLOnglet().filter(eleve => eleve.lu && eleve.lu.lisible && eleve.lu.commence);
    const gestes = new Map();
    const rates = new Map();
    liste.forEach(eleve => {
      (eleve.lu.gestes || []).forEach(g => {
        if (!g) return;
        const cle = `${eleve.id}:${g.module}-${g.niveau}`;
        const o = gestes.get(cle) || {};
        o[g.quoi] = (o[g.quoi] || 0) + 1;
        gestes.set(cle, o);
      });
      (eleve.lu.rates || []).forEach(r => {
        if (!r) return;
        const cle = `${r.module}-${r.niveau}`;
        if (!rates.has(cle)) rates.set(cle, []);
        rates.get(cle).push(r);
      });
    });
    return etoilesDuPlan().map((x, rang) => {
      const o = {etoile: x, rang, essayee: [], gagnee: [], accroc: [], sans: [], tente: [], arrete: [], partie: [], fois: 0,
        rates: (rates.get(x.cle) || []).slice().sort((p, q) => (p.jour < q.jour ? 1 : p.jour > q.jour ? -1 : (q.minute || 0) - (p.minute || 0)))};
      liste.forEach(eleve => {
        const e = etoileDe(eleve.lu, x.cle);
        const g = gestes.get(`${eleve.id}:${x.cle}`) || {};
        // (Relecture Codex de la PR 1540 : une perte connue garde l'élève, même
        // sans date de gain ni geste.)
        if (e.etat === "vide" && !e.perdues && !Object.keys(g).length) return;
        o.essayee.push(eleve);
        const tente = e.tentes > 0 || g.tenteRate > 0;
        const arrete = e.arrets > 0 || g.arrete > 0;
        const parties = Math.max(e.perdues, g.partie || 0);
        // (Relecture Codex du 18/12/2026 : perdue trois fois, l'étoile passe
        // « à voir en classe » et sortait de « Gagnée par ». Une étoile
        // perdue, ou qu'un geste dit gagnée, a été gagnée.)
        const gagnee = gagneeGrille(e.etat) || e.etat === "perdue" || parties > 0 || g.gagneeTente > 0 || g.gagneeApprends > 0 || g.regagnee > 0;
        if (gagnee) o.gagnee.push(eleve);
        if (tente) o.tente.push(eleve);
        if (arrete) o.arrete.push(eleve);
        if (parties) { o.partie.push(eleve); o.fois += parties; }
        if (tente || arrete || !gagnee) o.accroc.push(eleve);
        else o.sans.push(eleve);
      });
      return o;
    });
  }

  // Les trois listes de la carte, les plus parlantes d'abord :
  // difficiles (essayée par 3 élèves ou plus, gagnée sans accroc par moins
  // de 60 % d'entre eux), aides (J'apprends arrêté chez 2 élèves ou plus),
  // tenue (partie au retour chez 2 élèves ou plus).
  function ceQuiResiste(bilan = bilanEtoilesClasse()) {
    const taux = o => o.sans.length / o.essayee.length;
    return {
      difficiles: bilan.filter(o => o.essayee.length >= RESISTE.essayee && taux(o) * 100 < RESISTE.sansAccroc)
        .sort((p, q) => taux(p) - taux(q) || q.essayee.length - p.essayee.length || p.rang - q.rang),
      aides: bilan.filter(o => o.arrete.length >= RESISTE.plusieurs).sort((p, q) => q.arrete.length - p.arrete.length || p.rang - q.rang),
      tenue: bilan.filter(o => o.partie.length >= RESISTE.plusieurs).sort((p, q) => q.partie.length - p.partie.length || q.fois - p.fois || p.rang - q.rang)
    };
  }

  // Le tableau à télécharger : une ligne par étoile de la carte, des
  // nombres seulement — AUCUN prénom, aucun calcul tapé par un élève.
  const COLONNES_RESISTE = ["Classe", "Ligne", "Étoile", "Code", "Essayée par", "Gagnée par", "Gagnée sans accroc", "« Je tente » raté chez",
    "J’apprends arrêté chez", "Partie au retour chez", "Parties en tout", "Calculs ratés gardés"];
  function tableauResiste(bilan = bilanEtoilesClasse()) {
    const champ = v => (/[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
    const lignes = bilan.map(o => [CLASSES_ETAGES[o.etoile.etage] || "", o.etoile.ligne, nomCompetenceCalcul(o.etoile.module, o.etoile.niveau), o.etoile.cle,
      o.essayee.length, o.gagnee.length, o.sans.length, o.tente.length, o.arrete.length, o.partie.length, o.fois, o.rates.length]);
    return "\ufeff" + [COLONNES_RESISTE, ...lignes].map(l => l.map(champ).join(";")).join("\r\n") + "\r\n";
  }

  // ----- le tableau : une ligne par élève — sa ceinture, ses étoiles
  // gagnées (en tout, et par classe dessous), combien sont « à surveiller »
  // (les étoiles qui ont une raison d'« À aider »), ses séances des 4
  // dernières semaines, son dernier jour de travail.
  function dessinerTableauCalcul(corps, ecriture, lignes = eleves) {
    $("fragiles").hidden = true;
    lignes.forEach(eleve => {
      const ligne = document.createElement("tr");
      const cNom = celluleNomTexte(eleve);
      const lu = eleve.lu || {};
      const compte = compteEtoiles(lu);

      const cEtoiles = document.createElement("td");
      cEtoiles.append(el("span", `pastille ${compte.gagnees ? "p-vert" : "p-gris"}`, lu.commence ? `${compte.gagnees} / ${compte.total}` : "—"));
      // Par classe, celles où quelque chose a été fait : « CP 14/14 · CE1 20/20 ».
      const etages = lu.commence ? compte.etages.filter(e => e.touchees > 0) : [];
      if (etages.length) cEtoiles.append(el("span", "dc-paliers", etages.map(e => `${nomCourtPalier(e.etage)} ${e.gagnees}/${e.total}`).join(" · ")));

      const cSurveiller = document.createElement("td");
      cSurveiller.className = "dc-revoir";
      const surveiller = raisonsAider(lu, etageOuvertCalcul(eleve)).filter(r => r.etoile);
      if (!lu.commence) {
        cSurveiller.textContent = "—";
        cSurveiller.classList.add("sans");
      } else {
        const fort = surveiller.some(r => r.rang === 1);
        const pastille = el("span", `pastille ${surveiller.length ? (fort ? "p-rouge" : "p-orange") : "p-vert"}`,
          surveiller.length ? `${surveiller.length} à surveiller` : "0");
        if (surveiller.length) pastille.title = surveiller.map(texteRaison).join(" · ");
        cSurveiller.append(pastille);
      }

      const cSeances = document.createElement("td");
      const seances = lu.seances || {quatreSemaines: 0, semaine: 0};
      if (!lu.commence) { cSeances.textContent = "—"; cSeances.className = "sans"; }
      else {
        cSeances.append(el("b", "", String(seances.quatreSemaines)));
        if (seances.semaine) cSeances.append(document.createTextNode(` · ${seances.semaine} cette semaine`));
        // Le lundi, la semaine commence : rien en rouge (décision du 07/11).
        else if (seances.quatreSemaines && aujourdhuiSuivi() !== lundiDuJour(aujourdhuiSuivi())) cSeances.append(el("span", "alerte", "rien cette semaine"));
      }

      const cDate = document.createElement("td");
      const quand = jourCourtCalcul(lu.dernier);
      cDate.textContent = quand || "rien reçu";
      if (!quand) cDate.className = "sans";

      // Lot 4 « les ceintures » : la ceinture qu'il porte.
      const cCeinture = celluleCeinture(lu);

      // Au téléphone, « Ceinture », « À surveiller » et « Séances » se
      // cachent (le tableau tient en 356 px) : « N à surveiller » passe
      // sous le prénom.
      [cCeinture, cSurveiller, cSeances].forEach(large);
      ligne.append(cNom, cCeinture, cEtoiles, cSurveiller, cSeances, cDate);
      finirLigne(ligne, eleve, cNom);
      if (lu.commence && surveiller.length) indiceTelephone(cNom, `${surveiller.length} à surveiller`, "fort");
      corps.appendChild(ligne);
    });

    dessinerSemainesClasse();
    dessinerObjectifCalcul();
    dessinerReprendre();
    dessinerOuEnEst();
    dessinerRatesClasse();
    dessinerEvalApercu();
    $("dc-imprimer-grille").hidden = !parLaClasse("defi-calcul") && !eleves.some(e => e.lu && e.lu.commence) || !CALCUL;
    // La ligne du haut dit aussi sur quoi on compte : les étoiles que
    // l'appli propose aujourd'hui, sur celles de la carte.
    const ouvertes = lignes.length && lignes[0].lu && lignes[0].lu.ouvert ? lignes[0].lu.ouvert.total : 0;
    const total = lignes.length && lignes[0].lu ? lignes[0].lu.total : 0;
    $("resume-classe").textContent = resumeDeLaClasse(eleves, aDuTravail)
      + (ouvertes && total ? ` · ${ouvertes} étoile${ouvertes > 1 ? "s" : ""} ouverte${ouvertes > 1 ? "s" : ""} dans l’appli, sur les ${total} de la carte` : "");
    if (!CALCUL || !CALCUL_CORE) {
      messager("message-appli",
        "La progression ne peut pas être détaillée : les moteurs de Défi calcul (prof/defi_calcul_core.js et prof/defi_calcul_mon_parcours.js) n’ont pas pu être chargés — vérifie qu’ils sont bien déposés sur le serveur.",
        "erreur");
    }
    dessinerPapier();
  }

  // Lot 4 « les ceintures » : la cellule du tableau (« — » tant que rien
  // n'est reçu), et la phrase de la fiche de l'élève.
  function celluleCeinture(lu) {
    const td = document.createElement("td");
    const c = lu && lu.ceintures;
    if (!lu || !lu.commence || !c || !CALCUL_CORE || !CALCUL_CORE.CEINTURES) { td.textContent = "—"; td.className = "sans"; return td; }
    const porte = ceinturePortee(c);
    const barrettes = Math.max(0, Math.min(3, Math.floor(Number(c.barrettes) || 0)));
    const bloc = document.createElement("span");
    bloc.className = "dc-ceinture";
    const dessin = document.createElement("span");
    dessin.className = "dc-ceinture-dessin";
    dessin.replaceChildren(CALCUL_CORE.elementCeinture(document, porte, {barrettes, taille: 34}));
    const nom = document.createElement("span");
    nom.textContent = CALCUL_CORE.CEINTURES[porte].court;
    bloc.append(dessin, nom);
    td.append(bloc);
    td.title = texteCeinture(c);
    return td;
  }
  function texteCeinture(c) {
    if (!c || !CALCUL_CORE || !CALCUL_CORE.CEINTURES) return "";
    const porte = ceinturePortee(c);
    const date = porte && Array.isArray(c.dates) ? jourCourtCalcul(c.dates[porte - 1]) : "";
    const barrettes = Math.max(0, Math.min(3, Math.floor(Number(c.barrettes) || 0)));
    return [CALCUL_CORE.CEINTURES[porte].nom + (date ? `, gagnée le ${date}` : ""),
      c.prochaine && barrettes ? `${barrettes} barrette${barrettes > 1 ? "s" : ""} vers la ${CALCUL_CORE.CEINTURES[c.prochaine].nom.toLowerCase()}` : ""].filter(Boolean).join(" · ");
  }

  // « CP », « CE1 », … « 6e » : l'étage, en un mot, sous le compte.
  function nomCourtPalier(numero) {
    return CLASSES_ETAGES[numero] || `palier ${numero}`;
  }

  // « ven. 27/11 » : le dernier jour de travail, une date du parcours.
  function jourCourtCalcul(jour) {
    if (!jour) return "";
    const date = new Date(String(jour) + "T12:00:00Z");
    if (isNaN(date)) return "";
    return date.toLocaleDateString("fr-FR", {timeZone: "Indian/Reunion", weekday: "short", day: "2-digit", month: "2-digit"});
  }

  // ----- « Notre classe, ensemble » : les étoiles gagnées de tout le monde,
  // sur toutes les étoiles de la carte, et combien ont fait une séance cette
  // semaine. Aucun nom ; CACHÉE tant qu'aucune étoile n'est gagnée dans la
  // classe (une barre vide n'est pas un objectif).
  function objectifCalcul() {
    if (!CALCUL || !eleves.length) return null;
    const lus = eleves.map(eleve => eleve.lu).filter(lu => lu && lu.lisible);
    const parEleve = etoilesDuPlan().length;
    return {
      fait: lus.reduce((somme, lu) => somme + compteEtoiles(lu).gagnees, 0),
      total: eleves.length * parEleve,
      semaine: lus.filter(lu => lu.seances.semaine > 0).length,
      seances: lus.reduce((somme, lu) => somme + lu.seances.semaine, 0)
    };
  }

  const nombreFr = n => Number(n).toLocaleString("fr-FR");

  function dessinerObjectifCalcul() {
    const bloc = $("objectif");
    const objectif = objectifCalcul();
    const lignes = $("objectif-lignes");
    lignes.textContent = "";
    if (!objectif || !objectif.total || !objectif.fait) { bloc.hidden = true; return; }
    const part = Math.max(0, Math.min(1, objectif.fait / objectif.total));
    $("objectif-barre").style.width = `${Math.round(part * 100)}%`;
    $("objectif-compte").textContent = `Ensemble : ${nombreFr(objectif.fait)} étoile${objectif.fait > 1 ? "s" : ""} sur ${nombreFr(objectif.total)}`;
    const li = document.createElement("li");
    const morceau = (texte, fort) => {
      const span = document.createElement("span");
      span.className = "insecable";
      span.append(document.createTextNode(texte));
      const b = document.createElement("b");
      b.textContent = fort;
      span.append(b);
      return span;
    };
    li.append(morceau("Cette semaine : ", `${objectif.semaine} élève${objectif.semaine > 1 ? "s" : ""} sur ${eleves.length}`),
      document.createTextNode(" · "), morceau("", `${objectif.seances} séance${objectif.seances > 1 ? "s" : ""}`));
    lignes.appendChild(li);
    bloc.hidden = false;
  }

  // « Copier la liste » : le texte dans le presse-papiers ; le bouton dit
  // « Copié » deux secondes, sans changer de largeur (rien ne bouge).
  function boutonCopier(texteDe) {
    const bouton = el("button", "secondaire dc-copier", "Copier la liste");
    bouton.type = "button";
    bouton.addEventListener("click", evenement => {
      evenement.stopPropagation();
      const texte = texteDe();
      try { if (navigator.clipboard) navigator.clipboard.writeText(texte); } catch (_) { /* le presse-papiers refusé : rien */ }
      bouton.textContent = "Copié ✓";
      setTimeout(() => { bouton.textContent = "Copier la liste"; }, 2000);
    });
    return bouton;
  }

  // Les prénoms d'un « 18 élèves sur 24 », par-dessus la page, avec
  // « Copier la liste ».
  function popPrenoms(titre, groupes) {
    return pop => {
      pop.append(el("strong", "", titre));
      const tous = [];
      groupes.forEach(([mot, liste]) => {
        const qui = ordreDeLaFeuille(liste);
        if (!qui.length) return;
        const p = prenomsEnLiens(qui);
        if (mot) p.prepend(el("b", "", `${mot} (${qui.length}) : `));
        pop.append(p);
        qui.forEach(eleve => { if (!tous.includes(eleve)) tous.push(eleve); });
      });
      const pied = el("p", "dc-pop-pied");
      pied.append(boutonCopier(() => tous.map(eleve => nomAffiche(eleve) || "sans prénom").join("\n")));
      pop.append(pied);
    };
  }

  // « Ce qui résiste » : trois listes d'étoiles, chacune avec un vrai
  // calcul raté de la classe (sans dire de qui) et « ouvrir en classe ».
  // Aucun prénom n'est écrit dans la carte : les nombres les ouvrent
  // par-dessus la page. `resisteTout` : chaque liste en entier.
  let resisteTout = false;
  function dessinerReprendre() {
    const bloc = $("dc-reprendre");
    const corps = $("dc-reprendre-corps");
    corps.textContent = "";
    garderPopEleves();
    if (!CALCUL || !CALCUL_CORE) { bloc.hidden = true; return; }
    const bilan = bilanEtoilesClasse();
    const r = ceQuiResiste(bilan);
    if (!bilan.some(o => o.essayee.length)) { bloc.hidden = true; return; }
    const item = (o, mots, texteBouton, groupes) => {
      const li = el("li", "");
      const tete = el("div", "dc-tete-erreur");
      const quoi = el("span", "");
      const nom = majuscule(nomCompetenceCalcul(o.etoile.module, o.etoile.niveau));
      quoi.append(el("b", "", nom), el("small", "", `${CLASSES_ETAGES[o.etoile.etage] || ""} · ${o.etoile.ligne} · ${mots}`));
      tete.append(quoi, boutonNombre(texteBouton, popPrenoms(nom, groupes)));
      li.append(tete);
      if (o.rates.length) {
        const ul = el("ul", "dc-rates dcr-rate");
        const ligne = ligneRate(o.rates[0], {etoile: false});
        if (o.rates.length > 1) ligne.append(el("small", "", `${pluriel(o.rates.length, "calcul raté gardé", "calculs ratés gardés")} sur cette étoile`));
        ul.append(ligne);
        li.append(ul);
      }
      li.append(lienOuvrirEnClasse(o.etoile.module, o.etoile.niveau));
      return li;
    };
    const liste = (titre, sous, etoiles, dessiner) => {
      if (!etoiles.length) return 0;
      const p = el("p", "dc-sous-titre", titre);
      p.append(el("small", "", ` · ${sous}`));
      const ul = el("ul", "dc-cartes-erreurs");
      (resisteTout ? etoiles : etoiles.slice(0, RESISTE.montrees)).forEach(o => ul.append(dessiner(o)));
      corps.append(p, ul);
      return Math.max(0, etoiles.length - RESISTE.montrees);
    };
    let cachees = 0;
    cachees += liste("Les étoiles difficiles à gagner", "peu la gagnent sans rater « Je tente » ni arrêter J’apprends", r.difficiles,
      o => item(o, `gagnée sans accroc : ${o.sans.length} sur ${o.essayee.length}`, `Essayée par ${pluriel(o.essayee.length, "élève")}`,
        [["Avec un accroc, ou pas encore gagnée", o.accroc], ["Gagnée sans accroc", o.sans]]));
    cachees += liste("Les aides qui ne suffisent pas", "J’apprends arrêté sans réussir, chez plusieurs élèves", r.aides,
      o => item(o, `essayée par ${pluriel(o.essayee.length, "élève")}`, `Arrêté chez ${pluriel(o.arrete.length, "élève")}`, [["J’apprends arrêté", o.arrete]]));
    cachees += liste("Les étoiles qui ne tiennent pas", "gagnées, puis parties au retour", r.tenue,
      o => item(o, `partie ${foisFiche(o.fois)} en tout`, `Partie chez ${pluriel(o.partie.length, "élève")}`, [["Partie au retour", o.partie]]));
    if (!r.difficiles.length && !r.aides.length && !r.tenue.length) corps.append(el("p", "sous", "Rien ne résiste à plusieurs élèves pour l’instant."));
    const pied = el("div", "dc-pied dcr-pied");
    if (cachees || resisteTout) {
      const tout = el("button", "secondaire", resisteTout ? "Moins d’étoiles" : `Voir les ${pluriel(cachees, "autre étoile", "autres étoiles")}`);
      tout.type = "button";
      tout.addEventListener("click", () => { resisteTout = !resisteTout; dessinerReprendre(); });
      pied.append(tout);
    }
    const bouton = el("button", "secondaire", "Télécharger le tableau (sans aucun prénom)");
    bouton.type = "button";
    bouton.id = "dc-resiste-telecharger";
    bouton.title = `Les ${bilan.length} étoiles, une ligne chacune, des nombres seulement : à ouvrir dans un tableur, ou à envoyer pour améliorer l’appli`;
    bouton.addEventListener("click", () => telechargerTexte(`defi-calcul-ce-qui-resiste-${aujourdhuiSuivi()}.csv`, tableauResiste(bilanEtoilesClasse())));
    pied.append(bouton);
    const sur = elevesDeLOnglet().length;
    const recus = parcoursRecusCalcul();
    corps.append(pied, el("p", "sous dc-note-bas", `${recus === sur ? "" : `compté sur ${pluriel(recus, "parcours reçu", "parcours reçus")} (${pluriel(sur, "élève")} dans la classe) · `}toucher « … élèves » : les prénoms, et « Copier la liste »`));
    bloc.hidden = false;
  }

  // Combien de fois, tel que le moteur le garde (correctif du lot « le prof
  // et le serveur », relecture Codex). Les arrêts de J'apprends se comptent
  // exactement jusqu'à 6 ; au-delà, le moteur recycle son compteur (9, puis
  // 7, 8, 9…) : « 7 fois ou plus ». Les pertes s'arrêtent à 3 : « 3 fois ou
  // plus ».
  function foisArrets(n) {
    return n >= 7 ? "7 fois ou plus" : `${n} fois`;
  }
  function foisPertes(n) {
    return n >= 3 ? "3 fois ou plus" : `${n} fois`;
  }

  // Les parcours reçus de l'onglet : les élèves dont quelque chose est
  // arrivé (ce que la fiche appelle autrement « Rien reçu pour l'instant »).
  function parcoursRecusCalcul() {
    return elevesDeLOnglet().filter(eleve => eleve.lu && eleve.lu.lisible && eleve.lu.commence).length;
  }

  // Ce que l'appli va faire d'une étoile qui coince (les règles du lot P1,
  // § 10 de defi-calcul-parcours-DECISIONS-26-11.md) : `e`, l'étoile lue
  // (etoileDe).
  function suiteCalcul(e) {
    const aujourdhui = CALCUL ? CALCUL.jourLocal() : "";
    const quand = jour => (jour && CALCUL && jour === CALCUL.ajouterJours(aujourdhui, 1) ? "demain" : jour && jour > aujourdhui ? `le ${jourCourtCalcul(jour)}` : "");
    // Lot « le prof et le serveur » (29/11/2026, décisions du 28 et du
    // 29/11) : plus d'attente de 7 jours après trois arrêts — « à voir
    // en classe » reste un signal, avec le vrai nombre
    // d'arrêts (avant : toujours « 3 fois ») ; un retour raté (deux calculs
    // faux) fait partir l'étoile tout de suite ; « Je tente » est libre.
    if (e.etat === "classe") {
      if (e.arrets >= 3) return `J’apprends arrêté ${foisArrets(e.arrets)} : à voir en classe`;
      return `perdue ${foisPertes(e.perdues || 3)} : à voir en classe`;
    }
    // (Lot « les retours », relecture Codex : depuis le lot, seule une sorte
    // ratée puis retrouvée met l'étoile dans cet état — elle ne descend pas.)
    if (e.etat === "rate") return `une sorte ratée puis retrouvée · l’étoile reste et revient ${quand(e.echeance) || "à sa prochaine séance"} pour cette sorte ; deux erreurs de suite, elle part`;
    if (e.etat === "perdue") return `perdue au retour (retour raté : deux calculs faux) · à regagner à « Je tente » (J’apprends pour revoir)${e.perdues > 1 ? ` · perdue ${foisPertes(e.perdues)}` : ""}`;
    if (e.etat === "essai") {
      // (Le moteur compte les essais ratés jusqu'à 2 : au-delà, il en reste 2.)
      if (e.tentes >= 2) return `« Je tente » : 2 essais ratés ou plus${e.tenteLe ? `, le dernier le ${jourCourtCalcul(e.tenteLe)}` : ""}`;
      const morceaux = [];
      if (e.tentes) morceaux.push(`« Je tente » raté${e.tenteLe ? ` le ${jourCourtCalcul(e.tenteLe)}` : ""}`);
      if (e.arrets) morceaux.push(`J’apprends arrêté ${e.arrets} fois · au 3e arrêt, elle sera à voir en classe`);
      return morceaux.join(" · ");
    }
    return "";
  }

  // ----- Défi calcul, lot « la fiche d'un élève » (vue prof, 15/12/2026)
  //
  // La fenêtre de l'élève, refaite autour du JOURNAL DES ÉTOILES (version 25
  // du moteur, resumeProf : `gestes`) — le vrai nom de chaque étoile gagnée,
  // ratée ou partie, jour par jour. Cinq parties, de haut en bas :
  //   0. le bilan de la PÉRIODE que le professeur choisit (cette semaine,
  //      4 semaines, depuis une date, toute l'année) — une phrase — et
  //      quatre chiffres ;
  //   1. « Où ça bloque » : UNE liste, sa règle écrite, les vraies erreurs
  //      de l'élève sur l'étoile, ce que l'étoile fait retenir, « À faire » ;
  //   2. « Son année » : une colonne par semaine (étoiles gagnées, jours de
  //      travail) ;
  //   3. « Ses semaines » : une ligne par semaine de la période, le nom des
  //      étoiles gagnées, parties, pas réussies ; ouverte, ses journées et
  //      ses erreurs, rangées sous leur jour. Le temps est montré (décision
  //      du 13/12/2026, qui remplace « aucun temps » du 07/11) ;
  //   4. « Ses étoiles », chacune par son nom, ceinture par ceinture.
  // Tout est lu dans ce que le moteur rend (resumeProf) : rien n'est
  // regénéré, aucun calcul inventé. Tout est posé par createElement et
  // textContent.
  //
  // `journalDepuis` : le jour où le journal des étoiles est arrivé en ligne.
  // Avant ce jour (et avant le premier geste noté de l'élève), une journée
  // ne connaît que des nombres : elle est écrite en gris.
  // « Bloque » (décision du 13/12/2026, la règle de Défi conversions) :
  // « Je tente » raté 2 fois, ou J'apprends arrêté 3 fois, ou l'étoile
  // partie 2 fois.
  const FICHE_CALCUL = Object.freeze({journalDepuis: "2026-12-15", erreursParEtoile: 3, tentes: 2, arrets: 3, perdues: 2, causesMin: 3, causes: 3,
    semainesMax: 53, nomsParSemaine: 4});
  const GAINS_GESTES = ["gagneeTente", "gagneeApprends", "regagnee"];
  const ORDRE_GESTES_FICHE = ["partie", "tenteRate", "arrete", "gagneeTente", "gagneeApprends", "regagnee"];
  const MOTS_GESTES_FICHE = {partie: "partie au retour", tenteRate: "« Je tente » raté", arrete: "J’apprends arrêté",
    gagneeTente: "gagnée à « Je tente »", gagneeApprends: "gagnée après J’apprends", regagnee: "regagnée"};
  const foisFiche = n => (n === 1 ? "1 fois" : `${n} fois`);
  const connuFiche = v => typeof v === "number" && v >= 0;

  // Une étoile bloque-t-elle ? (`e` : etoileDe.)
  function bloqueCalcul(e) {
    return e.etat === "classe" || (e.etat === "essai" && e.tentes >= FICHE_CALCUL.tentes) || (e.etat === "perdue" && e.perdues >= FICHE_CALCUL.perdues);
  }

  // « J’apprends arrêté 3 fois, la dernière fois jeu. 10/12. » — pourquoi
  // une étoile est dans « Où ça bloque ».
  function pourquoiBloqueCalcul(e, dernierGeste, regagner) {
    const quand = jour => (jour ? `, la dernière fois ${jourCourtCalcul(jour)}` : "");
    if (regagner) {
      const partie = dernierGeste("partie");
      return `Gagnée${e.entree ? ` ${jourCourtCalcul(e.entree)}` : ""}, puis partie au retour${partie ? ` ${jourCourtCalcul(partie)}` : ""}. Elle se regagne à « Je tente ».`;
    }
    if (e.etat === "classe" && e.arrets >= FICHE_CALCUL.arrets) return `J’apprends arrêté ${foisFiche(e.arrets)}${quand(dernierGeste("arrete"))}.`;
    if (e.etat === "classe" || e.etat === "perdue") return `Partie au retour ${foisFiche(e.perdues || FICHE_CALCUL.perdues)}${quand(dernierGeste("partie"))}.`;
    return `« Je tente » raté ${FICHE_CALCUL.tentes} fois${quand(e.tenteLe || dernierGeste("tenteRate"))}.`;
  }

  // Ce que l'étoile fait retenir (la phrase « À retenir » de son J'apprends,
  // dans le noyau) ; "" quand elle n'en a pas.
  function retenirCalcul(id, niveau) {
    const fiche = CALCUL_CORE ? CALCUL_CORE.moduleDe(id) : null;
    const n = fiche && Array.isArray(fiche.niveaux) ? fiche.niveaux[niveau - 1] : null;
    return n && n.apprends && typeof n.apprends.bilan === "string" ? n.apprends.bilan : "";
  }

  // Tout ce que la fiche montre, calculé une fois (aucun DOM) :
  //  - bloque, regagner, unefois : des étoiles du plan ({cle, module, niveau,
  //    etage, ligne}) ;
  //  - jours : les jours de travail, du plus récent au plus ancien —
  //    {jour, minutes (null : pas connu), calculs, justes, avant (true : un
  //    jour d'avant le journal), lignes: [{etoile, sorte: "gain" | "perte" |
  //    "rate", mots}], faux: [étoile], premieres: [étoile], autresGagnees,
  //    parties, rates: [calcul raté]} ;
  //  - semaines : de la plus ancienne à celle d'aujourd'hui — {lundi, fin,
  //    cette, jours: [les jours de travail], minutes, calculs, justes,
  //    gagnees, parties, ratees: [étoile], autresGagnees, partiesSansNom} ;
  //  - depuis (le début du journal chez cet élève), enEst (sa classe).
  function lireFicheCalcul(lu, aujourdhui) {
    const plan = etoilesDuPlan();
    const parCle = new Map(plan.map(x => [x.cle, x]));
    const gestes = (lu.gestes || []).filter(g => g && g.jour && g.jour <= aujourdhui).map(g => ({jour: g.jour, cle: `${g.module}-${g.niveau}`, quoi: g.quoi}));
    const premierGeste = gestes.reduce((min, g) => (!min || g.jour < min ? g.jour : min), null);
    const depuis = premierGeste && premierGeste < FICHE_CALCUL.journalDepuis ? premierGeste : FICHE_CALCUL.journalDepuis;
    const bloque = [], regagner = [], unefois = [];
    plan.forEach(x => {
      const e = etoileDe(lu, x.cle);
      if (bloqueCalcul(e)) bloque.push(x);
      else if (e.etat === "perdue") regagner.push(x);
      else if (e.etat === "essai") unefois.push(x);
    });
    const seances = (lu.journal || []).filter(s => s && s.jour && s.jour <= aujourdhui);
    const rates = (lu.rates || []).filter(r => r && r.jour && r.jour <= aujourdhui);
    // Lot « le carnet de l'année » : les minutes et les calculs du jour de
    // chaque jour de travail, sur 300 jours (les séances n'en gardent que
    // 60). Le carnet recopie les séances : pour un jour, le plus grand des
    // deux.
    const carnet = new Map((lu.carnet || []).filter(c => c && c.jour && c.jour <= aujourdhui).map(c => [c.jour, c]));
    const tousLesJours = [...new Set([...seances.map(s => s.jour), ...gestes.map(g => g.jour), ...rates.map(r => r.jour), ...carnet.keys()])].sort().reverse();
    const somme = (liste, champ) => liste.reduce((t, s) => t + (connuFiche(s[champ]) ? s[champ] : 0), 0);
    const jours = tousLesJours.map(jour => {
      const s = seances.filter(x => x.jour === jour);
      const ce = gestes.filter(g => g.jour === jour);
      const c = carnet.get(jour);
      const auCarnet = champ => (c && connuFiche(c[champ]) ? c[champ] : null);
      const minutesSeances = s.some(x => connuFiche(x.minutes)) ? somme(s, "minutes") : null;
      const minutes = auCarnet("minutes") === null ? minutesSeances : Math.max(auCarnet("minutes"), minutesSeances || 0);
      const calculs = Math.max(somme(s, "calculs"), auCarnet("calculs") || 0);
      const o = {jour, minutes, calculs,
        justes: Math.min(Math.max(somme(s, "justes"), auCarnet("justes") || 0), calculs), avant: jour < depuis, lignes: [], faux: [], premieres: [], autresGagnees: 0, parties: 0,
        rates: rates.filter(r => r.jour === jour)};
      if (!o.avant) {
        // Une ligne par étoile et par jour : tout ce qui lui est arrivé ce
        // jour-là ; le signe est celui de la fin (gagnée, sinon partie,
        // sinon ratée).
        const parEtoile = new Map();
        ORDRE_GESTES_FICHE.forEach(quoi => ce.filter(g => g.quoi === quoi).forEach(g => { const l = parEtoile.get(g.cle) || []; l.push(quoi); parEtoile.set(g.cle, l); }));
        parEtoile.forEach((liste, cle) => {
          const etoile = parCle.get(cle);
          if (!etoile) return;
          const n = {};
          liste.forEach(quoi => { n[quoi] = (n[quoi] || 0) + 1; });
          const gain = liste.some(quoi => GAINS_GESTES.includes(quoi));
          o.lignes.push({etoile, sorte: gain ? "gain" : liste.includes("partie") ? "perte" : "rate",
            mots: ORDRE_GESTES_FICHE.filter(quoi => n[quoi]).map(quoi => MOTS_GESTES_FICHE[quoi] + (n[quoi] > 1 ? ` ${n[quoi]} fois` : "")).join(", puis ")});
        });
        const rang = {perte: 0, rate: 1, gain: 2};
        o.lignes.sort((p, q) => rang[p.sorte] - rang[q.sorte]);
        o.faux = [...new Set(ce.filter(g => g.quoi === "rateRetour").map(g => g.cle))].filter(cle => !parEtoile.has(cle)).map(cle => parCle.get(cle)).filter(Boolean);
      } else {
        // Avant le journal : les étoiles gagnées pour la première fois ce
        // jour-là (leur jour est gardé), et les nombres de la séance.
        o.premieres = plan.filter(x => etoileDe(lu, x.cle).entree === jour);
        o.autresGagnees = Math.max(0, somme(s, "nouveautes") + somme(s, "prouvees") - o.premieres.length);
        o.parties = somme(s, "rouges");
      }
      return o;
    });
    // Les semaines, de la première connue à celle d'aujourd'hui (53 au
    // plus). Une étoile y est rangée d'après ce qui lui est arrivé en
    // DERNIER dans la semaine : gagnée, partie, ou pas réussie.
    const lundi = lundiDuJour(aujourdhui);
    const semaines = [];
    const premierLundi = jours.length ? lundiDuJour(jours[jours.length - 1].jour) : lundi;
    for (let debut = lundi; debut >= premierLundi && semaines.length < FICHE_CALCUL.semainesMax; debut = jourPlus(debut, -7)) {
      const fin = jourPlus(debut, 6);
      semaines.unshift(semaineCalcul(jours.filter(j => j.jour >= debut && j.jour <= fin), debut, fin, debut === lundi));
    }
    // Où l'élève en est sur la carte : la classe de sa première étoile pas
    // encore gagnée.
    const reste = plan.find(x => !gagneeGrille(etoileDe(lu, x.cle).etat));
    return {
      bloque, regagner, unefois, jours, depuis, semaines,
      dernierGeste: (cle, quoi) => gestes.filter(g => g.cle === cle && g.quoi === quoi).map(g => g.jour).sort().pop() || null,
      enEst: reste ? reste.etage : null
    };
  }

  // ----- La période : un seul réglage pour la fiche (et, au lot suivant,
  // pour la classe). « 4 semaines » : cette semaine et les trois d'avant.
  const PERIODES_CALCUL = [["semaine", "Cette semaine"], ["4", "4 semaines"], ["depuis", "Depuis le…"], ["annee", "Toute l’année"]];
  let periodeCalcul = {sorte: "4", depuis: ""};
  const jourValideCalcul = jour => /^\d{4}-\d{2}-\d{2}$/.test(jour || "") && !isNaN(new Date(`${jour}T12:00:00Z`));
  // Le premier jour de la période ("" : depuis le début) et ses mots.
  function periodeDeCalcul(aujourdhui) {
    const lundi = lundiDuJour(aujourdhui);
    if (periodeCalcul.sorte === "semaine") return {debut: lundi, mots: "Cette semaine"};
    if (periodeCalcul.sorte === "annee") return {debut: "", mots: "Depuis le début"};
    if (periodeCalcul.sorte === "depuis" && jourValideCalcul(periodeCalcul.depuis) && periodeCalcul.depuis <= aujourdhui) {
      return {debut: periodeCalcul.depuis, mots: `Depuis le ${jourCourtCalcul(periodeCalcul.depuis)}`};
    }
    return {debut: jourPlus(lundi, -21), mots: "Sur les 4 dernières semaines"};
  }

  // Les quatre boutons, et la date de « Depuis le… ».
  function boutonsPeriodeCalcul(aujourdhui, redessiner) {
    const zone = el("div", "dcf-per");
    zone.setAttribute("role", "group");
    zone.setAttribute("aria-label", "La période du bilan");
    PERIODES_CALCUL.forEach(([sorte, mots]) => {
      const bouton = el("button", "", mots);
      bouton.type = "button";
      bouton.setAttribute("aria-pressed", periodeCalcul.sorte === sorte ? "true" : "false");
      bouton.addEventListener("click", () => {
        periodeCalcul = {sorte, depuis: periodeCalcul.depuis || jourPlus(lundiDuJour(aujourdhui), -21)};
        redessiner();
      });
      zone.append(bouton);
    });
    if (periodeCalcul.sorte === "depuis") {
      const date = document.createElement("input");
      date.type = "date";
      date.max = aujourdhui;
      date.value = jourValideCalcul(periodeCalcul.depuis) ? periodeCalcul.depuis : "";
      date.setAttribute("aria-label", "Depuis quel jour");
      date.addEventListener("change", () => { if (jourValideCalcul(date.value)) { periodeCalcul = {sorte: "depuis", depuis: date.value}; redessiner(); } });
      zone.append(date);
    }
    return zone;
  }

  // Le bilan de la période : ses jours de travail, son temps, ses étoiles
  // gagnées et parties (rangées d'après ce qui leur est arrivé en dernier).
  function bilanPeriodeCalcul(f, debut) {
    const jours = f.jours.filter(j => j.jour >= debut);
    const fins = new Map();
    jours.slice().reverse().forEach(j => { j.lignes.forEach(l => fins.set(l.etoile.cle, l.sorte)); j.premieres.forEach(x => fins.set(x.cle, "gain")); });
    const compte = sorte => [...fins.values()].filter(s => s === sorte).length;
    return {jours: jours.length, semaines: new Set(jours.map(j => lundiDuJour(j.jour))).size,
      minutes: jours.some(j => j.minutes !== null) ? jours.reduce((t, j) => t + (j.minutes || 0), 0) : null,
      gagnees: compte("gain") + jours.reduce((t, j) => t + j.autresGagnees, 0), parties: compte("perte") + jours.reduce((t, j) => t + j.parties, 0)};
  }

  // « 1 h 05 », « 12 min » : un temps de travail.
  function dureeFicheCalcul(minutes) {
    return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}` : `${minutes} min`;
  }

  // La phrase du haut : le bilan de la période, puis ce qui bloque. Des
  // règles simples, les mêmes pour tous (aucun accord au masculin ou au
  // féminin).
  function phraseFicheCalcul(f, periode, bilan) {
    const p = el("p", "dcf-bref");
    const dernier = f.jours.length ? f.jours[0].jour : null;
    p.append(el("b", "", periode.mots), document.createTextNode(" : "));
    if (!bilan.jours) p.append(el("b", "", "aucun jour de travail"), document.createTextNode(` (dernière fois ${dernier ? jourCourtCalcul(dernier) : "jamais"}). `));
    else {
      p.append(el("b", "", `${pluriel(bilan.jours, "jour")} de travail`),
        document.createTextNode(`${bilan.semaines > 1 ? ` sur ${bilan.semaines} semaines` : ""}${bilan.minutes !== null ? `, ${dureeFicheCalcul(bilan.minutes)} en tout` : ""}, `),
        el("b", "", bilan.gagnees ? pluriel(bilan.gagnees, "étoile gagnée", "étoiles gagnées") : "aucune étoile gagnée"),
        document.createTextNode(`${bilan.parties ? `, ${pluriel(bilan.parties, "partie")}` : ""}. `));
    }
    if (f.bloque.length) {
      const x = f.bloque[0];
      p.append(el("b", "", `Bloque sur ${pluriel(f.bloque.length, "étoile")}`),
        document.createTextNode(` : commencer par « ${nomCompetenceCalcul(x.module, x.niveau)} » (${CLASSES_ETAGES[x.etage] || ""}).`));
    } else if (f.regagner.length) p.append(document.createTextNode(`${pluriel(f.regagner.length, "étoile partie", "étoiles parties")} au retour, à regagner.`));
    else p.append(document.createTextNode("Rien ne bloque."));
    return p;
  }

  // Une étoile de « Où ça bloque » : son nom, où elle est, pourquoi, les
  // dernières vraies erreurs de l'élève, ce qu'elle fait retenir, « À faire ».
  function carteBloqueCalcul(lu, f, x, regagner) {
    const e = etoileDe(lu, x.cle);
    const li = el("li", `dcf-carte${regagner ? " regagner" : ""}`);
    li.append(el("b", "", nomCompetenceCalcul(x.module, x.niveau)), document.createTextNode(" "), lienOuvrirEnClasse(x.module, x.niveau),
      el("span", "dcf-ou", `${CLASSES_ETAGES[x.etage] || ""} · ${x.ligne}`),
      el("span", "dcf-pourquoi", pourquoiBloqueCalcul(e, quoi => f.dernierGeste(x.cle, quoi), regagner)));
    const rates = (lu.rates || []).filter(r => r.module === x.module && r.niveau === x.niveau);
    if (rates.length) {
      li.append(el("span", "dcf-sous", `Ses erreurs sur cette étoile${rates.length > FICHE_CALCUL.erreursParEtoile ? ` · les ${FICHE_CALCUL.erreursParEtoile} dernières sur ${rates.length}` : ""}`));
      const ul = el("ul", "dc-rates");
      rates.slice(0, FICHE_CALCUL.erreursParEtoile).forEach(r => ul.append(ligneRate(r, {etoile: false, jour: true})));
      li.append(ul);
    } else li.append(el("span", "dcf-sous dcf-leger", "Aucune de ses erreurs sur cette étoile n’est gardée (les 100 dernières)."));
    const regle = retenirCalcul(x.module, x.niveau);
    if (regle) {
      const retenir = el("span", "dcf-retenir");
      retenir.append(el("i", "", "Ce que l’étoile fait retenir : "), document.createTextNode("« "));
      ecrireCalculProf(retenir, regle);
      retenir.append(document.createTextNode(" »"));
      li.append(retenir);
    }
    if (!regagner) {
      const afaire = el("span", "dcf-afaire");
      afaire.append(el("b", "", "À faire : "), document.createTextNode(regle
        ? "ouvrir l’étoile en classe et refaire J’apprends ensemble, en faisant dire la phrase à retenir."
        : "ouvrir l’étoile en classe et refaire J’apprends ensemble."));
      li.append(afaire);
    }
    return li;
  }

  // Une journée : « jeu. 10/12 · 12 min », puis son travail, étoile par
  // étoile, et ses erreurs de ce jour-là (repliées, sauf la plus récente).
  function ligneJourCalcul(j, ouvert) {
    const tr = el("tr", j.avant ? "dcf-avant" : "");
    const jour = el("td", "dcf-j", jourCourtCalcul(j.jour));
    jour.append(el("small", "", j.minutes !== null ? ` · ${dureeFicheCalcul(j.minutes)}` : ""));
    const travail = el("td", "");
    const evenement = (classe, signe, ...enfants) => { const s = el("span", `dcf-ev ${classe}`); s.append(el("i", "", signe), ...enfants); travail.append(s); };
    const texte = t => document.createTextNode(t);
    if (j.calculs) evenement(`calc${j.justes * 2 < j.calculs ? " faible" : ""}`, "·", texte("Calculs du jour : "), el("b", "", `${j.justes} juste${j.justes > 1 ? "s" : ""} sur ${j.calculs}`));
    const SIGNES = {gain: "★", perte: "↓", rate: "✗"};
    j.lignes.forEach(l => evenement(l.sorte, SIGNES[l.sorte], lienEtoileCalcul(l.etoile), texte(` : ${l.mots}`)));
    if (j.faux.length) evenement("calc", "~", texte("Un faux au retour, puis juste : "), liensEtoilesCalcul(j.faux));
    j.premieres.forEach(x => evenement("gain", "★", texte("Gagnée : "), lienEtoileCalcul(x)));
    const pasGarde = () => el("span", "dcf-qui", " (le nom n’était pas encore gardé)");
    if (j.autresGagnees) evenement("gain", "★", texte(pluriel(j.autresGagnees, "autre étoile gagnée", "autres étoiles gagnées")), pasGarde());
    if (j.parties) evenement("perte", "↓", texte(`${pluriel(j.parties, "étoile partie", "étoiles parties")} au retour`), pasGarde());
    if (j.rates.length) {
      const details = el("details", "dcf-err");
      details.open = Boolean(ouvert);
      details.append(el("summary", "", `Ses ${pluriel(j.rates.length, "erreur")} ce jour-là`.replace(/^Ses 1 erreur/, "Son erreur")));
      const ul = el("ul", "dc-rates");
      j.rates.forEach(r => ul.append(ligneRate(r, {lien: true})));
      details.append(ul);
      travail.append(details);
    }
    if (!travail.childNodes.length) travail.textContent = "—";
    tr.append(jour, el("td", "dcf-t", j.minutes !== null ? dureeFicheCalcul(j.minutes) : "—"), travail);
    return tr;
  }

  // « Son année » : une colonne par semaine — la hauteur, ses étoiles
  // gagnées ; dessous, ses jours de travail.
  function anneeCalcul(f) {
    const bloc = el("div", "dc-bloc");
    const h3 = el("h3", "", "Son année ");
    h3.append(el("small", "", "· une colonne par semaine : les étoiles gagnées, les jours de travail"));
    bloc.append(h3);
    const gagneesDe = s => s.gagnees.length + s.autresGagnees;
    const max = Math.max(1, ...f.semaines.map(gagneesDe));
    const colonnes = el("ol", "dcf-annee");
    f.semaines.forEach(s => {
      const n = gagneesDe(s);
      const colonne = el("li", `${s.jours.length ? "" : "vide"}${s.cette ? " cette" : ""}`.trim());
      const barre = el("i", "");
      barre.style.height = `${Math.round(52 * n / max)}px`;
      colonne.title = `Semaine du ${jourCourtChiffres(s.lundi)} : ${pluriel(s.jours.length, "jour")} de travail, ${pluriel(n, "étoile gagnée", "étoiles gagnées")}`;
      colonne.append(el("b", "", n ? `+${n}` : "·"), barre, el("span", "", jourCourtChiffres(s.lundi)), el("u", "", `${s.jours.length} j`));
      colonnes.append(colonne);
    });
    bloc.append(colonnes);
    // Beaucoup de semaines : la bande défile, la plus récente est en vue.
    requestAnimationFrame(() => { colonnes.scrollLeft = colonnes.scrollWidth; });
    return bloc;
  }

  // Une semaine de la fiche, d'après ses journées (`dedans`, la plus
  // récente d'abord). Une étoile y est rangée d'après ce qui lui est arrivé
  // en DERNIER dans la semaine : gagnée, partie, ou pas réussie.
  function semaineCalcul(dedans, lundi, fin, cette) {
    const fins = new Map();
    dedans.slice().reverse().forEach(j => { j.lignes.forEach(l => fins.set(l.etoile.cle, l)); j.premieres.forEach(x => fins.set(x.cle, {etoile: x, sorte: "gain"})); });
    const de = sorte => [...fins.values()].filter(l => l.sorte === sorte).map(l => l.etoile);
    return {lundi, fin, cette, jours: dedans, minutes: dedans.some(j => j.minutes !== null) ? dedans.reduce((t, j) => t + (j.minutes || 0), 0) : null,
      calculs: dedans.reduce((t, j) => t + j.calculs, 0), justes: dedans.reduce((t, j) => t + j.justes, 0),
      gagnees: de("gain"), parties: de("perte"), ratees: de("rate"),
      autresGagnees: dedans.reduce((t, j) => t + j.autresGagnees, 0), partiesSansNom: dedans.reduce((t, j) => t + j.parties, 0)};
  }

  // « ★ 2 gagnées : Table de 2 · Table de 5 » — une ligne d'une semaine.
  function ligneSemaineCalcul(classe, signe, titre, etoiles, enPlus) {
    const s = el("span", `dcf-ev ${classe}`);
    const noms = etoiles.slice(0, FICHE_CALCUL.nomsParSemaine);
    const autres = Math.max(0, etoiles.length - FICHE_CALCUL.nomsParSemaine) + enPlus;
    s.append(el("i", "", signe), el("b", "", titre));
    if (noms.length) s.append(document.createTextNode(" : "), liensEtoilesCalcul(noms));
    if (autres) s.append(document.createTextNode(`${noms.length ? " · et " : " : "}${pluriel(autres, "autre")}`));
    return s;
  }

  // « Ses semaines » : celles de la période, la plus récente d'abord. Une
  // semaine se touche : ses journées, et ses erreurs sous leur jour. La
  // première semaine où l'élève a travaillé est ouverte.
  function semainesCalcul(f, periode) {
    const bloc = el("div", "dc-bloc");
    const h3 = el("h3", "", "Ses semaines ");
    h3.append(el("small", "", "· toucher une semaine : ses journées et ses erreurs"));
    bloc.append(h3);
    // (Lot « petits défauts d'écran », 19/12/2026, relecture Codex du
    // 17/12 : « Depuis le jeudi 10 » — la semaine du lundi 7 ne garde que
    // ses journées depuis le 10, et ses comptes avec elles.)
    const semaines = f.semaines.filter(s => s.fin >= periode.debut)
      .map(s => (periode.debut && s.lundi < periode.debut ? Object.assign(semaineCalcul(s.jours.filter(j => j.jour >= periode.debut), s.lundi, s.fin, s.cette), {depuis: periode.debut}) : s)).reverse();
    if (!semaines.some(s => s.jours.length)) { bloc.append(paragrapheVide("Aucun jour de travail sur cette période.")); return bloc; }
    const tete = el("div", "dcf-sem-tete");
    ["Semaine", "Jours", "Temps", "Ses étoiles"].forEach(t => tete.append(el("span", "", t)));
    bloc.append(tete);
    let ouverte = false;
    semaines.forEach(s => {
      const details = el("details", "dcf-sem");
      const resume = el("summary", "");
      const cases = el("ol", "cv-fe-jours");
      for (let k = 0; k < 7; k += 1) {
        const jour = jourPlus(s.lundi, k);
        // (Relecture Codex du 19/12 : un jour d'avant « Depuis le… » n'est
        // pas un jour sans travail — il est barré, hors de la période.)
        const hors = s.depuis && jour < s.depuis;
        const li = el("li", hors ? "hors" : s.jours.some(j => j.jour === jour) ? "oui" : "", "LMMJVSD".charAt(k));
        if (hors) li.title = "hors de la période";
        cases.append(li);
      }
      const quoi = el("span", "dcf-sem-quoi");
      const gagnees = s.gagnees.length + s.autresGagnees, parties = s.parties.length + s.partiesSansNom;
      if (gagnees) quoi.append(ligneSemaineCalcul("gain", "★", pluriel(gagnees, "gagnée"), s.gagnees, s.autresGagnees));
      if (parties) quoi.append(ligneSemaineCalcul("perte", "↓", pluriel(parties, "partie"), s.parties, s.partiesSansNom));
      if (s.ratees.length) quoi.append(ligneSemaineCalcul("rate", "✗", s.ratees.length > 1 ? "pas réussies" : "pas réussie", s.ratees, 0));
      if (!s.jours.length) quoi.append(el("span", "dcf-qui", "pas de travail"));
      else if (!quoi.childNodes.length) quoi.append(el("span", "dcf-qui", s.calculs ? `calculs du jour : ${s.justes} juste${s.justes > 1 ? "s" : ""} sur ${s.calculs}` : "aucune étoile gagnée ni partie"));
      const nom = el("span", "dcf-sem-nom", `du ${jourCourtChiffres(s.depuis || s.lundi)} au ${jourCourtChiffres(s.fin)}`);
      if (s.cette) nom.append(el("small", "", "cette semaine"));
      resume.append(nom, cases, el("span", "dcf-sem-temps", s.minutes !== null && s.jours.length ? dureeFicheCalcul(s.minutes) : "—"), quoi);
      details.append(resume);
      if (s.jours.length) {
        const table = el("table", "dcf-jours");
        const tbody = document.createElement("tbody");
        s.jours.forEach(j => tbody.append(ligneJourCalcul(j, false)));
        table.append(tbody);
        details.append(table);
        if (!ouverte) { details.open = true; ouverte = true; }
      } else details.classList.add("vide");
      bloc.append(details);
    });
    if (semaines.some(s => s.jours.some(j => j.avant))) {
      bloc.append(el("p", "dcf-note", `Le nom des étoiles est noté jour par jour depuis le ${jourCourtCalcul(f.depuis)}. Avant (jours en gris) : seulement ce que l’appli gardait déjà.`));
    }
    return bloc;
  }

  // L'étoile à ouvrir pour une ligne d'étoiles (un module) : la première,
  // dans l'ordre de ses niveaux, que l'élève n'a pas encore « tenue » ; la
  // première s'il les tient toutes.
  function niveauAOuvrirCalcul(lu, module) {
    const niveaux = etoilesDuPlan().filter(x => x.module === module).map(x => x.niveau).sort((a, b) => a - b);
    return niveaux.find(n => etoileDe(lu, `${module}-${n}`).etat !== "tenu") || niveaux[0] || 1;
  }

  // « Toutes ses erreurs » (16/12/2026, demande de Gwenaël : « avant,
  // j'avais toutes les erreurs à la suite ») : ses calculs ratés gardés (les
  // 100 derniers), du plus récent au plus ancien, en une seule liste
  // repliée — les semaines les montrent aussi, sous leur jour.
  function toutesErreursCalcul(lu, aujourdhui) {
    const rates = (lu.rates || []).filter(r => r && r.jour && r.jour <= aujourdhui)
      .sort((p, q) => (p.jour < q.jour ? 1 : p.jour > q.jour ? -1 : (q.minute || 0) - (p.minute || 0)));
    if (!rates.length) return null;
    const details = el("details", "dcf-toutes");
    const resume = el("summary", "");
    resume.append(el("b", "", "Toutes ses erreurs"), el("span", "dcf-qui", ` · ${pluriel(rates.length, "calcul raté gardé", "calculs ratés gardés")}, du plus récent au plus ancien`));
    const ul = el("ul", "dc-rates");
    rates.forEach(r => ul.append(ligneRate(r, {jour: true, lien: true})));
    details.append(resume, ul);
    return details;
  }

  // « Ce qui revient dans ses erreurs » : ses causes d'erreur les plus
  // fréquentes (depuis le début : le parcours n'en garde pas le jour).
  function revientCalcul(lu) {
    const causes = (lu.causes || []).filter(c => c.n >= FICHE_CALCUL.causesMin && nomCauseCalcul(c.module, c.cause)).slice(0, FICHE_CALCUL.causes);
    if (!causes.length) return null;
    const revient = el("div", "dcf-revient");
    revient.append(el("b", "", "Ce qui revient dans ses erreurs"), el("span", "dcf-qui", " · depuis le début"));
    const ul = document.createElement("ul");
    causes.forEach(c => {
      const li = document.createElement("li");
      li.append(el("b", "", nomCauseCalcul(c.module, c.cause)), document.createTextNode(` · ${foisFiche(c.n)} · dans « ${nomModuleCalcul(c.module)} » `),
        lienOuvrirEnClasse(c.module, niveauAOuvrirCalcul(lu, c.module)));
      ul.append(li);
    });
    revient.append(ul);
    return revient;
  }

  // Le mot d'une étoile dans « Ses étoiles » : « gagnée jeu. 10/12 · revue »,
  // « bloque : « Je tente » raté 2 fois »…
  function motEtoileCalcul(e) {
    const le = e.entree ? ` ${jourCourtCalcul(e.entree)}` : "";
    if (e.etat === "tenu") return `gagnée${le} · a réussi un retour`;
    if (e.etat === "gagnee") return `gagnée${le}`;
    if (e.etat === "rate") return "une sorte à revoir";
    if (e.etat === "perdue") return e.perdues >= FICHE_CALCUL.perdues ? `bloque : partie ${foisFiche(e.perdues)}` : "partie, à regagner";
    if (e.etat === "essai") return e.tentes >= FICHE_CALCUL.tentes ? `bloque : « Je tente » raté ${FICHE_CALCUL.tentes} fois` : e.tentes ? "« Je tente » raté 1 fois" : "J’apprends commencé";
    if (e.etat === "classe") return e.arrets >= FICHE_CALCUL.arrets ? `bloque : J’apprends arrêté ${foisFiche(e.arrets)}` : `bloque : partie ${foisFiche(e.perdues || FICHE_CALCUL.perdues)}`;
    return "pas encore";
  }

  // « Ses étoiles » : ceinture par ceinture, chaque étoile par son nom. La
  // classe où l'élève en est (et celles où une étoile coince) est ouverte ;
  // les autres se déplient. Une classe où rien n'est fait tient en une ligne.
  function etoilesParNomCalcul(lu, f) {
    const bloc = el("div", "dc-bloc");
    const h3 = el("h3", "", "Ses étoiles ");
    h3.append(el("small", "", "· par ceinture, chacune par son nom"));
    bloc.append(h3);
    const replies = [];
    const compte = compteEtoiles(lu);
    const soucis = new Set([...f.bloque, ...f.regagner].map(x => x.cle));
    planCalcul().forEach(etage => {
      const c = compte.etages.find(e => e.etage === etage.etage) || {gagnees: 0, touchees: 0};
      if (!c.touchees) { replies.push(`${nomPalierCalcul(etage.etage)} (${etage.total})`); return; }
      const coincent = etage.lignes.reduce((n, l) => n + l.cases.filter(x => soucis.has(x.cle)).length, 0);
      const details = el("details", "dcf-ceint");
      details.open = f.enEst === etage.etage || coincent > 0;
      const resume = el("summary", "");
      const ceinture = CALCUL_CORE.CEINTURES ? CALCUL_CORE.CEINTURES[etage.etage] : null;
      if (ceinture) resume.append(dessinCeintureConv(ceinture.couleur, {rempli: etage.total ? c.gagnees / etage.total : 0, taille: 34}));
      resume.append(el("b", "", nomPalierCalcul(etage.etage)),
        el("small", "", ` · ${c.gagnees} gagnée${c.gagnees > 1 ? "s" : ""} sur ${etage.total}${coincent ? ` · ${coincent} qui coince${coincent > 1 ? "nt" : ""}` : ""}`));
      details.append(resume);
      const lignes = el("div", "cv-fe-lignes");
      etage.lignes.forEach(l => {
        const ligne = el("div", "cv-fe-ligne");
        ligne.append(el("p", "cv-fe-titre", l.nom));
        const ul = el("ul", "cv-fe-liste");
        l.cases.forEach(x => {
          const e = etoileDe(lu, x.cle);
          const li = el("li", `cv-fe-etoile ${bloqueCalcul(e) ? "bloque" : e.etat}`);
          const nom = el("span", "cv-fe-nom");
          nom.append(lienEtoileCalcul(x));
          li.append(el("i", `dc-case dc-g-case ${e.etat}`, e.etat === "classe" ? "?" : ""), nom, el("span", "cv-fe-mot", motEtoileCalcul(e)));
          ul.append(li);
        });
        ligne.append(ul);
        lignes.append(ligne);
      });
      details.append(lignes);
      bloc.append(details);
    });
    if (replies.length) bloc.append(el("p", "fe-note", `Pas encore commencé : ${replies.join(", ")}.`));
    return bloc;
  }

  // Lot « Je fais le point » (19/12/2026, planche P-2 validée par Gwenaël,
  // écrans 5 et 6) : une ligne sous les quatre chiffres — les points que
  // l'élève se lance lui-même, ses 3 derniers (score, jour, sur quoi), du
  // plus récent au plus ancien. Le moteur les lit (resumeProf, `points`).
  function lignePointsCalcul(lu) {
    const p = el("p", "dcf-pas dcf-points");
    p.append(el("b", "", "Je fais le point"));
    const points = Array.isArray(lu.points) ? lu.points.slice(-3).reverse() : [];
    if (!points.length) { p.append(el("span", "", " · pas encore lancé")); return p; }
    p.append(el("span", "", " · ce que l’élève se lance, sans aide, rien ne se gagne ni ne se perd"), document.createElement("br"));
    points.forEach((x, i) => {
      const classe = x.sur ? CLASSES_ETAGES[x.sur] || "" : "";
      if (i) p.append(document.createTextNode("  ·  "));
      p.append(el("b", "", `${x.justes} / ${x.calculs}`),
        document.createTextNode(` ${jourCourtCalcul(x.jour)} · ${x.sur ? `ses étoiles ${/^C/.test(classe) ? "du" : "de"} ${classe}` : "toutes ses étoiles"}`));
    });
    return p;
  }

  // La fenêtre de l'élève, Défi calcul (voir l'en-tête du lot, plus haut).
  function contenuCalcul(eleve) {
    const cellule = el("div", "dcf-fiche");
    const lu = eleve.lu || {};
    if (!CALCUL || !CALCUL_CORE) { cellule.append(paragrapheVide("Les moteurs de Défi calcul n’ont pas pu être chargés.")); return cellule; }
    if (!lu.lisible || !lu.commence) { cellule.append(paragrapheVide("Rien reçu pour l’instant.")); return cellule; }
    const aujourdhui = aujourdhuiSuivi();
    const f = lireFicheCalcul(lu, aujourdhui);
    const periode = periodeDeCalcul(aujourdhui);
    const bilan = bilanPeriodeCalcul(f, periode.debut);
    const compte = compteEtoiles(lu);
    // (La période est aussi celle de la liste de la classe : elle se redessine avec la fiche.)
    cellule.append(boutonsPeriodeCalcul(aujourdhui, () => { dessinerFenetreEleve(); if (!$("dc-semaines").hidden) dessinerSemainesClasse(); }), phraseFicheCalcul(f, periode, bilan));
    const ceinture = lu.ceintures && CALCUL_CORE.CEINTURES ? lu.ceintures : null;
    const barrettes = ceinture ? Math.max(0, Math.min(3, Math.floor(Number(ceinture.barrettes) || 0))) : 0;
    const dernier = f.jours.length ? f.jours[0] : null;
    cellule.append(ficheChiffres([
      ...(ceinture ? [["Ceinture", CALCUL_CORE.CEINTURES[ceinturePortee(ceinture)].court,
        [barrettes ? `${pluriel(barrettes, "barrette")} sur 4` : "", f.enEst ? `en est au niveau ${CLASSES_ETAGES[f.enEst] || ""}` : ""].filter(Boolean).join(" · ")]] : []),
      ["Étoiles", `${compte.gagnees} / ${compte.total}`, `+${bilan.gagnees} ${periode.mots.charAt(0).toLowerCase()}${periode.mots.slice(1)}`],
      ["Bloque sur", f.bloque.length ? pluriel(f.bloque.length, "étoile") : "rien", f.regagner.length ? `${f.regagner.length} à regagner` : ""],
      ["Dernière fois", dernier ? jourCourtCalcul(dernier.jour) : (jourCourtCalcul(lu.dernier) || "rien reçu"), dernier && dernier.minutes !== null ? dureeFicheCalcul(dernier.minutes) : ""]
    ]));
    // Ce qui ne tient pas à une étoile (rien gagné depuis 5 séances, calculs
    // du jour) : une ligne sous les chiffres.
    raisonsAider(lu, etageOuvertCalcul(eleve)).filter(r => !r.etoile).forEach(r => cellule.append(el("p", "dc-alerte-ligne", texteRaison(r))));
    cellule.append(lignePointsCalcul(lu));

    // 1. Où ça bloque.
    if (f.bloque.length || f.regagner.length) {
      const bloc = el("div", "dc-bloc");
      bloc.append(el("h3", "", "Où ça bloque"),
        el("p", "dcf-regle", `Une étoile bloque quand « Je tente » est raté ${FICHE_CALCUL.tentes} fois, ou J’apprends arrêté ${FICHE_CALCUL.arrets} fois, ou l’étoile partie ${FICHE_CALCUL.perdues} fois.`));
      const ul = el("ul", "dcf-cartes");
      f.bloque.forEach(x => ul.append(carteBloqueCalcul(lu, f, x, false)));
      f.regagner.forEach(x => ul.append(carteBloqueCalcul(lu, f, x, true)));
      bloc.append(ul);
      cellule.append(bloc);
    }
    if (f.unefois.length) {
      const p = el("p", "dcf-pas");
      p.append(el("b", "", "Pas encore réussies"), el("span", "", " · « Je tente » raté une fois ou J’apprends commencé : rien d’inquiétant, l’appli les repropose."), document.createElement("br"));
      f.unefois.forEach((x, i) => {
        const e = etoileDe(lu, x.cle);
        if (i) p.append(document.createTextNode(" · "));
        p.append(lienEtoileCalcul(x), document.createTextNode(" "), el("span", "", `(${e.tenteLe ? jourCourtCalcul(e.tenteLe) : "J’apprends"})`));
      });
      cellule.append(p);
    }
    const revient = revientCalcul(lu);
    if (revient) cellule.append(revient);
    const toutes = toutesErreursCalcul(lu, aujourdhui);
    if (toutes) cellule.append(toutes);
    // 2. Son année ; 3. Ses semaines ; 4. Ses étoiles.
    cellule.append(anneeCalcul(f), semainesCalcul(f, periode), etoilesParNomCalcul(lu, f));
    return cellule;
  }

  // « ex. 61 + ? = 100 → 49 · chaque chiffre complété à 10 » — la cause la
  // plus fréquente du module chez l'élève, et un exemple regénéré à ce
  // niveau ; null quand aucune cause n'est connue.
  function ligneCauseEtoile(lu, id, niveau) {
    let meilleure = null;
    (lu.causes || []).filter(c => c.module === id).forEach(c => { if (!meilleure || c.n > meilleure.n) meilleure = c; });
    if (!meilleure) return null;
    const nom = nomCauseCalcul(id, meilleure.cause);
    if (!nom) return null;
    const exemple = exempleErreur(id, meilleure.cause, niveau);
    const morceau = document.createElement("small");
    if (exemple) {
      morceau.append(document.createTextNode("exemple d’erreur : "));
      ecrireCalculProf(morceau, exemple.texte);
      morceau.append(document.createTextNode(" → "), ecrireCalculProf(el("i", ""), exemple.reponse), document.createTextNode(` · ${nom}`));
    } else {
      morceau.textContent = nom;
    }
    return morceau;
  }

  // ----------------------------------------------- Défi calcul : les feuilles

  // La fiche d'un élève, en noir et blanc : ses chiffres, ce qui coince, ses
  // étoiles étage par étage (signes), ses erreurs fréquentes. Les mots de
  // la grille ; rien d'autre que ce que montre la fenêtre, aucun code.
  function remplirFicheCalcul(eleve) {
    const lu = eleve.lu || {};
    const nom = nomAffiche(eleve) || "Élève sans prénom";
    $("fd-titre").textContent = `${nom} — Défi calcul`;
    const compte = compteEtoiles(lu);
    $("fd-sous").textContent = `${classe ? classe.libelle : ""} · ${jourLisible(CALCUL.jourLocal())} · ${compte.gagnees} étoile${compte.gagnees > 1 ? "s" : ""} sur ${compte.total} · ${lu.seances.quatreSemaines} séance${lu.seances.quatreSemaines > 1 ? "s" : ""} sur 4 semaines`;
    const corps = $("fd-corps");
    corps.textContent = "";
    const section = titre => corps.append(el("h3", "", titre));
    const raisons = raisonsAider(lu, etageOuvertCalcul(eleve));
    const coincent = etoilesDuPlan().filter(x => ["classe", "perdue", "rate", "essai"].includes(etoileDe(lu, x.cle).etat));
    if (coincent.length || raisons.some(r => !r.etoile)) {
      section("À surveiller");
      const ul = document.createElement("ul");
      raisons.filter(r => !r.etoile).forEach(r => ul.append(el("li", "", texteRaison(r))));
      coincent.forEach(x => {
        const e = etoileDe(lu, x.cle);
        const li = document.createElement("li");
        li.append(el("b", "", `${SIGNES_GRILLE[e.etat]} ${nomCompetenceCalcul(x.module, x.niveau)} · ${CLASSES_ETAGES[x.etage] || ""}`),
          document.createTextNode(` — ${suiteCalcul(e)}`));
        const cause = ligneCauseEtoile(lu, x.module, x.niveau);
        if (cause) li.append(document.createTextNode(` — ${cause.textContent}`));
        ul.append(li);
      });
      corps.append(ul);
    }
    section("Ses étoiles");
    const table = document.createElement("table");
    const thead = document.createElement("thead");
    const tr = document.createElement("tr");
    ["Classe", "Ligne", "Étoiles"].forEach(t => tr.append(el("th", "", t)));
    thead.append(tr);
    table.append(thead);
    const tbody = document.createElement("tbody");
    // Un étage où rien n'est fait tient en une ligne, sous le tableau.
    const replies = [];
    planCalcul().forEach(etage => {
      const gagnees = compte.etages.find(e => e.etage === etage.etage) || {gagnees: 0, touchees: 0};
      if (!gagnees.touchees) { replies.push(`${nomPalierCalcul(etage.etage)} (${etage.total})`); return; }
      etage.lignes.forEach((ligne, index) => {
        const tr2 = document.createElement("tr");
        tr2.append(el("td", "", index === 0 ? `${CLASSES_ETAGES[etage.etage] || ""} · ${gagnees.gagnees}/${etage.total}` : ""), el("td", "", ligne.nom));
        const td = el("td", "fd-etats");
        ligne.cases.forEach(x => td.append(el("span", "", `${SIGNES_GRILLE[etoileDe(lu, x.cle).etat]} ${nomCompetenceCalcul(x.module, x.niveau)}`)));
        tr2.append(td);
        tbody.append(tr2);
      });
    });
    table.append(tbody);
    corps.append(table);
    if (replies.length) corps.append(el("p", "", `Pas encore commencé : ${replies.join(", ")}.`));
    // Lot V3 : ses derniers calculs ratés (tous ceux qui sont gardés, 30 au
    // plus), avec le jour.
    if ((lu.rates || []).length) {
      section("Ses derniers calculs ratés");
      const ul = el("ul", "dc-rates");
      lu.rates.forEach(r => ul.append(ligneRate(r, {jour: true})));
      corps.append(ul);
    }
    const causes = (lu.causes || []).filter(c => nomCauseCalcul(c.module, c.cause)).slice(0, 4);
    if (causes.length) {
      section("Ses erreurs les plus fréquentes");
      const ul = document.createElement("ul");
      causes.forEach(c => {
        const exemple = exempleErreur(c.module, c.cause);
        const li = el("li", "", `${nomCauseCalcul(c.module, c.cause)} × ${c.n} · ${nomModuleCalcul(c.module)}`);
        if (exemple) {
          li.append(document.createTextNode(" · ex. "));
          ecrireCalculProf(li, exemple.texte);
          li.append(document.createTextNode(" → "));
          ecrireCalculProf(li, exemple.reponse);
          if (exemple.dit) {
            li.append(document.createTextNode(" · l’appli lui dit : « "));
            ecrireCalculProf(li, exemple.dit);
            li.append(document.createTextNode(" »"));
          }
        }
        ul.append(li);
      });
      corps.append(ul);
    }
    corps.append(el("p", "fd-legende", ETATS_GRILLE.map(etat => `${SIGNES_GRILLE[etat]} ${MOTS_GRILLE[etat]}`).join("   ·   ")));
  }

  // La grille de la classe, imprimée : une ligne par élève, une colonne par
  // ligne de la carte (« 3/4 » étoiles gagnées, « ✓ » toutes, « ? » une à
  // voir en classe, « · » rien), les étoiles, les séances.
  function remplirGrilleCalcul() {
    $("gd-titre").textContent = `${classe ? classe.libelle : ""} — Défi calcul`;
    const lignes = elevesDeLOnglet();
    $("gd-sous").textContent = `${jourLisible(CALCUL.jourLocal())} · ${lignes.length} élève${lignes.length > 1 ? "s" : ""}`;
    const corps = $("gd-corps");
    corps.textContent = "";
    const colonnes = planCalcul().flatMap(e => e.lignes.map(l => ({etage: e.etage, nom: l.nom, cases: l.cases})));
    const table = document.createElement("table");
    const thead = document.createElement("thead");
    const tr = document.createElement("tr");
    tr.append(el("th", "", "Élève"));
    colonnes.forEach(c => tr.append(el("th", "fd-mod", `${CLASSES_ETAGES[c.etage] || ""} · ${c.nom}`)));
    ["Étoiles", "Séances · 4 sem."].forEach(t => tr.append(el("th", "fd-mod", t)));
    thead.append(tr);
    table.append(thead);
    const tbody = document.createElement("tbody");
    lignes.forEach(eleve => {
      const lu = eleve.lu || {};
      const ligne = document.createElement("tr");
      ligne.append(el("td", "", nomAffiche(eleve) || "sans prénom"));
      colonnes.forEach(c => {
        let texte = "·";
        if (lu.commence) {
          const etats = c.cases.map(x => etoileDe(lu, x.cle).etat);
          const gagnees = etats.filter(gagneeGrille).length;
          if (gagnees === etats.length) texte = "✓";
          else if (etats.some(etat => etat !== "vide")) texte = `${gagnees}/${etats.length}`;
          if (etats.includes("classe")) texte += " ?";
        }
        ligne.append(el("td", "fd-mod", texte));
      });
      const compte = compteEtoiles(lu);
      ligne.append(el("td", "fd-mod", lu.commence ? `${compte.gagnees} / ${compte.total}` : "—"),
        el("td", "fd-mod", lu.commence ? String(lu.seances.quatreSemaines) : "—"));
      tbody.append(ligne);
    });
    table.append(tbody);
    corps.append(table);
    corps.append(el("p", "fd-legende", "✓ toutes les étoiles de la ligne gagnées   ·   3/4 étoiles gagnées sur 4   ·   ? une étoile à voir en classe   ·   · rien encore"));
  }

  // « Imprimer sa fiche » (fenêtre) et « Imprimer la grille » (onglet) : la
  // feuille, seule, remplie le temps de l'impression puis vidée. Un collègue
  // « voir seulement » peut imprimer : aucun code n'y figure.
  function imprimerCalcul(quoi) {
    if (!CALCUL || !CALCUL_CORE || !classe) return false;
    const eleve = eleveDe("defi-calcul", fenetreEleveId);
    if (quoi === "eleve" && (!eleve || !eleve.lu || !eleve.lu.commence)) return false;
    quitterImpressions();
    const numero = ++numeroImpression;
    const classeCss = quoi === "eleve" ? "imprime-defi-calcul" : "imprime-defi-calcul-grille";
    if (quoi === "eleve") remplirFicheCalcul(eleve);
    else remplirGrilleCalcul();
    document.body.classList.add(classeCss);
    let fait = false;
    const nettoyer = () => {
      if (fait) return;
      fait = true;
      window.removeEventListener("afterprint", nettoyer);
      if (numero !== numeroImpression) return;
      document.body.classList.remove(classeCss);
      ["fd-titre", "fd-sous", "fd-corps", "gd-titre", "gd-sous", "gd-corps"].forEach(id => { $(id).textContent = ""; });
    };
    window.addEventListener("afterprint", nettoyer);
    setTimeout(nettoyer, 60000);
    window.print();
    return true;
  }

  // ---------------------------------------------------------------- feuille imprimée

  // L'ORDRE DE LA FEUILLE IMPRIMÉE, calculé à UN SEUL endroit : les élèves qui
  // ont un prénom d'abord, par prénom, puis ceux qui n'en ont pas encore, par
  // code. « Coller la liste des prénoms » suit exactement cet ordre — c'est ce
  // qui garantit que le prénom n° 3 de la liste collée va au code de la ligne 3
  // de la feuille que le professeur a sous les yeux. Avant le lot 1 (02/09/2026),
  // le collage suivait l'ordre de CRÉATION des codes alors que la feuille les
  // rangeait par code : 8 associations fausses sur 8 en essai, chaque enfant
  // repartait avec le code d'un camarade.
  //
  // Fonction pure : ne modifie ni `eleves` ni le tri du tableau (qui, lui, suit
  // la colonne choisie par le professeur). Les codes se comparent caractère par
  // caractère (majuscules et chiffres) : le même ordre sur tous les navigateurs,
  // donc une feuille imprimée sur un poste et une liste collée sur un autre
  // parlent bien du même ordre.
  function ordreDeLaFeuille(liste) {
    return [...liste].sort((a, b) => {
      const x = (a.prenom || "").toLocaleLowerCase("fr");
      const y = (b.prenom || "").toLocaleLowerCase("fr");
      if (x && !y) return -1;
      if (!x && y) return 1;
      const parPrenom = x.localeCompare(y, "fr");
      if (parPrenom) return parPrenom;
      const cx = a.code || "", cy = b.code || "";
      return cx < cy ? -1 : cx > cy ? 1 : 0;
    });
  }

  function dessinerFiche() {
    $("fiche-titre").textContent = `Prénom ↔ code — ${classe.libelle}`;
    const corps = $("fiche-corps");
    corps.textContent = "";
    ordreDeLaFeuille(eleves).forEach((eleve, index) => {
      const ligne = document.createElement("tr");
      // Numéro de ligne : la liste collée se lit dans cet ordre, sans ambiguïté.
      const numero = document.createElement("td");
      numero.className = "numero";
      numero.textContent = String(index + 1);
      const nom = document.createElement("td");
      nom.textContent = nomAffiche(eleve) || "—";
      const code = document.createElement("td");
      code.className = "code";
      code.textContent = eleve.code;
      ligne.append(numero, nom, code);
      corps.appendChild(ligne);
    });
  }

  // LES BANDELETTES. Même ordre et mêmes numéros que la feuille prénom ↔ code
  // (ordreDeLaFeuille, une seule fonction pour les deux) : la ligne 3 de la
  // feuille est la bandelette n° 3.
  //
  // Ce qui part chez l'enfant, d'un seul tenant : son numéro et son prénom,
  // l'adresse où entrer, son code, et « ton code est personnel ». Le prénom
  // sert à distribuer sans échange ; il ne protège ni n'expose rien de plus
  // que le code, puisque l'espace élève affiche le prénom à qui tape le code.
  // La vraie protection reste « Nouveau code » et « Revenir à… ».
  const CONSIGNE_BANDELETTE = "Ton code est personnel : ne le prête à personne.";
  const ADRESSE_ELEVE = "suivi.mathsgo.re";

  // `seulId` (lot « Ma classe : élèves ») : la bandelette d'un seul élève,
  // avec SON numéro de la feuille — le temps d'une impression (imprimer).
  function dessinerBandelettes(seulId) {
    $("bandelettes-titre").textContent = seulId
      ? `Bandelette à découper — ${classe.libelle}` : `Bandelettes à découper — ${classe.libelle}`;
    $("bandelettes-consigne").textContent = seulId
      ? "Découpe sur les pointillés et donne-la à l’élève. Même numéro que sur la feuille prénom\u00a0↔\u00a0code."
      : "Découpe sur les pointillés et donne à chaque élève sa bandelette. Mêmes numéros que sur la feuille prénom\u00a0↔\u00a0code.";
    const liste = $("bandelettes-liste");
    liste.textContent = "";
    ordreDeLaFeuille(eleves).forEach((eleve, index) => {
      if (seulId && eleve.id !== seulId) return;
      const item = document.createElement("li");
      item.className = "bandelette";

      const identite = document.createElement("div");
      identite.className = "identite";
      const numero = document.createElement("span");
      numero.className = "numero";
      numero.textContent = `n° ${index + 1}`;
      const nom = document.createElement("span");
      nom.className = "nom";
      nom.textContent = nomAffiche(eleve) || "—";
      identite.append(numero, nom);

      const part = document.createElement("div");
      part.className = "part";
      const marque = document.createElement("div");
      marque.className = "marque";
      marque.textContent = "maths&go";
      const appli = document.createElement("span");
      appli.className = "appli";
      appli.textContent = "Mon espace";
      marque.appendChild(appli);
      const adresse = document.createElement("div");
      adresse.className = "adresse";
      adresse.textContent = ADRESSE_ELEVE;
      const ligneCode = document.createElement("div");
      ligneCode.className = "code-ligne";
      const etiquette = document.createElement("span");
      etiquette.className = "etiquette";
      etiquette.textContent = "ton code";
      const code = document.createElement("span");
      code.className = "code";
      code.textContent = eleve.code;
      ligneCode.append(etiquette, code);
      const consigne = document.createElement("div");
      consigne.className = "consigne";
      consigne.textContent = CONSIGNE_BANDELETTE;
      part.append(marque, adresse, ligneCode, consigne);

      item.append(identite, part);
      liste.appendChild(item);
    });
  }

  // En lecture seule, le serveur ne donne pas les codes : la feuille sortait
  // avec 28 lignes vides sous le titre « Codes des élèves », et la collègue
  // croyait à une panne. Maintenant elle n'est simplement pas construite.
  function dessinerPapier() {
    const ecriture = droitClasse !== "lecture";
    $("fiche").hidden = !ecriture;
    $("bandelettes").hidden = !ecriture;
    if (!ecriture) {
      $("fiche-corps").textContent = "";
      $("bandelettes-liste").textContent = "";
      $("fiche-titre").textContent = "";
      $("bandelettes-titre").textContent = "";
      return;
    }
    dessinerFiche();
    dessinerBandelettes();
  }

  // Une impression à la fois, et seulement celle qu'on a demandée. `seul`
  // (lot « Ma classe : élèves », 18/10/2026) : la bandelette de cet élève
  // seulement ; la liste entière revient après l'impression.
  // Lot 4b-bis (relecture Codex du 24/10) : UNE impression à la fois. Si
  // « afterprint » n'est jamais venu (le filet de 60 s n'est pas passé), la
  // feuille précédente gardait sa classe : la feuille des codes sortait avec
  // le parcours Anzan. Chaque impression commence donc par retirer toutes les
  // autres et vider la feuille Anzan ; son nettoyage ne touche à rien si une
  // impression plus récente a commencé (numeroImpression). La déconnexion les
  // retire aussi (viderZones).
  const MODES_IMPRESSION = ["imprime-recap", "imprime-bandelettes", "imprime-anzan", "imprime-defi-calcul", "imprime-defi-calcul-grille"];
  let numeroImpression = 0;
  function quitterImpressions() {
    MODES_IMPRESSION.forEach(mode => document.body.classList.remove(mode));
    ["fa-titre", "fa-compte", "fa-corps", "fa-note", "fd-titre", "fd-sous", "fd-corps", "gd-titre", "gd-sous", "gd-corps"]
      .forEach(id => { const noeud = $(id); if (noeud) noeud.textContent = ""; });
  }

  function imprimer(quoi, seul) {
    if (droitClasse === "lecture") return false;
    // Deuxième relecture Codex du lot sécurité (18/12/2026) : pas de papier
    // avec des codes que la page sait périmés, ni avec un prénom pas encore
    // enregistré (il pourrait être refusé et revenir à l'ancien).
    if (classe && codesARelire.has(classe.id)) {
      messager("message-classe", "Les codes de cette classe viennent de changer et la page ne les a pas encore relus : recharge la page (F5) avant d’imprimer.", "erreur");
      return false;
    }
    if (redessin.combien() > 0) {
      messager("message-classe", "Un enregistrement est en cours : réessaie dans un instant.", "erreur");
      return false;
    }
    const classeCss = quoi === "bandelettes" ? "imprime-bandelettes" : "imprime-recap";
    quitterImpressions();
    const numero = ++numeroImpression;
    if (seul && quoi === "bandelettes") dessinerBandelettes(seul.id);
    // Relecture Codex du lot sécurité (18/12/2026) : le papier n'était redessiné
    // qu'avec le tableau de certaines applis — après un changement de codes vu
    // depuis Défi conversions, les bandelettes sortaient avec les ANCIENS
    // codes. On le redessine juste avant d'imprimer, quelle que soit l'appli.
    else if (classe) dessinerPapier();
    document.body.classList.add(classeCss);
    let fait = false;
    const nettoyer = () => {
      if (fait) return;
      fait = true;
      window.removeEventListener("afterprint", nettoyer);
      if (numero !== numeroImpression) return;
      document.body.classList.remove(classeCss);
      if (seul && classe) dessinerPapier();
    };
    window.addEventListener("afterprint", nettoyer);
    // Filet : si le navigateur n'envoie jamais « afterprint » (impression
    // annulée d'une drôle de façon), la classe ne reste pas collée au <body>.
    setTimeout(nettoyer, 60000);
    window.print();
    return true;
  }

  // ---------------------------------------------------------------- actions

  // Ce que la page dit de l'année scolaire.
  //
  // CHANGÉ LE 06/09/2026 : le serveur ne supprime plus rien à l'ouverture de
  // « Mes classes ». Il envoie « echues » — les classes de l'année écoulée qui
  // n'ont pas servi depuis trois semaines — et le professeur décide. Le
  // préavis de fin d'année, lui, ne change pas.
  function annoncerFinAnnee(donnees, combienEnCours) {
    echues = donnees.echues || [];
    montrerEchues();
    if (donnees.preavis_fin_annee && combienEnCours) {
      messager("bandeau-annee",
        `L’année scolaire ${donnees.annee_courante} se termine. Les classes de cette année seront `
        + `supprimées automatiquement à partir du 1er août : prénoms, codes et progressions, il n’en `
        + `restera rien. Imprime avant ce que tu veux garder, et supprime toi-même les classes que tu `
        + `ne veux plus voir.`, "info");
      return;
    }
    messager("bandeau-annee", "", "");
  }

  function texteDesEchues(liste) {
    const noms = liste.map(classe => classe.libelle).join(", ");
    const annees = [...new Set(liste.map(classe => classe.annee))].join(" et ");
    const plusieurs = liste.length > 1;
    return `${liste.length} classe${plusieurs ? "s" : ""} de l’année ${annees} `
      + `ne ${plusieurs ? "servent" : "sert"} plus (${noms}). `
      + `${plusieurs ? "Les" : "La"} supprimer maintenant ? Prénoms, codes et progressions : `
      + `il n’en restera rien. Si tu attends, le ménage automatique de l’été peut `
      + `${plusieurs ? "les" : "la"} supprimer sans prévenir.`;
  }

  function montrerEchues() {
    const bloc = $("bandeau-echues");
    if (!echues.length) {
      $("echues-texte").textContent = "";
      $("supprimer-echues").textContent = "";
      bloc.hidden = true;
      return;
    }
    $("echues-texte").textContent = texteDesEchues(echues);
    $("supprimer-echues").textContent = echues.length > 1
      ? `Supprimer ces ${echues.length} classes` : "Supprimer cette classe";
    bloc.hidden = false;
  }

  // « Me le rappeler plus tard » : le bandeau disparaît pour cette visite, et
  // revient à la prochaine ouverture. Rien n'est enregistré, rien n'est
  // supprimé — et rien n'est REPORTÉ : menage.php (tâche planifiée d'OVH, 2 août
  // et 2 septembre) supprime quand même ces classes. Le texte du bandeau le dit
  // (lot « textes justes », 24/10/2026 ; avant, « Plus tard » laissait croire
  // à un report).
  $("echues-plus-tard").addEventListener("click", () => {
    echues = [];
    montrerEchues();
  });

  $("supprimer-echues").addEventListener("click", async (evenement) => {
    const bouton = evenement.currentTarget;
    const liste = echues.slice();
    if (!liste.length) return;
    const reponse = await demander(
      `Supprimer définitivement ${liste.length > 1 ? "ces " + liste.length + " classes" : "cette classe"} `
      + `(${liste.map(classe => classe.libelle).join(", ")}) ? `
      + `Prénoms, codes et progressions seront effacés : il n’en restera rien. `
      + `Cette action est définitive — seule la sauvegarde du mois les contiendrait encore.`,
      null, {oui: liste.length > 1 ? `Supprimer ces ${liste.length} classes` : "Supprimer cette classe", danger: true});
    if (!reponse) return;
    bouton.disabled = true;
    const ouverte = classe ? classe.id : 0;
    try {
      let faits;
      try { faits = await api("classes.supprimer_echues", {classes: liste.map(classe => classe.id)}); }
      catch (erreur) {
        // Rien n'est sûr : la liste relue dit ce qui reste (la classe
        // ouverte, si elle n'y est plus, est oubliée tout de suite).
        surErreur(erreur, zoneClasses());
        await allerSansPerdre("", ouverte);
        return;
      }
      const partis = faits.supprimees || [];
      const dit = `${partis.length} classe${partis.length > 1 ? "s" : ""} supprimée${partis.length > 1 ? "s" : ""} `
        + `(${partis.join(", ")}). Il n’en reste rien.`;
      // Lot 5d : on reste dans la classe ouverte — sauf si elle était du lot.
      // Correctif des lots 5 (point 3) : elle était du lot — la page l'oublie
      // TOUT DE SUITE, avant de relire la liste ; si la liste ne vient pas,
      // elle ne reste pas à l'écran.
      if (ouverte && liste.some(uneClasse => uneClasse.id === ouverte)) quitterLaClasse();
      if (await allerSansPerdre(dit, ouverte)) messager(zoneClasses(), dit, "ok");
    } finally {
      bouton.disabled = false;
    }
  });

  // La pastille d'une classe dont une séance est ouverte (classes.liste,
  // « direct ») : dans sa ligne du menu « 405 ▾ » (lot 5d ; avant, sur sa tuile).
  const LIBELLES_DIRECT = {eclair: "● En direct", evaluation: "📝 Évaluation"};

  // Lire la liste des classes (classes.liste) : celles du menu « 405 ▾ », et
  // ce que le serveur dit de l'année (les deux bandeaux, en haut de la classe).
  // Lot 5d : elle n'affiche plus aucun écran — allerDansUneClasse le fait. Une
  // erreur remonte à l'appelant.
  // Correctif des lots 5 (relecture Codex, point 1) : une réponse périmée —
  // demandée avant « Se déconnecter », ou avant une navigation plus récente
  // (estAJour) — n'est pas posée : ni la liste, ni les bandeaux. Rien : null.
  async function chargerClasses(estAJour = () => true) {
    const depart = generation;
    const donnees = await api("classes.liste");
    if (depart !== generation || !jeton || !estAJour()) return null;
    classes = donnees.classes || [];
    anneeCourante = String(donnees.annee_courante || "");
    annoncerFinAnnee(donnees, classes.length);
    return classes;
  }

  // La classe à ouvrir (lot 5d) : la première des demandées (l'ancre de la
  // séance en direct, la dernière ouverte sur ce poste, la classe déjà
  // ouverte) qui est encore dans la liste du professeur connecté ; sinon la
  // première des siennes de cette année, sinon la première de cette année
  // (une classe partagée), sinon la première des siennes, sinon la première.
  // 0 : il n'a aucune classe.
  // Correctif des lots 5 (point 9) : « de cette année », c'est l'année de la
  // classe (« annee ») égale à l'année en cours (« annee_courante »), toutes
  // deux dites par classes.liste. Avant, « pas dans echues » : or « echues » ne
  // recense que les vieilles classes sans activité depuis 21 jours — une 301
  // de l'an dernier encore utilisée passait avant la 405 de cette année.
  function classeAOuvrir(liste, demandees, annee) {
    const toutes = liste || [];
    const ids = new Set(toutes.map(uneClasse => uneClasse.id));
    const voulue = (demandees || []).find(id => id && ids.has(id));
    if (voulue) return voulue;
    const deLAnnee = annee ? toutes.filter(uneClasse => uneClasse.annee === annee) : toutes;
    const choisie = deLAnnee.find(uneClasse => uneClasse.droit === "proprietaire") || deLAnnee[0]
      || toutes.find(uneClasse => uneClasse.droit === "proprietaire") || toutes[0];
    return choisie ? choisie.id : 0;
  }

  // Aller dans une classe (lot 5d) : c'est ce qui remplace « Mes classes » à
  // la connexion, après une classe supprimée, au retour de Mon compte et après
  // un mot de passe changé. La liste est relue ; une classe demandée qui n'y
  // est plus (supprimée, partage retiré, autre professeur sur ce poste)
  // n'ouvre rien, on passe à la suivante. Aucune classe : l'écran « Crée ta
  // première classe ». Déjà dans la bonne classe : rien n'est relu.
  //
  // Correctif des lots 5 (relecture Codex du 25/10/2026, points 1 à 4) :
  // - chaque aller porte un numéro (demandeAppli, celui des ouvertures de
  //   classe et des onglets) : un aller plus récent, une classe ouverte depuis
  //   le menu ou « Se déconnecter » le rendent périmé, et sa réponse ne change
  //   plus rien — ni la page, ni l'écran, et elle n'ouvre plus de classe ;
  // - la classe ouverte qui n'est plus dans la liste est oubliée TOUT DE SUITE
  //   (quitterLaClasse), avant même d'ouvrir la suivante ;
  // - une panne (la liste, ou le tableau de la classe à ouvrir) REMONTE à
  //   l'appelant, qui dit ensemble ce qui a réussi et ce qui a échoué
  //   (echecDeLaTransition). Vrai : arrivé ; faux : périmé.
  async function allerDansUneClasse(...demandees) {
    const numero = ++demandeAppli;
    const depart = generation;
    const aJour = () => numero === demandeAppli && depart === generation && Boolean(jeton);
    let lues = null;
    try { lues = await chargerClasses(aJour); }
    catch (erreur) { if (!aJour()) return false; throw erreur; }
    if (!lues || !aJour()) return false;
    if (classe && !classes.some(uneClasse => uneClasse.id === classe.id)) quitterLaClasse();
    const id = classeAOuvrir(classes, demandees, anneeCourante);
    if (!id) {
      if (classe) quitterLaClasse();
      oublierDerniereClasse();
      montrerSansClasse(false);
      return true;
    }
    if (classe && classe.id === id && !$("ecran-classe").hidden) return true;
    return ouvrirClasse(id, {remonter: true});
  }

  // Une transition ratée (correctif des lots 5, points 3 et 4) : la liste des
  // classes ou le tableau de la classe à ouvrir n'ont pas pu être lus. Le
  // message va dans l'écran AFFICHÉ et dit d'abord ce qui a déjà réussi
  // (« Classe 306 supprimée… », « Mot de passe changé… ») ; le geste pour
  // réessayer reste à portée : « Ma classe » sur Mon compte, « Réessayer »
  // quand plus aucune classe n'est ouverte. Rien d'une classe qui n'est plus
  // autorisée ne revient à l'écran.
  function echecDeLaTransition(erreur, avant) {
    if (erreur && erreur.statut === 401) { deconnecter({message: "Session terminée, reconnecte-toi."}); return; }
    const debut = avant ? avant + " " : "";
    if (!$("ecran-compte").hidden) {
      // Après un mot de passe temporaire changé, « Ma classe » revient.
      montrer("ecran-compte");
      messager("message-compte", `${debut}Ta classe n’a pas pu s’ouvrir. ${raisonDe(erreur)} Réessaie avec « Ma classe ».`, "erreur");
      return;
    }
    if (classe && !$("ecran-classe").hidden) {
      messager("message-classes", `${debut}La liste de tes classes n’a pas pu être relue. ${raisonDe(erreur)}`, "erreur");
      return;
    }
    montrerSansClasse(true);
    messager("message-premiere-classe", `${debut}Ta classe n’a pas pu s’ouvrir. ${raisonDe(erreur)}`, "erreur");
  }

  // Aller dans une classe, et dire la panne s'il y en a une (« avant » : ce qui
  // a déjà réussi). Vrai seulement si la classe (ou l'écran sans classe) est
  // à l'écran : l'appelant pose alors son message de réussite.
  async function allerSansPerdre(avant, ...demandees) {
    try { return await allerDansUneClasse(...demandees); }
    catch (erreur) { echecDeLaTransition(erreur, avant); return false; }
  }

  // L'écran sans classe ouverte : « Crée ta première classe » (il n'en a
  // aucune), ou — correctif des lots 5, point 3 — « Ta classe n'a pas pu
  // s'ouvrir » avec « Réessayer » (la liste ou le tableau en panne).
  function montrerSansClasse(enPanne) {
    $("carte-premiere-classe").hidden = enPanne;
    $("carte-reessayer").hidden = !enPanne;
    montrer("ecran-premiere-classe");
  }

  // Plus de classe ouverte (elle vient d'être supprimée, ou n'est plus
  // partagée) : la page n'en garde rien qui puisse resservir — ni dans ses
  // variables, ni dans le document (correctif des lots 5, point 2 :
  // viderLaClasse).
  function quitterLaClasse() {
    demandeAppli += 1;
    fermerFenetreEleve();
    oublierRecherche();
    arreterVeilleEvaluation();
    oublierEvalCalcul();
    evaluation = null;
    evalContenu = null;
    ligueRecords = null;
    reglage = null;
    classe = null;
    droitClasse = "proprietaire";
    eleves = [];
    tableaux = {};
    lectureClasse = null;
    idsAffiches = [];
    vue = "appli";
    viderLaClasse();
  }

  // Où dire ce qui arrive aux classes : en haut de la classe ouverte, ou sur
  // l'écran « Crée ta première classe » — ou sur Mon compte quand c'est lui
  // qui est à l'écran (correctif des lots 5, point 4).
  function zoneClasses() {
    if (!$("ecran-compte").hidden) return "message-compte";
    return $("ecran-premiere-classe").hidden ? "message-classes" : "message-premiere-classe";
  }

  // Ouvrir une classe — ou la relire, après un ajout d'élèves, un collage, une
  // restauration, un changement d'activités. Lot « splat-suivi-4 » : on lit le
  // tableau de l'activité à montrer (celle déjà affichée si c'est la même
  // classe, sinon le dernier choix de l'onglet, sinon la première de la
  // classe), et les listes des autres activités sont oubliées : elles seront
  // relues quand on les choisira.
  // Correctif des lots 5 : vrai si la classe est à l'écran, faux si
  // l'ouverture est périmée ; avec {remonter: true} (allerDansUneClasse), une
  // panne remonte au lieu d'être dite ici.
  // Lot 5b, correctif (point 4) : {signal} borne la lecture — la relecture
  // qui suit un enregistrement (relireBornee) s'arrête avec sa garde, le
  // tableau ET le moteur ; arrêtée, elle rend faux sans rien dire (l'appelant
  // le dit).
  async function ouvrirClasse(id, options) {
    // Un changement d'onglet encore en route ne vaut plus : on relit tout.
    // Lot 4b-bis (relecture Codex du 24/10) : le numéro de CETTE ouverture —
    // une autre classe ouverte, ou « Se déconnecter » (oublierEtat), pendant
    // l'attente le rend périmé, et sa réponse n'est plus posée dans la page.
    demandeAppli += 1;
    const numero = demandeAppli;
    const signal = options && options.signal;
    try {
      const memeClasse = Boolean(classe) && classe.id === id;
      // (Troisième relecture Codex : le geste d'évaluation encore en route
      // dans l'ancienne classe ne retient pas le premier geste de la nouvelle.)
      if (!memeClasse) evalCalculOccupe = false;
      const connue = classes.find(uneClasse => uneClasse.id === id);
      // La même classe, rouverte (un élève ajouté, une appli réglée) : on
      // reste dans l'onglet regardé, même s'il vient d'être grisé (lot 5b :
      // chaque appli a toujours son onglet). Une autre classe : l'appli
      // choisie la dernière fois si elle l'a, sinon sa première.
      const voulue = memeClasse && APPLIS.some(appli => appli.cle === appliAffichee)
        ? appliAffichee
        : appliAMontrer(lesApplisConnues(connue ? connue.applis : ["defi-tables"]), lireChoixAppli());
      const [donnees] = await Promise.all([api("tableau", {classe_id: id, appli: voulue}, {signal}), avecSignal(chargerMoteurDe(voulue), signal)]);
      if (numero !== demandeAppli || !jeton) return false;
      classe = donnees.classe;
      droitClasse = classe.droit || "proprietaire";
      // Correctif des lots 5 (point 11) : le menu « 405 ▾ » relit cette ligne —
      // le nom (renommée dans Réglages) et le nombre d'élèves (ajoutés,
      // supprimés) suivent, pas seulement les activités.
      if (connue) {
        connue.applis = classe.applis;
        connue.libelle = classe.libelle;
        connue.eleves = (donnees.eleves || []).length;
      }
      // Une autre classe s'ouvre toujours sur son tableau, jamais sur ses
      // Réglages ni sur ses codes — sauf une classe sans aucun élève, qui
      // s'ouvre sur Élèves : c'est la seule chose utile à y faire.
      if (!memeClasse) {
        // Lot 5c : une autre classe repart sans prénom cherché, fenêtre fermée.
        oublierRecherche();
        fermerFenetreEleve();
        vue = (donnees.eleves || []).length === 0 && droitClasse !== "lecture" ? "eleves"
          // Lot S2 : sur « La classe », le premier onglet — sauf si l'on
          // regardait une appli la dernière fois (retenu le temps de l'onglet).
          : (["", "classe"].includes(lireChoixAppli()) ? "classe" : "appli");
      }
      // Une autre classe s'ouvre en haut de la page — son nom et son résumé —,
      // pas au milieu, là où on en était dans la précédente (lot 5a).
      if (!memeClasse) window.scrollTo(0, 0);
      // Lot S2, correctif après Codex (point 1) : rien de la classe d'avant
      // dans La classe ni dans les cartes de Défi calcul, même cachées.
      if (!memeClasse) { viderZonesClasse(); viderZonesCalcul(); }
      // (Défi conversions, lot A : pas un prénom de l'autre classe dans ses cartes.)
      if (!memeClasse) viderZonesConv();
      // Lot B2, correctif (Codex, point 5) : rien de la carte du jour d'une autre classe.
      if (!memeClasse) viderCarteJour();
      // Lot « la semaine précédente » : une autre classe repart sur la
      // semaine en cours.
      if (!memeClasse) semaineClasse = 0;
      appliAffichee = voulue;
      eleves = elevesLus(voulue, donnees.eleves);
      tableaux = {[voulue]: eleves};
      lectureClasse = null;
      // Une lecture demandée après un changement de codes les a : on peut
      // de nouveau imprimer (deuxième relecture Codex).
      if (codesARelire.has(classe.id) && numero > codesARelire.get(classe.id)) codesARelire.delete(classe.id);
      $("titre-classe").textContent = classe.libelle;
      $("titre-classe-colle").textContent = classe.libelle;
      retenirDerniereClasse(classe.id);
      messager("message-classes", "", "");
      messager("message-classe", "", "");
      messager("message-appli", "", "");
      messager("message-nom", "", "");
      messager("message-supprimer", "", "");
      montrer("ecran-classe");
      appliquerDroits();
      // La liste des classes était en retard (activités changées ailleurs) :
      // une AUTRE classe s'ouvre sur une activité qu'elle a vraiment. La même
      // classe garde son onglet (grisé s'il le faut, lot 5b).
      const presentes = applisAMontrer();
      if (!memeClasse && presentes.length && !presentes.includes(voulue)) { poserAppli(); await afficherAppli(presentes[0]); return true; }
      poserAppli();
      dessinerTableau();
      return true;
    } catch (erreur) {
      if (numero !== demandeAppli || !jeton) return false;
      // Arrêtée par sa garde (relireBornee) : rien à dire ici.
      if (erreur && erreur.name === "AbortError") return false;
      if (options && options.remonter) throw erreur;
      surErreur(erreur, zoneClasses());
      return false;
    }
  }

  // Une attente qui s'arrête avec le signal (le chargement d'un moteur n'a
  // pas de signal à lui) ; sans signal, la promesse telle quelle.
  function avecSignal(promesse, signal) {
    if (!signal) return promesse;
    return new Promise((resolve, reject) => {
      const abandon = () => reject(Object.assign(new Error("aborted"), {name: "AbortError"}));
      if (signal.aborted) { abandon(); return; }
      signal.addEventListener("abort", abandon, {once: true});
      promesse.then(resolve, reject);
    });
  }

  // Un menu ouvert reste dans l'écran (correctif des lots 5, point 6) : au
  // téléphone, la barre collée commence par « 405 ▾ » — le menu des applis,
  // accroché à son sélecteur, finissait au-delà du bord droit et la page
  // défilait de côté. Il recule (marge négative) jusqu'à 16 px du bord, sans
  // jamais passer à gauche des 16 px de l'autre bord.
  function garderDansLEcran(menu) {
    menu.style.marginLeft = "";
    const r = menu.getBoundingClientRect();
    const trop = r.right - (document.documentElement.clientWidth - 16);
    if (trop > 0) menu.style.marginLeft = -Math.round(Math.min(trop, Math.max(0, r.left - 16))) + "px";
  }

  // --------------------------------------- le menu des classes (serveur pro, lot 5a)
  //
  // Choix de Gwenaël (planche 1, 25/10/2026) : le nom de la classe ouvre la
  // liste de ses classes — celles de classes.liste, déjà lue ; la classe
  // ouverte est cochée. Lot 5d (choix de Gwenaël, 25/10/2026) : plus d'écran
  // « Mes classes » ; « + Nouvelle classe » au bout du menu, et chaque ligne
  // dit ce que disait la tuile : la classe partagée par un collègue (et ce
  // qu'on peut y faire), la séance restée ouverte. Tout par textContent.

  function poserMenuClasses() {
    const liste = $("menu-classes-liste");
    liste.textContent = "";
    classes.forEach(uneClasse => {
      const li = document.createElement("li");
      const bouton = el("button");
      bouton.type = "button";
      const ouverte = Boolean(classe) && classe.id === uneClasse.id;
      // Correctif des lots 5 (point 11) : la classe ouverte se lit telle
      // qu'elle est maintenant — renommée, des élèves ajoutés ou supprimés —
      // et pas telle que classes.liste l'a rendue à la connexion.
      const libelle = ouverte ? classe.libelle : uneClasse.libelle;
      const nombre = ouverte ? eleves.length : uneClasse.eleves;
      const infos = el("span", "infos");
      const ligne = el("span", "ligne-1");
      ligne.appendChild(el("span", "", `${nombre} élève${nombre > 1 ? "s" : ""}`));
      const enCours = LIBELLES_DIRECT[uneClasse.direct];
      if (enCours) ligne.appendChild(el("em", "en-direct", enCours));
      infos.appendChild(ligne);
      if (uneClasse.droit !== "proprietaire") {
        infos.appendChild(el("span", "partage", `partagée par ${uneClasse.proprietaire || "un collègue"} · `
          + (uneClasse.droit === "ecriture" ? "modifiable" : "lecture seule")));
      }
      bouton.append(el("strong", "", libelle), infos);
      if (ouverte) bouton.setAttribute("aria-current", "true");
      bouton.addEventListener("click", () => {
        fermerMenuClasses();
        if (!ouverte) ouvrirClasse(uneClasse.id);
      });
      li.appendChild(bouton);
      liste.appendChild(li);
    });
  }

  // Le bouton qui a ouvert le menu : le grand titre, ou « 405 ▾ » de la barre
  // collée (téléphone) — le menu s'ouvre alors sous la barre, en position fixe.
  let menuOuvertPar = null;

  function ouvrirMenuClasses(bouton) {
    if (!classe) return;
    const depuis = bouton || $("bouton-classes");
    poserMenuClasses();
    const menu = $("menu-classes");
    menu.hidden = false;
    menuOuvertPar = depuis;
    depuis.setAttribute("aria-expanded", "true");
    if (depuis !== $("bouton-classes")) {
      const r = depuis.getBoundingClientRect();
      menu.classList.add("depuis-barre");
      menu.style.top = Math.round(r.bottom + 6) + "px";
      menu.style.left = Math.round(Math.max(16, r.left)) + "px";
    }
    garderDansLEcran(menu);
    const choisie = menu.querySelector('[aria-current="true"]') || $("nouvelle-classe");
    choisie.focus();
  }

  function fermerMenuClasses(rendreLaMain) {
    const menu = $("menu-classes");
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    menu.classList.remove("depuis-barre");
    menu.style.top = "";
    menu.style.left = "";
    menu.style.marginLeft = "";
    const depuis = menuOuvertPar || $("bouton-classes");
    menuOuvertPar = null;
    depuis.setAttribute("aria-expanded", "false");
    if (rendreLaMain) depuis.focus();
  }

  // --------------------------------------- la barre collée (serveur pro, lot 5a)
  //
  // Choix de Gwenaël (25/10/2026, au téléphone puis à l'ordinateur aussi) :
  // la ligne d'onglets reste collée en haut quand on descend (CSS : position
  // sticky). Collée, elle montre « 405 ▾ » en petit au début : changer de
  // classe ou d'appli d'un geste, où qu'on soit dans la page.
  function barreCollee() {
    return Boolean(classe) && !$("ecran-classe").hidden
      && $("repere-onglets").getBoundingClientRect().top < 0;
  }

  function marquerBarreCollee() {
    const collee = barreCollee();
    const barre = $("onglets");
    if (barre.classList.contains("collee") === collee) return;
    barre.classList.toggle("collee", collee);
    $("bouton-classes-colle").hidden = !collee;
    // Le menu ouvert depuis la barre ne reste pas suspendu quand elle se décolle.
    if (!collee && menuOuvertPar === $("bouton-classes-colle")) fermerMenuClasses();
    // La place a changé (« 405 ▾ » est apparu ou parti) : onglets ou sélecteur ?
    montrerOngletChoisi();
  }

  // Changer d'appli depuis la barre collée : on arrive au DÉBUT de l'appli,
  // juste sous la barre — pas au milieu de son tableau. La barre reste collée
  // (les 6 px passent sa marge du haut) : « 405 ▾ » ne disparaît pas.
  function remonterALaBarre() {
    if (!barreCollee()) return;
    window.scrollTo(0, Math.max(0, $("repere-onglets").getBoundingClientRect().top + window.scrollY + 6));
  }

  // ---------------------------------------- la dernière classe (serveur pro, lot 5a)
  //
  // À la connexion, la dernière classe ouverte s'ouvre directement (choix de
  // Gwenaël, 25/10/2026). Seul son NUMÉRO est gardé, sur l'appareil
  // (localStorage) : un numéro de classe n'est pas un secret (il est déjà dans
  // l'ancre « #classe= » de la séance en direct) et le serveur revérifie le
  // droit à chaque appel. Une classe qui n'est plus dans la liste du
  // professeur connecté (supprimée, partage retiré, autre professeur sur ce
  // poste) n'ouvre rien : allerDansUneClasse passe à une autre (lot 5d).
  const CLE_DERNIERE_CLASSE = "mathsgo-suivi-prof-derniere-classe";

  function lireDerniereClasse() {
    try { return Number(localStorage.getItem(CLE_DERNIERE_CLASSE)) || 0; } catch (_) { return 0; }
  }

  function retenirDerniereClasse(id) {
    try { localStorage.setItem(CLE_DERNIERE_CLASSE, String(id)); } catch (_) {}
  }

  function oublierDerniereClasse() {
    try { localStorage.removeItem(CLE_DERNIERE_CLASSE); } catch (_) {}
  }

  // ------------------------------------------- l'activité affichée (lot « splat-suivi-4 »)

  function lesApplisConnues(liste) {
    return APPLIS.filter(appli => (liste || []).includes(appli.cle)).map(appli => appli.cle);
  }

  // Les activités de la classe ouverte que la page sait montrer.
  function applisDeLaClasse() {
    return lesApplisConnues(classe && classe.applis);
  }

  // Les applis ouvertes (lot « Qui voit quoi », lot 4b, 24/10/2026) :
  // celles de la classe, PLUS celles qu'un élève a en plus (eleve.acces,
  // calculé par le serveur — le même pour toutes les listes lues). Depuis
  // le lot 5b, chaque appli a son onglet : celles-ci sont en clair, les
  // autres grisées (poserOnglets).
  function applisAMontrer(liste = eleves) {
    const enPlus = [];
    (liste || []).forEach(eleve => {
      const acces = eleve && eleve.acces;
      if (acces && Array.isArray(acces.applis)) acces.applis.forEach(cle => { if (!enPlus.includes(cle)) enPlus.push(cle); });
    });
    return lesApplisConnues(applisDeLaClasse().concat(enPlus));
  }

  // L'activité à montrer : celle qu'on voulait si la classe l'a, sinon la
  // première de la classe.
  function appliAMontrer(liste, voulue) {
    if (voulue && liste.includes(voulue)) return voulue;
    return liste[0] || "defi-tables";
  }

  function lireChoixAppli() {
    try { return sessionStorage.getItem(CLE_APPLI) || ""; } catch (_) { return ""; }
  }

  function retenirChoixAppli(cle) {
    try { sessionStorage.setItem(CLE_APPLI, cle); } catch (_) {}
  }

  // Le moteur de SPLAT!, chargé une fois, à la première ouverture de
  // l'onglet. Introuvable : null, et l'onglet le dit (dessinerTableauSplat).
  function chargerMoteurSplat() {
    if (!SPLAT && window.MathsGoSplatParcours) SPLAT = window.MathsGoSplatParcours;
    if (SPLAT) return Promise.resolve(SPLAT);
    if (!chargementSplat) {
      chargementSplat = new Promise(resolve => {
        const script = document.createElement("script");
        script.src = MOTEUR_SPLAT;
        script.addEventListener("load", () => { SPLAT = window.MathsGoSplatParcours || null; resolve(SPLAT); });
        script.addEventListener("error", () => { chargementSplat = null; resolve(null); });
        document.head.appendChild(script);
      });
    }
    return chargementSplat;
  }

  // Le moteur de Coffres magiques, de même : chargé une fois, à la première
  // ouverture de son onglet. Introuvable : null, et l'onglet le dit.
  function chargerMoteurCoffres() {
    if (!COFFRES && window.MathsGoCoffresParcours) COFFRES = window.MathsGoCoffresParcours;
    if (COFFRES) return Promise.resolve(COFFRES);
    if (!chargementCoffres) {
      chargementCoffres = new Promise(resolve => {
        const script = document.createElement("script");
        script.src = MOTEUR_COFFRES;
        script.addEventListener("load", () => { COFFRES = window.MathsGoCoffresParcours || null; resolve(COFFRES); });
        script.addEventListener("error", () => { chargementCoffres = null; resolve(null); });
        document.head.appendChild(script);
      });
    }
    return chargementCoffres;
  }

  // Le moteur de Solèy, de même (étape 3) : chargé une fois, à la première
  // ouverture de son onglet. Introuvable : null, et l'onglet le dit.
  function chargerMoteurSoley() {
    if (!SOLEY && window.MathsGoSoleyParcours) SOLEY = window.MathsGoSoleyParcours;
    if (SOLEY) return Promise.resolve(SOLEY);
    if (!chargementSoley) {
      chargementSoley = new Promise(resolve => {
        const script = document.createElement("script");
        script.src = MOTEUR_SOLEY;
        script.addEventListener("load", () => { SOLEY = window.MathsGoSoleyParcours || null; resolve(SOLEY); });
        script.addEventListener("error", () => { chargementSoley = null; resolve(null); });
        document.head.appendChild(script);
      });
    }
    return chargementSoley;
  }

  // Le moteur d'Anzan, de même (lot 4b) : chargé une fois, à la première
  // ouverture de son onglet. Introuvable : null, et l'onglet le dit.
  function chargerMoteurAnzan() {
    if (!ANZAN && window.MathsGoFlashAnzanParcours) ANZAN = window.MathsGoFlashAnzanParcours;
    if (ANZAN) return Promise.resolve(ANZAN);
    if (!chargementAnzan) {
      chargementAnzan = new Promise(resolve => {
        const script = document.createElement("script");
        script.src = MOTEUR_ANZAN;
        script.addEventListener("load", () => { ANZAN = window.MathsGoFlashAnzanParcours || null; resolve(ANZAN); });
        script.addEventListener("error", () => { chargementAnzan = null; resolve(null); });
        document.head.appendChild(script);
      });
    }
    return chargementAnzan;
  }

  // Défi calcul (lot 2b) : ses deux moteurs, le noyau puis la progression,
  // à la première ouverture de l'onglet. Rend le moteur de progression, ou
  // null si l'un des deux manque.
  function chargerMoteurCalcul() {
    if (!CALCUL_CORE && window.MATHSGO_DEFI_CALCUL_CORE) CALCUL_CORE = window.MATHSGO_DEFI_CALCUL_CORE;
    if (!CALCUL && window.MATHSGO_DEFI_CALCUL_MON_PARCOURS) CALCUL = window.MATHSGO_DEFI_CALCUL_MON_PARCOURS;
    if (!CALCUL_EVAL && window.MATHSGO_DEFI_CALCUL_EVALUATION) CALCUL_EVAL = window.MATHSGO_DEFI_CALCUL_EVALUATION;
    if (CALCUL && CALCUL_CORE) return Promise.resolve(CALCUL);
    if (!chargementCalcul) {
      const charger = (adresse, global) => new Promise(resolve => {
        if (window[global]) { resolve(window[global]); return; }
        const script = document.createElement("script");
        script.src = adresse;
        script.addEventListener("load", () => resolve(window[global] || null));
        script.addEventListener("error", () => resolve(null));
        document.head.appendChild(script);
      });
      chargementCalcul = charger(MOTEUR_CALCUL_CORE, "MATHSGO_DEFI_CALCUL_CORE")
        .then(core => { CALCUL_CORE = core; return core ? charger(MOTEUR_CALCUL, "MATHSGO_DEFI_CALCUL_MON_PARCOURS") : null; })
        // (Évaluation personnalisée, lot 1 : la règle vient après, et son
        // absence ne retire rien à l'onglet.)
        .then(moteur => (moteur ? charger(MOTEUR_CALCUL_EVALUATION, "MATHSGO_DEFI_CALCUL_EVALUATION").then(regle => { CALCUL_EVAL = regle; return moteur; }) : moteur))
        .then(moteur => { CALCUL = moteur; if (!CALCUL || !CALCUL_CORE) chargementCalcul = null; return CALCUL && CALCUL_CORE ? CALCUL : null; });
    }
    return chargementCalcul;
  }

  // Défi conversions (lot 5) : la carte puis le moteur, à la première
  // ouverture de l'onglet. Rend le moteur, ou null si l'un des deux manque.
  function chargerMoteurConversions() {
    if (!CONV_CARTE && window.MATHSGO_CONVERSIONS_CARTE) CONV_CARTE = window.MATHSGO_CONVERSIONS_CARTE;
    if (!CONV && window.MATHSGO_DEFI_CONVERSIONS_PARCOURS) CONV = window.MATHSGO_DEFI_CONVERSIONS_PARCOURS;
    if (CONV && CONV_CARTE) return Promise.resolve(CONV);
    if (!chargementConv) {
      const charger = (adresse, global) => new Promise(resolve => {
        if (window[global]) { resolve(window[global]); return; }
        const script = document.createElement("script");
        script.src = adresse;
        script.addEventListener("load", () => resolve(window[global] || null));
        script.addEventListener("error", () => resolve(null));
        document.head.appendChild(script);
      });
      chargementConv = charger(MOTEUR_CONVERSIONS_CARTE, "MATHSGO_CONVERSIONS_CARTE")
        .then(carte => { CONV_CARTE = carte; return carte ? charger(MOTEUR_CONVERSIONS, "MATHSGO_DEFI_CONVERSIONS_PARCOURS") : null; })
        .then(moteur => { CONV = moteur; if (!CONV || !CONV_CARTE) chargementConv = null; return CONV && CONV_CARTE ? CONV : null; });
    }
    return chargementConv;
  }

  // Le moteur qu'il faut à une activité (Défi tables : déjà dans la page).
  function chargerMoteurDe(cle) {
    if (cle === "splat") return chargerMoteurSplat();
    if (cle === "coffres") return chargerMoteurCoffres();
    if (cle === "flash-anzan") return chargerMoteurAnzan();
    if (cle === "defi-calcul") return chargerMoteurCalcul();
    if (cle === "defi-conversions") return chargerMoteurConversions();
    if (cle === "soley") return chargerMoteurSoley();
    return Promise.resolve(null);
  }

  // Ce qui change avec l'activité affichée : les onglets (un par activité de
  // la classe, TOUJOURS là depuis le lot « Ma classe : réglages » ; celui
  // qu'on regarde est souligné, aucun dans les Réglages), l'en-tête du
  // tableau, les tris, et ce qui est propre à Défi tables (« Les calculs qui
  // coincent », « À imprimer »).
  function poserAppli() {
    poserVue();
    poserOnglets();
    const splat = appliAffichee === "splat";
    const coffres = appliAffichee === "coffres";
    const anzan = appliAffichee === "flash-anzan";
    const calcul = appliAffichee === "defi-calcul";
    const conv = appliAffichee === "defi-conversions";
    const soley = appliAffichee === "soley";
    $("entete-defi-tables").hidden = splat || coffres || anzan || calcul || conv || soley;
    $("entete-splat").hidden = !splat;
    $("entete-soley").hidden = !soley;
    $("entete-coffres").hidden = !coffres || periodeCoffres === "semaine";
    $("entete-coffres-semaine").hidden = !coffres || periodeCoffres !== "semaine";
    $("periode-coffres").hidden = !coffres;
    $("entete-anzan").hidden = !anzan;
    $("entete-defi-calcul").hidden = !calcul;
    $("entete-defi-conversions").hidden = !conv;
    $("note-coffres").hidden = !coffres;
    $("bloc-imprimer").hidden = splat || coffres || anzan || calcul || conv || soley;
    if (splat || coffres || anzan || calcul || conv || soley) $("fragiles").hidden = true;
    if (coffres || anzan || conv || soley) $("objectif").hidden = true;
    if (!splat) $("splat-mondes").hidden = true;
    // Défi calcul (lot 2b) : sa carte « À reprendre en classe » et son bouton
    // « Imprimer la grille » n'existent que dans son onglet.
    if (!calcul) {
      ["dc-reprendre", "dc-imprimer-grille", "dc-ouest", "dc-semaines", "dc-rates"].forEach(id => { $(id).hidden = true; });
      // (Évaluation personnalisée, lot 1 : son aperçu aussi.)
      $("dc-eval").hidden = true;
    }
    // Défi conversions, lot A : ses cartes n'existent que dans son onglet
    // Correctif après Codex (bloquant) : hors de l'onglet (une autre appli,
    // « La classe », « Élèves », « Réglages »), leurs prénoms partent tout
    // de suite, sans attendre le dessin suivant.
    if (!conv || vue !== "appli") {
      if (typeof viderZonesConv === "function") viderZonesConv();
      else ["cv-haut", "cv-grille-carte"].forEach(id => { const zone = $(id); if (zone) zone.hidden = true; });
    }
    poserTris();
    // Serveur pro, lot 5b : la ligne « qui voit » (ou la carte d'un onglet
    // grisé) en haut de l'onglet.
    poserQuiVoit();
    // Lot « cours-appli » : l'onglet Cours (sa vue et son panneau).
    poserCours();
    // Lot « Les records » : la carte, Défi tables seulement (relue à chaque
    // ouverture de la classe). Pas dans les Réglages : elle n'y est pas.
    chargerRecords();
    // Lot E1 : la carte « Évaluations », Défi tables seulement, en écriture.
    // Dans les Réglages, ni lecture ni veille (evalVisible).
    poserEvaluations();
  }

  // Serveur pro, lot 5b (choix de Gwenaël, planche 3 de l'étape 4) : chaque
  // appli a TOUJOURS son onglet. Ouverte à la classe, ou à quelques élèves
  // seulement : son nom (lot 8, 31/10/2026 : plus de pastille « Anzan 1 »,
  // la ligne de l'onglet dit qui la voit ; le lecteur d'écran l'entend
  // toujours). Ouverte à personne : grisée — dedans, de quoi l'ouvrir. Celui
  // qu'on regarde est souligné, aucun hors de la vue de l'activité. Rend la
  // liste des applis ouvertes (à la classe ou à quelqu'un).
  function poserOnglets() {
    const presentes = applisAMontrer();
    document.querySelectorAll("#choix-appli button[data-appli]").forEach(bouton => {
      const cle = bouton.dataset.appli;
      bouton.hidden = false;
      bouton.textContent = nomDeLAppli(cle);
      const quelques = parLaClasse(cle) ? 0 : (eleves || []).filter(eleve => accesDe(eleve).applis.includes(cle)).length;
      bouton.classList.toggle("eteint", !presentes.includes(cle));
      bouton.removeAttribute("title");
      if (quelques) {
        bouton.setAttribute("aria-label", `${nomDeLAppli(cle)}, ouvert à ${quelques} élève${quelques > 1 ? "s" : ""}`);
      } else if (!presentes.includes(cle)) {
        bouton.setAttribute("aria-label", `${nomDeLAppli(cle)}, fermé à la classe`);
      } else {
        bouton.removeAttribute("aria-label");
      }
      bouton.setAttribute("aria-pressed", String(vue === "appli" && cle === appliAffichee));
    });
    montrerOngletChoisi();
    return presentes;
  }

  // Serveur pro, lot 5a : au téléphone, la rangée des applis défile. L'onglet
  // choisi y est toujours ramené en vue (sans faire bouger la page), et la
  // rangée s'efface vers la droite tant qu'il reste des onglets à droite.
  function marquerSuiteOnglets() {
    const rangee = $("choix-appli");
    rangee.classList.toggle("suite", rangee.scrollLeft + rangee.clientWidth < rangee.scrollWidth - 2);
  }

  // Onglets ou sélecteur (choix de Gwenaël, 25/10/2026) : les onglets tant
  // qu'ils tiennent sur la ligne ; sinon « Défi tables ▾ ». La page mesure
  // elle-même : rien à régler quand une appli s'ajoute.
  function poserModeApplis() {
    const barre = $("onglets");
    const rangee = $("choix-appli");
    barre.classList.remove("mode-selecteur");
    const deborde = rangee.scrollWidth > rangee.clientWidth + 1;
    barre.classList.toggle("mode-selecteur", deborde);
    $("choix-appli-menu").hidden = !deborde;
    if (deborde) {
      const appli = APPLIS.find(une => une.cle === appliAffichee) || APPLIS[0];
      $("nom-appli").textContent = appli.nom;
      $("bouton-applis").classList.toggle("actif", vue === "appli");
    } else {
      fermerMenuApplis();
    }
    return deborde;
  }

  // La liste du sélecteur : les onglets qui seraient visibles, dans leur
  // ordre ; choisir une appli, c'est toucher son onglet (même chemin, mêmes
  // vérifications). L'appli regardée est cochée.
  function ouvrirMenuApplis() {
    if (!classe) return;
    const liste = $("menu-applis-liste");
    liste.textContent = "";
    document.querySelectorAll("#choix-appli button[data-appli]").forEach(onglet => {
      if (onglet.hidden) return;
      const li = document.createElement("li");
      // Lot 5b : le nom et le gris, comme l'onglet (lot 8 : plus de pastille).
      const bouton = el("button", onglet.classList.contains("eteint") ? "eteint" : "", nomDeLAppli(onglet.dataset.appli));
      if (onglet.hasAttribute("aria-label")) bouton.setAttribute("aria-label", onglet.getAttribute("aria-label"));
      bouton.type = "button";
      if (vue === "appli" && onglet.dataset.appli === appliAffichee) bouton.setAttribute("aria-current", "true");
      bouton.addEventListener("click", () => { fermerMenuApplis(); onglet.click(); });
      li.appendChild(bouton);
      liste.appendChild(li);
    });
    $("menu-applis").hidden = false;
    garderDansLEcran($("menu-applis"));
    $("bouton-applis").setAttribute("aria-expanded", "true");
    const choisie = liste.querySelector('[aria-current="true"]') || liste.querySelector("button");
    if (choisie) choisie.focus();
  }

  function fermerMenuApplis(rendreLaMain) {
    const menu = $("menu-applis");
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    menu.style.marginLeft = "";
    $("bouton-applis").setAttribute("aria-expanded", "false");
    if (rendreLaMain) $("bouton-applis").focus();
  }

  function montrerOngletChoisi() {
    if (poserModeApplis()) return;
    const rangee = $("choix-appli");
    const actif = rangee.querySelector('button[aria-pressed="true"]:not([hidden])');
    if (actif && rangee.scrollWidth > rangee.clientWidth) {
      const r = rangee.getBoundingClientRect();
      const a = actif.getBoundingClientRect();
      if (a.right > r.right - 24) rangee.scrollLeft += a.right - r.right + 40;
      else if (a.left < r.left) rangee.scrollLeft -= r.left - a.left + 8;
    }
    marquerSuiteOnglets();
  }

  // La vue sous les onglets : l'activité, les Élèves (lot « Ma classe :
  // élèves ») ou les Réglages (lot « Ma classe : réglages »). Un collègue n'a
  // pas l'onglet Réglages, un collègue « voir seulement » pas l'onglet
  // Élèves : pour eux, l'activité.
  function poserVue() {
    if (vue === "reglages" && droitClasse !== "proprietaire") vue = "appli";
    if (vue === "eleves" && droitClasse === "lecture") vue = "appli";
    if (vue !== "eleves" && vue !== "reglages" && vue !== "classe") vue = "appli";
    $("vue-appli").hidden = vue !== "appli";
    $("vue-classe").hidden = vue !== "classe";
    $("onglet-classe").setAttribute("aria-pressed", String(vue === "classe"));
    $("vue-eleves").hidden = vue !== "eleves";
    $("vue-reglages").hidden = vue !== "reglages";
    // Lot B2 : la carte suit la classe relue (un autre onglet, une appli
    // fermée) ; le brouillon reste tant que la liste rangée n'a pas changé.
    if (vue === "reglages" && classe) poserJourClasse(false);
    $("onglet-eleves").setAttribute("aria-pressed", String(vue === "eleves"));
    $("onglet-reglages").setAttribute("aria-pressed", String(vue === "reglages"));
    garderPopEleves();
    // (Lot 4, deuxième relecture Codex : La classe, Élèves, Réglages — hors
    // de l'onglet de Défi calcul, ni résultats ni tableau projeté ne restent.)
    // (Sixième relecture : l'état mémorisé s'en va aussi — une évaluation
    // effacée pendant l'absence ne se projette pas au retour ; revenu, la page relit.)
    if (vue !== "appli" || appliAffichee !== "defi-calcul") oublierEvalCalcul();
    else relireEvalSiOublie();
  }

  function ouvrirEleves() {
    if (!classe || droitClasse === "lecture") return;
    vue = "eleves";
    poserAppli();
  }

  function ouvrirReglages() {
    if (!classe || droitClasse !== "proprietaire") return;
    vue = "reglages";
    $("nom-classe").value = classe.libelle;
    messager("message-nom", "", "");
    messager("message-supprimer", "", "");
    // Correctif (Codex, point 6) : rouvrir les Réglages de la même classe
    // garde le brouillon tant que la liste rangée n'a pas changé.
    poserJourClasse(false);
    poserAppli();
  }

  // Serveur pro, lot 5c : plus de menu « Trier par ». Une colonne que l'appli
  // ne connaît pas repart au prénom ; le titre de la colonne triée porte
  // aria-sort, que la flèche ▲ ▼ dessine (de A à Z = croissant).
  function poserTris() {
    const colonnes = TRIS[appliAffichee] || TRIS["defi-tables"];
    if (!colonnes.includes(tri.colonne)) tri = {colonne: "prenom", sens: 1};
    document.querySelectorAll("#tableau thead th").forEach(th => {
      const bouton = th.querySelector("button[data-tri]");
      if (bouton && bouton.dataset.tri === tri.colonne) th.setAttribute("aria-sort", tri.sens === 1 ? "ascending" : "descending");
      else th.removeAttribute("aria-sort");
    });
  }

  // Passer d'une activité à l'autre. La liste d'une activité déjà lue pour
  // cette classe est reprise telle quelle ; sinon un appel « tableau ». Deux
  // clics rapprochés : c'est le dernier qui gagne. Ne touche pas à la vue :
  // après un changement d'activités dans les Réglages, on y reste ; c'est le
  // clic sur un onglet d'activité qui en sort.
  async function afficherAppli(cle) {
    // Lot 5b : chaque appli a son onglet, même fermée (grisée).
    if (!classe || !APPLIS.some(appli => appli.cle === cle)) return;
    const numero = ++demandeAppli;
    try {
      await chargerMoteurDe(cle);
      const fraiche = !tableaux[cle];
      // Relecture Codex du lot 2b de Défi calcul : une liste lue SANS son
      // moteur (le script avait échoué) garde des résumés vides ; si le
      // moteur est là maintenant, on la relit — sans rappeler le serveur.
      if (tableaux[cle] && tableaux[cle].some(eleve => eleve.parcours && eleve.lu && eleve.lu.lisible === false)) {
        tableaux[cle] = elevesLus(cle, tableaux[cle]);
      }
      const classeId = classe.id;
      const donnees = tableaux[cle] ? null : await api("tableau", {classe_id: classeId, appli: cle});
      const liste = tableaux[cle] || elevesLus(cle, donnees.eleves);
      if (numero !== demandeAppli || !jeton) return;
      // Correctif B3 (Codex, point 6) : un tableau frais dit la classe ET ses
      // élèves du même instant — les deux sont repris ensemble, et seulement
      // si c'est encore la classe ouverte.
      if (!classe || classe.id !== classeId) return;
      if (donnees && donnees.classe && donnees.classe.id === classeId) reprendreLaClasse(donnees.classe);
      // Lot 4b-bis (relecture Codex) : une liste fraîche dit ce que voit
      // chaque élève MAINTENANT (un autre onglet du navigateur a pu retirer
      // Anzan à Rania) — on le reporte sur les listes déjà lues.
      if (fraiche) reporterAccesDeLaListe(liste);
      // Lot 5b : une appli que plus personne n'a s'affiche quand même — son
      // onglet est grisé, et dedans la carte « … est fermé à la 405 ».
      tableaux[cle] = liste;
      appliAffichee = cle;
      eleves = liste;
      retenirChoixAppli(cle);
      messager("message-appli", "", "");
      poserAppli();
      redessin.demander();
    } catch (erreur) {
      if (numero === demandeAppli) surErreur(erreur, "message-appli");
    }
  }

  // Correctif B3 (relecture Codex, point 6) : la classe d'un tableau frais
  // (changement d'onglet) remplace ce que la page en savait — ses activités,
  // ses réglages, sa liste du jour et ses portes —, comme ouvrirClasse ; le
  // droit et la séance en direct restent ceux de l'ouverture.
  function reprendreLaClasse(fraiche) {
    ["libelle", "applis", "reglages", "jour", "portes", "portes_classe"].forEach(nom => {
      if (fraiche[nom] !== undefined) classe[nom] = fraiche[nom];
    });
    delete classe.effectifsPerimes;
  }

  // Lot 4b-bis : ce que voit chaque élève (acces, ajouts), lu dans une liste
  // fraîche, vaut pour toutes les listes déjà lues (SPLAT! recompte ses
  // mondes).
  function reporterAccesDeLaListe(liste) {
    (liste || []).forEach(frais => {
      Object.keys(tableaux).forEach(cle => {
        (tableaux[cle] || []).forEach(autre => {
          if (autre.id !== frais.id || autre === frais) return;
          autre.ajouts = frais.ajouts;
          autre.acces = frais.acces;
          autre.reglages = frais.reglages;
          if (cle === "splat") autre.lu = lireSplat(autre.parcours, autre);
        });
      });
    });
  }

  // Un élève est le même dans toutes les activités : un prénom, un code
  // changés — ou un élève supprimé — valent pour les listes déjà lues.
  // Le code n'est recopié que par « Donner un nouveau code » (avecCode) :
  // un prénom enregistré APRÈS un changement de tous les codes partait d'un
  // élève lu avant, et remettait l'ancien code dans les listes (deuxième
  // relecture Codex du lot sécurité, 18/12/2026).
  function reporterEleve(eleve, supprime, avecCode) {
    Object.keys(tableaux).forEach(cle => {
      if (supprime) { tableaux[cle] = tableaux[cle].filter(autre => autre.id !== eleve.id); return; }
      tableaux[cle].forEach(autre => {
        if (autre.id !== eleve.id || autre === eleve) return;
        autre.prenom = eleve.prenom;
        autre.initiale = eleve.initiale;
        if (avecCode) autre.code = eleve.code;
      });
    });
    if (supprime) tableaux[appliAffichee] = eleves;
  }

  // ------------------------------------------------ Suivre ses élèves, lot S2 : la classe et la fiche
  //
  // Choix de Gwenaël du 07/11/2026 (planches 1 à 3 du chantier « Suivre ses
  // élèves ») : un premier onglet « La classe » — en haut « À aider » et « À
  // féliciter », puis une ligne par élève, toutes applis ensemble (ses 7
  // jours de la semaine, ses 4 dernières semaines en chiffres) — et une FICHE
  // d'élève, la même depuis n'importe quel onglet : « Vue d'ensemble », puis
  // un onglet par appli pour le détail.
  // RIEN DE NOUVEAU N'EST DEMANDÉ AU SERVEUR : la page relit les listes
  // « tableau » qu'elle sait déjà lire, appli par appli, et chaque moteur rend
  // le même résumé (resumeSuivi, lot S1) — des nombres et des dates, jamais
  // une phrase, jamais un temps passé (décision du 07/11 : « aider l'élève,
  // pas le fliquer »). C'est la page qui écrit, et tout ce qui vient d'un
  // élève (prénoms compris) est posé par textContent : jamais du HTML.

  // Les couleurs des applis (le point de couleur du calendrier, la barre de
  // « Où il en est ») : celles de l'univers maths&go — le filet teal, le bleu,
  // l'orange et le jaune du dégradé de la marque, et le violet des mondes
  // SPLAT! (déjà dans cette page) pour Anzan.
  const COULEURS_APPLIS = {"defi-tables": "#08aaa5", "defi-calcul": "#0b67b2", "splat": "#f58220", "coffres": "#f9bf3b", "flash-anzan": "#7b42b4", "defi-conversions": "#d99a00",
    // (Solèy, étape 3 : le violet de son ciel.)
    "soley": "#241b4d"};
  // Les dessins des applis, ceux des tuiles de Mon espace (index.php du
  // serveur, ICONES), recopiés tels quels : des constantes de la page, jamais
  // une donnée reçue.
  const ICONES_APPLIS = {
    "defi-tables": '<svg viewBox="0 0 46 46" aria-hidden="true" focusable="false"><rect width="46" height="46" rx="12" fill="#eaf1fa"/><g transform="translate(9,9)"><rect x="0" y="0" width="13" height="13" rx="3" fill="#063f86"/><rect x="15" y="0" width="13" height="13" rx="3" fill="#063f86"/><rect x="0" y="15" width="13" height="13" rx="3" fill="#063f86"/><rect x="15" y="15" width="13" height="13" rx="3" fill="#08aaa5"/><g stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M4 4l5 5M9 4l-5 5"/></g></g></svg>',
    "defi-calcul": '<svg viewBox="0 0 46 46" aria-hidden="true" focusable="false"><rect width="46" height="46" rx="12" fill="#eaf1fa"/><g stroke="#0755b8" stroke-width="3.6" stroke-linecap="round"><path d="M15 9.5v9M10.5 14h9"/><path d="M26.5 14h9"/></g><g stroke="#d95f02" stroke-width="3.6" stroke-linecap="round"><path d="M11 27.5l8 8M19 27.5l-8 8"/><path d="M26.5 31.5h9"/></g><g fill="#d95f02"><circle cx="31" cy="26.5" r="2.2"/><circle cx="31" cy="36.5" r="2.2"/></g></svg>',
    "coffres": '<svg viewBox="0 0 46 46" aria-hidden="true" focusable="false"><rect width="46" height="46" rx="12" fill="#eaf1fa"/><path d="M9 20a14 9 0 0 1 28 0Z" fill="#a77b50" stroke="#62412d" stroke-width="1.8" stroke-linejoin="round"/><rect x="9" y="20" width="28" height="16" rx="2.5" fill="#a77b50" stroke="#62412d" stroke-width="1.8"/><rect x="9" y="18.5" width="28" height="4" fill="#f9bf3b" stroke="#a85b08" stroke-width="1.4"/><rect x="19.5" y="20.5" width="7" height="9" rx="1.6" fill="#f9bf3b" stroke="#a85b08" stroke-width="1.4"/><path d="M23 23.4v3.2" stroke="#62412d" stroke-width="1.8" stroke-linecap="round"/></svg>',
    "flash-anzan": '<svg viewBox="0 0 46 46" aria-hidden="true" focusable="false"><rect width="46" height="46" rx="12" fill="#eaf1fa"/><rect x="7.5" y="9.5" width="31" height="27" rx="3.5" fill="#fff" stroke="#10294a" stroke-width="2.4"/><g stroke="#9fb4c4" stroke-width="1.4"><path d="M15 11v24M23 11v24M31 11v24"/></g><rect x="12" y="11.6" width="6" height="3" rx="1.5" fill="#c9d8e4"/><rect x="12" y="31.8" width="6" height="3" rx="1.5" fill="#c9d8e4"/><rect x="12" y="28.4" width="6" height="3" rx="1.5" fill="#c9d8e4"/><rect x="20" y="31.8" width="6" height="3" rx="1.5" fill="#c9d8e4"/><rect x="20" y="28.4" width="6" height="3" rx="1.5" fill="#c9d8e4"/><rect x="28" y="11.6" width="6" height="3" rx="1.5" fill="#c9d8e4"/><rect x="12" y="20.4" width="6" height="3" rx="1.5" fill="#087a71"/><rect x="12" y="23.8" width="6" height="3" rx="1.5" fill="#087a71"/><rect x="20" y="14.6" width="6" height="3" rx="1.5" fill="#087a71"/><rect x="20" y="20.4" width="6" height="3" rx="1.5" fill="#087a71"/><rect x="20" y="23.8" width="6" height="3" rx="1.5" fill="#087a71"/><rect x="28" y="20.4" width="6" height="3" rx="1.5" fill="#087a71"/><rect x="28" y="23.8" width="6" height="3" rx="1.5" fill="#087a71"/><rect x="28" y="27.2" width="6" height="3" rx="1.5" fill="#087a71"/><rect x="28" y="30.6" width="6" height="3" rx="1.5" fill="#087a71"/><rect x="7.5" y="18" width="31" height="2" fill="#10294a"/></svg>',
    "splat": '<svg viewBox="-2 -2 28 28" aria-hidden="true" focusable="false"><path d="M21.45 12c.529.493 1.283 1.157 1.472 1.73.189.573-.034 1.225-.337 1.709-.303.485-.991.847-1.481 1.2-.49.352-.965.666-1.459.916-.494.25-.993.462-1.506.584-.513.122-1.142.006-1.572.147-.43.141-.732.251-1.007.701-.274.451-.335 1.345-.64 2-.305.656-.703 1.578-1.19 1.935-.487.357-1.175.346-1.73.208-.555-.138-1.112-.681-1.598-1.038-.487-.357-.932-.712-1.322-1.105-.391-.392-.747-.801-1.022-1.251-.274-.45-.358-1.085-.625-1.45-.267-.365-.465-.619-.978-.741-.513-.122-1.382.097-2.1.01-.718-.088-1.718-.182-2.208-.535-.49-.352-.692-1.01-.732-1.581-.04-.57.304-1.267.493-1.841.189-.573.389-1.105.642-1.598.253-.493.531-.958.875-1.358.343-.4.921-.676 1.185-1.043.265-.367.445-.634.403-1.159-.043-.526-.52-1.285-.658-1.995-.139-.709-.358-1.689-.174-2.264.184-.575.747-.971 1.277-1.185.53-.215 1.3-.103 1.903-.1.604.003 1.172.028 1.719.117.547.088 1.075.209 1.562.412.487.203.927.667 1.358.805.431.138.74.227 1.227.024.486-.202 1.061-.89 1.693-1.241.632-.352 1.497-.863 2.1-.866.604-.003 1.155.411 1.522.849.368.438.499 1.204.683 1.779.184.575.335 1.123.42 1.67.085.548.133 1.088.091 1.613-.043.526-.348 1.088-.346 1.541.001.452.012.774.356 1.174.343.4 1.175.734 1.704 1.227Z" fill="#0b67b2" stroke="#052f67" stroke-width="1.05"/><text x="12.4" y="14.2" text-anchor="middle" fill="#fff" font-family="Times New Roman, Times, serif" font-size="10" font-weight="700" font-style="italic">x</text></svg>',
    "defi-conversions": '<svg viewBox="0 0 46 46" aria-hidden="true" focusable="false"><rect width="46" height="46" rx="12" fill="#eaf1fa"/><rect x="8" y="10" width="30" height="10" rx="2" fill="#f9bf3b" stroke="#9a6a00" stroke-width="1.6"/><g stroke="#9a6a00" stroke-width="1.6" stroke-linecap="round"><path d="M14 10v5M20 10v3M26 10v5M32 10v3"/></g><g stroke="#0755b8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M11 31h22M28 26l5 5-5 5"/></g></svg>'
  };
  const JOURS_SEMAINE = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
  // « À aider », « À féliciter » : 6 lignes au plus (décision du 07/11).
  const LIGNES_CARTE = 6;
  // Absent : rien depuis 7 jours, toutes applis confondues (le seuil de Défi
  // tables, SEUILS.prof.absenceJours).
  const JOURS_ABSENT = 7;
  let triClasse = {colonne: "prenom", sens: 1};
  // Lot « la semaine précédente » (choix de Gwenaël du 14/11/2026) : la
  // colonne des 7 jours de La classe peut reculer de semaine en semaine
  // (‹ et ›). Combien de semaines en arrière : 0, la semaine en cours. Jamais
  // gardé — ni stockage, ni adresse : recharger la page, rouvrir l'onglet ou
  // une autre classe revient à la semaine en cours.
  let semaineClasse = 0;
  // Après un clic sur ‹ ou ›, le bouton à remettre sous le doigt (clavier) :
  // l'en-tête est redessiné.
  let focusSemaine = "";
  // La lecture des listes qui manquent à « La classe » : une par classe
  // ouverte (rien n'est relu en boucle si le serveur refuse) ; remise à
  // zéro quand la classe est relue.
  let lectureClasse = null;
  // La fiche : l'onglet regardé (« ensemble » ou la clé d'une appli), les
  // jours montrés dans « Ce qu'il a fait », les séances de Défi calcul.
  let ongletFiche = "ensemble";
  let joursFiche = 6;
  // Lot V3 : les calculs ratés montrés dans la fiche (10, puis tous).
  // Lot S4b : le jour touché dans son calendrier (mis en avant dans
  // « Activité »), oublié avec l'élève ou l'onglet.
  let jourChoisiFiche = null;

  // Les zones de La classe et des cartes de Défi calcul qui portent des
  // prénoms : vidées dès qu'elles ne sont plus redessinées (correctif après
  // Codex, point 1).
  const ZONES_LA_CLASSE = ["lc-aider-liste", "lc-aider-plus", "lc-feliciter-liste", "lc-feliciter-plus", "lc-entete", "lc-corps"];
  const ZONES_CALCUL_CLASSE = ["dc-eval-corps", "dc-ouest-paliers", "dc-grille", "dc-grille-legende", "dc-semaines-corps", "dc-reprendre-corps", "dc-rates-corps"];
  function viderZonesIds(ids) {
    ids.forEach(id => { const zone = $(id); if (zone) zone.textContent = ""; });
  }
  function viderZonesClasse() {
    viderZonesIds(ZONES_LA_CLASSE);
    ["lc-aider-plus", "lc-feliciter-plus"].forEach(id => { const zone = $(id); if (zone) zone.hidden = true; });
  }
  // Défi conversions, lot A : hors de son onglet, ses cartes sont vidées
  // (aucun prénom ne reste caché dans la page) et cachées.
  function viderZonesConv() {
    viderZonesIds(["cv-bloque-liste", "cv-bloque-pied", "cv-reprendre-corps", "cv-ceintures", "cv-grille", "cv-legende"]);
    ["cv-haut", "cv-grille-carte"].forEach(id => { const zone = $(id); if (zone) zone.hidden = true; });
  }

  function viderZonesCalcul() {
    viderZonesIds(ZONES_CALCUL_CLASSE);
    ["dc-ouest", "dc-semaines", "dc-rates"].forEach(id => { const zone = $(id); if (zone) zone.hidden = true; });
    // (Évaluation personnalisée, lot 1 : son aperçu aussi.)
    if ($("dc-eval")) $("dc-eval").hidden = true;
    // (Lot 4, relectures Codex : une autre classe, un autre onglet — rien de
    // l'évaluation ne reste, ni à l'écran ni en mémoire ; au retour, la page redemande.)
    oublierEvalCalcul();
  }

  // ----- les jours (des dates « 2026-11-12 », à l'heure de La Réunion)

  function jourPlus(jour, nombre) {
    const d = new Date(`${jour}T12:00:00Z`);
    if (isNaN(d)) return jour;
    d.setUTCDate(d.getUTCDate() + nombre);
    return d.toISOString().slice(0, 10);
  }

  function lundiDuJour(jour) {
    const d = new Date(`${jour}T12:00:00Z`);
    return isNaN(d) ? jour : jourPlus(jour, -((d.getUTCDay() + 6) % 7));
  }

  function joursEntre(avant, apres) {
    return Math.round((Date.parse(`${apres}T12:00:00Z`) - Date.parse(`${avant}T12:00:00Z`)) / 864e5);
  }

  function aujourdhuiSuivi() {
    return new Date().toLocaleDateString("en-CA", {timeZone: "Indian/Reunion"});
  }

  // « mercredi 11 nov. » ; « jeu. 12/11 » ; « 12/11 ».
  function jourEnClair(jour) {
    const d = new Date(`${jour}T12:00:00Z`);
    if (isNaN(d)) return String(jour);
    const texte = d.toLocaleDateString("fr-FR", {timeZone: "UTC", weekday: "long", day: "numeric", month: "short"});
    return texte.charAt(0).toUpperCase() + texte.slice(1);
  }

  function jourCourtChiffres(jourIso) {
    const d = new Date(`${jourIso}T12:00:00Z`);
    return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", {timeZone: "UTC", day: "2-digit", month: "2-digit"});
  }

  function pluriel(n, un, plusieurs) {
    return `${n} ${n > 1 ? (plusieurs || `${un}s`) : un}`;
  }

  // ----- ce que disent les moteurs

  function moteurSuivi(cle) {
    // (Défi conversions, lot 5 : son moteur, s'il est déjà chargé.)
    const conv = typeof CONV === "undefined" ? null : CONV;
    const moteur = {"defi-tables": PARCOURS, "defi-calcul": CALCUL, "splat": SPLAT, "coffres": COFFRES, "flash-anzan": ANZAN, "defi-conversions": conv}[cle];
    return moteur && typeof moteur.resumeSuivi === "function" ? moteur : null;
  }

  // Le résumé d'un élève dans une appli, pour 4 semaines finissant à
  // `aujourdhui` — gardé avec l'élève lu (une liste relue est un autre objet).
  const memoSuivi = new WeakMap();
  function suiviApp(cle, eleve, aujourdhui) {
    const moteur = moteurSuivi(cle);
    if (!eleve || !moteur || !eleve.parcours) return null;
    let parEleve = memoSuivi.get(eleve);
    if (!parEleve) { parEleve = new Map(); memoSuivi.set(eleve, parEleve); }
    const cleMemo = `${cle}|${aujourdhui}`;
    if (!parEleve.has(cleMemo)) {
      let resume = null;
      try { resume = moteur.resumeSuivi(eleve.parcours, {aujourdhui}); } catch (_) { resume = null; }
      parEleve.set(cleMemo, resume && Array.isArray(resume.jours) ? resume : null);
    }
    return parEleve.get(cleMemo);
  }

  function eleveDe(cle, id) {
    return (tableaux[cle] || []).find(eleve => eleve.id === id) || null;
  }

  // Les applis du bilan (absent, jours de travail, la fiche) : toutes celles
  // du catalogue. Correctif après Codex (point 4) : une appli fermée depuis
  // garde le travail déjà fait (modèle commun) — il compte toujours « toutes
  // applis confondues ». Ce sont les mêmes listes « tableau » qu'avant.
  function applisDuBilan() {
    return APPLIS.filter(appli => !appli.sansSuivi).map(appli => appli.cle);
  }

  // Les colonnes de « La classe » : les applis de la classe, celles qu'un
  // élève a en plus (les onglets en clair, lot 5b), et celles où quelqu'un a
  // déjà du travail.
  function applisDeLaVue() {
    const ouvertes = applisAMontrer(elevesDeLaVue());
    // (Solèy, étape 3 : pas de resumeSuivi, pas de colonne : sansSemaine.)
    return applisDuBilan().filter(cle => !APPLIS.some(appli => appli.cle === cle && appli.sansSemaine))
      .filter(cle => ouvertes.includes(cle) || (tableaux[cle] || []).some(aDuTravail));
  }

  // Les élèves de la classe : la même liste dans chaque lecture « tableau ».
  function elevesDeLaVue() {
    const lue = APPLIS.map(appli => tableaux[appli.cle]).find(liste => Array.isArray(liste));
    return lue || eleves || [];
  }

  // Solèy (étape 3, 18/12/2026) : son moteur ne raconte pas encore sa
  // semaine (pas de resumeSuivi) ; sa liste est complète dès que ce moteur
  // est chargé. (Écrit ici, sans fonction à part : les tests rejouent
  // cette fonction seule.)
  function listesManquantes() {
    return applisDuBilan().filter(cle => !tableaux[cle]
      || (moteurSuivi(cle) === null && cle !== "defi-tables" && !(cle === "soley" && typeof SOLEY !== "undefined" && SOLEY))
      || tableaux[cle].some(eleve => eleve.parcours && eleve.lu && eleve.lu.lisible === false));
  }

  // Une liste reçue, sans les élèves supprimés pendant l'attente : seulement
  // ceux de la classe telle que la page la connaît maintenant (un élève
  // supprimé quitte toutes les listes déjà lues, reporterEleve ; un élève
  // ajouté fait relire la classe, et `tableaux` avec elle).
  function sansSupprimes(liste) {
    const connus = new Set(elevesDeLaVue().map(eleve => eleve.id));
    return (liste || []).filter(eleve => connus.has(eleve.id));
  }

  // Lire ce qui manque (les moteurs, puis les listes), sans relire une liste
  // déjà là. Correctif après Codex (point 2) : une réponse ne s'écrit que
  // dans l'état pour lequel elle a été demandée — la même session
  // (generation), la même classe ET la même lecture de la classe
  // (ouvrirClasse refait `tableaux` : A → B → A, une relecture après un
  // ajout, une reconnexion rendent l'ancienne réponse périmée) ; un élève
  // supprimé pendant l'attente n'y revient pas. Chaque appli va au bout
  // (une panne n'arrête pas les autres) ; la première panne remonte ensuite.
  async function chargerApplis(cles) {
    const classeId = classe && classe.id;
    if (!classeId) return;
    const lesTableaux = tableaux;
    const session = generation;
    const aJour = () => tableaux === lesTableaux && generation === session && Boolean(jeton)
      && Boolean(classe) && classe.id === classeId;
    let panne = null;
    await Promise.all(cles.map(async cle => {
      try {
        await chargerMoteurDe(cle);
        if (!aJour()) return;
        if (tableaux[cle]) {
          if (tableaux[cle].some(eleve => eleve.parcours && eleve.lu && eleve.lu.lisible === false)) {
            tableaux[cle] = elevesLus(cle, tableaux[cle]);
            if (cle === appliAffichee) eleves = tableaux[cle];
          }
          return;
        }
        const donnees = await api("tableau", {classe_id: classeId, appli: cle});
        if (!aJour() || tableaux[cle]) return;
        tableaux[cle] = elevesLus(cle, sansSupprimes(donnees.eleves));
        reporterAccesDeLaListe(tableaux[cle]);
      } catch (erreur) {
        if (!panne) panne = erreur;
      }
    }));
    if (panne && aJour()) throw panne;
  }

  // La lecture des listes qui manquent, UNE par lecture de la classe (une
  // classe ouverte ou relue) : La classe et la fiche la partagent.
  // Correctif après Codex (points 3 et 5) : jamais relancée toute seule —
  // après une panne, ce qui manque le reste, et chaque dessin le dit à sa
  // place (marque.raison), sans écrire dans un message d'un autre écran ;
  // une session terminée passe par surErreur (la reconnexion). Recharger la
  // page, rouvrir la classe : une nouvelle lecture.
  function lectureAJour(marque) {
    return Boolean(marque) && lectureClasse === marque && Boolean(classe) && classe.id === marque.classeId
      && tableaux === marque.tableaux && generation === marque.session && Boolean(jeton);
  }

  // Lot « cours-appli-2 » (13/11/2026) : la fiche d'un élève montre aussi
  // les fiches de cours ouvertes (« Activité ») ; leur liste (« tableau » de
  // Cours, les jours d'ouverture) se lit avec les autres quand la classe a
  // l'appli Cours. Elle n'entre pas dans le bilan (jours de travail, absent,
  // La classe) : Cours reste sansSuivi.
  // Lot « cours-appli-3 » : aussi quand la classe ne l'a pas mais que des
  // élèves l'ont en plus (ce qu'ils voient est dans chaque tableau lu).
  function coursALire() {
    return Boolean(classe) && !tableaux.cours && (((classe && classe.applis) || []).includes("cours")
      || (eleves || []).some(eleve => Boolean(ajoutDe(eleve, "cours"))));
  }
  function listesALire() {
    return listesManquantes().concat(coursALire() ? ["cours"] : []);
  }

  function chargerLaClasse() {
    if (!classe) return;
    const marque = {classeId: classe.id, tableaux, session: generation, fini: false, raison: ""};
    lectureClasse = marque;
    messager("lc-message", "", "");
    chargerApplis(listesALire())
      .catch(erreur => {
        if (!lectureAJour(marque)) return;
        if (erreur && erreur.statut === 401) { surErreur(erreur, "lc-message"); return; }
        marque.raison = raisonDe(erreur);
      })
      .finally(() => {
        marque.fini = true;
        if (lectureAJour(marque)) redessin.demander();
      });
  }

  // La lecture de la classe ouverte : lancée si rien n'a été tenté pour elle.
  // null : rien ne manque.
  function lectureDeLaClasse() {
    if (!classe || !listesALire().length) return null;
    if (!lectureAJour(lectureClasse)) chargerLaClasse();
    return lectureClasse;
  }

  // « Coffres magiques n'a pas pu être lu : … » — ce qui manque encore à la
  // fin de la lecture (le serveur a refusé, un moteur n'a pas pu se charger).
  function textePanne(manquantes, marque) {
    const noms = manquantes.map(nomDeLAppli);
    const dit = noms.length > 1 ? `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]} n’ont pas pu être lus` : `${noms[0]} n’a pas pu être lu`;
    return `${dit}${marque && marque.raison ? ` (${marque.raison.replace(/\.$/, "")})` : ""}`;
  }

  // Le jour avant lequel les jours de travail d'un élève dans une appli ne
  // sont pas connus (null : rien n'est coupé). Correctif après Codex
  // (point 7) : resumeSuivi le dit pour les cinq applis (connuDepuis) — la
  // borne des 60 séances, des 500 d'Anzan, des 60 jours de SPLAT! et de
  // Coffres, des jours notés seulement depuis le lot S1. SPLAT! et Coffres disent aussi
  // le premier jour qu’ils ont noté quand c'est simplement le premier jour
  // joué : rien n'est coupé s'ils ne connaissent aucun travail d'avant —
  // sauf leur borne de 60 jours, qui coupe au moins 59 jours en arrière.
  //
  // Lot S2bis « les jours pas connus » (choix de Gwenaël, 08/11/2026) : les
  // jours que SPLAT! et Coffres ne notaient pas encore (avant le lot S1, le
  // 07/11) ne sont plus « pas connus » — ni « ? », ni « ≥ », ni « au moins »,
  // ni phrase : des cases vides et des chiffres simples, ce qu'on sait. Seule
  // leur borne des 60 jours reste une coupure : les 60 jours gardés sont
  // pleins et le plus ancien est APRÈS le premier jour noté (`depuis` du
  // parcours) — des jours notés ont été oubliés.
  function coupureDe(cle, eleve, aujourdhui) {
    const suivi = suiviApp(cle, eleve, aujourdhui);
    const depuis = suivi && suivi.connuDepuis;
    if (!depuis) return null;
    if (cle === "splat" || cle === "coffres") {
      const brut = eleve && eleve.parcours;
      const note = brut && typeof brut === "object" && typeof brut.depuis === "string" ? brut.depuis : "";
      if (!note || depuis <= note) return null;
    }
    return depuis;
  }

  // « 3 », « ≥ 3 » (au moins 3), « ? » : les jours d'une semaine, connue en
  // entier ou non.
  function compteSemaine(semaine) {
    if (!semaine.incomplete) return String(semaine.jours);
    return semaine.jours ? `≥ ${semaine.jours}` : "?";
  }

  function enJoursSemaine(s) {
    if (!s.incomplete) return pluriel(s.jours, "jour");
    return s.jours ? `au moins ${pluriel(s.jours, "jour")}` : "pas connu";
  }

  // Tout ce qu'on sait d'un élève, toutes applis : ses jours de travail, son
  // dernier jour, ses 4 semaines, s'il est absent, ce qui est à aider et à
  // féliciter. `aujourdhui` : la date de la page (heure de La Réunion).
  function bilanEleve(id, aujourdhui) {
    const lundi = lundiDuJour(aujourdhui);
    const debut = jourPlus(lundi, -21);
    const parApp = {};
    const jours = new Map();
    let dernier = null;
    let recu = false;
    let coupure = null;
    applisDuBilan().forEach(cle => {
      const eleve = eleveDe(cle, id);
      if (!eleve) return;
      if (eleve.maj_le) recu = true;
      // Solèy (relecture Codex n°2, B3, 18/12/2026) : pas de semaine ni de
      // colonne, mais une victoire est un jour de travail — le dernier jour
      // où l'élève a gagné un niveau compte pour « le dernier jour » du
      // bilan (pas d'« absent » à tort). Relecture Codex n°3 (A10) : parmi
      // TOUS ses jours de victoire (resumeProf : joursVictoire, le journal
      // ET les dates de réussite des niveaux), le plus récent qui n'est pas
      // après le jour du bilan — une date future abîmée n'en cache pas une
      // vraie.
      let victoire = null;
      if (cle === "soley" && eleve.lu && Array.isArray(eleve.lu.joursVictoire)) {
        eleve.lu.joursVictoire.forEach(jour => {
          if (typeof jour === "string" && /^\d{4}-\d{2}-\d{2}$/.test(jour) && jour <= aujourdhui && (!victoire || jour > victoire)) victoire = jour;
        });
      }
      if (victoire && (!dernier || victoire > dernier)) dernier = victoire;
      const suivi = suiviApp(cle, eleve, aujourdhui);
      if (!suivi) return;
      parApp[cle] = {eleve, suivi};
      const depuis = coupureDe(cle, eleve, aujourdhui);
      if (depuis && (!coupure || depuis > coupure)) coupure = depuis;
      suivi.jours.forEach(j => {
        if (!jours.has(j.jour)) jours.set(j.jour, []);
        jours.get(j.jour).push(cle);
      });
      if (suivi.dernier && (!dernier || suivi.dernier > dernier)) dernier = suivi.dernier;
    });
    const semaines = [0, 1, 2, 3].map(k => {
      const debutSemaine = jourPlus(debut, 7 * k);
      let n = 0;
      for (let d = 0; d < 7; d += 1) if (jours.has(jourPlus(debutSemaine, d))) n += 1;
      // Correctif après Codex (point 7) : une semaine qui commence avant la
      // coupure n'est pas connue en entier — son nombre est « au moins ».
      return {lundi: debutSemaine, jours: n, incomplete: Boolean(coupure && coupure > debutSemaine)};
    });
    let absent = null;
    if (!recu) absent = {jamais: true};
    else if (!dernier) absent = {aucun: true};
    else if (joursEntre(dernier, aujourdhui) >= JOURS_ABSENT) absent = {jours: joursEntre(dernier, aujourdhui)};
    const bilan = {id, aujourdhui, lundi, debut, parApp, jours, dernier, semaines, absent, recu, coupure};
    bilan.aider = aiderDe(bilan);
    bilan.feliciter = feliciterDe(bilan);
    return bilan;
  }

  // « À aider » : absent (toutes applis), bloqué, à revoir, aidé — dans cet
  // ordre, chacun avec une phrase « que faire ». Tout est lu dans resumeSuivi
  // (les nombres) et resumeProf (le nom d'une compétence de Défi calcul).
  const RANGS_AIDER = {absent: 0, bloque: 1, revoir: 2, aide: 3};
  function aiderDe(bilan) {
    const liste = [];
    const ajouter = (genre, appli, texte, faire, lien) => liste.push({genre, appli, texte, faire, lien, rang: RANGS_AIDER[genre]});
    if (bilan.absent) {
      // Lot S4a (remarque de Gwenaël du 08/11/2026) : des mots sans genre —
      // la classe a des filles et des garçons (« ensemble », pas « avec lui »).
      if (bilan.absent.jamais) ajouter("absent", "", "Rien reçu, dans aucune appli", "Vérifier ensemble le code et la connexion.");
      else if (bilan.absent.aucun) ajouter("absent", "", "Rien de fini, dans aucune appli", "Faire une première séance ensemble.");
      else ajouter("absent", "", `Rien depuis ${bilan.absent.jours} jours, dans aucune appli`, "Lui demander ce qui l’empêche de travailler : son code, un appareil, le temps.");
    }
    Object.keys(bilan.parApp).forEach(cle => {
      const {eleve, suivi} = bilan.parApp[cle];
      (suivi.aider || []).forEach(a => {
        if (cle === "defi-tables" && a.type === "seances-longues") {
          ajouter("bloque", cle, `table de ${a.table} : ${a.seances} séances dessus`, "La reprendre ensemble : la bande, puis 5 calculs.");
        } else if (cle === "defi-calcul" && (a.type === "a-reprendre" || a.type === "rouges")) {
          const etat = a.type === "a-reprendre" ? "classe" : "revoir";
          const comps = ((eleve.lu && eleve.lu.revoir) || []).filter(c => c.etat === etat);
          const premiere = comps[0];
          // (Lot K2 : les mots des étoiles — « à voir en classe », « ratée
          // au retour ou perdue » — comme la grille de l'onglet Défi calcul.)
          const nom = premiere && CALCUL_CORE ? `« ${nomCompetenceCalcul(premiere.module, premiere.niveau)} »` : pluriel(a.competences, "étoile");
          const plus = comps.length > 1 ? ` et ${comps.length - 1} autre${comps.length > 2 ? "s" : ""}` : "";
          if (etat === "classe") {
            ajouter("bloque", cle, `${nom}${plus} à voir en classe`, "La reprendre en classe, ensemble.", premiere ? {module: premiere.module, niveau: premiere.niveau} : null);
          } else {
            // (Lot « deux appareils », choix de Gwenaël du 29/11 : la règle
            // du lot correctif du 29/11 — un retour raté, l'étoile part
            // aussitôt et se regagne le jour même.)
            ajouter("revoir", cle, `${nom}${plus} ratée${comps.length > 1 ? "s" : ""} au retour ou perdue${comps.length > 1 ? "s" : ""}`,
              "Ratée au retour, elle est partie : l’élève peut la regagner tout de suite à « Je tente », ou revoir d’abord J’apprends.");
          }
        } else if (cle === "splat" && a.type === "reponses-vues") {
          ajouter("aide", cle, `${pluriel(a.vues, "réponse vue", "réponses vues")} cette semaine`, "Refaire l’étape ensemble, sans regarder la réponse.");
        } else if (cle === "coffres" && a.type === "solutions-vues") {
          ajouter("aide", cle, `${pluriel(a.solutions, "solution vue", "solutions vues")} cette semaine`, "Ouvrir un trésor ensemble, pas à pas.");
        }
      });
      // Défi conversions, lot A de l'audit du 12/12/2026 : le moteur n'a pas
      // de règle « à aider » (resumeSuivi.aider est vide) ; la page lit les
      // étoiles où l'élève bloque (« Je tente » raté 2 fois, leçon arrêtée 3
      // fois, étoile partie 2 fois), comme l'onglet Défi conversions.
      if (cle === "defi-conversions" && CONV && CONV_CARTE) {
        const blocages = blocagesConv(eleve.lu);
        if (blocages.length) {
          const {etoile, x} = blocages[0];
          const plus = blocages.length > 1 ? ` et ${blocages.length - 1} autre${blocages.length > 2 ? "s" : ""}` : "";
          ajouter("bloque", cle, `« ${nomEtoileConv(etoile)} »${plus} : ${raisonBloqueConv(x)}`,
            "La reprendre ensemble : la leçon « On te montre », puis deux ou trois questions avec l’outil.");
        }
      }
    });
    return liste.sort((p, q) => p.rang - q.rang);
  }

  // « À féliciter » : une table passée, un monde fini, un grade, beaucoup de
  // compétences sues — cette semaine.
  // Le lundi (choix de Gwenaël, question 2 du lot S2, 08/11/2026), la semaine qui
  // commence n'a encore rien gagné : on montre aussi ce qui a été gagné la
  // semaine d'avant — c'est le jour où l'on félicite en classe.
  function feliciterDe(bilan) {
    const liste = [];
    const lundi = bilan.aujourdhui === bilan.lundi;
    APPLIS.forEach(({cle}) => {
      const morceau = bilan.parApp[cle];
      if (!morceau) return;
      let f = (morceau.suivi.feliciter || []).slice();
      if (lundi) {
        const avant = suiviApp(cle, morceau.eleve, jourPlus(bilan.lundi, -1));
        (avant ? avant.feliciter || [] : []).forEach(x => {
          const meme = f.find(y => y.type === x.type && (x.type === "competences" || JSON.stringify(y) === JSON.stringify(x)));
          if (!meme) f.push(x);
          else if (x.type === "competences") f = f.map(y => (y === meme ? {type: "competences", competences: y.competences + x.competences} : y));
        });
      }
      if (cle === "defi-tables") {
        const tables = f.filter(x => x.type === "table").map(x => x.table).sort((a, b) => a - b);
        if (tables.length === 1) liste.push({appli: cle, texte: `table de ${tables[0]} passée`, rang: 0});
        else if (tables.length > 1) liste.push({appli: cle, texte: `tables de ${tables.slice(0, -1).join(", ")} et de ${tables[tables.length - 1]} passées`, rang: 0});
      } else if (cle === "splat") {
        f.filter(x => x.type === "monde").forEach(x => liste.push({appli: cle, texte: `monde ${x.monde} fini`, rang: 1}));
      } else if (cle === "flash-anzan") {
        f.filter(x => x.type === "grade").forEach(x => liste.push({appli: cle, texte: `${ANZAN && ANZAN.nomGrade ? ANZAN.nomGrade(x.grade) : `grade ${x.grade}`}${ANZAN && ANZAN.estGradeColonne && ANZAN.estGradeColonne(x.grade) ? " en Colonne" : ""} réussi`, rang: 2}));
      } else if (cle === "defi-calcul") {
        // Lot 6-0 (livré avec le lot F4) : la ceinture gagnée cette semaine.
        // (Lot K1b : six ceintures à gagner, dans l'ordre du noyau.)
        // (Lot 5e-A : les trois ceintures du collège.)
        const NOMS_CEINTURES = ["ceinture blanche-jaune", "ceinture jaune", "ceinture jaune-orange", "ceinture orange", "ceinture verte", "ceinture bleue",
          "ceinture violette", "ceinture marron", "ceinture noire", "ceinture noire, 1er dan",
          "ceinture noire, 2e dan"]; // (lot « la seconde » : 1er dan) (lot « la première » : 2e dan)
        // (Lot K1b, choix de Gwenaël le 26/11 : la classe entre parenthèses,
        // « ceinture blanche-jaune (CP) gagnée » — sept couleurs à retenir sinon.)
        const CLASSES_CEINTURES = ["CP", "CE1", "CE2", "CM1", "CM2", "6e", "5e", "4e", "3e", "2de", "1re"]; // (lot « la seconde » : 2de) (lot « la première » : 1re)
        f.filter(x => x.type === "ceinture" && NOMS_CEINTURES[x.ceinture - 1]).forEach(x => liste.push({appli: cle, texte: `${NOMS_CEINTURES[x.ceinture - 1]} (${CLASSES_CEINTURES[x.ceinture - 1]}) gagnée`, rang: 2}));
        // (Lot K2 : en boîte 4 cette semaine — gagnées du premier coup, ou
        // montées par leurs retours.)
        f.filter(x => x.type === "competences").forEach(x => liste.push({appli: cle, texte: `${x.competences} étoiles gagnées ou confirmées cette semaine`, rang: 3, nombre: x.competences}));
      } else if (cle === "defi-conversions") {
        // Lot 5 (06/12/2026) : la ceinture gagnée cette semaine, par son nom
        // (la carte), puis les étoiles gagnées pour la première fois.
        const paliers = CONV_CARTE && Array.isArray(CONV_CARTE.PALIERS) ? CONV_CARTE.PALIERS : [];
        f.filter(x => x.type === "ceinture").forEach(x => {
          const palier = paliers.find(q => q.n === x.ceinture);
          if (palier) liste.push({appli: cle, texte: `ceinture ${palier.ceinture} gagnée`, rang: 2});
        });
        const n = f.filter(x => x.type === "etoiles" && Number.isInteger(x.etoiles)).reduce((t, x) => t + x.etoiles, 0);
        if (n) liste.push({appli: cle, texte: `${n} étoile${n > 1 ? "s" : ""} gagnée${n > 1 ? "s" : ""} cette semaine`, rang: 3, nombre: n});
      } else if (cle === "coffres") {
        // Lot S4a : Coffres n'avait aucune règle. Un trésor, c'est 10 clés
        // (une bonne séance) : 2 trésors ou plus dans la semaine, c'est
        // l'équivalent des 5 compétences sues de Défi calcul — un vrai pas,
        // pas le rythme ordinaire. Lu dans resumeSuivi (les trésors de chaque
        // jour), sans rien changer au moteur ni à ce que voit l'élève. Le
        // lundi, avec la semaine d'avant, comme les autres.
        const FELICITER_TRESORS = 2;
        const depuis = lundi ? jourPlus(bilan.lundi, -7) : bilan.lundi;
        const n = (morceau.suivi.jours || []).filter(j => j.jour >= depuis && j.jour <= bilan.aujourdhui)
          .reduce((somme, j) => somme + (j.lignes || []).reduce((t, l) => t + (Number.isInteger(l.tresors) && l.tresors > 0 ? l.tresors : 0), 0), 0);
        if (n >= FELICITER_TRESORS) liste.push({appli: cle, texte: `${n} trésors ouverts cette semaine`, rang: 4, nombre: n});
      }
    });
    return liste.sort((p, q) => p.rang - q.rang);
  }

  // ----- la vue « La classe »

  function ouvrirLaClasse() {
    if (!classe) return;
    vue = "classe";
    retenirChoixAppli("classe");
    semaineClasse = 0;
    messager("message-appli", "", "");
    poserAppli();
    redessin.demander();
  }

  // Le dessin (appelé par chaque redessin du tableau, quand la vue est là).
  function dessinerLaClasse() {
    if (!classe || vue !== "classe") return;
    const lecture = lectureDeLaClasse();
    const manquantes = listesManquantes();
    // Une lecture finie à laquelle il manque encore une appli (le serveur a
    // refusé, un moteur n'a pas pu être chargé) : on montre ce qu'on a, et on
    // le dit — jamais « Lecture… » pour toujours, jamais une relecture en
    // boucle.
    const enLecture = manquantes.length > 0 && !(lecture && lecture.fini);
    if (manquantes.length && !enLecture) messager("lc-message", `${textePanne(manquantes, lecture)} : ce qui suit ne le compte pas. Recharge la page pour réessayer.`, "erreur");
    else messager("lc-message", "", "");
    const aujourdhui = aujourdhuiSuivi();
    const liste = elevesDeLaVue();
    const bilans = new Map();
    if (!enLecture) liste.forEach(eleve => bilans.set(eleve.id, bilanEleve(eleve.id, aujourdhui)));
    const applis = applisDeLaVue();
    dessinerCartesClasse(liste, bilans, enLecture);
    dessinerTableauClasse(liste, bilans, applis, aujourdhui, enLecture, semaineDeLaVue(liste, bilans, aujourdhui, enLecture));
    const auTravail = [...bilans.values()].filter(b => b.semaines[3].jours > 0).length;
    $("resume-classe").textContent = enLecture ? `${pluriel(liste.length, "élève")}`
      : `${pluriel(liste.length, "élève")} · ${auTravail || aujourdhui !== lundiDuJour(aujourdhui) ? `${auTravail} au travail cette semaine` : "la semaine commence"}`;
  }

  function puceAppli(cle) {
    // Lot « cours-appli-2 » : Cours a un rond vide (pas un jour de travail).
    const puce = el("i", cle === "cours" ? "lc-puce cours" : "lc-puce");
    puce.style.background = COULEURS_APPLIS[cle] || "#5c6c82";
    puce.setAttribute("aria-hidden", "true");
    return puce;
  }

  // « À aider » et « À féliciter » : une ligne par élève (la raison la plus
  // forte), 6 au plus, les absents d'abord ; les autres en une phrase.
  // Toucher une ligne ouvre la fiche de l'élève.
  function dessinerCartesClasse(liste, bilans, enLecture) {
    const ordre = ordreDeLaFeuille(liste);
    const aider = [];
    const feliciter = [];
    ordre.forEach(eleve => {
      const b = bilans.get(eleve.id);
      if (!b) return;
      // Choix de Gwenaël (question 1 du lot S2, 08/11/2026) : une compétence
      // rouge de Défi calcul (ratée hier ou aujourd'hui, l'appli la redonne
      // le lendemain avec l'aide) n'est pas « à aider » dans la classe ; elle
      // reste dans « À voir » de la fiche. Une mise de côté, si.
      const raisons = b.aider.filter(raison => raison.genre !== "revoir");
      if (raisons.length) aider.push({eleve, raison: raisons[0]});
      if (b.feliciter.length) feliciter.push({eleve, raison: b.feliciter[0]});
    });
    aider.sort((p, q) => p.raison.rang - q.raison.rang);
    feliciter.sort((p, q) => p.raison.rang - q.raison.rang || (q.raison.nombre || 0) - (p.raison.nombre || 0));
    const etiquettes = {absent: ["absence", "rouge"], bloque: ["blocage", "orange"], revoir: ["à revoir", "orange"], aide: ["aide", ""]};
    const texteRaison = raison => {
      const texte = el("span", "lc-texte");
      if (raison.appli) {
        texte.append(puceAppli(raison.appli), el("b", "", nomDeLAppli(raison.appli)), document.createTextNode(` · ${raison.texte}`));
      } else {
        texte.append(document.createTextNode(raison.texte));
      }
      return texte;
    };
    const remplir = (id, lignes, vide, dessinerLigne) => {
      const ul = $(`${id}-liste`);
      ul.textContent = "";
      const plus = $(`${id}-plus`);
      plus.textContent = "";
      plus.hidden = true;
      garderPopEleves();
      if (enLecture) { ul.append(el("li", "lc-vide", "Lecture des applis…")); return; }
      if (!lignes.length) { ul.append(el("li", "lc-vide", vide)); return; }
      lignes.slice(0, LIGNES_CARTE).forEach(ligne => ul.append(dessinerLigne(ligne)));
      const reste = lignes.slice(LIGNES_CARTE);
      // Lot S4b : « Et 12 autres » se touche — la liste complète des
      // autres, chacun avec sa raison, par-dessus la page ; un prénom
      // ouvre la fiche (avant : les prénoms seuls, sans raison).
      if (reste.length) {
        plus.hidden = false;
        plus.append(boutonNombre(`Et ${reste.length} autre${reste.length > 1 ? "s" : ""}`, pop => {
          pop.append(el("strong", "", `${id === "lc-aider" ? "À aider" : "À féliciter"} · ${pluriel(reste.length, "autre")}`));
          const autres = document.createElement("ul");
          reste.forEach(({eleve, raison}) => {
            const li = document.createElement("li");
            const qui = el("span", "");
            qui.append(lienFiche(eleve, "ensemble"));
            const pourquoi = el("span", "");
            if (id === "lc-aider") {
              const [mot, couleur] = etiquettes[raison.genre];
              pourquoi.append(el("span", `pastille ${couleur}`, mot));
            }
            pourquoi.append(texteRaison(raison));
            li.append(qui, pourquoi);
            autres.append(li);
          });
          pop.append(autres);
        }));
      }
    };
    const ligneDeCarte = (eleve, pastille, couleur, raison, faire) => {
      const li = document.createElement("li");
      const bouton = el("button", "lc-ligne");
      bouton.type = "button";
      const nom = el("b", "lc-nom", nomAffiche(eleve) || "sans prénom");
      const chip = el("span", `pastille ${couleur}`, pastille);
      bouton.append(nom, chip, texteRaison(raison));
      if (faire) bouton.append(el("small", "lc-faire", faire));
      bouton.addEventListener("click", () => ouvrirFenetreEleve(eleve, "ensemble"));
      li.append(bouton);
      return li;
    };
    // Lot S4a : des libellés vides courts et justes — ils disent qu'aucune
    // règle ne s'est allumée, pas que tout va bien.
    remplir("lc-aider", aider, "Rien à signaler cette semaine.", ({eleve, raison}) => {
      const [mot, couleur] = etiquettes[raison.genre];
      return ligneDeCarte(eleve, mot, couleur, raison, raison.faire);
    });
    const lundi = aujourdhuiSuivi() === lundiDuJour(aujourdhuiSuivi());
    $("lc-feliciter-sous").textContent = lundi ? "Ce qui a été gagné la semaine dernière, et aujourd’hui." : "Ce qui a été gagné cette semaine.";
    remplir("lc-feliciter", feliciter, lundi ? "Pas de bravo la semaine dernière." : "Pas encore de bravo cette semaine.", ({eleve, raison}) =>
      ligneDeCarte(eleve, "bravo", "vert", raison, ""));
  }

  // ----- la semaine regardée (lot « la semaine précédente », 14/11/2026)

  // Le plus ancien jour que la page cherche : le 1er août de l'année
  // scolaire (ce jour-là, le serveur efface les classes de l'année écoulée,
  // purge_de_l_annee) — aucune classe n'a de travail plus ancien.
  function plancherDeLAnnee(aujourdhui) {
    const annee = Number(String(aujourdhui).slice(0, 4));
    const aout = `${annee}-08-01`;
    return aujourdhui >= aout ? aout : `${annee - 1}-08-01`;
  }

  // « 9 nov. », « 1er déc. » : le lundi d'une semaine (le nombre et le mois
  // ne se séparent pas en fin de ligne).
  function lundiEnClair(lundi) {
    const d = new Date(`${lundi}T12:00:00Z`);
    if (isNaN(d)) return String(lundi);
    const jour = d.getUTCDate();
    return `${jour === 1 ? "1er" : jour}\u00a0${d.toLocaleDateString("fr-FR", {timeZone: "UTC", month: "short"})}`;
  }

  // Un élève de la classe a-t-il un jour de travail connu avant `lundi` ?
  // D'abord les bilans déjà faits (ils voient les 3 semaines d'avant la
  // semaine regardée) ; sinon, 4 semaines par 4 semaines en arrière, jusqu'au
  // 1er août. Chaque appli garde ce qu'elle garde (60 séances de Défi tables
  // ou de Défi calcul, 60 jours de SPLAT! ou de Coffres, 500 séances
  // d'Anzan) : quand plus personne n'a rien de connu avant, ‹ s'arrête.
  function travailAvant(lundi, liste, bilansVus, aujourdhui) {
    const plancher = plancherDeLAnnee(aujourdhui);
    const avant = jours => jours.some(jour => jour < lundi && jour >= plancher);
    if ([...bilansVus.values()].some(b => avant([...b.jours.keys()]))) return true;
    for (let fin = jourPlus(lundi, -22); fin >= plancher; fin = jourPlus(fin, -28)) {
      const trouve = liste.some(eleve => applisDuBilan().some(cle => {
        const suivi = suiviApp(cle, eleveDe(cle, eleve.id), fin);
        return Boolean(suivi) && avant(suivi.jours.map(j => j.jour));
      }));
      if (trouve) return true;
    }
    return false;
  }

  // La semaine que montre la colonne des 7 jours : son lundi, les bilans à
  // y lire (ceux d'aujourd'hui pour la semaine en cours ; pour une semaine
  // passée, chaque élève vu au dimanche de cette semaine-là) et si ‹ peut
  // encore reculer. « À aider », « À féliciter », les 4 semaines, les applis,
  // « Dernière fois » et le tri restent ceux d'aujourd'hui (choix de
  // Gwenaël : les cartes ne suivent pas la flèche).
  function semaineDeLaVue(liste, bilans, aujourdhui, enLecture) {
    const lundi = jourPlus(lundiDuJour(aujourdhui), -7 * semaineClasse);
    if (enLecture) return {lundi, decalage: semaineClasse, bilans, avant: false};
    let vus = bilans;
    if (semaineClasse > 0) {
      const dimanche = jourPlus(lundi, 6);
      vus = new Map();
      liste.forEach(eleve => vus.set(eleve.id, bilanEleve(eleve.id, dimanche)));
    }
    return {lundi, decalage: semaineClasse, bilans: vus, avant: travailAvant(lundi, liste, vus, aujourdhui)};
  }

  // ‹ recule d'une semaine, › avance ; jamais après la semaine en cours.
  function changerSemaineClasse(pas) {
    semaineClasse = Math.max(0, semaineClasse + pas);
    focusSemaine = pas < 0 ? "apres" : "avant";
    redessin.demander();
  }

  // Le titre de la colonne : ‹ « Cette semaine » › ou ‹ « Semaine du 9 nov. » ›.
  // Les deux flèches gardent toujours leur place (grisées au bout), le titre
  // garde sa largeur : changer de semaine ne déplace rien.
  function titreSemaineClasse(semaine, enLecture) {
    const th = el("th", "lc-th-semaine");
    const rangee = el("div", "lc-nav-semaine");
    const fleche = (sens, dessin, nom, actif) => {
      const bouton = el("button", "lc-fleche-semaine");
      bouton.type = "button";
      bouton.id = `lc-semaine-${sens}`;
      bouton.setAttribute("aria-label", nom);
      bouton.title = nom;
      // Le chevron, dessiné nœud par nœud (une constante de la page).
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      [["viewBox", "0 0 24 24"], ["width", "16"], ["height", "16"], ["aria-hidden", "true"], ["fill", "none"], ["stroke", "currentColor"],
        ["stroke-width", "2.6"], ["stroke-linecap", "round"], ["stroke-linejoin", "round"]].forEach(([nom, valeur]) => svg.setAttribute(nom, valeur));
      const trait = document.createElementNS("http://www.w3.org/2000/svg", "path");
      trait.setAttribute("d", dessin);
      svg.append(trait);
      bouton.append(svg);
      bouton.disabled = !actif;
      bouton.addEventListener("click", () => changerSemaineClasse(sens === "avant" ? 1 : -1));
      return bouton;
    };
    const titre = el("span", "lc-titre-semaine");
    titre.setAttribute("aria-live", "polite");
    const [haut, bas] = semaine.decalage ? ["Semaine du", lundiEnClair(semaine.lundi)] : ["Cette", "semaine"];
    titre.append(el("span", "", haut), document.createTextNode(" "), el("span", "", bas));
    rangee.append(
      fleche("avant", "M15 5l-7 7 7 7", "Semaine précédente", !enLecture && semaine.avant),
      titre,
      fleche("apres", "M9 5l7 7-7 7", "Semaine suivante", !enLecture && semaine.decalage > 0));
    th.append(rangee);
    return th;
  }

  // La semaine d'un élève : 7 cases, ✓ les jours de travail, la case du jour
  // entourée, les jours à venir en pointillés. Rien de rouge, jamais.
  function caseSemaine(bilan, jour, aujourdhui) {
    const fait = bilan && bilan.jours.has(jour);
    // Un jour d'avant la coupure, sans travail connu : pas connu (« ? »), pas
    // « rien » (correctif après Codex, point 7).
    const inconnu = !fait && Boolean(bilan && bilan.coupure && jour < bilan.coupure);
    const genre = jour > aujourdhui ? "futur" : fait ? "ok" : inconnu ? "inconnu" : "rien";
    const c = el("i", `lc-jour ${genre}${jour === aujourdhui ? " aujourdhui" : ""}`, fait ? "✓" : genre === "inconnu" ? "?" : "");
    c.setAttribute("aria-hidden", "true");
    return c;
  }

  // `lundi` : la semaine à montrer (lot « la semaine précédente ») ; une
  // semaine passée n'a ni case du jour ni jour à venir.
  function celluleSemaineClasse(bilan, aujourdhui, lundi = lundiDuJour(aujourdhui)) {
    const zone = el("span", "lc-semaine");
    const enCours = lundi === lundiDuJour(aujourdhui);
    const nom = enCours ? "Cette semaine" : `Semaine du ${lundiEnClair(lundi)}`;
    const faits = [];
    for (let d = 0; d < 7; d += 1) {
      const jour = jourPlus(lundi, d);
      zone.append(caseSemaine(bilan, jour, aujourdhui));
      if (bilan && bilan.jours.has(jour)) faits.push(JOURS_SEMAINE[d]);
    }
    zone.setAttribute("role", "img");
    const pasConnu = Boolean(bilan && bilan.coupure && bilan.coupure > lundi);
    zone.setAttribute("aria-label", (faits.length ? `${nom} : ${faits.join(", ")}` : pasConnu ? `${nom} : pas connue` : enCours ? `${nom} : rien pour l’instant` : `${nom} : rien`)
      + (pasConnu && faits.length ? " (les autres jours ne sont pas tous connus)" : ""));
    return zone;
  }

  // « 5 · 4 · 2 · 3 jours » : les jours de travail de chacune des 4 dernières
  // semaines, la semaine en cours à droite, en gras.
  function celluleQuatreSemaines(bilan) {
    const zone = el("span", "semaines");
    if (!bilan || !bilan.recu) { zone.classList.add("zero"); zone.textContent = "—"; return zone; }
    bilan.semaines.forEach((semaine, index) => {
      if (index) zone.append(el("span", "sep-semaine", " · "));
      const nombre = el(index === 3 ? "b" : "span", semaine.incomplete ? "inconnu" : semaine.jours ? "" : "zero", compteSemaine(semaine));
      zone.append(nombre);
    });
    zone.append(el("span", "lc-unite", " jours"));
    zone.title = bilan.semaines.map((s, i) => `${i === 3 ? "cette semaine" : `semaine du ${jourCourtChiffres(s.lundi)}`} : ${enJoursSemaine(s)}`).join(" · ")
      + (bilan.coupure ? ` — les jours d’avant le ${jourCourtChiffres(bilan.coupure)} ne sont pas tous connus` : "");
    return zone;
  }

  // Où en est l'élève dans une appli : {fait, total, unite} (total null :
  // pas de barre), ou null quand il n'y a rien commencé.
  function ouEnEst(cle, eleve) {
    const lu = eleve && eleve.lu;
    if (!lu || lu.lisible === false) return null;
    if (cle === "defi-tables") return eleve.maj_le ? {fait: (lu.acquises || []).length, total: 9, unite: "tables"} : null;
    // (Lot K2 : les étoiles gagnées, comme le tableau de l'onglet.)
    if (cle === "defi-calcul") { if (!lu.commence) return null; const c = compteEtoiles(lu); return {fait: c.gagnees, total: c.total, unite: "étoiles"}; }
    if (cle === "splat") return eleve.maj_le ? {fait: lu.faits, total: lu.total, unite: "étapes"} : null;
    if (cle === "coffres") return lu.commence ? {fait: lu.tresors, total: null, unite: lu.tresors > 1 ? "trésors" : "trésor"} : null;
    if (cle === "flash-anzan") return lu.commence ? {fait: lu.calculs, total: null, unite: lu.calculs > 1 ? "calculs" : "calcul"} : null;
    // Défi conversions (lot 5) : les étoiles tenues, comme son onglet.
    if (cle === "defi-conversions") return lu.commence ? {fait: lu.tenues, total: lu.total, unite: "étoiles"} : null;
    return null;
  }

  function barreAppli(cle, mesure) {
    const zone = el("span", "lc-barre");
    if (!mesure) { zone.classList.add("sans"); zone.textContent = "—"; return zone; }
    if (mesure.total) {
      const jauge = el("span", "lc-jauge");
      const plein = el("i", "");
      plein.style.width = `${Math.round(Math.max(0, Math.min(1, mesure.fait / mesure.total)) * 100)}%`;
      plein.style.background = COULEURS_APPLIS[cle];
      jauge.append(plein);
      zone.append(jauge, el("span", "lc-compte", `${mesure.fait} / ${mesure.total}`));
    } else {
      zone.append(el("span", "lc-compte", `${mesure.fait} ${mesure.unite}`));
    }
    return zone;
  }

  function dessinerTableauClasse(liste, bilans, applis, aujourdhui, enLecture, semaine) {
    // La semaine regardée (‹ ›) : sans elle, la semaine en cours.
    const vue7 = semaine || {lundi: lundiDuJour(aujourdhui), decalage: 0, bilans, avant: false};
    const tete = $("lc-entete");
    tete.textContent = "";
    const titre = (texte, tri, large) => {
      const th = document.createElement("th");
      if (large) th.className = "large";
      if (tri) {
        const bouton = el("button", "", texte);
        bouton.type = "button";
        bouton.dataset.triClasse = tri;
        bouton.addEventListener("click", () => {
          triClasse = triClasse.colonne === tri ? {colonne: tri, sens: -triClasse.sens} : {colonne: tri, sens: tri === "prenom" ? 1 : -1};
          redessin.demander();
        });
        th.append(bouton);
        if (triClasse.colonne === tri) th.setAttribute("aria-sort", triClasse.sens === 1 ? "ascending" : "descending");
      } else th.textContent = texte;
      tete.append(th);
    };
    titre("Élève", "prenom");
    tete.append(titreSemaineClasse(vue7, enLecture));
    titre("4 dernières semaines", "semaines", true);
    applis.forEach(cle => titre(nomDeLAppli(cle), "", true));
    titre("Dernière fois", "dernier", true);
    tete.append(el("th", "fin", ""));
    const corps = $("lc-corps");
    corps.textContent = "";
    let lignes = ordreDeLaFeuille(liste);
    if (triClasse.colonne !== "prenom" && !enLecture) {
      const valeur = eleve => {
        const b = bilans.get(eleve.id);
        if (!b) return -1;
        if (triClasse.colonne === "semaines") return b.semaines.reduce((s, x) => s + x.jours, 0) * 10 + b.semaines[3].jours;
        return b.dernier ? Date.parse(`${b.dernier}T12:00:00Z`) : -1;
      };
      lignes = lignes.slice().sort((p, q) => (valeur(p) - valeur(q)) * triClasse.sens);
    } else if (triClasse.sens === -1) {
      const avec = lignes.filter(e => e.prenom).reverse();
      lignes = avec.concat(lignes.filter(e => !e.prenom));
    }
    idsAffiches = lignes.map(eleve => eleve.id);
    lignes.forEach(eleve => {
      const b = bilans.get(eleve.id);
      const ligne = document.createElement("tr");
      const cNom = el("td", "nom", nomAffiche(eleve) || "sans prénom");
      const cSemaine = document.createElement("td");
      cSemaine.append(celluleSemaineClasse(vue7.bilans.get(eleve.id), aujourdhui, vue7.lundi));
      const cQuatre = document.createElement("td");
      cQuatre.append(celluleQuatreSemaines(b));
      large(cQuatre);
      ligne.append(cNom, cSemaine, cQuatre);
      applis.forEach(cle => {
        const td = document.createElement("td");
        td.append(barreAppli(cle, ouEnEst(cle, eleveDe(cle, eleve.id))));
        large(td);
        ligne.append(td);
      });
      const cDate = el("td", "", b && b.dernier ? jourCourtCalcul(b.dernier) : (b && !b.recu ? "jamais" : "—"));
      if (!b || !b.dernier) cDate.classList.add("sans");
      large(cDate);
      ligne.append(cDate);
      // La fin de ligne commune (flèche, ligne entière qui ouvre) ; sans
      // « Revenir à… » ici : c'est un geste d'une appli, dans son onglet.
      finirLigne(ligne, {id: eleve.id, prenom: eleve.prenom, initiale: eleve.initiale}, cNom);
      ligne.querySelector("td.geste").remove();
      corps.append(ligne);
    });
    // Après ‹ ou › : le doigt (le clavier) reste sur la flèche touchée — ou
    // sur l'autre, quand celle-ci vient de se griser au bout.
    if (focusSemaine) {
      const voulu = $(`lc-semaine-${focusSemaine}`);
      const autre = $(`lc-semaine-${focusSemaine === "avant" ? "apres" : "avant"}`);
      focusSemaine = "";
      const cible = voulu && !voulu.disabled ? voulu : autre && !autre.disabled ? autre : null;
      if (cible) cible.focus({preventScroll: true});
    }
  }

  // ----- la fiche d'un élève

  // Les onglets de sa fiche : « Vue d'ensemble », puis chaque appli qu'il
  // voit (celles de la classe, celles qu'on lui a ouvertes en plus) ou où il
  // a déjà du travail — dans l'ordre du catalogue.
  function ongletsDeLaFiche(id) {
    const base = eleveParId(id);
    const voit = new Set((classe && classe.applis) || []);
    if (base) accesDe(base).applis.forEach(cle => voit.add(cle));
    return ["ensemble"].concat(APPLIS.filter(a => !a.sansSuivi).map(a => a.cle).filter(cle => {
      if (voit.has(cle)) return true;
      const eleve = eleveDe(cle, id);
      return Boolean(eleve && aDuTravail(eleve));
    }));
  }

  function dessinerOngletsFiche(onglets) {
    const rangee = $("fe-onglets");
    rangee.textContent = "";
    onglets.forEach(cle => {
      const bouton = el("button", "", cle === "ensemble" ? "Vue d’ensemble" : nomDeLAppli(cle));
      bouton.type = "button";
      bouton.setAttribute("role", "tab");
      bouton.setAttribute("aria-selected", String(cle === ongletFiche));
      bouton.dataset.onglet = cle;
      bouton.addEventListener("click", () => changerOngletFiche(cle));
      rangee.append(bouton);
    });
    const actif = rangee.querySelector('[aria-selected="true"]');
    if (actif && rangee.scrollWidth > rangee.clientWidth) {
      const r = rangee.getBoundingClientRect();
      const a = actif.getBoundingClientRect();
      if (a.right > r.right - 16) rangee.scrollLeft += a.right - r.right + 32;
      else if (a.left < r.left) rangee.scrollLeft -= r.left - a.left + 8;
    }
  }

  function changerOngletFiche(cle) {
    if (cle === ongletFiche) return;
    ongletFiche = cle;
    jourChoisiFiche = null;
    // Un billet de parcours encore en route (Défi tables) ne vaut plus pour
    // l'onglet suivant, même son erreur (correctif après Codex, point 5).
    demandeParcours += 1;
    messager("fe-message", "", "");
    dessinerFenetreEleve();
    $("fe-corps").scrollTop = 0;
  }

  // La « Vue d'ensemble » : à gauche son calendrier, « À voir », « Où il en
  // est » ; à droite « Ce qu'il a fait », jour par jour.
  function contenuEnsemble(id) {
    const zone = el("div", "fe-ensemble");
    // La lecture de la classe (une seule, partagée avec La classe) : la
    // fiche se redessine quand elle finit (redessin → dessinerTableau). Une
    // panne se dit ICI, dans le dessin de cette fiche (correctif après
    // Codex, points 3 et 5) : jamais relancée, jamais chez un autre élève.
    const lecture = lectureDeLaClasse();
    const manquantes = listesALire();
    if (manquantes.length && !(lecture && lecture.fini)) {
      zone.append(paragrapheVide("Lecture des applis…"));
      return zone;
    }
    if (manquantes.length) zone.append(el("p", "fe-note fe-panne", `${textePanne(manquantes, lecture)} : ce qui suit ne le compte pas. Recharge la page pour réessayer.`));
    const aujourdhui = aujourdhuiSuivi();
    const bilan = bilanEleve(id, aujourdhui);
    const gauche = el("div", "fe-col");
    const droite = el("div", "fe-col");

    // Son calendrier.
    gauche.append(el("h3", "", "Ses 4 dernières semaines"));
    const grille = el("div", "fe-calendrier");
    // Lot S4b : un jour de travail est un bouton (le mettre en avant dans
    // « Activité ») ; la grille est un groupe, son étiquette dit les jours.
    grille.setAttribute("role", "group");
    grille.append(el("span", "", ""));
    ["L", "M", "M", "J", "V", "S", "D"].forEach(l => grille.append(el("span", "fe-jour-nom", l)));
    const dits = [];
    for (let s = 0; s < 4; s += 1) {
      const lundi = jourPlus(bilan.debut, 7 * s);
      grille.append(el("span", "fe-semaine-nom", jourCourtChiffres(lundi)));
      for (let d = 0; d < 7; d += 1) {
        const jour = jourPlus(lundi, d);
        const applis = bilan.jours.get(jour) || [];
        const inconnu = !applis.length && jour <= aujourdhui && Boolean(bilan.coupure && jour < bilan.coupure);
        const c = el(applis.length ? "button" : "span", `fe-case${jour > aujourdhui ? " futur" : ""}${jour === aujourdhui ? " aujourdhui" : ""}${applis.length ? " fait" : ""}${inconnu ? " inconnu" : ""}`);
        if (inconnu) c.textContent = "?";
        if (applis.length) {
          c.type = "button";
          c.dataset.jour = jour;
          c.setAttribute("aria-pressed", String(jour === jourChoisiFiche));
          c.setAttribute("aria-label", `${jourEnClair(jour)} : ${applis.map(nomDeLAppli).join(", ")}`);
          c.addEventListener("click", () => choisirJourFiche(id, jour));
        }
        applis.forEach(cle => c.append(puceAppli(cle)));
        if (applis.length) dits.push(`${jourEnClair(jour)} : ${applis.map(nomDeLAppli).join(", ")}`);
        grille.append(c);
      }
    }
    grille.setAttribute("aria-label", dits.length ? dits.join(" ; ") : "Aucun jour de travail sur les 4 dernières semaines");
    gauche.append(grille);
    const resume = el("p", "fe-resume");
    resume.append(el("b", "", enJoursSemaine(bilan.semaines[3])), document.createTextNode(` cette semaine · ${enJoursSemaine(bilan.semaines[2])} la semaine dernière`));
    gauche.append(resume);
    const legende = el("p", "fe-legende");
    Object.keys(bilan.parApp).forEach(cle => {
      const morceau = el("span", "");
      morceau.append(puceAppli(cle), document.createTextNode(nomDeLAppli(cle)));
      legende.append(morceau);
    });
    if (grille.querySelector(".inconnu")) legende.append(el("span", "fe-legende-inconnu", "? pas connu"));
    if (legende.childNodes.length) gauche.append(legende);

    // À voir.
    gauche.append(el("h3", "", "À voir"));
    const aVoir = el("ul", "fe-avoir");
    const etiquettes = {absent: ["absence", "rouge"], bloque: ["blocage", "orange"], revoir: ["à revoir", "orange"], aide: ["aide", ""]};
    bilan.aider.forEach(raison => {
      const li = document.createElement("li");
      const [mot, couleur] = etiquettes[raison.genre];
      const texte = el("span", "lc-texte");
      if (raison.appli) texte.append(puceAppli(raison.appli), el("b", "", nomDeLAppli(raison.appli)), document.createTextNode(` · ${raison.texte}`));
      else texte.append(document.createTextNode(raison.texte));
      const faire = el("small", "lc-faire", raison.faire);
      if (raison.lien) faire.append(document.createTextNode(" "), lienOuvrirEnClasse(raison.lien.module, raison.lien.niveau));
      li.append(el("span", `pastille ${couleur}`, mot), texte, faire);
      aVoir.append(li);
    });
    bilan.feliciter.forEach(raison => {
      const li = document.createElement("li");
      const texte = el("span", "lc-texte");
      texte.append(puceAppli(raison.appli), el("b", "", nomDeLAppli(raison.appli)), document.createTextNode(` · ${raison.texte}`));
      li.append(el("span", "pastille vert", "bravo"), texte);
      aVoir.append(li);
    });
    if (aVoir.childNodes.length) gauche.append(aVoir);
    else gauche.append(paragrapheVide("Rien à signaler."));

    // Où il en est.
    const onglets = ongletsDeLaFiche(id).filter(cle => cle !== "ensemble");
    if (onglets.length) {
      gauche.append(el("h3", "", "Progression"));
      const ul = el("ul", "fe-ou");
      onglets.forEach(cle => {
        const li = document.createElement("li");
        const icone = el("span", "fe-icone");
        icone.innerHTML = ICONES_APPLIS[cle] || "";
        const nom = el("b", "", nomDeLAppli(cle));
        const mesure = ouEnEst(cle, eleveDe(cle, id));
        const barre = barreAppli(cle, mesure);
        if (mesure && mesure.total) barre.append(el("span", "lc-unite", mesure.unite));
        if (!mesure) { barre.textContent = ""; barre.append(el("span", "lc-unite", "pas commencé")); }
        const detail = el("button", "lien-onglet", "Détail ›");
        detail.type = "button";
        detail.addEventListener("click", () => changerOngletFiche(cle));
        li.append(icone, nom, barre, detail);
        ul.append(li);
      });
      gauche.append(ul);
    }

    // Ce qu'il a fait, jour par jour.
    droite.append(el("h3", "", "Activité"));
    const {jours, encore, notes} = joursDeLaFiche(id, aujourdhui, joursFiche);
    if (!jours.length) droite.append(paragrapheVide(bilan.recu ? "Aucun jour de travail pour l’instant." : "Rien reçu pour l’instant."));
    jours.forEach(({jour, lignes}) => {
      const bloc = el("div", `fe-jour-bloc${jour === jourChoisiFiche ? " choisi" : ""}`);
      bloc.dataset.jour = jour;
      bloc.append(el("p", "fe-jour-titre", jourEnClair(jour)));
      const ul = el("ul", "fe-lignes");
      lignes.forEach(({cle, ligne}) => {
        const [quoi, chiffres, faible] = texteLigne(cle, ligne);
        const li = document.createElement("li");
        const gaucheLigne = el("span", "lc-texte");
        gaucheLigne.append(puceAppli(cle), el("b", "", nomDeLAppli(cle)), document.createTextNode(quoi ? ` · ${quoi}` : ""));
        li.append(gaucheLigne);
        if (chiffres) li.append(el("span", `fe-chiffres${faible ? " faible" : ""}`, chiffres));
        ul.append(li);
      });
      bloc.append(ul);
      droite.append(bloc);
    });
    if (encore) {
      const plus = el("button", "secondaire fe-plus", "Voir les jours précédents");
      plus.type = "button";
      plus.addEventListener("click", () => { joursFiche += 7; dessinerFenetreEleve(); });
      droite.append(plus);
    }
    notes.forEach(note => droite.append(el("p", "fe-note", note)));
    zone.append(gauche, droite);
    return zone;
  }

  // Lot S4b : toucher un jour de son calendrier le met en avant dans
  // « Activité » — la liste reste, rien ne bouge ; le toucher de nouveau
  // l'oublie. Un jour plus ancien que ceux montrés : « Activité » en montre
  // assez pour l'atteindre (comme « Voir les jours précédents » ; le
  // calendrier a 4 semaines, donc 28 jours au plus). Puis, s'il est hors de
  // la vue, la fiche défile pour le montrer au milieu (choix de Gwenaël du
  // 08/11, planches Q4).
  function choisirJourFiche(id, jour) {
    jourChoisiFiche = jourChoisiFiche === jour ? null : jour;
    const corps = $("fe-corps");
    const blocDuJour = () => [...corps.querySelectorAll(".fe-jour-bloc")].find(b => b.dataset.jour === jour) || null;
    if (jourChoisiFiche && !blocDuJour()) {
      const {jours} = joursDeLaFiche(id, aujourdhuiSuivi(), 28);
      const rang = jours.findIndex(j => j.jour === jour);
      if (rang >= 0) joursFiche = Math.max(joursFiche, rang + 1);
      const haut = corps.scrollTop;
      dessinerFenetreEleve();
      corps.scrollTop = haut;
    } else {
      corps.querySelectorAll(".fe-case[data-jour]").forEach(c => c.setAttribute("aria-pressed", String(c.dataset.jour === jourChoisiFiche)));
      corps.querySelectorAll(".fe-jour-bloc").forEach(b => b.classList.toggle("choisi", b.dataset.jour === jourChoisiFiche));
    }
    const bloc = jourChoisiFiche ? blocDuJour() : null;
    if (!bloc) return;
    // À l'ordinateur (deux colonnes), la colonne du calendrier reste en
    // place pendant que la fiche défile jusqu'au jour — si elle tient dans
    // la fenêtre (sinon sa fin ne se lirait plus).
    const [gauche, droite] = corps.querySelectorAll(".fe-ensemble > .fe-col");
    const hauteur = colonne => colonne.lastElementChild ? colonne.lastElementChild.getBoundingClientRect().bottom - colonne.getBoundingClientRect().top : 0;
    if (gauche && droite && gauche.offsetTop === droite.offsetTop && hauteur(gauche) <= corps.clientHeight) gauche.classList.add("colle");
    const r = bloc.getBoundingClientRect();
    const rc = corps.getBoundingClientRect();
    if (r.top < rc.top || r.bottom > rc.bottom) bloc.scrollIntoView({block: "center", behavior: "smooth"});
  }

  // Lot « cours-appli-2 » (13/11/2026, choix de Gwenaël) : les fiches de
  // cours qu'un élève a ouvertes, rangées par jour — Map jour → lignes
  // {chapitre, niveau, fiches: [numéros], brevet}, une ligne par chapitre,
  // dans l'ordre du livret. Une fiche commune à deux chapitres (4e-TRI-03)
  // est rangée dans celui que la classe a ouvert, sinon dans le premier du
  // livret. Une fiche inconnue du catalogue, un jour mal formé : oubliés.
  function joursCoursDe(eleve) {
    const parJour = new Map();
    const ouvertes = eleve && eleve.ouvertes && typeof eleve.ouvertes === "object" ? eleve.ouvertes : {};
    const reglage = coursDeLaClasse();
    const place = new Map();
    COURS.filter(ch => reglage.chapitres.has(ch.id)).concat(COURS).forEach(ch => {
      ch.fiches.forEach(f => { if (!place.has(f.id)) place.set(f.id, {ch, n: f.n}); });
      if (ch.brevet && !place.has(ch.brevet.id)) place.set(ch.brevet.id, {ch, n: 0});
    });
    Object.keys(ouvertes).forEach(fiche => {
      const jour = jourOuvert(eleve, fiche);
      const ou = place.get(fiche);
      if (!jour || !ou) return;
      if (!parJour.has(jour)) parJour.set(jour, new Map());
      const parChapitre = parJour.get(jour);
      if (!parChapitre.has(ou.ch.id)) {
        parChapitre.set(ou.ch.id, {chapitre: ou.ch.chapitre || ou.ch.titre, niveau: ou.ch.niveau, rang: COURS.indexOf(ou.ch), fiches: [], brevet: false});
      }
      const ligne = parChapitre.get(ou.ch.id);
      if (ou.n) ligne.fiches.push(ou.n); else ligne.brevet = true;
    });
    const sortie = new Map();
    parJour.forEach((parChapitre, jour) => {
      sortie.set(jour, [...parChapitre.values()].sort((a, b) => a.rang - b.rang)
        .map(l => ({chapitre: l.chapitre, niveau: l.niveau, fiches: l.fiches.sort((a, b) => a - b), brevet: l.brevet})));
    });
    return sortie;
  }

  // Les jours de travail d'un élève, du plus récent au plus ancien, autant
  // qu'il en faut : les 4 dernières semaines, puis les 4 qui finissent au
  // jour de travail le plus récent d'avant… (chaque moteur relu « comme si on
  // était » à la fin de la période). Correctif après Codex (point 6) : plus
  // de plafond — on saute les mois sans travail, jusqu'au plus ancien jour
  // gardé (chaque tour avance d'au moins un jour connu vers le passé : la
  // boucle finit). `encore` : il y en a d'autres plus anciens. `notes` : ce
  // qu'une appli ne connaît plus (point 7 : ses jours commencent à une date).
  function joursDeLaFiche(id, aujourdhui, besoin) {
    const applis = applisDuBilan().filter(cle => eleveDe(cle, id));
    const tous = [];
    const notes = [];
    // Lot « cours-appli-2 » : ses fiches de cours ouvertes, rangées par jour
    // (le dernier jour d'ouverture de chaque fiche : c'est tout ce qu'on garde).
    const eleveCours = eleveDe("cours", id);
    const cours = eleveCours ? joursCoursDe(eleveCours) : new Map();
    if (cours.size) notes.push("Cours : pour chaque fiche, seul le dernier jour où elle a été ouverte est gardé ; ouvrir une fiche ne compte pas comme un jour de travail.");
    applis.forEach(cle => {
      const depuis = coupureDe(cle, eleveDe(cle, id), aujourdhui);
      if (!depuis) return;
      notes.push(depuis > aujourdhui
        ? `${nomDeLAppli(cle)} : ses jours de travail d’avant ne sont pas connus (l’appli ne les notait pas encore).`
        : `${nomDeLAppli(cle)} : les jours d’avant le ${jourCourtChiffres(depuis)} ne sont pas connus.`);
    });
    let fin = aujourdhui;
    let encore = false;
    while (fin) {
      const parJour = new Map();
      const debut = jourPlus(lundiDuJour(fin), -21);
      let suivant = null;
      applis.forEach(cle => {
        const eleve = eleveDe(cle, id);
        const suivi = suiviApp(cle, eleve, fin);
        if (!suivi) return;
        suivi.jours.forEach(j => {
          if (j.jour < debut || j.jour > fin) return;
          if (!parJour.has(j.jour)) parJour.set(j.jour, []);
          j.lignes.forEach(ligne => parJour.get(j.jour).push({cle, ligne}));
        });
        // Le jour de travail le plus récent d'avant cette période.
        const avant = suiviApp(cle, eleve, jourPlus(debut, -1));
        if (avant && avant.dernier && avant.dernier < debut && (!suivant || avant.dernier > suivant)) suivant = avant.dernier;
      });
      cours.forEach((lignes, jour) => {
        if (jour > fin) return;
        if (jour < debut) { if (!suivant || jour > suivant) suivant = jour; return; }
        if (!parJour.has(jour)) parJour.set(jour, []);
        lignes.forEach(ligne => parJour.get(jour).push({cle: "cours", ligne}));
      });
      [...parJour.keys()].sort().reverse().forEach(jour => {
        const lignes = parJour.get(jour);
        lignes.sort((p, q) => APPLIS.findIndex(a => a.cle === p.cle) - APPLIS.findIndex(a => a.cle === q.cle));
        tous.push({jour, lignes});
      });
      if (tous.length > besoin) { encore = true; break; }
      fin = suivant;
    }
    return {jours: tous.slice(0, besoin), encore, notes};
  }

  // Une ligne de « Ce qu'il a fait » : [ce qui a été fait, les chiffres,
  // faible]. Des nombres seulement (null : pas connu) ; jamais un temps.
  function texteLigne(cle, l) {
    const connu = v => typeof v === "number" && v >= 0;
    const morceaux = [];
    let chiffres = "";
    let faible = false;
    const score = (justes, total, mot) => {
      if (!connu(total) || total <= 0) return;
      chiffres = `${mot}${connu(justes) ? justes : "?"}/${total}`;
      faible = connu(justes) && justes * 2 < total;
    };
    // « 3 », « 3 et 4 », « 2, 3 et 4 ».
    const enListe = nombres => (nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} et ${nombres[nombres.length - 1]}` : String(nombres[0]));
    if (cle === "defi-tables" && l.hors === 1) {
      // Lot « le jour vert » (11/11/2026) : ce qui a été fait depuis
      // l'accueil, sans séance — une ligne par table, écrite comme une
      // ligne de séance (choix de Gwenaël : pas de mention « hors séance »).
      if (l.table) morceaux.push(`table de ${l.table}`);
      if (l.mesCalculs === 1) morceaux.push("Mes calculs du jour");
      if (l.apprends === 1) morceaux.push("J’apprends");
      if (l.entraine === 1) morceaux.push("entraînement");
      if (l.test === 1) morceaux.push("test réussi ✓");
      else if (l.test === 2) morceaux.push("test pas encore");
      if (l.melange === 1) morceaux.push("Mon mélange");
      if (l.melange === 1 && connu(l.score)) chiffres = `${l.score}/20`;
    } else if (cle === "defi-tables") {
      morceaux.push(l.table ? `table de ${l.table}` : connu(l.table) ? "révisions" : "une séance");
      // Lot « le jour vert » : le nombre d'étapes de la séance.
      if (connu(l.etapes) && l.etapes > 0) morceaux.push(pluriel(l.etapes, "étape"));
      if (l.test === 1) morceaux.push("test réussi ✓");
      else if (l.test === 2) morceaux.push("test pas encore");
      score(l.justes, l.calculs, "calculs du jour ");
    } else if (cle === "defi-calcul") {
      // Lot « le jour vert » : les modules avancés ce jour-là, par leur nom
      // (jamais leur code : un module sans nom connu n'est pas écrit).
      const modules = Array.isArray(l.modules) && CALCUL_CORE
        ? l.modules.map(id => { const fiche = CALCUL_CORE.moduleDe(id); return fiche ? fiche.nom : ""; }).filter(Boolean) : [];
      if (modules.length) morceaux.push(modules.join(", "));
      // (Lot K2 : les mots des étoiles.)
      if (connu(l.prouvees) && l.prouvees > 0) morceaux.push(`${pluriel(l.prouvees, "étoile gagnée", "étoiles gagnées")} à « Je tente »`);
      if (connu(l.nouveautes) && l.nouveautes > 0) morceaux.push(`${pluriel(l.nouveautes, "étoile gagnée", "étoiles gagnées")} avec un passage par J’apprends`);
      // Lot « le jour validé » (04/12/2026) : un jour de travail sans séance
      // (`hors`) dit ses modules comme une séance ; quand le module n'est
      // plus connu, « des calculs » (choix de Gwenaël, question à choix).
      if (!morceaux.length) morceaux.push(l.hors === 1 ? "des calculs" : connu(l.calculs) ? "révisions seulement" : "une séance");
      score(l.justes, l.calculs, "calculs du jour ");
    } else if (cle === "defi-conversions") {
      // Lot 5 (06/12/2026) : ce que dit une séance (resumeSuivi) — les
      // étoiles gagnées et perdues, les « Je tente », les leçons, et les
      // questions de « Mes conversions du jour ».
      if (connu(l.gagnees) && l.gagnees > 0) morceaux.push(pluriel(l.gagnees, "étoile gagnée", "étoiles gagnées"));
      if (connu(l.tentes) && l.tentes > 0) morceaux.push(`${l.tentes} « Je tente »`);
      if (connu(l.lecons) && l.lecons > 0) morceaux.push(pluriel(l.lecons, "leçon"));
      if (connu(l.perdues) && l.perdues > 0) morceaux.push(pluriel(l.perdues, "étoile à regagner", "étoiles à regagner"));
      if (!morceaux.length) morceaux.push(connu(l.retours) && l.retours > 0 ? "retours seulement" : "une séance");
      score(l.justes, l.retours, "retours ");
    } else if (cle === "flash-anzan") {
      const grade = l.grade && ANZAN && ANZAN.nomGrade ? ANZAN.nomGrade(l.grade) : "";
      // Barème révisé (22/11/2026) : un passage se fait étape par étape.
      const etape = l.etape && l.sur > 1 ? `, étape ${l.etape} sur ${l.sur}` : "";
      const mode = l.mode === "colonne" ? "Colonne" : l.mode === "grade" ? `grade ${grade}${etape}`.trim() : l.mode === "entrainement" ? `entraînement${grade ? ` au ${grade}${etape}` : ""}` : "Flash";
      morceaux.push(mode);
      // Lot « le jour vert » : un passage de grade dit son verdict.
      if (l.mode === "grade" && l.reussi === 1) morceaux.push(etape ? "réussie ✓" : "réussi ✓");
      else if (l.mode === "grade" && l.reussi === 0) morceaux.push("pas encore");
      score(l.justes, l.calculs, "");
      if (chiffres) chiffres += l.justes > 1 ? " justes" : " juste";
    } else if (cle === "splat") {
      // Lot « le jour vert » : l'étape réussie pour la première fois ce
      // jour-là, par son numéro ; les autres réussites du jour sont des
      // étapes refaites ; une série sans réussite, « pas encore réussie ».
      if (!Array.isArray(l.etapes)) {
        // Une ligne sans le détail (un moteur d'avant le lot) : comme avant.
        if (connu(l.series)) morceaux.push(pluriel(l.series, "série"));
        if (connu(l.reussies) && l.reussies > 0) morceaux.push(pluriel(l.reussies, "étape réussie", "étapes réussies"));
        if (connu(l.vues) && l.vues > 0) chiffres = pluriel(l.vues, "réponse vue", "réponses vues");
        return [morceaux.join(" · "), chiffres, faible];
      }
      const etapes = l.etapes.filter(n => typeof n === "number");
      const bonus = connu(l.bonus) ? l.bonus : 0;
      if (etapes.length) morceaux.push(`${etapes.length > 1 ? "étapes" : "étape"} ${enListe(etapes)} ${etapes.length > 1 ? "réussies" : "réussie"}`);
      if (bonus > 0) morceaux.push(pluriel(bonus, "bonus réussi", "bonus réussis"));
      const refaites = connu(l.reussies) ? Math.max(0, l.reussies - etapes.length - bonus) : 0;
      if (refaites > 0) morceaux.push(pluriel(refaites, "étape refaite", "étapes refaites"));
      if (!morceaux.length && connu(l.series)) morceaux.push(`${pluriel(l.series, "série")} · pas encore réussie`);
      if (connu(l.vues) && l.vues > 0) chiffres = pluriel(l.vues, "réponse vue", "réponses vues");
    } else if (cle === "cours") {
      // Lot « cours-appli-2 » : « Pourcentages : ouverture des fiches 2 et 5 »
      // (le nom, pas le participe : aucun accord à faire, et jamais « lue »).
      const fiches = Array.isArray(l.fiches) ? l.fiches.filter(n => typeof n === "number") : [];
      const quoi = [];
      // « fiche 10 » ne se coupe pas entre le mot et le numéro (espace insécable).
      if (fiches.length) quoi.push(fiches.length > 1 ? `des fiches\u00a0${enListe(fiches)}` : `de la fiche\u00a0${fiches[0]}`);
      if (l.brevet) quoi.push(l.niveau === "4e" ? "des Exercices type" : "de l’Entraînement brevet");
      if (quoi.length) morceaux.push(`${l.chapitre || "un chapitre"} : ouverture ${quoi.join(" et ")}`);
    } else if (cle === "coffres") {
      if (connu(l.tresors) && l.tresors > 0) morceaux.push(pluriel(l.tresors, "trésor"));
      if (connu(l.parfaits) && l.parfaits > 0) morceaux.push(pluriel(l.parfaits, "parfait"));
      // Lot « le jour vert » : les clés gagnées ce jour-là sans trésor, ou
      // la partie pas finie (ses clés sur 10, son niveau).
      if (!morceaux.length && connu(l.cles) && l.cles > 0) morceaux.push(pluriel(l.cles, "clé"));
      if (connu(l.partie) && l.partie > 0) morceaux.push(`partie en cours : ${l.partie} clé${l.partie > 1 ? "s" : ""} sur 10${connu(l.niveau) ? ` · niveau ${l.niveau}` : ""}`);
      if (!morceaux.length) morceaux.push("une partie");
      if (connu(l.solutions) && l.solutions > 0) chiffres = pluriel(l.solutions, "solution vue", "solutions vues");
      else if (connu(l.aides) && l.aides > 0) chiffres = pluriel(l.aides, "aide");
    }
    return [morceaux.join(" · "), chiffres, faible];
  }

  // ----- Défi calcul, « Où en est chacun » (lot K2, 28/11/2026, planches
  // K2-3 et K2-4 ; elle remplace les barres par module du lot S2) : un
  // onglet par étage, une ligne par élève, une case par étoile, une bande de
  // couleur par ligne de la carte, « Gagnée par » en bas. Les prénoms restent
  // collés à gauche quand la grille défile de côté. Toucher une case : son
  // détail PAR-DESSUS la page (ouvrirPopEleves, comme « 5 élèves »).
  let etageGrille = 0;
  // Les couleurs des bandes : celles de maths&go, dans l'ordre des lignes.
  const COULEURS_LIGNES = ["#08aaa5", "#0b67b2", "#f58220", "#1a7f37", "#063f86", "#f9bf3b", "#b42318", "#5c6c82", "#06716e"];

  // L'étage montré d'abord : le premier où un élève qui a commencé a encore
  // une étoile à gagner (une 4e qui a fini le CP arrive sur le CE1).
  function etageDeDepart(plan, lignes) {
    const lus = lignes.map(e => e.lu).filter(lu => lu && lu.commence);
    const etage = plan.find(e => lus.some(lu => e.lignes.some(l => l.cases.some(x => !gagneeGrille(etoileDe(lu, x.cle).etat)))));
    return (etage || plan[0]).etage;
  }

  // Le détail d'une case : l'étoile, l'élève, l'état en mots, la date.
  function detailCase(eleve, x) {
    return pop => {
      const e = etoileDe(eleve.lu, x.cle);
      pop.append(el("strong", "", majuscule(nomCompetenceCalcul(x.module, x.niveau))));
      pop.append(el("p", "", `${CLASSES_ETAGES[x.etage] || ""} · ${x.ligne}`));
      const p = el("p", "");
      p.append(lienFiche(eleve), document.createTextNode(` : ${MOTS_GRILLE[e.etat]}`));
      pop.append(p);
      const quand = [];
      if (gagneeGrille(e.etat) && e.entree) quand.push(`gagnée la première fois le ${jourCourtCalcul(e.entree)}`);
      if (e.etat === "tenu" || e.etat === "gagnee") {
        if (e.echeance) quand.push(`revient dans ses calculs du jour le ${jourCourtCalcul(e.echeance)}`);
      } else {
        const suite = suiteCalcul(e);
        if (suite) quand.push(suite);
      }
      if (quand.length) pop.append(el("p", "", quand.join(" · ")));
      const lien = el("p", "");
      lien.append(lienOuvrirEnClasse(x.module, x.niveau));
      pop.append(lien);
    };
  }

  function dessinerOuEnEst() {
    const bloc = $("dc-ouest");
    const lignes = elevesDeLOnglet();
    const plan = planCalcul();
    if (!CALCUL || !CALCUL_CORE || !plan.length || !lignes.some(e => e.lu && e.lu.commence)) {
      bloc.hidden = true;
      viderZonesIds(["dc-ouest-paliers", "dc-grille", "dc-grille-legende"]);
      return;
    }
    // Ouverte au départ (à l'ordinateur et au téléphone : la grille est la
    // vue principale) ; ensuite, comme le professeur l'a laissée.
    if (!bloc.dataset.pose) { bloc.open = true; bloc.dataset.pose = "1"; }
    if (!plan.some(e => e.etage === etageGrille)) etageGrille = etageDeDepart(plan, lignes);
    const onglets = $("dc-ouest-paliers");
    onglets.textContent = "";
    plan.forEach(e => {
      const bouton = el("button", "", `${CLASSES_ETAGES[e.etage] || e.etage} · ${e.total}`);
      bouton.type = "button";
      bouton.setAttribute("aria-label", `${nomPalierCalcul(e.etage)}, ${e.total} étoiles`);
      bouton.setAttribute("aria-pressed", String(e.etage === etageGrille));
      bouton.addEventListener("click", () => { etageGrille = e.etage; fermerPopEleves(); dessinerOuEnEst(); });
      onglets.append(bouton);
    });
    const etage = plan.find(e => e.etage === etageGrille);
    const eleves2 = ordreDeLaFeuille(lignes);
    const table = el("table", "");
    const thead = document.createElement("thead");
    const tete = document.createElement("tr");
    tete.append(el("th", "dc-g-nom", ""), el("th", "dc-g-compte", ""));
    etage.lignes.forEach((l, i) => {
      if (i) tete.append(el("th", "dc-g-sep", ""));
      const th = el("th", "dc-g-bande", l.nom);
      th.colSpan = l.cases.length;
      th.title = l.nom;
      th.style.setProperty("--c", COULEURS_LIGNES[i % COULEURS_LIGNES.length]);
      tete.append(th);
    });
    thead.append(tete);
    const tbody = document.createElement("tbody");
    eleves2.forEach(eleve => {
      const tr = document.createElement("tr");
      const nom = el("td", "dc-g-nom");
      nom.append(lienFiche(eleve));
      const gagnees = etage.lignes.reduce((s, l) => s + l.cases.filter(x => gagneeGrille(etoileDe(eleve.lu, x.cle).etat)).length, 0);
      tr.append(nom, el("td", "dc-g-compte", eleve.lu && eleve.lu.commence ? `${gagnees} / ${etage.total}` : "—"));
      etage.lignes.forEach((l, i) => {
        if (i) tr.append(el("td", "dc-g-sep", ""));
        l.cases.forEach(x => {
          const etat = etoileDe(eleve.lu, x.cle).etat;
          const td = document.createElement("td");
          const c = el("button", `dc-g-case ${etat}`, etat === "classe" ? "?" : "");
          c.type = "button";
          c.setAttribute("aria-label", `${nomAffiche(eleve) || "sans prénom"} · ${nomCompetenceCalcul(x.module, x.niveau)} : ${MOTS_GRILLE[etat]}`);
          c.setAttribute("aria-expanded", "false");
          c.addEventListener("click", evenement => { evenement.stopPropagation(); ouvrirPopEleves(c, detailCase(eleve, x)); });
          td.append(c);
          tr.append(td);
        });
      });
      tbody.append(tr);
    });
    const bas = el("tr", "dc-g-bas");
    bas.append(el("td", "dc-g-nom dc-g-total", "Gagnée par"), el("td", "dc-g-compte", "élèves"));
    etage.lignes.forEach((l, i) => {
      if (i) bas.append(el("td", "dc-g-sep", ""));
      l.cases.forEach(x => bas.append(el("td", "dc-g-n", String(eleves2.filter(eleve => gagneeGrille(etoileDe(eleve.lu, x.cle).etat)).length))));
    });
    tbody.append(bas);
    table.append(thead, tbody);
    $("dc-grille").replaceChildren(table);
    const legende = $("dc-grille-legende");
    legende.textContent = "";
    ETATS_GRILLE.forEach(etat => {
      const morceau = el("span", "");
      morceau.append(el("i", `dc-g-case ${etat}`, etat === "classe" ? "?" : ""), document.createTextNode(MOTS_GRILLE[etat]));
      legende.append(morceau);
    });
    bloc.hidden = false;
  }

  // ----- Lot S4b « des chiffres aux élèves » (08/11/2026) : un « 5 élèves »
  // se touche et montre les prénoms, PAR-DESSUS la page, sous ce qu'on a
  // touché (rien ne descend) ; un prénom ouvre sa fiche ; la fiche fermée,
  // la liste est toujours là, au même endroit. Une seule liste à la fois :
  // elle se ferme d'un clic ailleurs (hors de la fiche), d'Échap (fiche
  // fermée), en touchant de nouveau le nombre, ou quand ce qu'elle montre
  // est redessiné. Tout est posé par textContent.
  let ancrePopEleves = null;
  function ouvrirPopEleves(ancre, remplir) {
    const pop = $("pop-eleves");
    if (!pop.hidden && ancrePopEleves === ancre) { fermerPopEleves(); return; }
    fermerPopEleves();
    remplir(pop);
    ancrePopEleves = ancre;
    ancre.setAttribute("aria-expanded", "true");
    pop.hidden = false;
    const r = ancre.getBoundingClientRect();
    const large = document.documentElement.clientWidth;
    const gauche = Math.max(8, Math.min(r.left, large - pop.offsetWidth - 8));
    pop.style.left = `${Math.round(gauche + window.scrollX)}px`;
    pop.style.top = `${Math.round(r.bottom + window.scrollY + 6)}px`;
  }

  function fermerPopEleves() {
    const pop = $("pop-eleves");
    if (!pop) return;
    pop.hidden = true;
    pop.textContent = "";
    if (ancrePopEleves) ancrePopEleves.setAttribute("aria-expanded", "false");
    ancrePopEleves = null;
  }

  // Ce qu'on avait touché a été redessiné, ou n'est plus à l'écran (une
  // autre appli, une autre vue) : la liste part avec.
  function garderPopEleves() {
    if (ancrePopEleves && (!ancrePopEleves.isConnected || !ancrePopEleves.getClientRects().length)) fermerPopEleves();
  }

  // Le nombre qui se touche (« 5 élèves », « Et 12 autres »).
  function boutonNombre(texte, remplir) {
    const bouton = el("button", "bouton-nombre", texte);
    bouton.type = "button";
    bouton.setAttribute("aria-expanded", "false");
    bouton.addEventListener("click", evenement => { evenement.stopPropagation(); ouvrirPopEleves(bouton, remplir); });
    return bouton;
  }

  // Un prénom qui ouvre la fiche (sur l'onglet d'où l'on vient).
  function lienFiche(eleve, onglet) {
    const bouton = el("button", "lc-lien", nomAffiche(eleve) || "sans prénom");
    bouton.type = "button";
    bouton.addEventListener("click", () => ouvrirFenetreEleve(eleve, onglet));
    return bouton;
  }

  function prenomsEnLiens(liste, onglet) {
    const p = el("p", "");
    liste.forEach((eleve, i) => { if (i) p.append(document.createTextNode(", ")); p.append(lienFiche(eleve, onglet)); });
    return p;
  }

  // ----- Défi calcul, lot V3 « les calculs ratés » (30/11/2026)
  //
  // Les calculs faux de l'élève (les 100 derniers ; 30 avant la version 25
  // du moteur), tels que le moteur les
  // récrit (resumeProf, `rates` : {module, niveau, jour, activite, texte,
  // donnee, attendue}). Tout est posé par createElement et textContent ; les
  // fractions s'écrivent à la française (numérateur sur la barre).
  const ACTIVITES_RATES = {1: "« Je tente »", 2: "J’apprends, avec l’aide", 3: "J’apprends", 4: "« Je m’entraîne encore »", 5: "Mes calculs du jour"};
  const JOURS_RATES_CLASSE = 7;
  const ETOILES_RATES_CLASSE = 6;
  const RATES_PAR_ETOILE = 4;
  let ratesClasseTout = false;

  // Un texte de calcul dans `parent` : « □ » devient « ? », « 3/4 » une
  // fraction à la française.
  function ecrireCalculProf(parent, texte) {
    const propre = String(texte || "").replace(/□/g, "?");
    // (Relecture Codex du lot « outil de classe » : « 1/1 000 » — les milliers groupés font partie du nombre.)
    const motif = /(\d{1,3}(?:[\u00a0\u202f]\d{3})+|\d+|\?)\/(\d{1,3}(?:[\u00a0\u202f]\d{3})+|\d+|\?)/g;
    let debut = 0;
    let m;
    while ((m = motif.exec(propre))) {
      if (m.index > debut) parent.append(document.createTextNode(propre.slice(debut, m.index)));
      const frac = el("span", "dc-frac");
      frac.setAttribute("aria-label", `${m[1]} sur ${m[2]}`);
      frac.append(el("span", "", m[1]), el("span", "", m[2]));
      parent.append(frac);
      debut = m.index + m[0].length;
    }
    if (debut < propre.length) parent.append(document.createTextNode(propre.slice(debut)));
    return parent;
  }

  // Une ligne : « 38 + ? = 100 · a répondu 72 · bonne réponse 62 », et
  // dessous ce qu'on demande (le prénom, l'étoile, l'activité, le jour).
  function ligneRate(r, {eleve = null, etoile = true, jour = false, lien = false} = {}) {
    const li = el("li", "");
    const calcul = el("span", "dc-rate-calcul");
    if (r.texte) ecrireCalculProf(calcul, r.texte);
    else calcul.textContent = "un calcul de l’étoile";
    // (Chaque morceau d'un seul tenant : « bonne réponse 62 » ne se coupe pas au téléphone.)
    const morceau = (...enfants) => { const m = el("span", "dc-rate-groupe"); m.append(...enfants); return m; };
    li.append(calcul, el("span", "dc-rate-mot", " · "));
    if (r.donnee) li.append(morceau(el("span", "dc-rate-mot", "a répondu "), ecrireCalculProf(el("span", "dc-rate-faux"), r.donnee)));
    else li.append(el("span", "dc-rate-faux dc-rate-groupe", "« Je ne sais pas »"));
    if (r.attendue) li.append(el("span", "dc-rate-mot", " · "), morceau(el("span", "dc-rate-mot", "bonne réponse "), ecrireCalculProf(el("span", "dc-rate-bon"), r.attendue)));
    const sous = el("small", "");
    const morceaux = [];
    // (Lot « les étoiles se touchent » : `lien` — le nom de l'étoile ouvre l'étoile.)
    if (etoile && !lien) morceaux.push(nomCompetenceCalcul(r.module, r.niveau));
    morceaux.push(ACTIVITES_RATES[r.activite] || "");
    if (jour) morceaux.push(jourCourtCalcul(r.jour));
    if (eleve) { sous.append(lienFiche(eleve, "defi-calcul")); if (morceaux.filter(Boolean).length) sous.append(document.createTextNode(" · ")); }
    if (etoile && lien) { sous.append(lienEtoileCalcul(r)); if (morceaux.filter(Boolean).length) sous.append(document.createTextNode(" · ")); }
    sous.append(document.createTextNode(morceaux.filter(Boolean).join(" · ")));
    li.append(sous);
    return li;
  }

  // Dans l'onglet : les calculs ratés de la classe sur 7 jours, étoile par
  // étoile — celles où le plus d'élèves se trompent d'abord (6, puis
  // toutes), chacune avec ses 4 derniers calculs ratés.
  function ratesDeLaClasse() {
    const aujourdhui = aujourdhuiSuivi();
    const depuis = jourPlus(aujourdhui, -(JOURS_RATES_CLASSE - 1));
    const plan = etoilesDuPlan();
    const rang = new Map(plan.map((x, i) => [x.cle, i]));
    const parEtoile = new Map();
    elevesDeLOnglet().forEach(eleve => ((eleve.lu && eleve.lu.rates) || []).forEach(r => {
      // (Correctif après Codex, G5 : un jour à venir — l'horloge d'un
      // appareil en avance — n'entre pas dans la carte.)
      if (!r.jour || r.jour < depuis || r.jour > aujourdhui) return;
      const cle = `${r.module}-${r.niveau}`;
      if (!parEtoile.has(cle)) parEtoile.set(cle, {cle, module: r.module, niveau: r.niveau, rates: [], eleves: new Set()});
      const o = parEtoile.get(cle);
      o.rates.push({r, eleve});
      o.eleves.add(eleve.id);
    }));
    const ordre = [...parEtoile.values()];
    // Les plus récents d'abord : le jour, puis la minute (correctif G1).
    ordre.forEach(o => o.rates.sort((a, b) => (a.r.jour < b.r.jour ? 1 : a.r.jour > b.r.jour ? -1 : (b.r.minute || 0) - (a.r.minute || 0))));
    return ordre.sort((a, b) => b.eleves.size - a.eleves.size || b.rates.length - a.rates.length
      || (rang.has(a.cle) ? rang.get(a.cle) : 999) - (rang.has(b.cle) ? rang.get(b.cle) : 999));
  }

  function dessinerRatesClasse() {
    const bloc = $("dc-rates");
    const corps = $("dc-rates-corps");
    corps.textContent = "";
    if (!CALCUL || !CALCUL_CORE) { bloc.hidden = true; return; }
    const etoiles = ratesDeLaClasse();
    if (!etoiles.length) { bloc.hidden = true; return; }
    const plan = new Map(etoilesDuPlan().map(x => [x.cle, x]));
    const ul = el("ul", "dc-rates-classe");
    (ratesClasseTout ? etoiles : etoiles.slice(0, ETOILES_RATES_CLASSE)).forEach(o => {
      const li = el("li", "");
      const tete = el("div", "dc-tete-erreur");
      const quoi = el("span", "");
      const x = plan.get(o.cle);
      quoi.append(el("b", "", nomCompetenceCalcul(o.module, o.niveau)), document.createTextNode(" "), lienOuvrirEnClasse(o.module, o.niveau));
      quoi.append(el("small", "", [x ? `${CLASSES_ETAGES[x.etage] || ""} · ${x.ligne}` : "",
        `${pluriel(o.rates.length, "calcul raté", "calculs ratés")} · ${pluriel(o.eleves.size, "élève")}`].filter(Boolean).join(" · ")));
      tete.append(quoi);
      li.append(tete);
      const liste = el("ul", "dc-rates");
      o.rates.slice(0, RATES_PAR_ETOILE).forEach(({r, eleve}) => liste.append(ligneRate(r, {eleve, etoile: false, jour: true})));
      li.append(liste);
      if (o.rates.length > RATES_PAR_ETOILE) li.append(el("small", "dc-rate-mot", `et ${pluriel(o.rates.length - RATES_PAR_ETOILE, "autre")} : voir les fiches`));
      ul.append(li);
    });
    corps.append(ul);
    const pied = el("div", "dc-pied");
    if (etoiles.length > ETOILES_RATES_CLASSE) {
      const bouton = el("button", "secondaire", ratesClasseTout ? "Moins d’étoiles" : `Voir les ${etoiles.length - ETOILES_RATES_CLASSE} autres étoiles`);
      bouton.type = "button";
      bouton.addEventListener("click", () => { ratesClasseTout = !ratesClasseTout; dessinerRatesClasse(); });
      pied.append(bouton);
    }
    pied.append(el("span", "sous", "toucher un prénom : sa fiche"));
    corps.append(pied);
    bloc.hidden = false;
  }


  // ----- Défi calcul, évaluation personnalisée, lot 1 « l'aperçu du
  // professeur » (17/12/2026)
  //
  // LECTURE SEULE. Le professeur essaie des réglages et voit, pour chaque
  // élève, ce qui tomberait : rien n'est enregistré, rien ne part au serveur,
  // rien n'apparaît chez l'élève. Les choix vivent dans la page, pour la
  // classe affichée, et s'oublient avec elle. Toute la règle (le sac, le
  // rang, la liste) est dans prof/defi_calcul_evaluation.js ; les étoiles
  // tenues viennent de la lecture du moteur (resumeProf, `boites`). La liste
  // montrée est un EXEMPLE : la vraie dépendra de la graine de l'évaluation,
  // tirée par le serveur à l'ouverture (lot 2).
  const MOTS_SORTE_EVAL = {
    niveauPlus: ["Le niveau + ses étoiles en plus", "On tire dans tout le niveau, et dans les étoiles que l’élève a gagnées au-delà. Celui qui a avancé plus loin est interrogé aussi sur ce qu’il a gagné."],
    niveau: ["Tout le niveau, c’est tout", "On tire dans tout le niveau, quoi que l’élève ait fait. Ses étoiles au-delà ne comptent pas."],
    etoiles: ["Seulement ses étoiles", "On tire seulement dans les étoiles que l’élève tient aujourd’hui, à toutes les ceintures. Le niveau ne compte pas."]
  };
  let evalApercu = null;
  let etoilesEval = null;
  // Ouverte : calculée ; refermée : vidée (aucun prénom ne reste dans la page).
  $("dc-eval").addEventListener("toggle", () => { dessinerEvalApercu(); poserEvalCalcul(); });

  function etatEvalApercu() {
    const id = classe ? classe.id : null;
    if (!evalApercu || evalApercu.classeId !== id) {
      let palier = 1;
      try { palier = calculDeLaClasse().palier; } catch (_) { palier = 1; }
      // (Lot 3 : `liste` — la même pour toute la classe, ou celle de
      // chacun ; `graine` — celle de la liste montrée, qui sera ouverte.)
      evalApercu = {classeId: id, sorte: CALCUL_EVAL.DEFAUT.sorte, de: 1, a: palier,
        taille: CALCUL_EVAL.DEFAUT.taille, calculs: CALCUL_EVAL.DEFAUT.calculs, autrement: new Map(), ouverts: new Set(),
        liste: "commune", graine: graineEvalApercu(), minutes: 20, nom: "",
        // (Lot « un seul outil » : « Je choisis les étoiles » — les étoiles cochées, la ceinture montrée,
        // pour qui, et, venu des groupes de besoin, ce que chacun a raté.)
        choisies: new Set(), etageChoix: palier, pour: "classe", qui: new Set(), rates: null, selonRates: true, calculsChoix: 10,
        // (Lot « outil de classe » : au tableau — le temps par calcul, 0 sans minuteur ; la réponse après chaque calcul ou toutes à la fin.)
        secondes: 20, quand: "chaque"};
    }
    return evalApercu;
  }

  function choixEval(valeurs, valeur, mot, surChoix, nom) {
    const select = document.createElement("select");
    select.setAttribute("aria-label", nom);
    valeurs.forEach(v => {
      const option = document.createElement("option");
      option.value = String(v);
      option.textContent = mot(v);
      if (v === valeur) option.selected = true;
      select.append(option);
    });
    select.addEventListener("change", () => surChoix(Number(select.value)));
    return select;
  }

  // Le réglage d'un élève : celui de la classe, ou son propre « jusqu'à ».
  function reglageEvalDe(etat, eleve) {
    const propre = etat.sorte !== "etoiles" && etat.autrement.has(eleve.id) ? etat.autrement.get(eleve.id) : etat.a;
    return {sorte: etat.sorte, de: etat.de, a: Math.max(etat.de, propre), taille: etat.taille, calculs: etat.calculs};
  }

  // « ajouter 9 » → « Ajouter 9 » : dans une liste, chaque nom commence par une majuscule.
  const majusculeEval = nom => (nom ? nom.charAt(0).toUpperCase() + nom.slice(1) : nom);

  function listeEvalEnClair(a) {
    const bloc = el("div", "dce-liste");
    if (!a.liste.length) {
      bloc.append(el("p", "", "Rien ne peut tomber : aucune étoile dans son sac."));
      return bloc;
    }
    const parEtage = new Map();
    a.liste.forEach(x => { if (!parEtage.has(x.etage)) parEtage.set(x.etage, []); parEtage.get(x.etage).push(x); });
    [...parEtage.keys()].sort((p, q) => p - q).forEach(etage => {
      const p = el("p", "");
      p.append(el("b", "", `${CLASSES_ETAGES[etage] || etage} : `));
      parEtage.get(etage).forEach((x, i) => {
        if (i) p.append(document.createTextNode(" · "));
        p.append(el("span", x.gagnee ? "gagnee" : "pas", `${x.gagnee ? "★" : "☆"} ${majusculeEval(nomCompetenceCalcul(x.module, x.niveau))}`));
      });
      bloc.append(p);
    });
    bloc.append(el("p", "note", `★ gagnée (${a.aLui}) · ☆ pas encore gagnée (${a.pasGagnees}). C’est la liste qui sera ouverte.`));
    return bloc;
  }

  function dessinerEvalApercu() {
    const bloc = $("dc-eval");
    const corps = $("dc-eval-corps");
    corps.textContent = "";
    delete corps.dataset.graine;
    $("dc-eval-cours").textContent = "";
    const tous = CALCUL && CALCUL_CORE && CALCUL_EVAL ? ordreDeLaFeuille(elevesDeLOnglet()) : [];
    if (!tous.length) { bloc.hidden = true; return; }
    bloc.hidden = false;
    // Fermée : rien n'est calculé ni écrit (aucun prénom dans la page).
    if (!bloc.open) return;
    relireEvalSiOublie();
    // Lot 3 : l'évaluation en cours (ou la dernière fermée) d'abord ; tant
    // qu'une évaluation est en cours, l'aperçu laisse sa place.
    dessinerEvalCalcul();
    if (evalCalculEnCours()) return;
    if (!etoilesEval) etoilesEval = CALCUL_EVAL.etoilesDeLaCarte(CALCUL_CORE.carte());
    const etoiles = etoilesEval;
    const haut = CALCUL_EVAL.etageMax(etoiles);
    const etages = Array.from({length: haut}, (_, i) => i + 1);
    const etat = etatEvalApercu();
    etat.a = Math.max(etat.de, Math.min(haut, etat.a));
    const nomEtage = n => CLASSES_ETAGES[n] || String(n);
    const redessiner = dessinerEvalApercu;
    // (Le tirage du moment, lisible par la recette : elle refait les listes à part.)
    corps.dataset.graine = String(etat.graine);

    corps.append(el("p", "dce-intro", evalCalculPermis()
      ? "Choisis, regarde ce que cela donne pour chacun, puis ouvre en bas. Tant que tu n’ouvres pas, rien n’est enregistré et les élèves ne voient rien."
      : "Un aperçu pour choisir. Rien n’est enregistré et les élèves ne voient rien."));

    // Lot 3 (choix de Gwenaël du 18/12) : la même liste pour toute la
    // classe (conseillée), ou la liste de chacun.
    corps.append(titreQuestionEval(1, "Quoi ?", "les étoiles de la série"));
    const listes = el("div", "dc-paliers-choix");
    listes.setAttribute("role", "group");
    listes.setAttribute("aria-label", "La liste");
    [["commune", "Même liste pour toute la classe"], ["chacun", "Liste de chacun"], ["choix", "Je choisis les étoiles"]].forEach(([valeur, mot]) => {
      const bouton = el("button", "", mot);
      bouton.type = "button";
      bouton.dataset.liste = valeur;
      bouton.setAttribute("aria-pressed", String(etat.liste === valeur));
      bouton.addEventListener("click", () => { etat.liste = valeur; redessiner(); });
      listes.append(bouton);
    });
    if (etat.liste === "choix") {
      corps.append(listes, el("p", "dce-dit", "Tu coches toi-même une, deux ou dix étoiles, et le nombre de calculs. Pour toute la classe ou pour quelques élèves. Les élèves s’entraînent autant de fois qu’ils veulent, et tu peux aussi lancer une évaluation dessus."));
      dessinerChoixEval(corps, etat, tous, etoiles, etages, nomEtage, redessiner);
      return;
    }
    const commune = etat.liste === "commune";
    corps.append(listes, el("p", "dce-dit", commune
      ? "Les étoiles sont tirées dans le niveau, les mêmes pour tous : chacun sait ce qui peut tomber, personne n’a une liste plus facile. Le jour de l’évaluation : les mêmes étoiles pour tous, dans un ordre différent pour chacun, avec d’autres nombres."
      : "Chacun a sa liste, tirée dans ce qu’il a à lui (les trois façons ci-dessous). Les élèves n’ont pas les mêmes calculs."));
    // (Avec la liste commune, on tire toujours dans tout le niveau.)
    const sorteChoisie = etat.sorte;
    if (commune) etat.sorte = "niveau";
    try { dessinerSuiteEvalApercu(corps, etat, tous, etoiles, etages, nomEtage, redessiner, commune); }
    finally { etat.sorte = sorteChoisie; }
  }

  // Lot « un seul outil » (19/12/2026, planche U-v1 validée par Gwenaël) :
  // « Je choisis les étoiles ». Ce que le professeur a coché, mis au propre :
  // les étoiles dans l'ordre de la carte, et la liste de chaque élève concerné.
  // `rates` (venu des groupes de besoin) : identifiant d'élève → les étoiles
  // qu'il a ratées ; avec « selonRates », chacun ne reçoit que les siennes.
  function listesChoixEval(etat, tous, etoiles) {
    const cles = etoiles.filter(x => etat.choisies.has(x.cle)).map(x => x.cle);
    if (etat.pour !== "quelques") return {cles, commune: cles.length ? cles : null, listes: {}, concernes: cles.length ? tous.length : 0};
    const listes = {};
    let concernes = 0;
    tous.forEach(eleve => {
      if (!etat.qui.has(eleve.id) || !cles.length) return;
      // (Relecture Codex : « seulement les étoiles qu'il a ratées » veut dire
      // cela — un élève qui n'en a raté aucune parmi les cochées ne reçoit rien.)
      const selon = Boolean(etat.selonRates && etat.rates);
      const siennes = selon ? cles.filter(cle => etat.rates.has(eleve.id) && etat.rates.get(eleve.id).has(cle)) : cles;
      if (!siennes.length) return;
      listes[eleve.id] = siennes;
      concernes += 1;
    });
    return {cles, commune: null, listes, concernes};
  }

  function dessinerChoixEval(corps, etat, tous, etoiles, etages, nomEtage, redessiner) {
    const connues = new Map(etoiles.map(x => [x.cle, x]));
    [...etat.choisies].forEach(cle => { if (!connues.has(cle)) etat.choisies.delete(cle); });
    const presents = new Set(tous.map(eleve => eleve.id));
    [...etat.qui].forEach(id => { if (!presents.has(id)) etat.qui.delete(id); });
    if (!etages.includes(etat.etageChoix)) etat.etageChoix = etages[0];
    const nomDe = cle => { const x = connues.get(cle); return majusculeEval(nomCompetenceCalcul(x.module, x.niveau)); };

    corps.append(el("h3", "dce-titre", "Les étoiles"));
    const ligneEtage = el("div", "dce-ligne");
    const choixEtage = choixEval(etages, etat.etageChoix, nomEtage, v => { etat.etageChoix = v; redessiner(); }, "La ceinture montrée");
    choixEtage.id = "dcx-etage";
    ligneEtage.append(document.createTextNode("Ceinture :"), choixEtage, el("span", "sous", "· les étoiles cochées dans une autre ceinture restent cochées"));
    corps.append(ligneEtage);
    ((CALCUL_CORE.carte().lignes || []).filter(l => l.etage === etat.etageChoix)).forEach(l => {
      const cles = (l.cles || []).filter(cle => connues.has(cle));
      if (!cles.length) return;
      const ligne = el("div", "dcx-ligne");
      ligne.setAttribute("role", "group");
      ligne.setAttribute("aria-label", l.nom);
      ligne.append(el("b", "", l.nom));
      cles.forEach(cle => {
        const bouton = el("button", "", nomDe(cle));
        bouton.type = "button";
        bouton.dataset.cle = cle;
        bouton.setAttribute("aria-pressed", String(etat.choisies.has(cle)));
        bouton.addEventListener("click", () => {
          if (etat.choisies.has(cle)) etat.choisies.delete(cle);
          else if (etat.choisies.size < 60) etat.choisies.add(cle);
          redessiner();
        });
        ligne.append(bouton);
      });
      corps.append(ligne);
    });

    const prevu = listesChoixEval(etat, tous, etoiles);
    const n = prevu.cles.length;
    const choisies = el("p", "dcx-choisies");
    choisies.id = "dcx-choisies";
    if (!n) choisies.textContent = "Aucune étoile cochée pour l’instant.";
    else {
      choisies.append(el("b", "", `${pluriel(n, "étoile cochée", "étoiles cochées")} : `));
      prevu.cles.forEach((cle, i) => {
        if (i) choisies.append(document.createTextNode(" · "));
        choisies.append(document.createTextNode(`${nomDe(cle)} (${nomEtage(connues.get(cle).etage)})`));
      });
      choisies.append(document.createTextNode(" "));
      const vider = el("button", "secondaire", "Tout décocher");
      vider.type = "button";
      vider.id = "dcx-vider";
      vider.addEventListener("click", () => { etat.choisies.clear(); redessiner(); });
      choisies.append(vider);
    }
    corps.append(choisies);

    const ligneNombres = el("div", "dce-ligne");
    const choixCalculs = choixEval(CALCUL_EVAL.CALCULS, etat.calculsChoix, String, v => { etat.calculsChoix = v; redessiner(); }, "Nombre de calculs");
    choixCalculs.id = "dce-calculs";
    const parEtoile = n ? etat.calculsChoix / n : 0;
    const dit = !n ? "" : n > etat.calculsChoix ? `· ${n} étoiles pour ${etat.calculsChoix} calculs : ${etat.calculsChoix} étoiles tirées au hasard à chaque passage`
      : Number.isInteger(parEtoile) ? `· ${pluriel(n, "étoile cochée", "étoiles cochées")}, donc ${pluriel(parEtoile, "calcul")} par étoile`
        : `· ${pluriel(n, "étoile cochée", "étoiles cochées")}, donc ${Math.floor(parEtoile)} ou ${Math.ceil(parEtoile)} calculs par étoile`;
    ligneNombres.append(choixCalculs, document.createTextNode("calculs par passage"), el("span", "sous", dit));
    corps.append(ligneNombres);

    corps.append(titreQuestionEval(2, "Pour qui ?"));
    const pour = el("div", "dc-paliers-choix");
    pour.setAttribute("role", "group");
    pour.setAttribute("aria-label", "Pour qui");
    [["classe", "Toute la classe"], ["quelques", "Quelques élèves"]].forEach(([valeur, mot]) => {
      const bouton = el("button", "", mot);
      bouton.type = "button";
      bouton.dataset.pour = valeur;
      bouton.setAttribute("aria-pressed", String(etat.pour === valeur));
      bouton.addEventListener("click", () => { etat.pour = valeur; redessiner(); });
      pour.append(bouton);
    });
    corps.append(pour);
    if (etat.pour === "quelques") {
      const ul = el("ul", "dcx-eleves");
      tous.forEach(eleve => {
        const li = el("li", "");
        const label = document.createElement("label");
        const case_ = document.createElement("input");
        case_.type = "checkbox";
        case_.checked = etat.qui.has(eleve.id);
        case_.dataset.eleve = String(eleve.id);
        case_.addEventListener("change", () => { if (case_.checked) etat.qui.add(eleve.id); else etat.qui.delete(eleve.id); redessiner(); });
        label.append(case_, document.createTextNode(nomAffiche(eleve) || "sans prénom"));
        const sienne = prevu.listes[eleve.id];
        if (sienne && sienne.length < n) label.append(el("small", "", `(${pluriel(sienne.length, "étoile")})`));
        else if (!sienne && n && etat.qui.has(eleve.id)) label.append(el("small", "", "(n’a raté aucune de ces étoiles : ne reçoit rien)"));
        li.append(label);
        ul.append(li);
      });
      corps.append(ul);
      if (etat.rates) {
        const label = document.createElement("label");
        label.className = "dce-ligne";
        const case_ = document.createElement("input");
        case_.type = "checkbox";
        case_.id = "dcx-selon";
        case_.checked = etat.selonRates;
        case_.addEventListener("change", () => { etat.selonRates = case_.checked; redessiner(); });
        label.append(case_, document.createTextNode("Chacun reçoit seulement les étoiles qu’il a ratées à l’évaluation (parmi celles cochées)"));
        corps.append(label);
      }
      corps.append(el("p", "dce-dit", prevu.concernes
        ? `${pluriel(prevu.concernes, "élève coché", "élèves cochés")}. Les autres ne voient rien de plus dans Défi calcul.`
        : "Coche les élèves concernés."));
    }
    const ouvrir = blocOuvrirEvalCalcul(etat, [], prevu.commune !== null, [], prevu);
    if (ouvrir) corps.append(ouvrir);
  }

  // « Faire travailler ce groupe » (groupes de besoin des résultats) : le
  // formulaire « Je choisis les étoiles » déjà rempli — l'étoile ratée, les
  // élèves qui l'ont ratée, et pour chacun ce qu'il a raté dans l'évaluation.
  function faireTravaillerGroupeEval(res, groupe) {
    const etat = etatEvalApercu();
    const rates = new Map();
    res.etoiles.forEach(g => (g.ratesIds || []).forEach(id => { if (!rates.has(id)) rates.set(id, new Set()); rates.get(id).add(g.cle); }));
    etat.liste = "choix";
    etat.pour = "quelques";
    etat.rates = rates;
    etat.selonRates = true;
    etat.choisies = new Set([groupe.cle]);
    etat.qui = new Set(groupe.ratesIds || []);
    if (etoilesEval) { const x = etoilesEval.find(y => y.cle === groupe.cle); if (x) etat.etageChoix = x.etage; }
    dessinerEvalApercu();
    const cible = $("dcx-choisies");
    if (cible && cible.scrollIntoView) cible.scrollIntoView({block: "center"});
  }

  function dessinerSuiteEvalApercu(corps, etat, tous, etoiles, etages, nomEtage, redessiner, commune) {
    if (!commune) corps.append(el("h3", "dce-titre", "Dans quoi on tire"));
    const sortes = el("div", "dc-paliers-choix");
    sortes.setAttribute("role", "group");
    sortes.setAttribute("aria-label", "Dans quoi on tire");
    CALCUL_EVAL.SORTES.forEach(sorte => {
      const bouton = el("button", "", MOTS_SORTE_EVAL[sorte][0]);
      bouton.type = "button";
      bouton.dataset.sorte = sorte;
      bouton.setAttribute("aria-pressed", String(etat.sorte === sorte));
      bouton.addEventListener("click", () => { etat.sorte = sorte; redessiner(); });
      sortes.append(bouton);
    });
    if (!commune) corps.append(sortes, el("p", "dce-dit", MOTS_SORTE_EVAL[etat.sorte][1]));

    const sansNiveau = etat.sorte === "etoiles";
    const duNiveau = etoiles.filter(x => x.etage >= etat.de && x.etage <= etat.a).length;
    const ligneNiveau = el("div", `dce-ligne${sansNiveau ? " eteint" : ""}`);
    const choixDe = choixEval(etages, etat.de, nomEtage, v => { etat.de = v; etat.a = Math.max(etat.a, v); redessiner(); }, "Le niveau commence à");
    const choixA = choixEval(etages.filter(n => n >= etat.de), etat.a, nomEtage, v => { etat.a = v; redessiner(); }, "Le niveau va jusqu’à");
    choixDe.id = "dce-de";
    choixA.id = "dce-a";
    choixDe.disabled = sansNiveau;
    choixA.disabled = sansNiveau;
    ligneNiveau.append(document.createTextNode("Le niveau : de"), choixDe, document.createTextNode("à"), choixA, document.createTextNode("compris"),
      el("span", "sous", sansNiveau ? "· ne compte pas ici" : `· ${pluriel(duNiveau, "étoile")}`));
    const ligneNombres = el("div", "dce-ligne");
    const choixCalculs = choixEval(CALCUL_EVAL.CALCULS, etat.calculs, String, v => { etat.calculs = v; redessiner(); }, "Nombre de calculs");
    const choixTaille = choixEval(CALCUL_EVAL.TAILLES, etat.taille, String, v => { etat.taille = v; redessiner(); }, "Taille de la liste");
    choixCalculs.id = "dce-calculs";
    choixTaille.id = "dce-taille";
    ligneNombres.append(choixCalculs, document.createTextNode("calculs par passage · une liste de"), choixTaille, document.createTextNode(commune ? "étoiles" : "étoiles par élève"));
    if (commune) {
      const autre = el("button", "secondaire", "Tirer une autre liste");
      autre.type = "button";
      autre.id = "dce-autre-liste";
      autre.addEventListener("click", () => { etat.graine = graineEvalApercu(); redessiner(); });
      ligneNombres.append(autre);
    }
    corps.append(ligneNiveau, ligneNombres);
    if (etat.taille < etat.calculs) {
      corps.append(el("p", "dce-dit", `Avec une liste plus courte que le nombre de calculs, des étoiles tombent deux fois (jamais trois) : au plus ${2 * etat.taille} calculs.`));
    }

    // Chaque élève, lu par la règle.
    const lignes = tous.map(eleve => {
      const tenues = CALCUL_EVAL.gagneesDe(eleve.lu && eleve.lu.lisible ? eleve.lu : null);
      const reglage = commune ? {sorte: "niveau", de: etat.de, a: etat.a, taille: etat.taille, calculs: etat.calculs} : reglageEvalDe(etat, eleve);
      // (Lot 3 : la graine de l'aperçu est celle qui sera ouverte — la même
      // pour tous avec la liste commune, celle de l'élève sinon.)
      return {eleve, reglage, a: CALCUL_EVAL.apercuEleve(etoiles, tenues, reglage, commune ? etat.graine : CALCUL_EVAL.graineEleve(etat.graine, eleve.id))};
    });
    const listeCommune = commune ? CALCUL_EVAL.apercuEleve(etoiles, new Set(), {sorte: "niveau", de: etat.de, a: etat.a, taille: etat.taille, calculs: etat.calculs}, etat.graine).liste : [];

    // Les trois nombres du haut.
    const parts = el("div", "dce-parts");
    const part = (classe, n, titre, sous) => {
      const d = el("div", n ? classe : "zero");
      d.dataset.part = classe;
      d.dataset.n = String(n);
      d.append(el("b", "", `${pluriel(n, "élève")} ${titre}`), document.createTextNode(sous));
      parts.append(d);
    };
    if (sansNiveau) {
      const assez = lignes.filter(l => l.a.liste.length >= etat.calculs).length;
      const court = lignes.filter(l => l.a.calculs < etat.calculs).length;
      part("tout", assez, assez > 1 ? "ont assez d’étoiles" : "a assez d’étoiles", `${etat.calculs} étoiles ou plus : une étoile par calcul`);
      const milieu = lignes.length - assez - court;
      part("moitie", milieu, milieu > 1 ? "en ont un peu moins" : "en a un peu moins", `des étoiles tombent deux fois, pour faire ${etat.calculs} calculs`);
      part("moins", court, court > 1 ? "en ont trop peu" : "en a trop peu", `moins de ${etat.calculs} calculs possibles : évaluation plus courte`);
    } else {
      const compte = nom => lignes.filter(l => l.a.part === nom).length;
      const tout = compte("tout");
      const moitie = compte("moitie");
      const moins = compte("moins") + compte("vide");
      part("tout", tout, tout > 1 ? "ont gagné toute leur liste" : "a gagné toute sa liste", "tout ce qui peut tomber est déjà gagné");
      part("moitie", moitie, moitie > 1 ? "en ont gagné la moitié ou plus" : "en a gagné la moitié ou plus", "le reste est à apprendre pendant l’entraînement");
      part("moins", moins, moins > 1 ? "en ont gagné moins de la moitié" : "en a gagné moins de la moitié", "beaucoup à apprendre : le niveau est peut-être trop haut");
    }
    corps.append(parts);

    // Le tableau.
    const liste = el("ul", "dce-eleves");
    const tetes = el("li", "dce-rang dce-tetes");
    tetes.append(el("span", "", "Élève"), el("span", "", "Étoiles gagnées"), el("span", "", sansNiveau ? "" : "Dans son niveau"), el("span", "", commune ? "La liste, pour lui" : "Sa liste"), el("span", "", ""));
    liste.append(tetes);
    lignes.forEach(({eleve, reglage, a}) => {
      const li = el("li", "dce-eleve");
      li.dataset.eleve = String(eleve.id);
      li.dataset.part = a.part;
      const rang = el("div", "dce-rang");
      const nom = el("span", "nom");
      nom.append(lienFiche(eleve));
      const gagnees = el("span", "c-gagnees", String(a.gagnees));
      const auDela = a.sac.gagnees - a.niveau.gagnees;
      if (etat.sorte === "niveauPlus" && auDela > 0) gagnees.append(el("small", "", `dont ${auDela} au-delà du niveau`));
      const niveau = el("span", "c-niveau");
      if (!sansNiveau) niveau.append(document.createTextNode(`${a.niveau.gagnees} sur ${a.niveau.total}`));
      if (!sansNiveau && !commune) {
        const propre = choixEval([0, ...etages.filter(n => n >= etat.de)], etat.autrement.has(eleve.id) && reglage.a !== etat.a ? reglage.a : 0,
          v => (v ? `jusqu’à ${nomEtage(v)} compris${v === etat.a ? " (la classe)" : ""}` : `comme la classe (${nomEtage(etat.a)})`),
          v => { if (v && v !== etat.a) etat.autrement.set(eleve.id, v); else etat.autrement.delete(eleve.id); redessiner(); },
          `Son niveau : ${nomAffiche(eleve) || "sans prénom"}`);
        const petit = el("small", "");
        petit.append(propre);
        niveau.append(petit);
      }
      const cListe = el("span", "c-liste");
      const barre = el("div", "dce-barre");
      barre.setAttribute("role", "img");
      barre.setAttribute("aria-label", `${a.aLui} gagnées, ${a.pasGagnees} pas encore gagnées`);
      const base = Math.max(1, etat.taille);
      const vert = el("i", "");
      vert.style.width = `${100 * a.aLui / base}%`;
      const reste = el("i", "pas");
      reste.style.width = `${100 * a.pasGagnees / base}%`;
      barre.append(vert, reste);
      const court = a.calculs < etat.calculs;
      const mots = !a.liste.length ? "aucune étoile : rien ne peut tomber"
        : `${pluriel(a.aLui, "gagnée")}${a.pasGagnees ? ` · ${a.pasGagnees} pas encore` : ""}${a.liste.length < etat.taille ? ` · liste de ${a.liste.length}` : ""}${court ? ` · ${pluriel(a.calculs, "calcul")} seulement` : ""}`;
      cListe.append(barre, el("div", `dce-mots${court ? " alerte" : ""}`, mots));
      const ouvert = etat.ouverts.has(eleve.id);
      const voir = el("button", "secondaire", ouvert ? "Cacher" : "Voir la liste");
      voir.type = "button";
      voir.setAttribute("aria-expanded", String(ouvert));
      voir.addEventListener("click", () => { if (etat.ouverts.has(eleve.id)) etat.ouverts.delete(eleve.id); else etat.ouverts.add(eleve.id); redessiner(); });
      rang.append(nom, gagnees, niveau, cListe, voir);
      li.append(rang);
      if (ouvert) li.append(listeEvalEnClair(a));
      liste.append(li);
    });
    corps.append(liste);

    // « Autrement pour quelques élèves » : ceux dont le niveau n'est pas celui de la classe.
    const autres = sansNiveau || commune ? [] : lignes.filter(l => l.reglage.a !== etat.a);
    if (autres.length) {
      const p = el("p", "dce-autrement");
      p.append(el("b", "", "Autrement pour quelques élèves : "),
        document.createTextNode(autres.map(l => `${nomAffiche(l.eleve) || "sans prénom"}, jusqu’à ${nomEtage(l.reglage.a)}`).join(" · ")), document.createTextNode(" "));
      const remettre = el("button", "secondaire", "Tout remettre comme la classe");
      remettre.type = "button";
      remettre.id = "dce-remettre";
      remettre.addEventListener("click", () => { etat.autrement.clear(); redessiner(); });
      p.append(remettre);
      corps.append(p);
    }
    corps.append(el("p", "dce-pied", "Les étoiles gagnées sont celles que l’élève tient aujourd’hui. À l’ouverture, les listes sont figées : elles ne changent plus jusqu’à l’évaluation. Pendant l’entraînement, une étoile de sa liste est ouverte pour l’élève, même fermée sur sa carte : il peut l’apprendre et la gagner."));
    const ouvrir = blocOuvrirEvalCalcul(etat, lignes, commune, listeCommune);
    if (ouvrir) corps.append(ouvrir);
  }

  // ---------------------------------------------------------------------
  // L'évaluation personnalisée de Défi calcul — lot 3 « les écrans »
  // (18/12/2026) : ouvrir l'entraînement, lancer l'évaluation, fermer, lire
  // les scores. Le serveur (lib/evaluation_calcul.php, actions
  // « evalcalcul.* ») garde l'évaluation, les listes figées à l'ouverture et
  // les passages ; la page calcule les listes avec la règle de l'aperçu.
  // Aucune date à donner : le professeur ouvre et lance quand il veut.
  // En écriture seulement ; un collègue en lecture ne voit que l'aperçu.
  let evalCalcul = null;          // {classeId, evaluation, evaluations} : ce que le serveur a dit
  let evalCalculMinuteur = 0;
  let evalCalculEmpreinte = "";
  let evalCalculOccupe = false;
  let generationEvalCalcul = 0;   // change à chaque oubli : une réponse partie avant ne vaut plus
  // (Septième relecture Codex : un geste parti reste « en vol » jusqu'à sa
  // réponse, même si la page est partie et revenue entre-temps — le verrou,
  // lui, est rendu au départ. Tant qu'il vole, aucune lecture de l'état.)
  let gestesEvalEnVol = 0;
  const gesteEvalEnVol = () => Boolean(evalCalculOccupe) || gestesEvalEnVol > 0;
  let numeroEtatEval = 0;         // chaque demande qui rend l'état (lecture, geste) a son numéro…
  let etatEvalRecu = 0;           // … et la page ne pose jamais un état plus vieux que celui qu'elle a

  const evalCalculPermis = () => Boolean(classe) && droitClasse !== "lecture" && appliAffichee === "defi-calcul" && vue === "appli";
  const evalCalculDeLaClasse = () => (evalCalcul && classe && evalCalcul.classeId === classe.id ? evalCalcul : null);
  // L'évaluation en cours (entraînement ouvert ou évaluation lancée), ou null.
  function evalCalculEnCours() {
    const e = evalCalculDeLaClasse();
    return e && e.evaluation && e.evaluation.etat !== "fermee" ? e.evaluation : null;
  }

  function arreterVeilleEvalCalcul() {
    window.clearTimeout(evalCalculMinuteur);
    evalCalculMinuteur = 0;
  }
  function oublierEvalCalcul() {
    arreterVeilleEvalCalcul();
    evalCalcul = null;
    evalCalculEmpreinte = "";
    evalCalculOccupe = false;
    // (Plus un prénom ni un score à l'écran : autre classe, déconnexion.)
    $("dc-eval-cours").textContent = "";
    oublierLot4Eval();
    // (Relecture Codex du lot « un seul outil » : le formulaire rempli par
    // « Faire travailler ce groupe » vient des résultats — qui a raté quoi.
    // Il s'en va avec eux.)
    if (evalApercu && evalApercu.rates) { evalApercu.rates = null; evalApercu.selonRates = true; evalApercu.qui = new Set(); evalApercu.choisies = new Set(); evalApercu.pour = "classe";
      // (Deuxième relecture : et ce qui en est dessiné — les prénoms cochés, l'étoile ratée.)
      const corps = $("dc-eval-corps");
      if (corps) corps.textContent = "";
    }
    messager("message-dc-eval", "", "");
  }

  // (Troisième relecture Codex du lot 4.) TOUS les appels « evalcalcul.* »
  // passent ici : un refus du serveur (droit retiré, classe plus partagée,
  // session finie) pour la classe affichée oublie tout ce que la page garde
  // de l'évaluation — état, résultats, tableau. Le refus d'une demande
  // périmée (une autre classe depuis, un oubli depuis) ne touche à rien.
  // (Quatrième relecture.) Une réponse — réussie OU refusée — qui arrive
  // après un oubli, ou une fois la classe quittée (même si on y est revenu
  // depuis : chaque départ change la génération), est PÉRIMÉE : apiEval la
  // remplace par cette erreur, que chaque appelant laisse tomber sans rien
  // poser, rien dire, rien déconnecter.
  async function apiEval(action, corps) {
    const classeId = classe ? classe.id : null;
    const generation = generationEvalCalcul;
    const perimee = () => generation !== generationEvalCalcul || !classe || classe.id !== classeId;
    const erreurPerimee = () => Object.assign(new Error("Réponse périmée."), {perimee: true, statut: 0});
    let donnees;
    try { donnees = await api(action, corps); } catch (erreur) {
      if (perimee()) throw erreurPerimee();
      refusLot4Eval(erreur);
      throw erreur;
    }
    if (perimee()) throw erreurPerimee();
    return donnees;
  }

  // La carte ouverte : l'état est lu, puis relu tant qu'une évaluation est en cours.
  async function poserEvalCalcul() {
    arreterVeilleEvalCalcul();
    if (!$("dc-eval").open || $("dc-eval").hidden || !evalCalculPermis()) return;
    const generation = generationEvalCalcul;
    if (lectureEvalEnVol === generation) return;
    lectureEvalEnVol = generation;
    try { await lireEvalCalcul(); } catch (erreur) { if (!erreur.perimee) surErreur(erreur, "message-dc-eval"); }
    if (lectureEvalEnVol === generation) lectureEvalEnVol = null;
  }
  // (Sixième relecture Codex.) Revenu dans l'onglet après un départ qui a
  // tout fait oublier : la carte ouverte redemande l'état (et sa veille repart).
  let lectureEvalEnVol = null;
  function relireEvalSiOublie() {
    if (evalCalculDeLaClasse() || !classe || !evalCalculPermis() || !$("dc-eval").open || $("dc-eval").hidden) return;
    poserEvalCalcul();
  }
  async function lireEvalCalcul() {
    // (Sixième relecture Codex : pas de lecture PENDANT un geste — le serveur
    // pourrait la servir avant lui, et elle arriverait avec l'état d'avant.
    // Le geste rend l'état d'après ; raté, il fait relire.)
    if (gesteEvalEnVol()) return;
    const classeId = classe.id;
    // (Troisième relecture Codex du lot 4 : une lecture partie AVANT un refus
    // ou un oubli ne repose plus rien dans la page en arrivant après.)
    const generation = generationEvalCalcul;
    numeroEtatEval += 1;
    const numero = numeroEtatEval;
    const donnees = await apiEval("evalcalcul.etat", {classe_id: classeId});
    if (generation !== generationEvalCalcul || !classe || classe.id !== classeId || !evalCalculPermis()) return;
    // (Cinquième relecture Codex : un état demandé AVANT celui que la page a
    // déjà reçu — une lecture partie avant « Effacer », arrivée après — est
    // plus vieux que lui : il n'est pas posé.)
    if (numero < etatEvalRecu) return;
    etatEvalRecu = numero;
    recevoirEvalCalcul(donnees);
  }
  function recevoirEvalCalcul(donnees) {
    const avant = evalCalculEnCours();
    evalCalcul = {classeId: classe.id, evaluation: donnees.evaluation || null, evaluations: donnees.evaluations || []};
    const empreinte = JSON.stringify([evalCalcul.evaluation, evalCalcul.evaluations]);
    const change = empreinte !== evalCalculEmpreinte;
    evalCalculEmpreinte = empreinte;
    // (Rien n'est redessiné quand rien n'a changé : un bouton ne saute pas sous le doigt.)
    if (change) {
      // L'aperçu laisse sa place à l'évaluation en cours, et revient après.
      if (Boolean(avant) !== Boolean(evalCalculEnCours()) || !$("dc-eval-cours").childElementCount) dessinerEvalApercu();
      else dessinerEvalCalcul();
      // (Lot 4 : le tableau projeté suit ; des résultats d'une autre évaluation s'en vont.)
      suivreLot4Eval();
    }
    arreterVeilleEvalCalcul();
    if (evalCalculEnCours() && $("dc-eval").open) {
      evalCalculMinuteur = window.setTimeout(() => {
        if (document.visibilityState === "hidden" || gesteEvalEnVol()) { recevoirEvalCalculPlusTard(); return; }
        lireEvalCalcul().catch(erreur => { if (!erreur || !erreur.perimee) recevoirEvalCalculPlusTard(); });
      }, donnees.rythme || 4000);
    }
  }
  function recevoirEvalCalculPlusTard() {
    arreterVeilleEvalCalcul();
    if (!evalCalculEnCours() || !$("dc-eval").open) return;
    evalCalculMinuteur = window.setTimeout(() => {
      if (document.visibilityState === "hidden" || gesteEvalEnVol()) { recevoirEvalCalculPlusTard(); return; }
      lireEvalCalcul().catch(erreur => { if (!erreur || !erreur.perimee) recevoirEvalCalculPlusTard(); });
    }, 8000);
  }

  // Un geste (ouvrir, lancer, fermer…) : un seul à la fois ; la réponse est l'état.
  async function gesteEvalCalcul(action, corps, dit) {
    if (evalCalculOccupe || !classe) return false;
    // (Deuxième relecture Codex : le verrou est un jeton. Un changement de
    // classe le rend — oublierEvalCalcul — et la réponse tardive du geste
    // d'avant ne libère ni ne bloque celui de la nouvelle classe.)
    const jeton = {};
    evalCalculOccupe = jeton;
    const liberer = () => { if (evalCalculOccupe === jeton) evalCalculOccupe = false; };
    messager("message-dc-eval", "", "");
    // (Relecture Codex du lot 3 : la réponse d'un geste fait en 405 n'est
    // jamais rangée sous la classe affichée ensuite.)
    const classeId = classe.id;
    const ailleurs = () => !classe || classe.id !== classeId || !evalCalculPermis();
    gestesEvalEnVol += 1;
    let atterri = false;
    const atterrir = () => { if (!atterri) { atterri = true; gestesEvalEnVol -= 1; } };
    try {
      numeroEtatEval += 1;
      const numero = numeroEtatEval;
      let donnees;
      try { donnees = await apiEval(action, Object.assign({classe_id: classeId}, corps || {})); } finally { atterrir(); }
      liberer();
      if (ailleurs()) return false;
      // (L'état que rend un geste suit la même règle : le plus récemment demandé gagne.)
      if (numero >= etatEvalRecu) { etatEvalRecu = numero; recevoirEvalCalcul(donnees); }
      // (Septième relecture Codex : des résultats affichés datent d'avant le
      // geste — « Faire repasser » vient d'effacer des réponses. Ils s'en vont,
      // les demandes en route aussi, et se redemandent si l'évaluation est gardée.)
      // (Huitième relecture : une demande encore en route — « Voir les résultats »
      // cliqué juste avant — est périmée de la même façon, et se redemande.)
      if (evalResultats || resultatsEvalDemandes !== null) {
        const id = evalResultats ? evalResultats.id : resultatsEvalDemandes;
        oublierResultatsEval();
        if (evaluationGardeeEval(id)) voirResultatsEval(id);
      }
      if (dit) messager("message-dc-eval", dit, "ok");
      return true;
    } catch (erreur) {
      liberer();
      // (Périmé : la page est partie pendant le geste. Revenue, elle n'a rien
      // lu tant qu'il volait ; maintenant qu'il a atterri, elle lit l'état d'après.)
      if (erreur.perimee) { relireEvalSiOublie(); return false; }
      if (ailleurs()) return false;
      surErreur(erreur, "message-dc-eval");
      // (Refusé parce que l'état a changé ailleurs : la page se remet dessus.)
      // (Raté — l'état a changé ailleurs, refusé, le réseau : la page relit où
      // on en est ; refusée, elle a tout oublié — apiEval — et la carte revient si le droit est là.)
      lireEvalCalcul().catch(() => {});
      return false;
    }
  }

  const nomEvalEleve = e => (e.prenom ? e.prenom + (e.initiale ? ` ${e.initiale}.` : "") : "(sans prénom)");
  const scoreEval = p => `${p.justes} sur ${p.total}`;
  const MINUTES_EVAL = [0, 5, 10, 15, 20, 30, 45, 60];
  const motMinutesEval = m => (m ? `${m} minutes` : "sans limite de temps");
  function quandEval(epoch) {
    return epoch ? instantLisible(epoch) : "";
  }

  // L'évaluation en cours, ou la dernière fermée : son état, ses boutons, ses élèves.
  function dessinerEvalCalcul() {
    const zone = $("dc-eval-cours");
    zone.textContent = "";
    const etat = evalCalculDeLaClasse();
    if (!etat || !evalCalculPermis() || !$("dc-eval").open) return;
    const e = etat.evaluation;
    if (!e) return;
    const r = e.reglage || {};
    const cours = el("div", "dcv-cours");
    cours.dataset.etat = e.etat;
    const tete = el("div", "dcv-tete");
    const pastille = e.etat === "entrainement" ? ["p-vert", r.choix === true ? "● Donné à travailler" : "● Entraînement ouvert"] : e.etat === "officielle" ? ["p-vert", "● Évaluation lancée"] : ["p-gris", "■ Fermée"];
    tete.append(el("span", "pastille " + pastille[0], pastille[1]), el("b", "dcv-nom", e.nom || "Évaluation"),
      el("span", "sous", `${r.calculs} calculs · ${r.choix === true
        ? (e.commune ? `${pluriel(e.commune.length, "étoile choisie", "étoiles choisies")} pour toute la classe` : `des étoiles choisies pour ${pluriel(e.inscrits, "élève")}`)
        : r.liste === "commune" ? `la même liste de ${e.commune ? e.commune.length : r.taille} étoiles pour toute la classe` : "une liste par élève"} · ${motMinutesEval(r.minutes)} le jour de l’évaluation`));
    cours.append(tete);
    // (Lot « un seul outil » : les étoiles choisies pour la classe, chacune ouvre l'étoile.)
    if (r.choix === true && e.commune) {
      const dites = el("p", "dcv-quand");
      dites.id = "dcv-choisies";
      e.commune.forEach((cle, i) => { if (i) dites.append(document.createTextNode(" · ")); dites.append(lienEtoileEval(cle)); });
      cours.append(dites);
    }
    const quand = [];
    if (e.ouvert_le) quand.push(`ouverte ${quandEval(e.ouvert_le)}`);
    if (e.officielle_le) quand.push(`évaluation lancée ${quandEval(e.officielle_le)}`);
    if (e.fermee_le) quand.push(`fermée ${quandEval(e.fermee_le)}`);
    cours.append(el("p", "dcv-quand", quand.join(" · ")));

    const gestes = el("div", "dcv-gestes");
    const bouton = (texte, classeCss, action, id) => {
      const b = el("button", classeCss, texte);
      b.type = "button";
      if (id) b.id = id;
      b.addEventListener("click", action);
      gestes.append(b);
      return b;
    };
    if (e.etat === "entrainement") {
      cours.append(el("p", "dcv-dit", `${pluriel(e.entraines, "élève")} sur ${e.inscrits} ${e.entraines > 1 ? "se sont entraînés" : "s’est entraîné"}. Les élèves voient l’encadré « Évaluation » en haut de leur carte : ce qui peut tomber, et « Je m’entraîne » autant de fois qu’ils veulent.`));
      bouton("Lancer l’évaluation", "", lancerEvalCalcul, "dcv-lancer");
      bouton("Fermer sans évaluation", "secondaire", fermerEvalCalcul, "dcv-fermer");
    } else if (e.etat === "officielle") {
      cours.append(el("p", "dcv-dit", `${e.commences} sur ${e.inscrits} ${e.commences > 1 ? "ont commencé" : "a commencé"} · ${e.finis} ${e.finis > 1 ? "ont fini" : "a fini"}. Un élève ne voit que son évaluation pendant son passage ; avant et après, il garde sa carte.`));
      bouton("Fermer maintenant", "", fermerEvalCalcul, "dcv-fermer");
      bouton("Projeter", "secondaire", ouvrirTableauEval, "dcv-projeter");
      bouton("Voir les résultats", "secondaire", () => voirResultatsEval(e.id), "dcv-resultats-voir");
    } else {
      cours.append(el("p", "dcv-dit", "Les scores et les erreurs restent ici tant que tu n’effaces pas l’évaluation."));
      if (e.officielle_le) {
        bouton("Voir les résultats", "", () => voirResultatsEval(e.id), "dcv-resultats-voir");
        bouton("Projeter", "secondaire", ouvrirTableauEval, "dcv-projeter");
      }
      bouton("Télécharger les résultats", "secondaire", () => telechargerEvalCalcul(e.id), "dcv-fichier");
      bouton("Rouvrir", "secondaire", () => rouvrirEvalCalcul(e), "dcv-rouvrir");
      if (droitClasse === "proprietaire") bouton("Effacer", "secondaire danger", () => effacerEvalCalcul(e), "dcv-effacer");
    }
    cours.append(gestes);

    // Les élèves.
    const officielle = e.etat !== "entrainement" && Boolean(e.officielle_le);
    const liste = el("ul", "dcv-eleves");
    const tetes = el("li", "dcv-rang dcv-tetes");
    tetes.append(el("span", "", "Élève"), el("span", "", "Entraînements"), el("span", "", "Dernier · meilleur"), el("span", "", officielle ? "Évaluation" : "Sa liste"), el("span", "", ""));
    liste.append(tetes);
    // (Des étoiles choisies pour quelques élèves : seuls ceux-là sont montrés.)
    const groupeSeul = r.choix === true && !e.commune;
    (e.eleves || []).filter(eleve => !groupeSeul || eleve.liste).forEach(eleve => {
      const li = el("li", "dcv-rang dcv-eleve");
      li.dataset.eleve = String(eleve.id);
      const nom = nomEvalEleve(eleve);
      const sansListe = !eleve.liste;
      const dernier = eleve.dernier ? scoreEval(eleve.dernier) + (eleve.dernier.etat === "fini" ? "" : eleve.dernier.etat === "en-cours" ? " (en cours)" : " (arrêté)") : "";
      const meilleur = eleve.meilleur ? scoreEval(eleve.meilleur) : "";
      li.append(el("b", "nom", nom), el("span", "c-n", eleve.entrainements ? pluriel(eleve.entrainements, "entraînement") : "aucun entraînement"),
        el("span", "c-score", dernier ? `${dernier}${meilleur ? ` · ${meilleur}` : ""}` : ""));
      const o = eleve.officielle;
      const quatre = el("span", "c-off");
      if (officielle) {
        if (sansListe) quatre.textContent = "pas de liste";
        else if (!o) quatre.textContent = e.etat === "fermee" ? "pas faite" : "pas commencé";
        else if (o.etat === "en-cours") quatre.textContent = `calcul ${Math.min(o.total, o.repondues + 1)} sur ${o.total}`;
        else {
          quatre.append(el("b", "", scoreEval(o)));
          if (o.etat === "close") quatre.append(el("small", "", `arrêtée au calcul ${o.repondues}`));
        }
      } else {
        quatre.textContent = sansListe ? "pas de liste" : `${pluriel(eleve.liste, "étoile")}${eleve.propre && r.liste === "commune" ? " (à lui)" : ""}`;
      }
      li.append(quatre);
      const cinq = el("span", "c-geste");
      if (sansListe && e.etat !== "fermee") {
        // (Un élève arrivé après l'ouverture : la liste de la classe, ou la
        // sienne, tirée maintenant avec la règle de l'évaluation.)
        const donner = el("button", "secondaire", e.commune ? "Donner la liste" : "Lui faire une liste");
        donner.type = "button";
        donner.addEventListener("click", () => donnerListeEvalCalcul(e, eleve, nom));
        cinq.append(donner);
      } else if (e.etat === "officielle" && o) {
        const repasser = el("button", "secondaire", "↺ Faire repasser");
        repasser.type = "button";
        repasser.addEventListener("click", () => faireRepasserEvalCalcul(e, eleve, nom));
        cinq.append(repasser);
      }
      li.append(cinq);
      liste.append(li);
    });
    cours.append(liste);

    // Les étoiles les plus ratées de l'évaluation.
    const ratees = (e.etoiles || []).filter(x => x.ratees > 0).slice(0, 8);
    if (officielle && ratees.length) {
      const bloc = el("div", "dcv-ratees");
      bloc.append(el("b", "", "Les étoiles les plus ratées : "));
      ratees.forEach((x, i) => {
        const [module, niveau] = String(x.cle).split("-");
        if (i) bloc.append(document.createTextNode(" · "));
        // (Lot 4, demande de Gwenaël du 19/12 : le nom ouvre l'étoile, pour la revoir avec les élèves.)
        bloc.append(lienEtoileEval(x.cle), document.createTextNode(` (${x.ratees} sur ${x.posees})`));
      });
      cours.append(bloc);
    }
    zone.append(cours);

    // Les évaluations d'avant, encore gardées.
    const autres = (etat.evaluations || []).filter(x => x.id !== e.id);
    if (autres.length) {
      const bloc = el("details", "dcv-anciennes");
      bloc.append(el("summary", "", `${pluriel(autres.length, "évaluation")} plus ${autres.length > 1 ? "anciennes gardées" : "ancienne gardée"}`));
      const ul = el("ul", "");
      autres.forEach(x => {
        const li = el("li", "");
        li.append(el("b", "", x.nom || "Évaluation"), el("span", "sous", ` · ${x.fermee_le ? `fermée ${quandEval(x.fermee_le)}` : `ouverte ${quandEval(x.ouvert_le)}`} `));
        const fichier = el("button", "secondaire", "Fichier");
        fichier.type = "button";
        fichier.addEventListener("click", () => telechargerEvalCalcul(x.id));
        li.append(fichier);
        if (droitClasse === "proprietaire" && x.etat === "fermee") {
          const effacer = el("button", "secondaire danger", "Effacer");
          effacer.type = "button";
          effacer.addEventListener("click", () => effacerEvalCalcul(x));
          li.append(effacer);
        }
        ul.append(li);
      });
      bloc.append(ul);
      zone.append(bloc);
    }
  }

  // ------------------------------------------------------------------
  // Évaluation personnalisée, lot 4 (19/12/2026, planche T-v4 validée par
  // Gwenaël) : le tableau à projeter et les résultats du professeur.
  // Rien de neuf sur le serveur : le tableau se dessine avec ce que
  // « evalcalcul.etat » rend déjà ; les résultats, avec « evalcalcul.contenu »
  // (journalisée), demandée seulement quand le professeur clique.
  // Décision du 19/12 (« Un bouton, quand je veux ») : le tableau projeté ne
  // montre QUE les chiffres de la classe ; un prénom n'y vient que par le
  // bouton « Afficher le classement », et jamais ceux des derniers.

  const virguleEval = (n, chiffres = 1) => String(Math.round(n * 10 ** chiffres) / 10 ** chiffres).replace(".", ",");
  const etoileDeCleEval = cle => { const [module, niveau] = String(cle).split("-"); return {module, niveau: Number(niveau)}; };
  function lienEtoileEval(cle, texte) {
    const x = etoileDeCleEval(cle);
    const lien = lienEtoileCalcul(x);
    lien.textContent = texte || majusculeEval(nomCompetenceCalcul(x.module, x.niveau)) || String(cle);
    return lien;
  }

  // Les chiffres de la classe, sans un prénom : qui a commencé, fini, le
  // pourcentage de réponses justes, les scores rangés en six tranches.
  // (Relecture Codex du lot 4 : avec « Liste de chacun », un élève peut avoir
  // 6 calculs et un autre 30. Dès que les passages finis n'ont pas tous le
  // même nombre de calculs, tout se compare en POURCENTAGE de son passage.)
  function baremeEvalCalcul(finis, secours) {
    const totaux = [...new Set(finis.map(o => o.total))];
    const pourcentages = totaux.length > 1;
    return {pourcentages, total: pourcentages ? 100 : (totaux.length ? totaux[0] : secours),
      valeur: o => (pourcentages ? (o.total ? Math.round(100 * o.justes / o.total) : 0) : o.justes)};
  }
  function chiffresEvalCalcul(e) {
    const passes = (e.eleves || []).map(x => x.officielle).filter(Boolean);
    const finis = passes.filter(o => o.etat !== "en-cours");
    const repondues = passes.reduce((n, o) => n + o.repondues, 0);
    const justes = passes.reduce((n, o) => n + o.justes, 0);
    const bareme = baremeEvalCalcul(finis, passes.reduce((n, o) => Math.max(n, o.total), 0) || ((e.reglage && e.reglage.calculs) || 0));
    const total = bareme.total;
    const scores = finis.map(bareme.valeur).sort((a, b) => a - b);
    const milieu = scores.length >> 1;
    const pas = Math.max(1, Math.ceil(total / 6));
    const tranches = [];
    for (let de = 0; de < total && tranches.length < 6; de += pas) {
      const derniere = tranches.length === 5 || de + pas >= total;
      const a = derniere ? total : de + pas - 1;
      tranches.push({de, a, n: scores.filter(v => v >= de && v <= a).length});
    }
    return {
      inscrits: e.inscrits || 0, commences: passes.length, repondants: passes.filter(o => o.repondues > 0).length, finis: finis.length, repondues, justes, total, pourcentages: bareme.pourcentages,
      pourcent: repondues ? Math.round(100 * justes / repondues) : null,
      moyenne: scores.length ? scores.reduce((n, v) => n + v, 0) / scores.length : null,
      mediane: scores.length ? (scores.length % 2 ? scores[milieu] : (scores[milieu - 1] + scores[milieu]) / 2) : null,
      meilleur: scores.length ? scores[scores.length - 1] : null,
      plusBas: scores.length ? scores[0] : null,
      tranches
    };
  }

  // Le classement demandé : les `n` premiers parmi ceux qui ont fini, jamais
  // plus de la moitié d'entre eux (personne ne se lit « dernier ») ; des ex
  // æquo sont tous montrés ou tous cachés. Des nombres de calculs différents :
  // le rang se fait sur le pourcentage.
  function classementEvalCalcul(e, n) {
    const faits = (e.eleves || []).filter(x => x.officielle && x.officielle.etat !== "en-cours");
    const bareme = baremeEvalCalcul(faits.map(x => x.officielle), 0);
    const finis = faits.map(x => ({nom: nomEvalEleve(x), justes: x.officielle.justes, total: x.officielle.total, valeur: bareme.valeur(x.officielle)}))
      .sort((a, b) => b.valeur - a.valeur || a.nom.localeCompare(b.nom, "fr"));
    const limite = Math.min(n, Math.floor(finis.length / 2));
    let garde = finis.slice(0, limite);
    if (garde.length && finis[limite] && finis[limite].valeur === garde[garde.length - 1].valeur) garde = garde.filter(x => x.valeur !== finis[limite].valeur);
    let rang = 0;
    return garde.map((x, i) => { if (!i || x.valeur !== garde[i - 1].valeur) rang = i + 1; return Object.assign({rang, pourcentages: bareme.pourcentages}, x); });
  }

  // Ce que les réponses gardées disent du jour de l'évaluation : par élève
  // ses étoiles (justes, ratées, ses erreurs), par étoile qui l'a ratée et
  // la réponse fausse la plus donnée. `ordre` : les clés dans l'ordre de la carte.
  function resultatsEvalCalcul(contenu, ordre) {
    const place = new Map((ordre || []).map((x, i) => [x.cle, i]));
    const etageDe = new Map((ordre || []).map(x => [x.cle, x.etage]));
    const parEtoile = new Map();
    const eleves = (contenu.eleves || []).map(eleve => {
      const passage = (eleve.passages || []).find(p => p.sorte === "officielle") || null;
      const parCle = new Map();
      const erreurs = [];
      ((passage && passage.reponses) || []).forEach(x => {
        const c = parCle.get(x.cle) || {posees: 0, justes: 0};
        c.posees += 1;
        if (x.juste) c.justes += 1;
        else erreurs.push({cle: x.cle, texte: x.texte, reponse: x.reponse, attendu: x.attendu});
        parCle.set(x.cle, c);
      });
      const ligne = {nom: nomEvalEleve(eleve), passage, parCle, erreurs};
      parCle.forEach((c, cle) => {
        const g = parEtoile.get(cle) || {cle, eleves: 0, rates: [], ratesIds: [], fausses: new Map()};
        g.eleves += 1;
        if (c.justes < c.posees) { g.rates.push(ligne.nom); g.ratesIds.push(eleve.id); }
        parEtoile.set(cle, g);
      });
      erreurs.forEach(x => { const g = parEtoile.get(x.cle); if (x.reponse !== "") g.fausses.set(x.reponse, (g.fausses.get(x.reponse) || 0) + 1); });
      return ligne;
    });
    const parPlace = (a, b) => (place.has(a) ? place.get(a) : 1e9) - (place.has(b) ? place.get(b) : 1e9) || String(a).localeCompare(String(b));
    const colonnes = [...parEtoile.keys()].sort(parPlace).map(cle => ({cle, etage: etageDe.get(cle) || 0}));
    const etoiles = [...parEtoile.values()].map(g => {
      let frequente = null;
      g.fausses.forEach((fois, reponse) => { if (!frequente || fois > frequente.fois) frequente = {reponse, fois}; });
      return {cle: g.cle, eleves: g.eleves, rates: g.rates, ratesIds: g.ratesIds, reussite: g.eleves ? Math.round(100 * (g.eleves - g.rates.length) / g.eleves) : null,
        frequente: frequente && frequente.fois >= 2 ? frequente : null};
    }).sort((a, b) => b.rates.length - a.rates.length || parPlace(a.cle, b.cle));
    return {eleves, colonnes, etoiles, commune: Array.isArray(contenu.commune)};
  }

  // --- Les résultats du professeur (avec les prénoms : pas à projeter).
  let evalResultats = null;        // {classeId, id, contenu, ouvert} — demandé par un clic, oublié en changeant de classe
  // (Relecture Codex du lot 4 : le numéro de la demande en route. « Cacher »,
  // une autre classe, l'évaluation effacée : il change, et une réponse qui
  // arrive après n'est plus posée dans la page.)
  let demandeResultatsEval = 0;
  let resultatsEvalDemandes = null;   // l'évaluation dont les résultats sont demandés et pas encore arrivés
  function oublierResultatsEval() {
    demandeResultatsEval += 1;
    resultatsEvalDemandes = null;
    evalResultats = null;
    const zone = $("dc-eval-resultats");
    if (zone) zone.textContent = "";
  }
  async function voirResultatsEval(id) {
    if (!classe || !evalCalculPermis()) return;
    messager("message-dc-eval", "", "");
    const classeId = classe.id;
    demandeResultatsEval += 1;
    const numero = demandeResultatsEval;
    resultatsEvalDemandes = id;
    const ailleurs = () => numero !== demandeResultatsEval || !classe || classe.id !== classeId || !evalCalculPermis() || !evaluationGardeeEval(id);
    const arrivee = () => { if (numero === demandeResultatsEval) resultatsEvalDemandes = null; };
    try {
      let donnees;
      try { donnees = await apiEval("evalcalcul.contenu", {classe_id: classeId, evaluation_id: id}); } finally { arrivee(); }
      if (ailleurs()) return;
      evalResultats = {classeId, id, contenu: donnees.contenu, ouvert: null};
      dessinerResultatsEval();
      const zone = $("dc-eval-resultats");
      if (zone.scrollIntoView) zone.scrollIntoView({block: "nearest"});
    } catch (erreur) {
      // (Une demande périmée — une autre classe depuis — ne touche à rien.
      // Refusée ici : le droit retiré, la session finie — plus un résultat à l'écran.)
      if (erreur.perimee) return;
      // (Refusée pour cette classe : apiEval a déjà tout oublié — le professeur lit pourquoi.)
      const refusee = [401, 403, 404].includes(erreur.statut);
      if (!refusee && ailleurs()) return;
      surErreur(erreur, "message-dc-eval");
    }
  }
  // L'évaluation est-elle encore gardée pour cette classe (en cours, fermée, ou plus ancienne) ?
  function evaluationGardeeEval(id) {
    const etat = evalCalculDeLaClasse();
    return Boolean(etat) && (etat.evaluations || []).concat(etat.evaluation ? [etat.evaluation] : []).some(x => x.id === id);
  }
  // Tout ce que le lot 4 a posé dans la page s'en va : résultats et tableau.
  function oublierLot4Eval() {
    // (Quatrième relecture Codex : chaque départ — autre classe, autre vue,
    // refus, déconnexion — périme les demandes « evalcalcul.* » en route.)
    generationEvalCalcul += 1;
    oublierResultatsEval();
    fermerTableauEval();
    fermerProjectionEval();
  }
  // Le serveur refuse (droit retiré, classe plus partagée, session finie) :
  // tout ce que la page gardait de l'évaluation s'en va — l'état mémorisé
  // aussi, sinon « Projeter » le redessinerait sans rien redemander.
  function refusLot4Eval(erreur) {
    if (erreur && (erreur.statut === 401 || erreur.statut === 403 || erreur.statut === 404)) oublierEvalCalcul();
  }
  function dessinerResultatsEval() {
    const zone = $("dc-eval-resultats");
    zone.textContent = "";
    const r = evalResultats;
    if (!r || !classe || r.classeId !== classe.id || !evalCalculPermis() || !$("dc-eval").open) return;
    if (!etoilesEval && CALCUL_EVAL && CALCUL_CORE) etoilesEval = CALCUL_EVAL.etoilesDeLaCarte(CALCUL_CORE.carte());
    const res = resultatsEvalCalcul(r.contenu, etoilesEval || []);
    const boite = el("div", "dcv-resultats");
    const tete = el("div", "dcv-gestes");
    const actualiser = el("button", "secondaire", "Actualiser");
    actualiser.type = "button";
    actualiser.addEventListener("click", () => voirResultatsEval(r.id));
    const cacher = el("button", "secondaire", "Cacher les résultats");
    cacher.type = "button";
    cacher.addEventListener("click", oublierResultatsEval);
    tete.append(actualiser, cacher);

    const passes = res.eleves.filter(x => x.passage);
    boite.append(el("h3", "", `Résultats · ${r.contenu.nom || "Évaluation"}`));
    if (!passes.length) {
      boite.append(el("p", "dcv-res-chiffres", "Aucun élève n’a encore commencé l’évaluation."), tete);
      zone.append(boite);
      return;
    }
    const faits = passes.filter(x => x.passage.etat !== "en-cours").map(x => x.passage);
    const bareme = baremeEvalCalcul(faits, 0);
    const scores = faits.map(bareme.valeur).sort((a, b) => a - b);
    const unite = bareme.pourcentages ? " %" : "";
    const repondues = passes.reduce((n, x) => n + x.passage.repondues, 0);
    const justes = passes.reduce((n, x) => n + x.passage.justes, 0);
    const milieu = scores.length >> 1;
    const dits = [`${pluriel(passes.length, "élève")} sur ${res.eleves.length}`];
    if (scores.length) {
      dits.push(`moyenne ${virguleEval(scores.reduce((n, v) => n + v, 0) / scores.length)}${bareme.pourcentages ? " %" : ` sur ${bareme.total}`}`,
        `médiane ${virguleEval(scores.length % 2 ? scores[milieu] : (scores[milieu - 1] + scores[milieu]) / 2)}${unite}`,
        `de ${scores[0]}${unite} à ${scores[scores.length - 1]}${unite}`);
    }
    if (repondues) dits.push(`${Math.round(100 * justes / repondues)} % de réponses justes parmi les réponses données`);
    boite.append(el("p", "dcv-res-chiffres", dits.join(" · ")));
    if (bareme.pourcentages) boite.append(el("p", "dcv-res-note", "Les élèves n’ont pas tous le même nombre de calculs : la moyenne et la médiane sont en pourcentage du passage de chacun."));
    boite.append(el("p", "dcv-res-note", "Avec les prénoms : à ne pas projeter. Pour la classe, le bouton « Projeter » ne montre que les chiffres."));

    // La grille élèves × étoiles (la même liste pour toute la classe) ;
    // sinon, la liste des élèves — un prénom ouvre ses erreurs.
    // (Un passage arrêté : ce qui n'a pas été répondu compte comme raté — « 2 sur 30 », c'est 7 %.)
    const pourcentDe = x => { const sur = x.passage.etat === "en-cours" ? x.passage.repondues : x.passage.total; return sur ? `${Math.round(100 * x.passage.justes / sur)} %` : ""; };
    const etatDe = x => (x.passage.etat === "en-cours" ? " (en cours)" : x.passage.etat === "close" ? " (arrêtée)" : "");
    const prenom = (x, i) => {
      const b = el("button", "g-prenom", x.nom);
      b.type = "button";
      b.setAttribute("aria-expanded", r.ouvert === i ? "true" : "false");
      b.title = "Voir ses erreurs";
      b.addEventListener("click", () => { r.ouvert = r.ouvert === i ? null : i; dessinerResultatsEval(); });
      return b;
    };
    boite.append(el("h3", "", res.commune ? "Élève par élève, étoile par étoile" : "Élève par élève"));
    const cadre = el("div", "dcv-grille-boite");
    const table = el("table", "dcv-grille");
    const colonnes = res.commune ? res.colonnes : [];
    if (colonnes.length) {
      // (Les colonnes rangées par ceinture, comme sur la carte.)
      const etages = el("tr", "");
      etages.append(el("th", "g-nom", ""), el("th", "", ""));
      for (let i = 0; i < colonnes.length;) {
        let j = i;
        while (j < colonnes.length && colonnes[j].etage === colonnes[i].etage) j += 1;
        const th = el("th", "g-etage", CLASSES_ETAGES[colonnes[i].etage] || "");
        th.colSpan = j - i;
        etages.append(th);
        i = j;
      }
      table.append(etages);
    }
    const tetes = el("tr", "");
    tetes.append(el("th", "g-nom", "Élève"), el("th", "", "Score"));
    colonnes.forEach((c, i) => {
      const th = el("th", "", "");
      const lien = lienEtoileEval(c.cle, String(i + 1));
      lien.title = `${majusculeEval(nomCompetenceCalcul(etoileDeCleEval(c.cle).module, etoileDeCleEval(c.cle).niveau))} — ouvrir cette étoile (nouvel onglet)`;
      th.append(lien);
      tetes.append(th);
    });
    table.append(tetes);
    res.eleves.forEach((x, i) => {
      const tr = el("tr", "");
      const nom = el("td", "g-nom", "");
      if (x.passage) nom.append(prenom(x, i)); else nom.textContent = x.nom;
      tr.append(nom, el("td", "", x.passage ? `${scoreEval(x.passage)} · ${pourcentDe(x)}${etatDe(x)}` : "pas faite"));
      colonnes.forEach(c => {
        const v = x.parCle.get(c.cle);
        const td = !v ? el("td", "g-vide", "") : v.justes === v.posees ? el("td", "g-juste", "✓") : el("td", "g-faux", "✗");
        if (v) td.setAttribute("aria-label", v.justes === v.posees ? "juste" : "raté");
        tr.append(td);
      });
      table.append(tr);
    });
    if (colonnes.length) {
      const pied = el("tr", "g-pied");
      pied.append(el("th", "g-nom", "Réussite"), el("td", "", ""));
      const parCle = new Map(res.etoiles.map(g => [g.cle, g]));
      colonnes.forEach(c => pied.append(el("td", "", parCle.get(c.cle).reussite === null ? "" : `${parCle.get(c.cle).reussite} %`)));
      table.append(pied);
    }
    cadre.append(table);
    boite.append(cadre);
    if (colonnes.length) boite.append(el("p", "dcv-res-note", "Un numéro de colonne ouvre l’étoile ; passe la souris dessus pour lire son nom. Un prénom ouvre ses erreurs."));

    if (r.ouvert !== null && res.eleves[r.ouvert] && res.eleves[r.ouvert].passage) {
      const x = res.eleves[r.ouvert];
      const bloc = el("div", "dcv-erreurs");
      bloc.id = "dcv-erreurs";
      bloc.append(el("b", "", x.erreurs.length ? `${x.nom} : ${pluriel(x.erreurs.length, "erreur")}` : `${x.nom} : aucune erreur`));
      if (x.erreurs.length) {
        const ul = el("ul", "");
        x.erreurs.forEach(k => {
          const li = el("li", "");
          // (Les fractions s'écrivent à la française, jamais avec une barre penchée.)
          ecrireCalculProf(li, k.texte);
          li.append(document.createTextNode(" — sa réponse : "));
          if (k.reponse === "") li.append(document.createTextNode("pas de réponse")); else ecrireCalculProf(li, k.reponse);
          li.append(document.createTextNode(" · attendu : "));
          ecrireCalculProf(li, k.attendu);
          li.append(document.createTextNode(" · "), lienEtoileEval(k.cle));
          ul.append(li);
        });
        bloc.append(ul);
      }
      boite.append(bloc);
    }

    // Les groupes de besoin : les étoiles les plus ratées d'abord, et qui.
    const groupes = res.etoiles.filter(g => g.rates.length);
    boite.append(el("h3", "", "Groupes de besoin"));
    if (!groupes.length) boite.append(el("p", "dcv-res-chiffres", "Aucune étoile ratée."));
    else {
      const ul = el("ul", "dcv-groupes");
      groupes.forEach(g => {
        const li = el("li", "");
        li.dataset.cle = g.cle;
        li.append(lienEtoileEval(g.cle), document.createTextNode(` · ratée par ${pluriel(g.rates.length, "élève")} sur ${g.eleves}`));
        li.append(el("span", "g-qui", g.rates.join(", ")));
        if (g.frequente) {
          const dit = el("span", "g-frequente", "Erreur la plus fréquente : ");
          ecrireCalculProf(dit, g.frequente.reponse);
          dit.append(document.createTextNode(` (${g.frequente.fois} fois)`));
          li.append(dit);
        }
        const gestes = el("span", "g-gestes");
        const copier = el("button", "secondaire", "Copier les prénoms");
        copier.type = "button";
        copier.addEventListener("click", async () => {
          // (Relecture Codex : « Copié » seulement si la copie a eu lieu.)
          let fait = false;
          try { if (navigator.clipboard) { await navigator.clipboard.writeText(g.rates.join(", ")); fait = true; } } catch (_) { fait = false; }
          copier.textContent = fait ? "Copié" : "Copie impossible ici";
        });
        // (Lot « un seul outil » : le groupe reçoit l'étoile à travailler — une
        // seule évaluation à la fois par classe, donc une fois celle-ci fermée.)
        const travailler = el("button", "", "Faire travailler ce groupe");
        travailler.type = "button";
        travailler.dataset.geste = "travailler";
        travailler.disabled = Boolean(evalCalculEnCours());
        if (travailler.disabled) travailler.title = "Ferme d’abord l’évaluation en cours.";
        travailler.addEventListener("click", () => faireTravaillerGroupeEval(res, g));
        gestes.append(travailler, copier, lienEtoileEval(g.cle, "Ouvrir l’étoile ↗"));
        li.append(gestes);
        ul.append(li);
      });
      boite.append(ul);
    }
    boite.append(tete);
    zone.append(boite);
  }

  // --- Le tableau à projeter.
  let tableauEvalClassement = 0;   // 0 : aucun prénom ; 3 ou 8 : le classement demandé
  let tableauEvalId = null;        // l'évaluation projetée : une autre la remplace, le classement se cache
  function ouvrirTableauEval() {
    const d = $("dcv-tableau");
    tableauEvalClassement = 0;
    // (Fermé par Échap : plus un prénom ne reste dans la page.)
    if (!d.dataset.pret) { d.dataset.pret = "1"; d.addEventListener("close", () => { tableauEvalClassement = 0; d.textContent = ""; }); }
    dessinerTableauEval();
    if (!d.open && typeof d.showModal === "function" && d.childElementCount) d.showModal();
  }
  function fermerTableauEval() {
    const d = $("dcv-tableau");
    tableauEvalClassement = 0;
    if (!d) return;
    d.textContent = "";
    if (d.open) d.close();
  }
  function dessinerTableauEval() {
    const d = $("dcv-tableau");
    const etat = evalCalculDeLaClasse();
    const e = etat && etat.evaluation;
    d.textContent = "";
    if (!e || !e.officielle_le || !evalCalculPermis()) { tableauEvalClassement = 0; if (d.open) d.close(); return; }
    if (tableauEvalId !== e.id) { tableauEvalId = e.id; tableauEvalClassement = 0; }
    const c = chiffresEvalCalcul(e);
    const unite = c.pourcentages ? " %" : "";
    const fermee = e.etat === "fermee";
    const tete = el("div", "dcv-tab-tete");
    tete.append(el("h2", "", `${e.nom || "Évaluation"} · ${fermee ? "terminée" : "en cours"}`));
    const quitter = el("button", "secondaire", "Quitter le tableau");
    quitter.type = "button";
    quitter.id = "dcv-tab-quitter";
    quitter.addEventListener("click", fermerTableauEval);
    tete.append(quitter);
    d.append(tete);

    const chiffres = el("div", "dcv-tab-chiffres");
    const chiffre = (valeur, mots) => { const b = el("div", "dcv-tab-chiffre"); b.append(el("b", "", valeur), el("span", "", mots)); chiffres.append(b); };
    chiffre(`${c.finis} sur ${c.inscrits}`, c.finis > 1 ? "ont fini" : "a fini");
    // (Relecture Codex du lot « un seul outil » : avec un seul élève qui a
    // commencé, tout chiffre est SON résultat — rien n'est projeté.)
    // (Deuxième relecture : « commencé » ne suffit pas — un passage ouvert sans réponse ne cache personne.)
    const plusieurs = c.repondants >= 2;
    if (c.pourcent !== null && plusieurs) chiffre(`${c.pourcent} %`, "de réponses justes dans la classe");
    // (Relecture Codex : la moyenne d'un seul élève, c'est son score — pas affichée.)
    if (fermee && c.moyenne !== null && c.finis >= 2) chiffre(`${virguleEval(c.moyenne)}${unite}`, c.pourcentages ? "la moyenne de la classe" : `sur ${c.total} : la moyenne de la classe`);
    d.append(chiffres);

    if (c.finis >= 2) {
      d.append(el("p", "dcv-tab-titre", c.pourcentages ? "Les scores, en pourcentage" : `Les scores sur ${c.total}`));
      const barres = el("div", "dcv-tab-barres");
      const haut = Math.max(1, ...c.tranches.map(t => t.n));
      c.tranches.forEach(t => {
        const b = el("div", "dcv-tab-barre");
        const i = document.createElement("i");
        i.style.height = `${Math.round(100 * t.n / haut)}%`;
        b.append(el("b", "", String(t.n)), i, el("span", "", `${t.de} à ${t.a}${unite}`));
        barres.append(b);
      });
      d.append(barres);
    }

    const ratees = (e.etoiles || []).filter(x => x.ratees > 0).slice(0, 5);
    if (fermee && ratees.length && plusieurs) {
      d.append(el("p", "dcv-tab-titre", "Les étoiles les plus ratées (touche un nom pour l’ouvrir)"));
      const ul = el("ul", "dcv-tab-ratees");
      ratees.forEach(x => { const li = el("li", ""); li.append(lienEtoileEval(x.cle), document.createTextNode(` · ratée ${x.ratees} fois sur ${x.posees}`)); ul.append(li); });
      d.append(ul);
    }

    // Le classement : seulement à la demande, et il se cache.
    const gestes = el("div", "dcv-tab-gestes");
    const geste = (texte, n, id) => {
      const b = el("button", "secondaire", texte);
      b.type = "button";
      b.id = id;
      b.addEventListener("click", () => { tableauEvalClassement = n; dessinerTableauEval(); });
      gestes.append(b);
    };
    if (tableauEvalClassement) {
      const rangs = classementEvalCalcul(e, tableauEvalClassement);
      d.append(el("p", "dcv-tab-titre", rangs.length ? `Les ${rangs.length > 1 ? `${rangs.length} premiers` : "premiers"}` : "Pas encore assez d’élèves ont fini pour afficher un classement."));
      if (rangs.length) {
        const ol = el("ol", "dcv-tab-classement");
        rangs.forEach(x => { const li = el("li", ""); li.append(el("span", "r", `${x.rang}${x.rang === 1 ? "er" : "e"}`), el("span", "n", x.nom), el("span", "", x.pourcentages ? `${x.valeur} %` : `${x.justes} sur ${x.total}`)); ol.append(li); });
        d.append(ol);
      }
      geste("Cacher le classement", 0, "dcv-tab-cacher");
    } else if (c.finis >= 2) {
      geste("Afficher le classement · 3 premiers", 3, "dcv-tab-3");
      geste("Afficher le classement · 8 premiers", 8, "dcv-tab-8");
    }
    if (gestes.childElementCount) d.append(gestes);
  }
  // Après chaque état du serveur qui change : le tableau ouvert se redessine ;
  // des résultats d'une évaluation qui n'est plus gardée s'en vont.
  function suivreLot4Eval() {
    const d = $("dcv-tableau");
    if (d && d.open) dessinerTableauEval();
    const etat = evalCalculDeLaClasse();
    if (!evalCalculPermis() || !etat) { oublierLot4Eval(); return; }
    if (evalResultats && !evaluationGardeeEval(evalResultats.id)) oublierResultatsEval();
  }

  async function donnerListeEvalCalcul(e, eleve, nom) {
    let liste = null;
    let detail = "Il reçoit la liste de la classe : il voit l’encadré « Évaluation » comme les autres.";
    if (!e.commune) {
      if (!CALCUL_EVAL || !CALCUL_CORE) return;
      if (!etoilesEval) etoilesEval = CALCUL_EVAL.etoilesDeLaCarte(CALCUL_CORE.carte());
      const r = e.reglage || {};
      const connu = elevesDeLOnglet().find(x => x.id === eleve.id);
      const tenues = CALCUL_EVAL.gagneesDe(connu && connu.lu && connu.lu.lisible ? connu.lu : null);
      const a = CALCUL_EVAL.apercuEleve(etoilesEval, tenues, {sorte: r.sorte, de: r.de, a: r.a, taille: r.taille, calculs: r.calculs},
        CALCUL_EVAL.graineEleve(graineEvalApercu(), eleve.id));
      liste = a.liste.map(x => x.cle);
      if (!liste.length) {
        messager("message-dc-eval", `Aucune étoile à mettre dans la liste : avec les choix de cette évaluation, rien ne peut tomber pour ${nom}.`, "erreur");
        return;
      }
      detail = `Sa liste est tirée maintenant, avec les choix de cette évaluation : ${pluriel(liste.length, "étoile")}, dont ${a.aLui} qu’il a déjà.`;
    }
    if (!await demander(`Donner une liste pour ${nom} ?`, null, {oui: "Donner la liste", detail})) return;
    await gesteEvalCalcul("evalcalcul.liste", {evaluation_id: e.id, etat_vu: e.etat, eleve_id: eleve.id, liste}, `${nom} a maintenant sa liste.`);
  }
  async function lancerEvalCalcul() {
    const e = evalCalculEnCours();
    if (!e) return;
    const minutes = e.reglage && e.reglage.minutes;
    if (!await demander(`Lancer l’évaluation pour la ${classe.libelle} maintenant ?`, null, {oui: "Lancer l’évaluation",
      detail: `L’entraînement se ferme. Chaque élève a un seul passage${minutes ? ` de ${minutes} minutes` : ", sans limite de temps"}, sans aide. Un élève ne voit que son évaluation pendant son passage ; avant et après, il garde sa carte. Pense à fermer l’évaluation à la fin.`})) return;
    await gesteEvalCalcul("evalcalcul.lancer", {evaluation_id: e.id, etat_vu: e.etat}, "Évaluation lancée : les élèves voient « Je commence » sur leur carte (20 secondes au plus, ou en rechargeant la page).");
  }
  async function fermerEvalCalcul() {
    const e = evalCalculEnCours();
    if (!e) return;
    const officielle = e.etat === "officielle";
    if (!await demander(officielle ? "Fermer l’évaluation maintenant ?" : "Fermer l’entraînement, sans évaluation ?", null, {oui: "Fermer", danger: true,
      detail: officielle ? "Les élèves qui n’ont pas fini s’arrêtent là. Les scores et les erreurs restent ici. Défi calcul redevient comme d’habitude pour la classe."
        : "Les élèves ne voient plus l’encadré « Évaluation ». Leurs scores d’entraînement restent ici. Les étoiles gagnées pendant l’entraînement restent gagnées."})) return;
    await gesteEvalCalcul("evalcalcul.fermer", {evaluation_id: e.id, etat_vu: e.etat}, officielle ? "Évaluation fermée : plus aucune réponse n’entre." : "Entraînement fermé.");
  }
  async function rouvrirEvalCalcul(e) {
    const lancee = Boolean(e.officielle_le);
    if (!await demander(lancee ? "Rouvrir l’évaluation ?" : "Rouvrir l’entraînement ?", null, {oui: "Rouvrir",
      detail: lancee ? "Pour un absent, ou une fermeture par erreur : ceux qui n’ont pas fait l’évaluation peuvent la faire. Les élèves ont leur corrigé environ deux minutes après la fermeture : passé ce délai, un élève qui avait commencé sans finir ne reprend pas, fais-le repasser."
        : "Les élèves retrouvent l’encadré « Évaluation », avec la même liste."})) return;
    await gesteEvalCalcul("evalcalcul.rouvrir", {evaluation_id: e.id, etat_vu: e.etat}, "Rouverte.");
  }
  async function effacerEvalCalcul(e) {
    if (!await demander(`Effacer « ${e.nom || "Évaluation"} » ?`, null, {oui: "Effacer", danger: true,
      detail: "Les scores, les erreurs et les listes de cette évaluation sont effacés du serveur. Le fichier téléchargé est le seul endroit où ils restent."})) return;
    await gesteEvalCalcul("evalcalcul.effacer", {evaluation_id: e.id, etat_vu: e.etat}, "Évaluation effacée : il n’en reste rien sur le serveur.");
  }
  async function faireRepasserEvalCalcul(e, eleve, nom) {
    if (!await demander(`Faire repasser ${nom} ?`, null, {oui: "Faire repasser", danger: true,
      detail: "Son passage de l’évaluation est effacé : il recommence, avec d’autres nombres. Ses entraînements restent."})) return;
    await gesteEvalCalcul("evalcalcul.repasser", Object.assign({evaluation_id: e.id, etat_vu: e.etat, eleve_id: eleve.id}, eleve.officielle ? {passage_id: eleve.officielle.id} : {}), `${nom} peut repasser l’évaluation.`);
  }

  // Le fichier : une ligne par calcul gardé (prénom, passage, étoile, calcul
  // posé, réponse, attendu, juste, temps), précédées des scores.
  function champCsvEval(valeur) {
    let texte = String(valeur === null || valeur === undefined ? "" : valeur);
    // (Jamais une formule dans un tableur : un texte qui commence par = + - @ est neutralisé.)
    if (/^[=+\-@\t\r]/.test(texte)) texte = "'" + texte;
    // (Ni une date, dans AUCUNE case : « 1/6 », « 2-3 » ou « 12.5 » seuls, un tableur en fait le 1er juin.
    // La barre et le tiret deviennent « ∕ » et « − », qui se lisent pareil ; le point, une virgule.)
    if (/^\s*\d{1,4}\s*[\/\-.]\s*\d{1,4}(\s*[\/\-.]\s*\d{1,4})?\s*$/.test(texte)) texte = texte.replace(/\//g, "\u2215").replace(/-/g, "\u2212").replace(/\./g, ",");
    return /[";\n\r]/.test(texte) ? `"${texte.replace(/"/g, '""')}"` : texte;
  }
  function fabriquerFichierEvalCalcul(contenu) {
    const lignes = [["Élève", "Passage", "Score", "Sur", "État", "N°", "Étoile", "Nom de l’étoile", "Calcul", "Réponse", "Attendu", "Juste", "Secondes"]];
    (contenu.eleves || []).forEach(eleve => {
      const nom = nomEvalEleve(eleve);
      let rang = 0;
      (eleve.passages || []).forEach(p => {
        if (p.sorte !== "officielle") rang += 1;
        const passage = p.sorte === "officielle" ? "Évaluation" : `Entraînement ${rang}`;
        const etat = p.etat === "fini" ? "fini" : p.etat === "en-cours" ? "en cours" : "arrêté";
        lignes.push([nom, passage, p.justes, p.total, etat, "", "", "", "", "", "", "", ""]);
        (p.reponses || []).forEach(x => {
          const [module, niveau] = String(x.cle).split("-");
          lignes.push([nom, passage, "", "", "", x.numero, x.cle, majusculeEval(nomCompetenceCalcul(module, Number(niveau)) || ""), x.texte, x.reponse, x.attendu, x.juste ? "oui" : "non",
            String(Math.round((Number(x.dixiemes) || 0)) / 10).replace(".", ",")]);
        });
      });
      if (!(eleve.passages || []).length) lignes.push([nom, "aucun passage", "", "", "", "", "", "", "", "", "", "", ""]);
    });
    return "\ufeff" + lignes.map(ligne => ligne.map(champCsvEval).join(";")).join("\r\n") + "\r\n";
  }
  async function telechargerEvalCalcul(id) {
    messager("message-dc-eval", "", "");
    // (Deuxième relecture Codex : un fichier nominatif demandé juste avant
    // une déconnexion ou un changement de classe n'est pas téléchargé.)
    const classeId = classe.id;
    const ailleurs = () => !classe || classe.id !== classeId || !evalCalculPermis();
    try {
      const donnees = await apiEval("evalcalcul.contenu", {classe_id: classeId, evaluation_id: id});
      if (ailleurs()) return;
      const propre = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
      const nom = `evaluation-calcul-${propre(donnees.classe && donnees.classe.libelle) || "classe"}${/^\d{4}-\d{2}-\d{2}$/.test(donnees.jour || "") ? "-" + donnees.jour : ""}${propre(donnees.contenu.nom) ? "-" + propre(donnees.contenu.nom).slice(0, 40) : ""}.csv`;
      telechargerTexte(nom, fabriquerFichierEvalCalcul(donnees.contenu));
      messager("message-dc-eval", "Fichier téléchargé : les scores, et le détail calcul par calcul tant qu’il est gardé (l’évaluation, et les dix derniers entraînements de chacun).", "ok");
    } catch (erreur) { if (!erreur.perimee && !ailleurs()) surErreur(erreur, "message-dc-eval"); }
  }

  // « Ouvrir l'évaluation », au bas de l'aperçu : la liste qu'on voit dans
  // le tableau est celle qui est ouverte (même graine). Rend le bloc, ou null.
  // (`choix` : lot « un seul outil » — les étoiles cochées par le professeur,
  // {commune, listes, concernes} de listesChoixEval.)
  const NOM_CHOIX_EVAL = "Ton professeur te demande";
  // --- Lot « outil de classe », mode « au tableau, réponse sur le cahier »
  // (planche C-v1, choix de Gwenaël du 19/12/2026). Les étoiles cochées dans
  // « Je choisis les étoiles » deviennent une série de calculs projetée en
  // plein écran : un calcul à la fois, un minuteur si on veut, la réponse
  // après chaque calcul ou toutes à la fin. RIEN ne part au serveur et rien
  // n'est gardé : aucun élève, aucun prénom, aucun score. Les calculs sont
  // tirés par le moteur, comme pour un entraînement (`passageDe`, `genererUn`).
  const SECONDES_PROJECTION = [0, 10, 15, 20, 30, 45];
  const motSecondesProjection = s => (s ? `${s} secondes` : "sans minuteur");
  let projectionEval = null;   // {cles, secondes, quand, calculs, index, montree, fin, reste, pause, echeance}
  let projectionHorloge = null;

  function ligneProjectionEval(etat) {
    const ligne = el("div", "dce-ligne");
    const secondes = choixEval(SECONDES_PROJECTION, etat.secondes, motSecondesProjection, v => { etat.secondes = v; }, "Au tableau : le temps par calcul");
    secondes.id = "dcp-secondes";
    const quand = document.createElement("select");
    quand.id = "dcp-quand";
    quand.setAttribute("aria-label", "Au tableau : quand la réponse s’affiche");
    [["chaque", "après chaque calcul"], ["fin", "toutes à la fin"]].forEach(([valeur, mot]) => {
      const option = document.createElement("option");
      option.value = valeur;
      option.textContent = mot;
      option.selected = etat.quand === valeur;
      quand.append(option);
    });
    quand.addEventListener("change", () => { etat.quand = quand.value === "fin" ? "fin" : "chaque"; });
    ligne.append(document.createTextNode("Au tableau :"), secondes, document.createTextNode("par calcul · la réponse s’affiche"), quand);
    return ligne;
  }

  // La bonne réponse comme elle s'écrit (la même règle que la page de l'élève
  // pour le corrigé d'une évaluation : « 1/24 », « < », « 7 × 4 + 3 »).
  function reponseProjetee(calcul) {
    const C = CALCUL_CORE;
    if (typeof calcul.ecrite === "string" && calcul.ecrite && !calcul.cases && !Array.isArray(calcul.choix)) return calcul.ecrite.replace(/-/g, "−");
    const ecrit = C.ecrireReponse ? C.ecrireReponse(calcul, calcul.reponse) : C.formaterNombre(calcul.reponse);
    if (Array.isArray(calcul.choix)) {
      if (C.caseDeComparaison && C.caseDeComparaison(calcul.texte, 0)) return (C.SENS_DE_CASE && C.SENS_DE_CASE[Number(ecrit)]) || String(ecrit);
      if (C.caseTrigo && C.caseTrigo(calcul.texte, 0)) return (C.trigoLu && C.trigoLu(ecrit)) || String(ecrit);
    }
    if (calcul.cases && C.reponseLisible) return C.reponseLisible(calcul, ecrit) || String(ecrit);
    return String(ecrit);
  }
  // Les calculs d'une série : une étoile cochée par calcul, autant de tours
  // qu'il faut ; chaque calcul garde son étoile (pour ouvrir son aide).
  function calculsProjection(cles, combien, graine) {
    const voulues = new Set(cles);
    const liste = (etoilesEval || []).filter(x => voulues.has(x.cle));
    return CALCUL_EVAL.passageDe(liste, graine, combien, true).map(pose => {
      const calcul = CALCUL_CORE.genererUn(pose.cle, CALCUL_EVAL.hacher(`nombres|${graine}|${pose.graine}`));
      if (!calcul || typeof calcul.texte !== "string") return null;
      let reponse = "";
      try { reponse = reponseProjetee(calcul); } catch (_) { reponse = ""; }
      // (Une seule case : la réponse s'écrira DANS la case — un nombre, un signe < = >, un cosinus choisi.)
      const dansLaCase = !calcul.cases && (calcul.texte.match(/□/g) || []).length === 1 && !/□\/|\/□/.test(calcul.texte);
      // (Relecture Codex : une case qui attend un nombre AVEC son signe — « (2𝑥 □)² » — reçoit « + 5 », pas « 5 ».)
      const signee = dansLaCase && CALCUL_CORE.caseSignee && CALCUL_CORE.lectureDeCase && CALCUL_CORE.caseSignee(calcul.texte, 0);
      const dansCase = signee ? CALCUL_CORE.lectureDeCase(calcul.texte, 0, reponse) : reponse;
      // (Une réponse à choisir parmi trois nombres : « 0,24 × 5,5 est proche de □ » — les trois sont montrés.)
      const aChoisir = Array.isArray(calcul.choix) && !(CALCUL_CORE.caseDeComparaison && CALCUL_CORE.caseDeComparaison(calcul.texte, 0)) && !(CALCUL_CORE.caseTrigo && CALCUL_CORE.caseTrigo(calcul.texte, 0));
      const propositions = aChoisir ? calcul.choix.map(v => CALCUL_CORE.formaterNombre(v)) : null;
      return {cle: pose.cle, texte: calcul.texte, reponse, dansLaCase, dansCase, propositions};
    }).filter(Boolean);
  }
  // Le calcul en grand, écrit comme sur le cahier (relecture Codex du lot) :
  // les cases dessinées ; les fractions avec leur barre — « 1/1 000 », « √3/2 »,
  // « 5π/4 », « 40/(𝑥 − 3) », « □/□ » —, jamais de barre oblique ; « 10^□ » et
  // « 10^4 » en exposant. `remplir` : ce qui s'écrit dans la case (la réponse,
  // en vert), ou null pour la laisser vide.
  const NOMBRE_PROJETE = "\\d{1,3}(?:[\\u00a0\\u202f]\\d{3})+|\\d+(?:,\\d+)?";
  const EXPOSANTS_PROJETES = "⁰¹²³⁴⁵⁶⁷⁸⁹⁻";
  const TERME_PROJETE = `\\((?:[^()]|\\([^()]*\\))*\\)[${EXPOSANTS_PROJETES}]*|(?:${NOMBRE_PROJETE}|[□?𝑥𝑦π√${EXPOSANTS_PROJETES}])+`;
  const FRACTION_PROJETEE = `(${TERME_PROJETE})\\/(${TERME_PROJETE})`;
  const sansParenthesesProjete = t => (/^\((?:[^()]|\([^()]*\))*\)$/u.test(t) ? t.slice(1, -1) : t);
  function ecrireMathsProjete(parent, texte, remplir = null) {
    const caseVide = () => { const c = el("span", "dcp-case"); c.setAttribute("role", "img"); c.setAttribute("aria-label", "une case"); return c; };
    const uneCase = () => (remplir === null ? caseVide() : ecrireMathsProjete(el("span", "dcp-rep"), remplir));
    // Un morceau sans fraction : les cases, et les exposants « ^□ », « ^−6 », « ^(−2𝑥) ».
    const feuille = (dans, morceau) => {
      const motif = /\^\(([^()]*)\)|\^(□)|\^(−?\d+)|□/gu;
      let debut = 0;
      let m;
      while ((m = motif.exec(morceau))) {
        if (m.index > debut) dans.append(document.createTextNode(morceau.slice(debut, m.index)));
        if (m[0] === "□") dans.append(uneCase());
        else {
          const haut = document.createElement("sup");
          if (m[2]) haut.append(uneCase()); else if (m[1] !== undefined) feuille(haut, m[1]); else haut.textContent = m[3];
          dans.append(haut);
        }
        debut = m.index + m[0].length;
      }
      if (debut < morceau.length) dans.append(document.createTextNode(morceau.slice(debut)));
      return dans;
    };
    const propre = String(texte || "");
    // (Un motif par appel : la réponse écrite dans une case repasse par ici, au milieu de la lecture du calcul.)
    const fractions = new RegExp(FRACTION_PROJETEE, "gu");
    let debut = 0;
    let m;
    while ((m = fractions.exec(propre))) {
      if (m.index > debut) feuille(parent, propre.slice(debut, m.index));
      const frac = el("span", "dc-frac");
      const [haut, bas] = [sansParenthesesProjete(m[1]), sansParenthesesProjete(m[2])];
      frac.setAttribute("role", "group");
      frac.setAttribute("aria-label", `${haut.replace(/□/g, "case")} sur ${bas.replace(/□/g, "case")}`);
      frac.append(feuille(el("span", ""), haut), feuille(el("span", ""), bas));
      parent.append(frac);
      debut = m.index + m[0].length;
    }
    if (debut < propre.length) feuille(parent, propre.slice(debut));
    return parent;
  }
  function ecrireCalculProjete(parent, k, avecReponse) {
    parent.append(ecrireMathsProjete(el("div", ""), k.texte, avecReponse && k.dansLaCase ? k.dansCase : null));
    // (Une réponse à choisir : les propositions de la page de l'élève, sinon la consigne ne se comprend pas.)
    if (k.propositions && !avecReponse) parent.append(ecrireMathsProjete(el("div", "dcp-choix"), `Au choix : ${k.propositions.join(" ; ")}`));
    if (avecReponse && !k.dansLaCase && k.reponse) parent.append(ecrireMathsProjete(el("div", "dcp-rep-ligne"), k.reponse));
    return parent;
  }

  function arreterHorlogeProjection() {
    if (projectionHorloge !== null) { clearInterval(projectionHorloge); projectionHorloge = null; }
  }
  function fermerProjectionEval() {
    arreterHorlogeProjection();
    projectionEval = null;
    const d = $("dcp-tableau");
    if (!d) return;
    d.textContent = "";
    if (d.open) d.close();
  }
  function ouvrirProjectionEval(cles, etat) {
    const d = $("dcp-tableau");
    if (!d || !CALCUL_CORE || !CALCUL_EVAL || !cles.length) return;
    const calculs = calculsProjection(cles, etat.calculsChoix, graineEvalApercu());
    if (!calculs.length) { messager("message-dc-eval", "Ces étoiles n’ont pas de calcul à projeter.", "erreur"); return; }
    if (!d.dataset.pret) {
      d.dataset.pret = "1";
      // (Fermé par Échap : le minuteur s'arrête, plus rien ne reste.)
      d.addEventListener("close", () => { arreterHorlogeProjection(); projectionEval = null; d.textContent = ""; });
      d.addEventListener("keydown", toucheProjectionEval);
      d.tabIndex = -1;
    }
    projectionEval = {cles: cles.slice(), combien: etat.calculsChoix, secondes: SECONDES_PROJECTION.includes(etat.secondes) ? etat.secondes : 0,
      quand: etat.quand === "fin" ? "fin" : "chaque", calculs, index: 0, montree: false, fin: false, reste: 0, pause: false, echeance: 0};
    allerAuCalculProjete(0);
    if (!d.open && typeof d.showModal === "function") d.showModal();
    d.focus();
  }
  function allerAuCalculProjete(index) {
    const p = projectionEval;
    if (!p) return;
    arreterHorlogeProjection();
    if (index >= p.calculs.length) { p.fin = true; p.index = p.calculs.length - 1; dessinerProjectionEval(); return; }
    p.fin = false;
    p.index = Math.max(0, index);
    p.montree = false;
    p.pause = false;
    p.reste = p.secondes * 1000;
    p.echeance = Date.now() + p.reste;
    dessinerProjectionEval();
    if (p.secondes) projectionHorloge = setInterval(battreProjectionEval, 200);
  }
  // Le temps du calcul est fini : la réponse s'écrit, ou (réponses à la fin)
  // le calcul suivant arrive.
  function tempsFiniProjection() {
    const p = projectionEval;
    if (!p) return;
    arreterHorlogeProjection();
    p.reste = 0;
    if (p.quand === "fin") { allerAuCalculProjete(p.index + 1); return; }
    p.montree = true;
    dessinerProjectionEval();
  }
  function battreProjectionEval() {
    const p = projectionEval;
    if (!p || p.pause || p.montree || p.fin) return;
    p.reste = Math.max(0, p.echeance - Date.now());
    if (p.reste <= 0) { tempsFiniProjection(); return; }
    const barre = $("dcp-barre");
    const dit = $("dcp-dit");
    if (barre) barre.style.width = `${Math.round(100 * p.reste / (p.secondes * 1000))}%`;
    if (dit) dit.textContent = pluriel(Math.ceil(p.reste / 1000), "seconde");
  }
  function pauseProjectionEval() {
    const p = projectionEval;
    if (!p || !p.secondes || p.montree || p.fin || p.reste <= 0) return;
    if (p.pause) { p.pause = false; p.echeance = Date.now() + p.reste; }
    else {
      p.reste = Math.max(0, p.echeance - Date.now());
      // (Relecture Codex : le temps vient de finir, entre deux battements — c'est fini, pas « en pause · 0 seconde ».)
      if (p.reste <= 0) { tempsFiniProjection(); return; }
      p.pause = true;
    }
    dessinerProjectionEval();
  }
  // Barre d'espace, flèche droite, bouton « Réponse », comme un diaporama :
  // d'abord la réponse (si elle s'affiche après chaque calcul), puis le calcul
  // d'après. (Le bouton « Suivant › » passe toujours au calcul d'après, sans
  // montrer la réponse : c'est voulu, pour sauter une correction.)
  function suivantProjectionEval() {
    const p = projectionEval;
    if (!p || p.fin) return;
    if (p.quand === "chaque" && !p.montree) { arreterHorlogeProjection(); p.montree = true; dessinerProjectionEval(); return; }
    allerAuCalculProjete(p.index + 1);
  }
  function toucheProjectionEval(evenement) {
    const p = projectionEval;
    // (Une touche tenue ne fait qu'un pas : sinon la réponse puis le calcul d'après défilent.)
    if (!p || evenement.altKey || evenement.ctrlKey || evenement.metaKey || evenement.repeat) return;
    const cible = evenement.target;
    const surBouton = cible && cible.closest && cible.closest("button, a, select");
    if (evenement.key === "ArrowRight" || ((evenement.key === " " || evenement.key === "Spacebar") && !surBouton)) { evenement.preventDefault(); suivantProjectionEval(); }
    else if (evenement.key === "ArrowLeft") { evenement.preventDefault(); if (p.fin) allerAuCalculProjete(p.calculs.length - 1); else if (p.index > 0) allerAuCalculProjete(p.index - 1); }
    else if ((evenement.key === "p" || evenement.key === "P") && !surBouton) { evenement.preventDefault(); pauseProjectionEval(); }
  }
  function dessinerProjectionEval() {
    const d = $("dcp-tableau");
    const p = projectionEval;
    if (!d || !p) return;
    d.textContent = "";
    const bouton = (mot, id, geste, classe = "secondaire") => { const b = el("button", classe, mot); b.type = "button"; b.id = id; b.addEventListener("click", geste); return b; };
    const quitter = () => bouton("Quitter le tableau", "dcp-quitter", fermerProjectionEval);
    const haut = el("div", "dcp-haut");
    if (p.fin) {
      haut.append(el("b", "", "Le corrigé"), quitter());
      d.append(haut);
      const ol = el("ol", `dcp-corrige${p.calculs.length > 20 || p.calculs.some(k => k.texte.length > 26) ? " long" : ""}`);
      ol.id = "dcp-corrige";
      ol.style.gridTemplateRows = `repeat(${Math.ceil(p.calculs.length / 2)}, auto)`;
      p.calculs.forEach((k, i) => {
        const li = el("li", "");
        // (Plusieurs cases : la réponse entière, sous le calcul.)
        li.append(el("span", "", `${i + 1}.`), ecrireCalculProjete(el("div", ""), k, true));
        ol.append(li);
      });
      d.append(ol);
      const bas = el("div", "dcp-bas");
      const gestes = el("div", "dcp-gestes");
      gestes.append(bouton("‹ Revoir les calculs", "dcp-revoir", () => allerAuCalculProjete(0)),
        bouton("Une autre série, mêmes étoiles", "dcp-autre", () => {
          const calculs = calculsProjection(p.cles, p.combien, graineEvalApercu());
          if (calculs.length) { p.calculs = calculs; allerAuCalculProjete(0); }
        }, ""));
      bas.append(el("span", "", "Rien n’est enregistré : c’est pour corriger sur le cahier."), gestes);
      d.append(bas);
      if (d.open) d.focus();
      return;
    }
    const k = p.calculs[p.index];
    const x = etoileDeCleEval(k.cle);
    haut.append(el("span", "", x ? majusculeEval(nomCompetenceCalcul(x.module, x.niveau)) : ""), el("b", "", `Calcul ${p.index + 1} sur ${p.calculs.length}`), quitter());
    d.append(haut);
    const calcul = el("div", `dcp-calcul${k.texte.length > 22 ? " long" : ""}`);
    calcul.id = "dcp-calcul";
    ecrireCalculProjete(calcul, k, p.montree);
    d.append(calcul);
    if (p.secondes) {
      const temps = el("div", "dcp-temps");
      const barre = document.createElement("i");
      barre.id = "dcp-barre";
      barre.style.width = `${p.montree ? 0 : Math.round(100 * p.reste / (p.secondes * 1000))}%`;
      temps.append(barre);
      d.append(temps);
    }
    const bas = el("div", "dcp-bas");
    const dit = el("span", "dcp-dit", p.montree ? (p.secondes && p.reste <= 0 ? "Le temps est fini" : "La réponse")
      : !p.secondes ? "Sans minuteur" : p.pause ? `En pause · ${pluriel(Math.ceil(p.reste / 1000), "seconde")}` : pluriel(Math.ceil(p.reste / 1000), "seconde"));
    dit.id = "dcp-dit";
    const gestes = el("div", "dcp-gestes");
    if (p.index > 0) gestes.append(bouton("‹ Précédent", "dcp-precedent", () => allerAuCalculProjete(p.index - 1)));
    if (p.secondes && !p.montree) gestes.append(bouton(p.pause ? "Reprendre" : "Pause", "dcp-pause", pauseProjectionEval));
    if (p.quand === "chaque" && !p.montree) gestes.append(bouton("Réponse", "dcp-reponse", suivantProjectionEval));
    if (p.montree && x) { const aide = lienEtoileEval(k.cle, "Voir l’aide de l’étoile ↗"); aide.id = "dcp-aide"; gestes.append(aide); }
    const dernier = p.index === p.calculs.length - 1;
    gestes.append(bouton(dernier ? "Le corrigé ›" : "Suivant ›", "dcp-suivant", () => allerAuCalculProjete(p.index + 1), ""));
    bas.append(dit, gestes);
    d.append(bas);
    const numeros = el("div", "dcp-numeros");
    numeros.setAttribute("role", "group");
    numeros.setAttribute("aria-label", "Aller à un calcul");
    p.calculs.forEach((_, i) => {
      const b = el("button", "", String(i + 1));
      b.type = "button";
      b.setAttribute("aria-label", `Calcul ${i + 1}`);
      if (i === p.index) b.setAttribute("aria-current", "true");
      b.addEventListener("click", () => allerAuCalculProjete(i));
      numeros.append(b);
    });
    d.append(numeros);
    // (Redessiné : le bouton touché n'existe plus. Le tableau reprend le clavier,
    // sinon la barre d'espace et les flèches ne répondraient plus.)
    if (d.open) d.focus();
  }

  // Lot « la carte en trois questions » (19/12/2026, planche O-2 validée par
  // Gwenaël) : la carte s'appelle « Séries et évaluations » et se lit en trois
  // questions numérotées, Quoi ? Pour qui ? Comment ? Rien de nouveau dessous :
  // les mêmes gestes, sous des mots qui disent à quoi ils servent.
  function titreQuestionEval(numero, question, precision) {
    const titre = el("h3", "dce-titre dce-question");
    titre.append(el("span", "dce-numero", String(numero)), document.createTextNode(question));
    if (precision) titre.append(el("span", "sous", precision));
    return titre;
  }
  // Un geste de « Comment ? » : le bouton, et dessous la phrase qui dit ce qu'il fait.
  function gesteCommentEval(bouton, phrase) {
    const boite = el("div", "dcv-comment");
    boite.append(bouton, el("p", "sous", phrase));
    return boite;
  }

  function blocOuvrirEvalCalcul(etat, lignes, commune, listeCommune, choix = null) {
    if (!evalCalculPermis() || !evalCalculDeLaClasse() || evalCalculEnCours()) return null;
    const bloc = el("div", "dcv-ouvrir");
    bloc.append(titreQuestionEval(choix ? 3 : 2, "Comment ?"));
    const avecListe = choix ? choix.concernes : commune ? (listeCommune.length ? lignes.length : 0) : lignes.filter(l => l.a.liste.length).length;
    const ligne = el("div", "dce-ligne");
    const nom = document.createElement("input");
    nom.type = "text";
    nom.id = "dcv-nom";
    nom.maxLength = 40;
    nom.placeholder = choix ? NOM_CHOIX_EVAL : "Évaluation";
    nom.value = etat.nom || "";
    nom.setAttribute("aria-label", "Nom de l’évaluation");
    nom.addEventListener("input", () => { etat.nom = nom.value; });
    const minutes = choixEval(MINUTES_EVAL, etat.minutes, motMinutesEval, v => { etat.minutes = v; }, "Temps le jour de l’évaluation");
    minutes.id = "dcv-minutes";
    ligne.append(document.createTextNode("Son nom :"), nom, document.createTextNode("· le jour de l’évaluation :"), minutes);
    bloc.append(ligne);
    if (choix) bloc.append(ligneProjectionEval(etat));
    const corpsDe = entrainement => {
      if (choix) {
        const reglage = {sorte: "niveau", de: 1, a: 1, taille: CALCUL_EVAL.TAILLES[0], calculs: etat.calculsChoix,
          liste: choix.commune ? "commune" : "chacun", minutes: etat.minutes, choix: true};
        const corps = {reglage, entrainement, nom: etat.nom || NOM_CHOIX_EVAL};
        if (choix.commune) corps.commune = choix.commune; else corps.listes = choix.listes;
        return corps;
      }
      const reglage = {sorte: commune ? "niveau" : etat.sorte, de: etat.de, a: etat.a, taille: etat.taille, calculs: etat.calculs, liste: commune ? "commune" : "chacun", minutes: etat.minutes};
      const corps = {reglage, entrainement, nom: etat.nom || ""};
      if (commune) corps.commune = listeCommune.map(x => x.cle);
      else {
        corps.listes = {};
        lignes.forEach(l => { if (l.a.liste.length) corps.listes[l.eleve.id] = l.a.liste.map(x => x.cle); });
      }
      return corps;
    };
    const ouvrir = async entrainement => {
      if (!avecListe) return;
      const sans = choix ? 0 : lignes.length - avecListe;
      const groupe = Boolean(choix && !choix.commune);
      // (Relecture Codex : ce qui part est préparé AVANT la question, et ne
      // part que si la classe affichée est toujours celle de la question.)
      const classeId = classe ? classe.id : null;
      const generation = generationEvalCalcul;
      const aEnvoyer = corpsDe(entrainement);
      // (Une série d'étoiles choisies se « donne à travailler » ; la liste tirée
      // dans le niveau garde « Ouvrir l'entraînement », celui de l'évaluation.)
      const donner = Boolean(choix && entrainement);
      if (!await demander(donner ? `Donner à travailler à ${groupe ? `${pluriel(avecListe, "élève")} de la ${classe.libelle}` : `la ${classe.libelle}`} ?`
        : groupe ? `Lancer l’évaluation pour ${pluriel(avecListe, "élève")} de la ${classe.libelle} tout de suite ?`
        : entrainement ? `Ouvrir l’entraînement pour la ${classe.libelle} ?` : `Lancer l’évaluation pour la ${classe.libelle} tout de suite, sans entraînement ?`, null, {
        oui: donner ? "Donner à travailler" : entrainement ? "Ouvrir l’entraînement" : "Lancer l’évaluation",
        detail: (donner
          ? "Les élèves voient tout de suite l’encadré « Ton professeur te demande » dans Défi calcul : les étoiles, et un entraînement autant de fois qu’ils veulent, en classe ou à la maison. Tu vois leurs scores ici, et tu peux lancer une évaluation dessus quand tu veux. "
          : entrainement
          ? "Les élèves voient tout de suite l’encadré « Évaluation » dans Défi calcul : ce qui peut tomber, et un entraînement autant de fois qu’ils veulent. Tu lances l’évaluation quand tu veux, d’ici. "
          : `Chaque élève a un seul passage${etat.minutes ? ` de ${etat.minutes} minutes` : ", sans limite de temps"}, sans aide. Un élève ne voit que son évaluation pendant son passage. `)
          + (groupe ? "Seuls les élèves cochés le voient. " : "") + "Les listes sont figées maintenant." + (sans ? ` ${pluriel(sans, "élève")} sans étoile ${sans > 1 ? "n’auront" : "n’aura"} pas de liste.` : "")})) return;
      if (!classe || classe.id !== classeId || generation !== generationEvalCalcul || !evalCalculPermis() || evalCalculEnCours()) return;
      const fait = await gesteEvalCalcul("evalcalcul.ouvrir", aEnvoyer, donner ? "Donné à travailler." : entrainement ? "Entraînement ouvert." : "Évaluation lancée.");
      // (Ouverte : la prochaine évaluation tirera une autre liste.)
      if (fait) { etat.graine = graineEvalApercu(); etat.nom = ""; }
    };
    const gestes = el("div", "dcv-gestes");
    const b1 = el("button", "", "Ouvrir l’entraînement");
    b1.type = "button";
    b1.id = "dcv-ouvrir-entrainement";
    b1.disabled = !avecListe;
    b1.addEventListener("click", () => ouvrir(true));
    const b2 = el("button", "secondaire", "Lancer l’évaluation tout de suite, sans entraînement");
    b2.type = "button";
    b2.id = "dcv-ouvrir-officielle";
    b2.disabled = !avecListe;
    b2.addEventListener("click", () => ouvrir(false));
    if (choix) {
      const b0 = el("button", "", "Projeter au tableau");
      b0.type = "button";
      b0.id = "dcp-projeter";
      b0.disabled = !choix.cles.length;
      b0.title = "Les calculs au tableau, en plein écran : les élèves répondent sur leur cahier. Rien n’est enregistré.";
      b0.addEventListener("click", () => ouvrirProjectionEval(choix.cles, etat));
      b1.className = "secondaire";
      // (Planche O-2 : trois gestes de même taille, une phrase sous chacun.)
      b1.textContent = "Donner à travailler";
      b2.textContent = "Évaluer";
      gestes.classList.add("dcv-trois");
      gestes.append(gesteCommentEval(b0, "Tous ensemble, réponse sur le cahier. Rien n’est enregistré."),
        gesteCommentEval(b1, "Chacun sur son écran, en classe ou le soir, autant de fois qu’il veut. Tu vois les scores et les erreurs."),
        gesteCommentEval(b2, "Un seul passage, sans aide, tout de suite. Grille, groupes de besoin, tableau à projeter."));
    } else gestes.append(b1, b2);
    bloc.append(gestes, el("p", "dce-pied", choix && !avecListe ? (choix.cles.length ? "Rien à ouvrir : coche au moins un élève." : "Rien à ouvrir : coche au moins une étoile.") : choix
      ? "Aucune date à donner : le travail reste ouvert jusqu’à ce que tu le fermes ou que tu lances une évaluation dessus. Les étoiles sont figées à l’ouverture."
      : avecListe
      ? "Aucune date à donner : l’entraînement reste ouvert jusqu’à ce que tu lances l’évaluation, d’ici, le jour que tu veux. Les listes sont figées à l’ouverture."
      : "Rien à ouvrir : avec ces choix, aucun élève n’a d’étoile dans sa liste."));
    return bloc;
  }
  const graineEvalApercu = () => 1 + Math.floor(Math.random() * 2147483646);


  // Lot S4b : la bulle d'une case de compétence, au-dessus de sa ligne
  // (position absolue : rien ne bouge). Touchée, la case reste marquée
  // jusqu'à un clic ailleurs ; survolée, la bulle part avec la souris.
  function montrerBulleCase(c, texte, touchee) {
    const ligne = c.closest(".dc-cases-ligne, .detail-monde");
    if (!ligne) return;
    if (touchee && c.classList.contains("choisie")) { cacherBulleCase(); return; }
    cacherBulleCase();
    if (touchee) c.classList.add("choisie");
    const bulle = el("span", "dc-bulle", texte);
    ligne.append(bulle);
    // Lot S4c : une étape de SPLAT! — la bulle au-dessus de SA case, dans
    // la largeur de la rangée.
    if (ligne.classList.contains("detail-monde")) {
      const large = ligne.clientWidth;
      const gauche = Math.max(0, Math.min(c.offsetLeft + c.offsetWidth / 2 - bulle.offsetWidth / 2, large - bulle.offsetWidth));
      bulle.style.left = `${Math.round(gauche)}px`;
      bulle.style.right = "auto";
      bulle.style.bottom = `${Math.round(ligne.clientHeight - c.offsetTop + 4)}px`;
    }
  }

  function cacherBulleCase() {
    document.querySelectorAll(".dc-bulle").forEach(bulle => bulle.remove());
    document.querySelectorAll(".dc-case.choisie, .et.choisie").forEach(c => c.classList.remove("choisie"));
  }

  // ------------------------------------------------ 📝 Les évaluations (lot E1, 15/10/2026)
  //
  // La carte « Évaluations » de l'onglet Défi tables, pour le propriétaire et
  // les collègues en écriture (mêmes droits que la question éclair). Trois
  // états : rien d'ouvert (la liste des modèles du professeur connecté),
  // ouverte (le compteur, « Fermer »), fermée (la répartition sans nom, le
  // fichier, « Terminer »). La CORRECTION se fait ici, avec le moteur de Défi
  // tables servi par ce serveur (defi_tables_core.js, copie octet pour octet
  // de celui de l'appli) : le serveur n'a que des graines et des réponses,
  // jamais une question ni une note. Tout ce qui vient du serveur est posé
  // par textContent, jamais comme du HTML.
  const DUREES_OUVERTURE = [[1800, "30 min"], [3600, "1 h"], [7200, "2 h"]];
  const TYPES_EVAL = [["direct", "7 × 8 = ?"], ["missing", "7 × ? = 56"], ["division", "56 ÷ 8 = ?"]];

  function el(balise, classe, texte) {
    const noeud = document.createElement(balise);
    if (classe) noeud.className = classe;
    if (texte !== undefined) noeud.textContent = texte;
    return noeud;
  }

  function heureLisible(epoch) {
    const date = new Date(epoch * 1000);
    return `${date.getHours()} h ${String(date.getMinutes()).padStart(2, "0")}`;
  }

  // « demain 6 h 03 », « aujourd'hui 22 h 10 », ou la date.
  function instantLisible(epoch) {
    const date = new Date(epoch * 1000);
    const jour = new Date();
    const memeJour = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    const demain = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate() + 1);
    const quand = memeJour(date, jour) ? "aujourd’hui" : memeJour(date, demain) ? "demain" : date.toLocaleDateString("fr-FR");
    return `${quand} ${heureLisible(epoch)}`;
  }

  // Lot « Ma classe : réglages » : ni dans les Réglages, ni dans une classe
  // sans élève (elle commence par « Ajouter des élèves », juste dessous).
  function evalVisible() {
    return Boolean(classe) && vue === "appli" && eleves.length > 0 && appliAffichee === "defi-tables" && droitClasse !== "lecture" && Boolean(CORE)
      // Lot 4b : un onglet Défi tables ouvert pour un élève en plus n'évalue pas la classe.
      && ((classe.applis || []).includes("defi-tables"));
  }

  function arreterVeilleEvaluation() {
    window.clearTimeout(evalMinuteur);
    evalMinuteur = 0;
  }

  async function poserEvaluations() {
    arreterVeilleEvaluation();
    const bloc = $("bloc-evaluations");
    bloc.hidden = !evalVisible();
    if (bloc.hidden) return;
    messager("message-evaluations", "", "");
    try {
      if (modeles === null) modeles = (await api("evaluation.modeles")).modeles || [];
      await lireEvaluation();
    } catch (erreur) {
      if (erreur.statut === 503) modeles = modeles || [];
      surErreur(erreur, "message-evaluations");
    }
  }

  async function lireEvaluation() {
    const classeId = classe.id;
    const donnees = await api("evaluation.etat", {classe_id: classeId});
    if (!classe || classe.id !== classeId || !evalVisible()) return;
    recevoirEvaluation(donnees);
  }

  // L'état reçu (evaluation.etat, .ouvrir, .fermer) : dessiné, et relu
  // toutes les quelques secondes tant que l'évaluation est ouverte.
  function recevoirEvaluation(donnees) {
    evaluation = donnees.evaluation || null;
    evalEclair = Boolean(donnees.eclair);
    const cle = evaluation ? `${evaluation.ouvert_le}:${evaluation.fin}` : "";
    if (!evaluation || !evalContenu || evalContenu.cle !== cle) evalContenu = null;
    dessinerEvaluations();
    arreterVeilleEvaluation();
    if (evaluation && evaluation.etat === "ouverte") {
      evalMinuteur = window.setTimeout(() => lireEvaluation().catch(() => {}), donnees.rythme || 3000);
    }
  }

  function dessinerEvaluations() {
    const zone = $("evaluations-zone");
    zone.textContent = "";
    $("evaluations-plein-ecran").hidden = !(evaluation && evaluation.etat === "fermee");
    $("nouveau-modele").hidden = Boolean(evaluation);
    if (!evaluation) { dessinerModeles(zone); return; }
    const cours = el("div", "eval-cours");
    const ouverte = evaluation.etat === "ouverte";
    const etat = el("div", "etat");
    etat.append(el("span", "pastille " + (ouverte ? "p-vert" : "p-gris"), ouverte ? "● Ouverte" : "■ Fermée"),
      el("span", "modele", evaluation.nom || "Évaluation"),
      el("span", "quand", ouverte
        ? `ouverte à ${heureLisible(evaluation.ouvert_le)} · se ferme à ${heureLisible(evaluation.fin)}`
        : `${heureLisible(evaluation.ouvert_le)} → ${heureLisible(evaluation.fin)} · ${evaluation.commences} élève${evaluation.commences > 1 ? "s" : ""} sur ${evaluation.inscrits} l’${evaluation.commences > 1 ? "ont" : "a"} faite`));
    cours.appendChild(etat);
    if (ouverte) {
      const compte = el("div", "eval-compte");
      const commences = el("span", "gros", String(evaluation.commences));
      commences.appendChild(el("small", "", `/ ${evaluation.inscrits} ont commencé`));
      const finis = el("span", "gros", String(evaluation.finis));
      finis.appendChild(el("small", "", "ont fini"));
      compte.append(commences, finis);
      const actions = el("div", "actions");
      const fermer = el("button", "danger", "Fermer maintenant");
      fermer.type = "button";
      fermer.addEventListener("click", fermerEvaluation);
      actions.appendChild(fermer);
      cours.append(compte, dessinerListeEleves(), actions);
    } else {
      cours.appendChild(dessinerRepartition(false));
      const actions = el("div", "actions");
      const telecharger = el("button", "", "Télécharger les résultats");
      telecharger.type = "button";
      telecharger.addEventListener("click", telechargerEvaluation);
      const terminer = el("button", "danger", "Terminer et effacer");
      terminer.type = "button";
      terminer.addEventListener("click", terminerEvaluation);
      actions.append(telecharger, terminer);
      cours.append(actions, el("p", "eval-garde",
        `Les résultats : une ligne par élève — note sur 20, score, temps, heure de début, calculs ratés. Les réponses restent sur le serveur jusqu’à ${instantLisible(evaluation.expire_le)}, puis sont effacées ; « Terminer et effacer » les efface tout de suite.`));
      if (!evalContenu) chargerContenuEvaluation().catch(erreur => surErreur(erreur, "message-evaluations"));
    }
    zone.appendChild(cours);
  }

  // Lot E2 (planche 7) : la liste des élèves de l'évaluation ouverte — qui n'a
  // pas commencé, qui en est où, qui a fini — et « Faire repasser » pour ceux
  // qui ont commencé : le passage est effacé, l'élève recommence avec un
  // autre tirage (un camarade a pris son code, « J'ai fini » cliqué trop
  // tôt). Dépliée par défaut (choix de Gwenaël) ; l'état du pli est gardé
  // d'un redessin à l'autre.
  let evalListeRepliee = false;
  function dessinerListeEleves() {
    const bloc = el("details", "eval-liste");
    bloc.open = !evalListeRepliee;
    bloc.addEventListener("toggle", () => { evalListeRepliee = !bloc.open; });
    bloc.appendChild(el("summary", "", "Qui a commencé, qui a fini"));
    const liste = el("ul", "eval-eleves");
    const n = evaluation.modele && evaluation.modele.n ? evaluation.modele.n : 0;
    (evaluation.eleves || []).forEach(eleve => {
      const ligne = el("li", eleve.etat);
      const nom = eleve.prenom ? eleve.prenom + (eleve.initiale ? ` ${eleve.initiale}.` : "") : "(sans prénom)";
      ligne.appendChild(el("b", "", nom));
      ligne.appendChild(el("span", "e", eleve.etat === "fini" ? "a fini ✓"
        : eleve.etat === "en-cours" ? `question ${eleve.question} / ${n}`
        : eleve.etat === "close" ? `temps écoulé · ${eleve.question} / ${n}` : "pas commencé"));
      if (eleve.etat !== "rien") {
        const repasser = el("button", "secondaire", "↺ Faire repasser");
        repasser.type = "button";
        repasser.addEventListener("click", () => faireRepasser(eleve, nom));
        ligne.appendChild(repasser);
      }
      liste.appendChild(ligne);
    });
    bloc.appendChild(liste);
    return bloc;
  }

  async function faireRepasser(eleve, nom) {
    if (!await demander(`Faire repasser ${nom} ? Ses réponses sont effacées, l’évaluation lui est proposée de nouveau, avec d’autres calculs.`,
      null, {oui: "Faire repasser", danger: true})) return;
    try {
      recevoirEvaluation(await api("evaluation.repasser", {classe_id: classe.id, eleve_id: eleve.id}));
      messager("message-evaluations", `${nom} peut repasser l’évaluation.`, "ok");
    } catch (erreur) { surErreur(erreur, "message-evaluations"); }
  }

  function dessinerModeles(zone) {
    const liste = el("ul", "eval-modeles");
    if (evalEclair) {
      // Lot 5e : un collègue ne peut pas terminer la séance (réservée à
      // l'administrateur) — on ne lui demande pas de le faire.
      zone.appendChild(el("p", "message info", directPermis
        ? "Une question éclair est en cours pour cette classe : termine la séance en direct avant d’ouvrir une évaluation."
        : "Une séance en direct est en cours pour cette classe : l’évaluation pourra s’ouvrir quand elle sera terminée."));
    }
    if (!modeles || !modeles.length) {
      liste.appendChild(el("li", "vide", "Aucun modèle pour l’instant. Un modèle, c’est les tables, les types de questions, le nombre et le chrono : tu le prépares une fois, tu l’ouvres quand tu veux."));
    }
    (modeles || []).forEach(modele => {
      const ligne = el("li");
      const texte = el("div", "texte");
      texte.append(el("b", "", modele.nom), el("span", "", CORE.descriptionEvaluation(modele.reglage) || "modèle à revoir"));
      const modifier = el("button", "secondaire", "Modifier");
      modifier.type = "button";
      modifier.addEventListener("click", () => ouvrirBoiteModele(modele));
      const ouvrir = el("button", "", `Ouvrir pour la ${classe.libelle}`);
      ouvrir.type = "button";
      ouvrir.disabled = evalEclair;
      ouvrir.addEventListener("click", () => ouvrirBoiteOuvrir(modele));
      const gestes = el("div", "gestes");
      gestes.append(modifier, ouvrir);
      ligne.append(texte, gestes);
      liste.appendChild(ligne);
    });
    zone.appendChild(liste);
  }

  // ---- la correction, dans le navigateur

  async function chargerContenuEvaluation() {
    if (!evaluation) return null;
    const cle = `${evaluation.ouvert_le}:${evaluation.fin}`;
    if (evalContenu && evalContenu.cle === cle) return evalContenu;
    const contenu = await api("evaluation.fichier", {classe_id: classe.id});
    if (!evaluation || `${evaluation.ouvert_le}:${evaluation.fin}` !== cle) return null;
    evalContenu = {cle, contenu, copies: copiesEvaluation(contenu)};
    dessinerEvaluations();
    return evalContenu;
  }

  // Chaque élève : sa série refaite avec SES graines, corrigée avec SES
  // réponses. Sans graine, il n'a pas fait l'évaluation (copie: null).
  function copiesEvaluation(contenu) {
    return (contenu.eleves || []).map(eleve => {
      if (eleve.graine === null || eleve.graine === undefined) return {eleve, copie: null};
      const questions = CORE.genererEvaluationDeClasse(contenu.modele, {seance: contenu.graine, eleve: eleve.graine});
      return {eleve, copie: CORE.corrigerEvaluationDeClasse(questions, eleve.reponses || {})};
    });
  }

  // Les quatre cases : à 20 · de 16 à 19,5 · de 10 à 15,5 · en dessous de 10.
  function repartitionEvaluation(copies) {
    const cases = [0, 0, 0, 0];
    copies.forEach(({copie}) => {
      if (!copie) return;
      if (copie.note >= 20) cases[0] += 1;
      else if (copie.note >= 16) cases[1] += 1;
      else if (copie.note >= 10) cases[2] += 1;
      else cases[3] += 1;
    });
    return cases;
  }

  function dessinerRepartition(plein) {
    const bloc = el("div", "eval-repartition");
    const cases = evalContenu ? repartitionEvaluation(evalContenu.copies) : null;
    [["à 20"], ["de 16 à 19,5"], ["de 10 à 15,5"], ["en dessous de 10"]].forEach(([libelle], index) => {
      const boite = el("div");
      boite.append(el("span", "n", cases ? String(cases[index]) : "…"), el("span", "l", libelle));
      bloc.appendChild(boite);
    });
    if (!plein) return bloc;
    return bloc;
  }

  // ---- le fichier

  // Une cellule de tableur. Un prénom qui commencerait par « = », « + », « - »
  // ou « @ » serait pris pour une formule par Excel : on le neutralise.
  function celluleCsv(valeur) {
    let texte = String(valeur === null || valeur === undefined ? "" : valeur);
    if (/^[=+\-@\t\r]/.test(texte)) texte = "'" + texte;
    return /[";\r\n]/.test(texte) ? `"${texte.replace(/"/g, '""')}"` : texte;
  }

  function tempsLisible(dixiemes) {
    const secondes = Math.round(dixiemes / 10);
    return `${Math.floor(secondes / 60)} min ${String(secondes % 60).padStart(2, "0")} s`;
  }

  // Une ligne par élève : prénom, note sur 20, score, temps total, heure de
  // début, le détail des ratés (« 7 × 8 = ? → 54 », « → — » sans réponse).
  // Point-virgule et marque d'ordre des octets : un Excel français l'ouvre
  // sans rien demander.
  function fabriquerFichierEvaluation(copies) {
    const lignes = [["Élève", "Note sur 20", "Score", "Temps", "Début", "Calculs ratés"]];
    copies.forEach(({eleve, copie}) => {
      const nom = eleve.prenom ? eleve.prenom + (eleve.initiale ? ` ${eleve.initiale}.` : "") : "(sans prénom)";
      if (!copie) { lignes.push([nom, "", "n’a pas fait l’évaluation", "", "", ""]); return; }
      // Lot E3 (16/10/2026) : « 7 sur 10 », pas « 7 / 10 » — Excel en
      // français prenait « 7 / 10 » pour une date (le 7 octobre).
      const score = `${copie.score} sur ${copie.total}` + (copie.repondues < copie.total ? ` (${copie.repondues} répondue${copie.repondues > 1 ? "s" : ""})` : "");
      const rates = copie.rates.map(rate => `${rate.prompt} → ${rate.donnee === null ? "—" : rate.donnee}`).join(" · ");
      lignes.push([nom, String(copie.note).replace(".", ","), score, tempsLisible(copie.dixiemes), heureLisible(eleve.debut), rates]);
    });
    return "﻿" + lignes.map(ligne => ligne.map(celluleCsv).join(";")).join("\r\n") + "\r\n";
  }

  function nomDuFichierEvaluation(contenu) {
    const propre = texte => String(texte || "")
      .normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    const libelle = propre(contenu.classe && contenu.classe.libelle) || "classe";
    const jour = /^\d{4}-\d{2}-\d{2}$/.test(contenu.jour || "") ? contenu.jour : "";
    const sujet = propre(contenu.nom).slice(0, 40).replace(/-+$/g, "");
    return `evaluation-tables-${libelle}${jour ? "-" + jour : ""}${sujet ? "-" + sujet : ""}.csv`;
  }

  function telechargerTexte(nom, texte) {
    const blob = new Blob([texte], {type: "text/csv;charset=utf-8"});
    const adresse = URL.createObjectURL(blob);
    const lien = document.createElement("a");
    lien.href = adresse;
    lien.download = nom;
    document.body.append(lien);
    lien.click();
    lien.remove();
    window.setTimeout(() => URL.revokeObjectURL(adresse), 10000);
  }

  async function telechargerEvaluation() {
    try {
      const charge = await chargerContenuEvaluation();
      if (!charge) return;
      telechargerTexte(nomDuFichierEvaluation(charge.contenu), fabriquerFichierEvaluation(charge.copies));
      messager("message-evaluations", "Résultats téléchargés. Quand tu as bien le fichier, clique sur « Terminer et effacer ».", "ok");
    } catch (erreur) { surErreur(erreur, "message-evaluations"); }
  }

  // ---- les gestes

  async function fermerEvaluation() {
    if (!await demander("Fermer l’évaluation maintenant ? Les élèves qui n’ont pas fini s’arrêtent là. Leurs réponses restent : tu pourras télécharger les résultats.",
      null, {oui: "Fermer maintenant", danger: true})) return;
    try {
      recevoirEvaluation(await api("evaluation.fermer", {classe_id: classe.id}));
      messager("message-evaluations", "Évaluation fermée : plus aucune réponse n’entre.", "ok");
    } catch (erreur) { surErreur(erreur, "message-evaluations"); }
  }

  async function terminerEvaluation() {
    if (!await demander("Terminer et effacer ? Les réponses de l’évaluation sont effacées du serveur. Le fichier des résultats est le seul endroit où elles restent.",
      null, {oui: "Terminer et effacer", danger: true})) return;
    try {
      await api("evaluation.terminer", {classe_id: classe.id});
      evaluation = null;
      evalContenu = null;
      arreterVeilleEvaluation();
      dessinerEvaluations();
      messager("message-evaluations", "Évaluation terminée : il n’en reste rien sur le serveur.", "ok");
    } catch (erreur) { surErreur(erreur, "message-evaluations"); }
  }

  function ouvrirBoiteOuvrir(modele) {
    evalAOuvrir = modele;
    evalDuree = 3600;
    $("eo-titre").textContent = `Ouvrir « ${modele.nom} » pour la ${classe.libelle} ?`;
    $("eo-texte").textContent = `Les élèves de la ${classe.libelle} verront « 📝 Évaluation » dans Défi tables. Elle se ferme toute seule au bout de :`;
    dessinerDurees();
    $("eval-ouvrir").showModal();
  }

  function dessinerDurees() {
    const zone = $("eo-durees");
    zone.textContent = "";
    DUREES_OUVERTURE.forEach(([secondes, libelle]) => {
      const bouton = el("button", "", libelle);
      bouton.type = "button";
      bouton.setAttribute("aria-pressed", String(secondes === evalDuree));
      bouton.addEventListener("click", () => { evalDuree = secondes; dessinerDurees(); });
      zone.appendChild(bouton);
    });
  }

  $("eo-annuler").addEventListener("click", () => $("eval-ouvrir").close());
  $("eo-ouvrir").addEventListener("click", async () => {
    const modele = evalAOuvrir;
    $("eval-ouvrir").close();
    if (!modele || !classe) return;
    try {
      recevoirEvaluation(await api("evaluation.ouvrir", {classe_id: classe.id, modele_id: modele.id, duree: evalDuree}));
      messager("message-evaluations", `Évaluation ouverte pour la ${classe.libelle}.`, "ok");
    } catch (erreur) { surErreur(erreur, "message-evaluations"); }
  });

  // ---- la boîte d'un modèle

  function ouvrirBoiteModele(modele) {
    const reglage = modele ? CORE.normaliserReglageEvaluation(modele.reglage) || {} : {};
    evalModele = {id: modele ? modele.id : null, exclus: new Set(reglage.exclus || []), imposes: new Set(reglage.imposes || [])};
    $("em-titre").textContent = modele ? "Modifier le modèle" : "Nouveau modèle";
    $("em-nom").value = modele ? modele.nom : "";
    $("em-supprimer").hidden = !modele;
    messager("em-message", "", "erreur");
    dessinerCases("em-tables", CORE.ALL_TABLES.map(table => [table, String(table)]), reglage.tables || [2, 3, 4, 5, 6, 7, 8, 9], dessinerGrille);
    dessinerCases("em-types", TYPES_EVAL, reglage.types || ["direct", "missing", "division"], null);
    $("em-n").value = String(reglage.n || 20);
    if (![...$("em-n").options].some(option => option.value === $("em-n").value)) $("em-n").value = "20";
    const chrono = reglage.chrono || "question";
    document.querySelector(`input[name="em-chrono"][value="${chrono}"]`).checked = true;
    $("em-secondes").value = String(chrono === "question" && reglage.secondes ? reglage.secondes : 8);
    $("em-minutes").value = String(chrono === "global" && reglage.secondes ? Math.round(reglage.secondes / 60) : 3);
    document.querySelector(`input[name="em-tirage"][value="${reglage.tirage || "memes"}"]`).checked = true;
    $("em-calculs").open = evalModele.exclus.size > 0 || evalModele.imposes.size > 0;
    dessinerGrille();
    $("eval-modele").showModal();
  }

  // Une rangée de cases (tables, types) : des boutons enfoncés ou non.
  function dessinerCases(id, valeurs, cochees, apresClic) {
    const zone = $(id);
    zone.textContent = "";
    valeurs.forEach(([valeur, libelle]) => {
      const bouton = el("button", "", libelle);
      bouton.type = "button";
      bouton.dataset.valeur = String(valeur);
      bouton.setAttribute("aria-pressed", String(cochees.map(String).includes(String(valeur))));
      bouton.addEventListener("click", () => {
        bouton.setAttribute("aria-pressed", String(bouton.getAttribute("aria-pressed") !== "true"));
        if (apresClic) apresClic();
      });
      zone.appendChild(bouton);
    });
  }

  function casesCochees(id) {
    return [...$(id).querySelectorAll('button[aria-pressed="true"]')].map(bouton => bouton.dataset.valeur);
  }

  // La grille des calculs des tables cochées : une ligne par table, ×1 à ×10,
  // chaque calcul une fois (7 × 8 est sur la ligne ×7). Un clic : exclu ;
  // deux : imposé ; trois : normal.
  function dessinerGrille() {
    const zone = $("em-grille");
    zone.textContent = "";
    const tables = casesCochees("em-tables").map(Number);
    const vus = new Set();
    tables.forEach(table => {
      const ligne = el("div", "table");
      ligne.appendChild(el("b", "", `×${table}`));
      CORE.ALL_TABLES.forEach(multiplier => {
        const cle = `${Math.min(table, multiplier)}-${Math.max(table, multiplier)}`;
        if (vus.has(cle)) return;
        vus.add(cle);
        const bouton = el("button", evalModele.exclus.has(cle) ? "exclu" : evalModele.imposes.has(cle) ? "impose" : "", `${table}×${multiplier}`);
        bouton.type = "button";
        bouton.addEventListener("click", () => {
          if (evalModele.exclus.has(cle)) { evalModele.exclus.delete(cle); evalModele.imposes.add(cle); }
          else if (evalModele.imposes.has(cle)) { evalModele.imposes.delete(cle); }
          else { evalModele.exclus.add(cle); }
          bouton.className = evalModele.exclus.has(cle) ? "exclu" : evalModele.imposes.has(cle) ? "impose" : "";
        });
        ligne.appendChild(bouton);
      });
      zone.appendChild(ligne);
    });
    // Un calcul d'une table décochée ne compte plus.
    [...evalModele.exclus, ...evalModele.imposes].forEach(cle => {
      if (!vus.has(cle)) { evalModele.exclus.delete(cle); evalModele.imposes.delete(cle); }
    });
  }

  function lireBoiteModele() {
    const chrono = document.querySelector('input[name="em-chrono"]:checked').value;
    const secondes = chrono === "question" ? Number($("em-secondes").value)
      : chrono === "global" ? Math.round(Number($("em-minutes").value) * 60) : null;
    return {
      nom: $("em-nom").value.trim(),
      reglage: {
        tables: casesCochees("em-tables").map(Number),
        types: casesCochees("em-types"),
        n: Number($("em-n").value),
        chrono,
        secondes,
        tirage: document.querySelector('input[name="em-tirage"]:checked').value,
        exclus: [...evalModele.exclus],
        imposes: [...evalModele.imposes]
      }
    };
  }

  $("nouveau-modele").addEventListener("click", () => ouvrirBoiteModele(null));
  $("em-annuler").addEventListener("click", () => $("eval-modele").close());
  $("em-enregistrer").addEventListener("click", async () => {
    const lu = lireBoiteModele();
    const verifie = CORE.verifierReglageEvaluation(lu.reglage);
    if (!lu.nom) { messager("em-message", "Donne un nom au modèle.", "erreur"); return; }
    if (verifie.erreur) { messager("em-message", verifie.erreur, "erreur"); return; }
    try {
      const donnees = await api("evaluation.enregistrer_modele", {id: evalModele.id, nom: lu.nom, reglage: verifie.reglage});
      modeles = donnees.modeles || [];
      $("eval-modele").close();
      dessinerEvaluations();
      messager("message-evaluations", "Modèle enregistré.", "ok");
    } catch (erreur) { messager("em-message", erreur.message, "erreur"); }
  });
  $("em-supprimer").addEventListener("click", async () => {
    if (!evalModele || evalModele.id === null) return;
    $("eval-modele").close();
    if (!await demander(`Supprimer le modèle « ${$("em-nom").value.trim() || "sans nom"} » ?`,
      null, {oui: "Supprimer ce modèle", danger: true})) return;
    try {
      modeles = (await api("evaluation.supprimer_modele", {id: evalModele.id})).modeles || [];
      dessinerEvaluations();
      messager("message-evaluations", "Modèle supprimé.", "ok");
    } catch (erreur) { surErreur(erreur, "message-evaluations"); }
  });

  // ---- le plein écran, à projeter : la répartition, et personne de nommé

  function ouvrirEvaluationPleinEcran() {
    if (!evaluation || !evalContenu) return;
    const plein = el("div", "eval-plein");
    plein.id = "evaluation-plein";
    plein.setAttribute("role", "dialog");
    plein.setAttribute("aria-label", "Répartition de l’évaluation");
    const fermer = el("button", "secondaire fermer", "Fermer");
    fermer.type = "button";
    const titre = el("h1", "", `📝 ${evaluation.nom || "Évaluation"} — ${classe.libelle}`);
    const cases = repartitionEvaluation(evalContenu.copies);
    plein.append(fermer, titre, dessinerRepartition(true),
      el("p", "", cases[0] > 0 ? `${cases[0]} élève${cases[0] > 1 ? "s ont" : " a"} tout juste 👏` : ""));
    const surEchap = event => { if (event.key === "Escape") quitter(); };
    const quitter = () => { plein.remove(); document.removeEventListener("keydown", surEchap); $("evaluations-plein-ecran").focus(); };
    fermer.addEventListener("click", quitter);
    document.addEventListener("keydown", surEchap);
    document.body.appendChild(plein);
    fermer.focus();
  }
  $("evaluations-plein-ecran").addEventListener("click", ouvrirEvaluationPleinEcran);

  // ------------------------------------------------------ 🏆 Les records (lot du 09/10/2026)

  // La ligue du professeur connecté (records.ligue) : ses classes, les deux
  // top 10. Lue à l'ouverture d'une classe Défi tables dont il est propriétaire ;
  // la carte ne se montre que s'il y a au moins un temps.
  let ligueRecords = null;

  function formatTempsRecord(temps) {
    return PARCOURS && PARCOURS.formatTemps ? PARCOURS.formatTemps(temps) : `${(temps / 10).toFixed(1)} s`;
  }

  // retirable (lot « après l'audit GPT », D4) : dans la carte, chaque ligne a
  // son « Retirer » ; pas dans le plein écran, qui se projette.
  function ligneDeRecord(ligne, retirable = false) {
    const item = document.createElement("li");
    const rang = document.createElement("span");
    rang.className = "rg";
    rang.textContent = ["🥇", "🥈", "🥉"][ligne.rang - 1] || String(ligne.rang);
    const nom = document.createElement("span");
    nom.className = "nom";
    nom.textContent = ligne.nom;
    // Lot « qui est Mystère » (25/10/2026, demande de Gwenaël) : dans la carte
    // (retirable), le professeur voit qui est derrière « Mystère » —
    // « Mystère (Léa · 405) ». Le serveur rend déjà « eleve » au seul
    // professeur (records.ligue, D4) ; le plein écran, qu'on projette, et
    // l'appli des élèves gardent « Mystère » seul.
    if (retirable && ligne.eleve && ligne.nom === "Mystère") {
      const qui = document.createElement("span");
      qui.className = "rec-qui";
      qui.textContent = ligne.eleve.prenom === "Élève" ? `(${ligne.eleve.classe})` : `(${ligne.eleve.prenom} · ${ligne.eleve.classe})`;
      nom.classList.add("avec-qui");
      nom.append(" ", qui);
    }
    const temps = document.createElement("span");
    temps.className = "tps";
    temps.textContent = formatTempsRecord(ligne.temps);
    item.append(rang, nom, temps);
    if (retirable && ligne.eleve) {
      const retirer = document.createElement("button");
      retirer.type = "button";
      retirer.className = "rec-retirer";
      retirer.textContent = "Retirer";
      retirer.title = "Retirer ce temps";
      retirer.setAttribute("aria-label", `Retirer ce temps : ${ligne.eleve.prenom}, ${ligne.eleve.classe}, ${temps.textContent}`);
      retirer.addEventListener("click", () => retirerTemps(ligne));
      item.append(retirer);
    }
    return item;
  }

  // « Retirer ce temps » (décision de Gwenaël, 14/10/2026) : un temps qu'un
  // élève n'a pas couru (requête forgée) s'efface d'ici — son record et son
  // temps de la semaine ; son choix de nom reste, sa prochaine course compte.
  // Le serveur n'accepte que le propriétaire de la classe de l'élève.
  async function retirerTemps(ligne) {
    const qui = `${ligne.eleve.prenom} · ${ligne.eleve.classe}`;
    const reponse = await demander(`Retirer le temps ${deNom(qui)} (${formatTempsRecord(ligne.temps)}) ? Son record et son temps de la semaine s’effacent. Sa prochaine course compte à nouveau.`,
      null, {oui: "Retirer ce temps", danger: true});
    if (!reponse) return;
    try {
      const donnees = await api("records.retirer", {eleve_id: ligne.eleve.id});
      ligueRecords = donnees;
      dessinerRecords();
      messager("message-records", `Le temps ${deNom(qui)} est retiré.`, "ok");
      // Le tableau de la classe montre ce temps à côté de la couronne : relu.
      if (classe) await ouvrirClasse(classe.id);
    } catch (erreur) {
      messager("message-records", erreur.message, "erreur");
    }
  }

  function dessinerRecords() {
    const bloc = $("bloc-records");
    const visible = Boolean(ligueRecords) && appliAffichee === "defi-tables" && droitClasse === "proprietaire"
      && ((ligueRecords.toujours || []).length > 0);
    bloc.hidden = !visible;
    if (!visible) return;
    ["semaine", "toujours"].forEach(cle => {
      const liste = $(`records-${cle}`);
      liste.textContent = "";
      (ligueRecords[cle] || []).forEach(ligne => liste.append(ligneDeRecord(ligne, true)));
    });
    $("records-semaine-vide").hidden = (ligueRecords.semaine || []).length > 0;
  }

  async function chargerRecords() {
    ligueRecords = null;
    if (droitClasse !== "proprietaire" || appliAffichee !== "defi-tables" || vue !== "appli") { dessinerRecords(); return; }
    try {
      ligueRecords = await api("records.ligue");
    } catch (erreur) {
      // Serveur pas encore mis à niveau (503) ou panne : pas de carte, sans bruit.
      ligueRecords = null;
    }
    dessinerRecords();
  }

  // Le plein écran : le même tableau, en grand, pour le projeter (planche R5).
  function ouvrirRecordsPleinEcran() {
    if (!ligueRecords) return;
    const plein = document.createElement("div");
    plein.className = "rec-plein";
    plein.id = "records-plein";
    plein.setAttribute("role", "dialog");
    plein.setAttribute("aria-label", "Les records");
    const fermer = document.createElement("button");
    fermer.type = "button";
    fermer.className = "secondaire fermer";
    fermer.textContent = "✕ Fermer";
    const titre = document.createElement("h1");
    titre.textContent = "🏆 Les records";
    const deux = document.createElement("div");
    deux.className = "rec-deux";
    [["Cette semaine", "semaine"], ["De tous les temps", "toujours"]].forEach(([nom, cle]) => {
      const colonne = document.createElement("div");
      const h3 = document.createElement("h3");
      h3.textContent = nom;
      const liste = document.createElement("ol");
      liste.className = "rec-liste";
      (ligueRecords[cle] || []).forEach(ligne => liste.append(ligneDeRecord(ligne)));
      colonne.append(h3, liste);
      deux.append(colonne);
    });
    plein.append(fermer, titre, deux);
    const quitter = () => { plein.remove(); document.removeEventListener("keydown", surEchap); $("records-plein-ecran").focus(); };
    const surEchap = evenement => { if (evenement.key === "Escape") quitter(); };
    fermer.addEventListener("click", quitter);
    document.addEventListener("keydown", surEchap);
    document.body.append(plein);
    fermer.focus();
  }

  // La case « Les records » de la classe (réglage « defi-tables.records »,
  // vrai par défaut) : décochée, les Légendes de la classe gardent l'escalier.
  function recordsOuvertsPourLaClasse() {
    const reglages = classe && classe.reglages;
    return !(reglages && reglages["defi-tables"] && reglages["defi-tables"].records === false);
  }

  // ------------------------------------------------- droits sur la classe ouverte

  function appliquerDroits() {
    const proprietaire = droitClasse === "proprietaire";
    const ecriture = droitClasse !== "lecture";
    // (Lot 4, relecture Codex : le droit d'écriture perdu, les résultats et le tableau s'en vont.)
    if (!ecriture) oublierEvalCalcul();
    // Mener une séance en direct, c'est recevoir les réponses avec les
    // prénoms : pas en lecture seule (même règle que le serveur). Lot 5e :
    // et seulement si le serveur l'ouvre à ce compte (l'administrateur pour
    // l'instant).
    $("seance-direct").hidden = !ecriture || !directPermis;
    // Une séance restée ouverte se reprend d'ici (17/10/2026).
    $("seance-direct").textContent = "";
    if (classe && classe.direct === "eclair") {
      const point = document.createElement("span");
      point.className = "point";
      point.textContent = "● ";
      $("seance-direct").append(point, "Reprendre la séance en direct");
    } else {
      $("seance-direct").textContent = "Séance en direct";
    }
    $("ajouter").hidden = !ecriture;
    $("coller-prenoms").hidden = !ecriture;
    $("imprimer-bandelettes").hidden = !ecriture;
    $("imprimer-recap").hidden = !ecriture;
    $("onglet-eleves").hidden = !ecriture;
    $("onglet-reglages").hidden = !proprietaire;
    messager("message-partage", "", "");
    if (proprietaire) {
      messager("bandeau-droit", "", "");
      chargerPartages();
    } else {
      // Lot « Ma classe : réglages » (« j'ai pas trop compris », Gwenaël) : à
      // qui est la classe, avec les mots du partage (« voir et modifier »,
      // « voir seulement »), ce que le collègue peut faire et ce qui reste au
      // propriétaire. La page ne montre que les boutons auxquels il a droit.
      const connue = classes.find(uneClasse => uneClasse.id === (classe && classe.id));
      const qui = (connue && connue.proprietaire) || "un collègue";
      messager("bandeau-droit", ecriture
        ? `Classe ${deNom(qui)}, partagée avec toi (voir et modifier) : dans l’onglet Élèves, tu ajoutes des élèves, saisis les prénoms et donnes un nouveau code ; tu reviens aussi à une version précédente. Supprimer un élève ou la classe reste à ${qui}.`
        : `Classe ${deNom(qui)}, partagée avec toi (voir seulement) : tu vois la progression, sans les codes des élèves, et tu ne modifies rien.`, "info");
    }
  }

  // ------------------------------------------------------------ partage d'une classe

  async function chargerPartages() {
    const liste = $("liste-partages");
    liste.textContent = "";
    partagesAffiches = [];
    partagesLusPour = 0;
    if (!classe) return;
    // Chaque partage affiché garde LA classe pour laquelle il a été lu : un
    // « Retirer » (et son changement de codes) ne peut viser qu'elle.
    const numero = ++demandePartages;
    const depart = generation;
    const classeId = classe.id;
    const aJour = () => numero === demandePartages && depart === generation && Boolean(classe) && classe.id === classeId;
    try {
      const donnees = await api("partages.liste", {classe_id: classeId});
      if (!aJour()) return;
      liste.textContent = "";
      const partages = (donnees.partages || []).map(partage => ({...partage, classeId}));
      partagesAffiches = partages;
      partagesLusPour = classeId;
      if (!partages.length) {
        const li = document.createElement("li");
        li.className = "vide";
        li.textContent = "Classe non partagée : tu es le seul à la voir.";
        liste.appendChild(li);
        return;
      }
      partages.forEach(partage => {
        const li = document.createElement("li");
        const nom = document.createElement("strong");
        nom.textContent = partage.identifiant;
        const role = document.createElement("span");
        role.className = "role";
        role.textContent = partage.droit === "ecriture" ? "voit et modifie" : "voit seulement";
        const fin = document.createElement("span");
        fin.className = "fin";
        const changer = document.createElement("button");
        changer.type = "button";
        changer.className = "secondaire";
        changer.textContent = partage.droit === "ecriture" ? "Passer en lecture" : "Autoriser à modifier";
        changer.addEventListener("click", () => demanderPuisPartager(partage,
          partage.droit === "ecriture" ? "lecture" : "ecriture"));
        const retirer = document.createElement("button");
        retirer.type = "button";
        retirer.className = "danger";
        retirer.textContent = "Retirer";
        retirer.addEventListener("click", () => retirerPartage(partage));
        fin.append(changer, retirer);
        li.append(nom, role, fin);
        liste.appendChild(li);
      });
    } catch (erreur) { if (aJour()) surErreur(erreur, "message-partage"); }
  }

  // La classe affichée est-elle toujours celle du partage touché ? Sinon on
  // n'envoie rien (le professeur a changé de classe entre-temps).
  function partageDeLaClasseAffichee(partage) {
    if (classe && partage.classeId === classe.id) return true;
    messager("message-partage", "La classe a changé entre-temps : rien n’a été fait. Recommence depuis la bonne classe.", "erreur");
    return false;
  }

  // Passer un collègue en écriture, c'est lui donner LES CODES de la classe —
  // et avec un code on ouvre l'appli comme l'enfant. « Retirer » est juste à
  // côté et demande confirmation, lui : la protection était du mauvais côté.
  // Retirer un droit ne donne rien à personne : pas de question dans ce sens.
  function texteConfirmationPartage(identifiantCollegue, droit, nombreEleves) {
    if (droit !== "ecriture") return "";
    const combien = nombreEleves === 1
      ? "le code de l’élève"
      : (nombreEleves > 1 ? `les ${nombreEleves} codes des élèves` : "les codes des élèves");
    return `Autoriser ${identifiantCollegue} à modifier cette classe ? Il verra ${combien}`
      + " — avec un code, on ouvre l’appli comme l’élève et on peut changer sa progression —,"
      + " et il pourra ajouter des élèves, saisir les prénoms, donner de nouveaux codes et restaurer"
      + " une version précédente. Il ne pourra ni supprimer un élève, ni renommer ou supprimer la classe.";
  }

  // Audit Codex du serveur (18/12/2026, point 2 ; choix de Gwenaël :
  // « proposer de changer les codes ») : un collègue qui pouvait modifier a vu
  // les codes, et un code ouvre l'appli comme l'élève. Quand on lui retire la
  // classe, ou qu'on le passe en lecture, la même fenêtre propose de changer
  // tous les codes. Le choix est un menu, pas une case : il se lit en entier.
  // Rien à proposer pour un collègue qui ne faisait que voir (il n'a jamais
  // reçu un code) ni pour une classe sans élève.
  function champCodesDuPartage(partage) {
    if (partage.droit !== "ecriture" || !eleves.length) return null;
    const combien = eleves.length === 1 ? "le code de l’élève" : `les ${eleves.length} codes des élèves`;
    return {
      detail: `Il a pu voir ${combien}. Avec un code, on entre dans l’appli comme l’élève. Si tu les changes, chaque élève reçoit un nouveau papier ; son travail est gardé.`,
      champ: {nom: "codes", libelle: "Les codes des élèves", valeur: "changer", options: [
        {valeur: "changer", libelle: "Changer tous les codes"},
        {valeur: "garder", libelle: "Garder les codes"}
      ]}
    };
  }

  function messageCodesChanges(nombre) {
    return (nombre === 1
      ? "Le code de l’élève a changé : l’ancien ne marche plus. Imprime sa nouvelle bandelette (onglet Élèves)."
      : `Les ${nombre} codes ont changé : les anciens ne marchent plus. Imprime les nouvelles bandelettes (onglet Élèves).`)
      // Comme pour un seul nouveau code : les élèves sans prénom (ou au même
      // prénom) sont rangés par code, leurs numéros ont pu changer.
      + " Si des élèves n’ont pas encore de prénom, ou ont le même prénom, réimprime aussi la feuille prénom ↔ code : les numéros ont pu changer.";
  }

  // Après une demande de changement de codes : relire la classe, et ne dire
  // « imprime » que si la page a bien les nouveaux codes (relecture Codex du
  // lot). Deuxième relecture : la relecture est bornée (relireBornee), elle se
  // fait AUSSI quand le serveur répond 0 (un autre onglet les avait déjà
  // changés) ou quand la demande a échoué (on ne sait pas si elle est passée),
  // et le message ne s'écrit que si l'on regarde encore cette classe.
  // La relecture de la classe relit aussi ses partages (ouvrirClasse →
  // appliquerDroits) et vide la zone des messages : le message se pose
  // APRÈS, y compris celui d'un échec (erreur, troisième relecture Codex).
  async function apresDemandeDeCodes(classeId, debut, nombre, erreur) {
    codesARelire.set(classeId, demandeAppli);
    const relue = classe && classe.id === classeId ? await relireBornee(classeId) : false;
    if (!classe || classe.id !== classeId) return;
    if (erreur) surErreur(erreur, "message-partage");
    if (!relue) {
      const quoi = nombre ? "Les codes ont changé, mais la page" : "La page";
      const texte = `${quoi} n’a pas pu relire la classe : recharge-la (F5) AVANT d’imprimer les bandelettes.`;
      if (erreur) return;
      messager("message-partage", `${debut ? debut + " " : ""}${texte}`, "erreur");
      return;
    }
    if (erreur) return;
    messager("message-partage", nombre ? `${debut} ${messageCodesChanges(nombre)}` : debut, "ok");
  }

  async function demanderPuisPartager(partage, droit) {
    if (!partageDeLaClasseAffichee(partage)) return;
    if (droit === "lecture") {
      const codes = champCodesDuPartage(partage);
      if (!codes) { partager(partage.prof_id, droit, false, partage.classeId); return; }
      const reponse = await demander(`Passer ${partage.identifiant} en lecture ? Il verra encore la classe, sans pouvoir la modifier.`,
        [codes.champ], {oui: "Passer en lecture", detail: codes.detail});
      if (!reponse || !partageDeLaClasseAffichee(partage)) return;
      partager(partage.prof_id, droit, reponse.codes === "changer", partage.classeId);
      return;
    }
    const question = texteConfirmationPartage(partage.identifiant, droit, eleves.length);
    if (question && !await demander(question, null, {oui: "Autoriser"})) return;
    if (!partageDeLaClasseAffichee(partage)) return;
    partager(partage.prof_id, droit, false, partage.classeId);
  }

  async function partager(profId, droit, changerCodes = false, classeId = classe && classe.id) {
    if (!classe || classe.id !== classeId) return;
    if (changerCodes) codesARelire.set(classeId, demandeAppli);
    try {
      const donnees = await api("partages.ajouter", {classe_id: classeId, prof_id: profId, droit, changer_codes: changerCodes});
      if (changerCodes) {
        await apresDemandeDeCodes(classeId, "Partage mis à jour.", donnees.codes_changes || 0);
        return;
      }
      if (!classe || classe.id !== classeId) return;
      await chargerPartages();
      if (!classe || classe.id !== classeId) return;
      messager("message-partage", "Partage mis à jour.", "ok");
    } catch (erreur) {
      if (changerCodes) { await apresDemandeDeCodes(classeId, null, 0, erreur); return; }
      if (classe && classe.id === classeId) surErreur(erreur, "message-partage");
    }
  }

  async function retirerPartage(partage) {
    if (!partageDeLaClasseAffichee(partage)) return;
    const codes = champCodesDuPartage(partage);
    const reponse = await demander(`Retirer ${partage.identifiant} de cette classe ? Il ne la verra plus.`,
      codes ? [codes.champ] : null, {oui: "Retirer le partage", danger: true, detail: codes ? codes.detail : undefined});
    if (!reponse || !partageDeLaClasseAffichee(partage)) return;
    const changerCodes = Boolean(codes) && reponse.codes === "changer";
    if (changerCodes) codesARelire.set(partage.classeId, demandeAppli);
    try {
      const donnees = await api("partages.supprimer", {classe_id: partage.classeId, prof_id: partage.prof_id, changer_codes: changerCodes});
      if (changerCodes) {
        await apresDemandeDeCodes(partage.classeId, "Partage retiré.", donnees.codes_changes || 0);
        return;
      }
      if (!classe || classe.id !== partage.classeId) return;
      await chargerPartages();
      if (!classe || classe.id !== partage.classeId) return;
      messager("message-partage", "Partage retiré.", "ok");
    } catch (erreur) {
      if (changerCodes) { await apresDemandeDeCodes(partage.classeId, null, 0, erreur); return; }
      if (classe && classe.id === partage.classeId) surErreur(erreur, "message-partage");
    }
  }

  $("ajouter-partage").addEventListener("click", async () => {
    const classeId = classe && classe.id;
    // Deuxième relecture Codex : sans la liste des partages de CETTE classe,
    // on ne sait pas qui l'a déjà — on ne propose rien.
    if (!classeId || partagesLusPour !== classeId) {
      messager("message-partage", "La liste des partages n’est pas encore lue : réessaie dans un instant.", "erreur");
      chargerPartages();
      return;
    }
    try {
      annuaire = (await api("profs.annuaire")).profs || [];
    } catch (erreur) { surErreur(erreur, "message-partage"); return; }
    if (!annuaire.length) {
      messager("message-partage",
        estAdmin ? "Aucun autre professeur pour l’instant : crée d’abord son compte dans « Mon compte », partie Professeurs."
                 : "Aucun autre professeur pour l’instant.", "erreur");
      return;
    }
    // Un collègue qui a déjà la classe se règle dans la liste (« Passer en
    // lecture », « Retirer »), où la question des codes est posée : pas ici
    // (relecture Codex du lot, 18/12/2026).
    const dejaLa = new Set(partagesAffiches.map(partage => partage.prof_id));
    const proposes = annuaire.filter(prof => !dejaLa.has(prof.id));
    if (!proposes.length) {
      messager("message-partage", "Tous tes collègues ont déjà cette classe : change ce qu’ils peuvent faire dans la liste ci-dessus.", "erreur");
      return;
    }
    const reponse = await demander("Avec quel collègue partager cette classe ?", [
      {nom: "prof", libelle: "Professeur",
       options: proposes.map(prof => ({valeur: String(prof.id), libelle: prof.identifiant}))},
      {nom: "droit", libelle: "Ce qu’il peut faire", valeur: "lecture", options: [
        {valeur: "lecture", libelle: "Voir seulement"},
        {valeur: "ecriture", libelle: "Voir et modifier"}
      ]}
    ], {oui: "Partager"});
    if (!reponse) return;
    // La liste a pu être relue pendant la question (troisième relecture
    // Codex) : le collègue choisi ne doit toujours pas avoir la classe.
    if (partagesLusPour !== classeId || partagesAffiches.some(partage => String(partage.prof_id) === String(reponse.prof))) {
      messager("message-partage", "La liste des partages a changé entre-temps : rien n’a été fait. Regarde la liste et recommence.", "erreur");
      return;
    }
    const droit = reponse.droit === "ecriture" ? "ecriture" : "lecture";
    const choisi = annuaire.find(prof => String(prof.id) === String(reponse.prof));
    const question = texteConfirmationPartage(choisi ? choisi.identifiant : "ce collègue", droit, eleves.length);
    if (question && !await demander(question, null, {oui: "Autoriser"})) return;
    if (!classe || classe.id !== classeId) {
      messager("message-partage", "La classe a changé entre-temps : rien n’a été fait. Recommence depuis la bonne classe.", "erreur");
      return;
    }
    partager(parseInt(reponse.prof, 10), droit, false, classeId);
  });

  // ------------------------------------------------------------- comptes professeurs

  async function chargerProfs() {
    // Correctif des lots 5 (point 1) : la liste demandée avant « Se
    // déconnecter », ou avant une lecture plus récente (après un geste sur un
    // collègue), n'est plus posée dans la page.
    const numero = ++demandeProfs;
    const depart = generation;
    const aJour = () => numero === demandeProfs && depart === generation && Boolean(jeton);
    const liste = $("liste-profs");
    liste.textContent = "";
    profsAffiches = [];
    try {
      const donnees = await api("profs.liste");
      if (!aJour()) return;
      // Lot 5d : son propre compte en premier, les collègues ensuite.
      const profs = (donnees.profs || []).slice()
        .sort((a, b) => Number(b.identifiant === identifiant) - Number(a.identifiant === identifiant));
      profsAffiches = profs;
      profs.forEach(prof => {
        const li = document.createElement("li");
        const nom = document.createElement("strong");
        nom.textContent = prof.identifiant;
        const role = document.createElement("span");
        role.className = "role";
        const morceaux = [];
        if (prof.identifiant === identifiant) morceaux.push("toi");
        if (prof.admin) morceaux.push("administrateur");
        if (prof.actif === false) morceaux.push("désactivé");
        // Point 5 de l'audit du 18/12/2026 : un temporaire expire après 7 jours.
        if (prof.mdp_temporaire) morceaux.push(prof.mdp_temporaire_expire
          ? "mot de passe temporaire expiré : donne-lui-en un nouveau"
          : "mot de passe temporaire, pas encore changé");
        // Formulation sans genre : l'application n'a pas à savoir qui est qui.
        morceaux.push(`${prof.classes} classe${prof.classes > 1 ? "s" : ""} créée${prof.classes > 1 ? "s" : ""}`
          + (prof.eleves ? ` (${prof.eleves} élève${prof.eleves > 1 ? "s" : ""})` : ""));
        // « partagée » sans dire par qui : la table des partages n'enregistre pas
        // l'auteur du partage, et ce compte pourra un jour en recevoir d'ailleurs.
        if (prof.partagees) morceaux.push(`${prof.partagees} reçue${prof.partagees > 1 ? "s" : ""} en partage`);
        role.textContent = morceaux.join(" · ");
        // Lot 5d : une ligne par professeur — qui il est à gauche, ses gestes
        // derrière « ⋯ » à droite (le menu de l'onglet Élèves, menuGestes).
        // Avant : trois boutons de 44 px, dont deux rouges, qui passaient à
        // la ligne dans une carte de 520 px.
        const quiProf = document.createElement("span");
        quiProf.className = "qui-prof";
        quiProf.append(nom, role);
        li.append(quiProf);
        if (prof.identifiant !== identifiant) {
          // Sur les autres comptes seulement : on ne se réinitialise pas, on ne
          // se désactive pas soi-même (le serveur le refuse aussi).
          menuGestes(li, [
            boutonGeste("Nouveau mot de passe", "secondaire", () => reinitialiserProf(prof),
              "Lui donner un mot de passe temporaire, qu'il devra changer"),
            prof.actif === false
              ? boutonGeste("Réactiver", "secondaire", () => reactiverProf(prof))
              : boutonGeste("Désactiver", "secondaire", () => desactiverProf(prof),
                "Il ne pourra plus se connecter ; ses classes sont gardées"),
            boutonGeste("Supprimer", "danger", () => supprimerProf(prof),
              prof.classes ? "Supprimer le compte et ses classes" : "Supprimer le compte")
          ]);
        }
        if (prof.actif === false) li.classList.add("eteint");
        liste.appendChild(li);
      });
    } catch (erreur) { if (aJour()) surErreur(erreur, "message-profs"); }
  }

  async function reinitialiserProf(prof) {
    const reponse = await demander(
      `Donner un nouveau mot de passe à ${prof.identifiant} ? Ses sessions ouvertes seront fermées. Tu lui transmets le mot de passe temporaire de vive voix ; il devra en choisir un nouveau à sa prochaine connexion, dans les 7 jours.`,
      null, {oui: "Donner un nouveau mot de passe"});
    if (!reponse) return;
    try {
      const donnees = await api("profs.reinitialiser", {prof_id: prof.id});
      await chargerProfs();
      // Affiché une seule fois, DANS UNE BOÎTE que l'on referme : le serveur ne
      // le garde que haché, et il n'a pas à rester en clair dans la page.
      messager("message-profs", `Nouveau mot de passe temporaire pour ${prof.identifiant}.`, "ok");
      montrerSecret(`Mot de passe temporaire ${deNom(prof.identifiant)}, à lui transmettre de vive voix. Il ne marche que 7 jours :`,
        donnees.motdepasse);
    } catch (erreur) { surErreur(erreur, "message-profs"); }
  }

  async function desactiverProf(prof) {
    const reponse = await demander(
      `Désactiver le compte ${deNom(prof.identifiant)} ? Il ne pourra plus se connecter. Ses classes, ses élèves et leurs progressions sont conservés ; tu pourras le réactiver.`,
      null, {oui: "Désactiver le compte", danger: true});
    if (!reponse) return;
    try {
      await api("profs.desactiver", {prof_id: prof.id});
      await chargerProfs();
      messager("message-profs", `Compte ${deNom(prof.identifiant)} désactivé.`, "ok");
    } catch (erreur) { surErreur(erreur, "message-profs"); }
  }

  async function reactiverProf(prof) {
    try {
      await api("profs.reactiver", {prof_id: prof.id});
      await chargerProfs();
      // Un temporaire expiré ne revient pas avec la réactivation (relecture
      // Codex du lot sécurité, 18/12/2026) — d'après la liste RELUE, pas
      // celle d'avant (deuxième relecture : il a pu expirer entre-temps).
      const relu = profsAffiches.find(autre => autre.id === prof.id);
      if (!relu) { messager("message-profs", `Compte ${deNom(prof.identifiant)} réactivé. Recharge la page pour voir s’il doit recevoir un nouveau mot de passe.`, "ok"); return; }
      messager("message-profs", relu.mdp_temporaire_expire
        ? `Compte ${deNom(prof.identifiant)} réactivé, mais son mot de passe temporaire a expiré : donne-lui-en un nouveau (⋯ → Nouveau mot de passe).`
        : `Compte ${deNom(prof.identifiant)} réactivé : il peut se reconnecter avec son mot de passe.`, "ok");
    } catch (erreur) { surErreur(erreur, "message-profs"); }
  }

  $("ajouter-prof").addEventListener("click", async () => {
    // Pas de mot de passe à choisir : le serveur en tire un temporaire, affiché
    // une fois, que le collègue remplace à sa première connexion. Personne
    // d'autre que lui ne connaît son vrai mot de passe.
    const reponse = await demander(
      "Nouveau professeur. Choisis-lui un identifiant ; tu recevras un mot de passe temporaire à lui transmettre de vive voix, qu'il changera à sa première connexion, dans les 7 jours.",
      [{nom: "identifiant", libelle: "Identifiant", maxlength: 40}], {oui: "Créer le compte"});
    if (!reponse) return;
    try {
      const donnees = await api("profs.ajouter", {identifiant: reponse.identifiant});
      await chargerProfs();
      messager("message-profs",
        `Compte créé pour ${reponse.identifiant.trim()}. Il ne verra aucune classe tant que tu ne lui en auras pas partagé une.`,
        "ok");
      montrerSecret(`Mot de passe temporaire ${deNom(reponse.identifiant.trim())}, à lui transmettre de vive voix. Il ne marche que 7 jours :`,
        donnees.motdepasse);
    } catch (erreur) { surErreur(erreur, "message-profs"); }
  });

  async function supprimerProf(prof) {
    // Un compte qui possède des classes : on dit ce qui part avec, et on
    // propose l'autre voie (désactiver garde tout).
    const classes = prof.classes > 1 ? `ses ${prof.classes} classes` : "sa classe";
    const eleves = `${prof.eleves} élève${prof.eleves > 1 ? "s" : ""}`;
    const question = prof.classes
      ? `Supprimer le compte ${deNom(prof.identifiant)} ET ${classes} (${eleves}, avec leurs codes et leurs progressions) ? Cette action est définitive. Pour garder ${prof.classes > 1 ? "ses classes" : "sa classe"}, désactive plutôt le compte.`
      : `Supprimer le compte ${deNom(prof.identifiant)} ? Cette action est définitive.`;
    const reponse = await demander(question, null, {oui: "Supprimer le compte", danger: true});
    if (!reponse) return;
    try {
      await api("profs.supprimer", {prof_id: prof.id, avec_classes: Boolean(prof.classes)});
      await chargerProfs();
      messager("message-profs", `Compte ${deNom(prof.identifiant)} supprimé.`, "ok");
    } catch (erreur) { surErreur(erreur, "message-profs"); }
  }

  // « Léa B » → prénom « Léa », initiale « B ». Une seule lecture pour la
  // saisie dans le tableau et pour la liste collée.
  function lireNom(texte) {
    const propre = String(texte || "").trim().replace(/\s+/g, " ");
    const morceaux = propre.split(" ");
    return {prenom: morceaux[0] || "", initiale: (morceaux[1] || "").replace(/\./g, "").slice(0, 1)};
  }

  async function nommer(eleve, champ) {
    const {prenom, initiale} = lireNom(champ.value);
    const avant = {prenom: eleve.prenom, initiale: eleve.initiale};
    // Mise à jour optimiste : ce qui vient d'être tapé est vrai tout de suite
    // pour le tableau et pour le papier. En cas de refus du serveur, on remet
    // l'ancien nom et on le dit. Pendant l'appel, aucun redessin (creerFileRedessin).
    eleve.prenom = prenom;
    eleve.initiale = initiale.toUpperCase();
    champ.value = nomAffiche(eleve);
    redessin.debut();
    try {
      await api("eleves.nommer", {eleve_id: eleve.id, prenom, initiale});
      reporterEleve(eleve);
      dessinerPapier();
      messager("message-classe", "", "");
    } catch (erreur) {
      eleve.prenom = avant.prenom;
      eleve.initiale = avant.initiale;
      champ.value = nomAffiche(eleve);
      surErreur(erreur, "message-classe");
    } finally {
      redessin.fin();
    }
  }

  // options.apercu(valeurs) → liste de {numero, code, texte, classe} affichée
  // sous les champs et recalculée à chaque frappe : ce que le bouton va faire,
  // montré AVANT qu'on le fasse.
  //
  // options.oui : le VERBE du geste sur le bouton (« Supprimer cet élève »,
  // « Restaurer cette version »…) ; options.danger : le bouton en rouge, comme
  // la commande qui a ouvert la fenêtre. Lot « textes justes » (24/10/2026) :
  // avant, toutes les fenêtres disaient « Confirmer ». Un test vérifie que
  // chaque appel nomme son geste.
  function demander(texte, champs, options) {
    return new Promise(resolve => {
      $("boite-texte").textContent = texte;
      // Lot K2 : une explication sous la question, en texte normal.
      if (options && options.detail) $("boite-texte").append(el("span", "boite-detail", options.detail));
      const oui = $("boite-oui");
      oui.textContent = (options && options.oui) || "Confirmer";
      oui.className = options && options.danger ? "danger" : "";
      const zone = $("boite-champs");
      zone.textContent = "";
      const lireValeurs = () => {
        const sortie = {};
        (champs || []).forEach(champ => { sortie[champ.nom] = $("boite-" + champ.nom).value; });
        return sortie;
      };
      let apercu = null;
      let rafraichirApercu = () => {};
      if (options && options.apercu) {
        apercu = document.createElement("ul");
        apercu.className = "apercu";
        apercu.id = "boite-apercu";
        rafraichirApercu = () => {
          apercu.textContent = "";
          options.apercu(lireValeurs()).forEach(ligne => {
            const li = document.createElement("li");
            if (ligne.classe) li.className = ligne.classe;
            if (ligne.numero !== undefined) {
              const numero = document.createElement("span");
              numero.className = "numero";
              numero.textContent = ligne.numero + ".";
              li.appendChild(numero);
            }
            if (ligne.code) {
              const code = document.createElement("span");
              code.className = "code";
              code.textContent = ligne.code;
              const fleche = document.createElement("span");
              fleche.textContent = "→";
              li.append(code, fleche);
            }
            const texte = document.createElement("span");
            texte.textContent = ligne.texte;
            li.appendChild(texte);
            apercu.appendChild(li);
          });
        };
      }
      (champs || []).forEach(champ => {
        const etiquette = document.createElement("label");
        etiquette.textContent = champ.libelle;
        etiquette.htmlFor = "boite-" + champ.nom;
        let entree;
        if (champ.multiligne) {
          entree = document.createElement("textarea");
          entree.rows = 8;
          entree.style.width = "100%";
          entree.style.minHeight = "160px";
          entree.style.padding = "8px 12px";
          entree.style.font = "inherit";
          entree.style.border = "2px solid var(--line)";
          entree.style.borderRadius = "10px";
          entree.value = champ.valeur ?? "";
        } else if (champ.options) {
          entree = document.createElement("select");
          champ.options.forEach(option => {
            const choix = document.createElement("option");
            choix.value = option.valeur;
            choix.textContent = option.libelle;
            entree.appendChild(choix);
          });
          entree.value = champ.valeur ?? (champ.options[0] && champ.options[0].valeur) ?? "";
        } else {
          entree = document.createElement("input");
          entree.type = champ.type || "text";
          entree.value = champ.valeur ?? "";
          entree.autocomplete = champ.type === "password" ? "new-password" : "off";
          if (champ.min !== undefined) entree.min = champ.min;
          if (champ.max !== undefined) entree.max = champ.max;
          if (champ.maxlength !== undefined) entree.maxLength = champ.maxlength;
          if (champ.placeholder) entree.placeholder = champ.placeholder;
        }
        entree.id = "boite-" + champ.nom;
        zone.append(etiquette, entree);
      });
      if (apercu) {
        zone.appendChild(apercu);
        zone.addEventListener("input", rafraichirApercu);
        rafraichirApercu();
      }
      const boite = $("boite");
      const fermer = valeur => {
        boite.close();
        // Lot S2, correctif après Codex (point 1) : la question posée
        // (« Supprimer … et toute sa progression ? », avec son prénom) et ses champs
        // quittent le document avec la boîte — plus aucun prénom caché.
        $("boite-texte").textContent = "";
        zone.textContent = "";
        zone.removeEventListener("input", rafraichirApercu);
        $("form-boite").onsubmit = null;
        $("boite-non").onclick = null;
        resolve(valeur);
      };
      $("form-boite").onsubmit = event => {
        event.preventDefault();
        fermer(lireValeurs());
      };
      $("boite-non").onclick = () => fermer(null);
      boite.showModal();
    });
  }

  // Un secret que l'on montre UNE fois : mot de passe temporaire d'un collègue.
  // Il quitte la page au premier des trois : « J'ai noté », fermeture de la
  // boîte, ou deux minutes.
  function montrerSecret(texte, valeur) {
    const boite = $("secret");
    if (!boite) return;
    $("secret-texte").textContent = texte;
    $("secret-valeur").textContent = valeur;
    let minuteur = 0;
    const effacer = () => {
      clearTimeout(minuteur);
      $("secret-valeur").textContent = "";
      $("secret-texte").textContent = "";
      $("secret-note").onclick = null;
      $("secret-copier").onclick = null;
      boite.removeEventListener("close", effacer);
      if (boite.open) { try { boite.close(); } catch (_) {} }
    };
    $("secret-note").onclick = effacer;
    $("secret-copier").onclick = () => {
      try { navigator.clipboard.writeText(valeur); } catch (_) {}
    };
    boite.addEventListener("close", effacer);
    minuteur = setTimeout(effacer, 120000);
    boite.showModal();
  }

  $("ajouter").addEventListener("click", async () => {
    const bouton = $("ajouter");
    if (bouton.disabled) return;
    // Lot « retours de classe » (06/10/2026, décision de Gwenaël) : 25 pour
    // une classe vide (on crée la classe entière), 1 pour une classe qui a
    // déjà ses élèves (on ajoute un élève arrivé en cours d'année).
    const reponse = await demander("Combien d’élèves ajouter à cette classe ?",
      [{nom: "nombre", libelle: "Nombre d’élèves", type: "number", valeur: eleves.length ? "1" : "25", min: 1, max: 60}],
      {oui: "Ajouter"});
    if (!reponse) return;
    const nombre = parseInt(reponse.nombre, 10);
    if (!nombre || nombre < 1 || nombre > 60) {
      messager("message-classe", "Indique un nombre entre 1 et 60.", "erreur"); return;
    }
    // Désactivé pendant l'envoi : un double clic n'ajoute pas deux fois 25 codes.
    bouton.disabled = true;
    try {
      await api("eleves.ajouter", {classe_id: classe.id, nombre});
      await ouvrirClasse(classe.id);
      messager("message-classe", `${nombre} code${nombre > 1 ? "s" : ""} créé${nombre > 1 ? "s" : ""}. Écris les prénoms en face, puis imprime les bandelettes.`, "ok");
    } catch (erreur) { surErreur(erreur, "message-classe"); }
    finally { bouton.disabled = false; }
  });

  // Coller une liste de prénoms : quatre classes de vingt-huit, c'est cent dix
  // saisies à la main. Les prénoms sont attribués DANS L'ORDRE aux élèves qui
  // n'ont pas encore de nom, pris dans l'ordre de la feuille imprimée
  // (ordreDeLaFeuille : les sans-nom y sont rangés par code, jamais par date de
  // création). La boîte montre « code → prénom » avant qu'on confirme.
  function decouperPrenoms(texte) {
    return String(texte || "")
      .split(/[\r\n;,\t]+/)
      .map(morceau => morceau.replace(/\s+/g, " ").trim())
      .filter(Boolean);
  }

  // Les élèves sans prénom, dans l'ordre de la feuille imprimée.
  function sansPrenomDansLOrdre(liste) {
    return ordreDeLaFeuille(liste).filter(eleve => !eleve.prenom);
  }

  // Ce que le collage va faire, ligne par ligne, pour l'aperçu de la boîte.
  function apercuCollage(prenoms, sansNom) {
    if (!prenoms.length) return [{texte: "Colle les prénoms : l’aperçu s’affiche ici.", classe: "vide"}];
    const lignes = prenoms.slice(0, sansNom.length).map((prenom, index) =>
      ({numero: index + 1, code: sansNom[index].code, texte: prenom}));
    if (prenoms.length > sansNom.length) {
      const trop = prenoms.length - sansNom.length;
      lignes.push({texte: `${trop > 1 ? `${trop} prénoms` : "1 prénom"} en trop (${prenoms.slice(sansNom.length).join(", ")}) : ajoute des élèves ou enlève-les.`, classe: "alerte"});
    } else if (prenoms.length < sansNom.length) {
      const reste = sansNom.length - prenoms.length;
      lignes.push({texte: `${reste > 1 ? `${reste} codes restent` : "1 code reste"} sans prénom.`, classe: "vide"});
    }
    return lignes;
  }

  $("coller-prenoms").addEventListener("click", async () => {
    const bouton = $("coller-prenoms");
    if (bouton.disabled) return;
    // Désactivé jusqu'à la fin de la boucle : un double clic ne lance pas deux
    // collages sur les mêmes élèves.
    bouton.disabled = true;
    try {
      // La liste est rechargée AVANT de calculer l'ordre : un prénom saisi
      // entre-temps (autre onglet, collègue en écriture) ne décale pas tout.
      await ouvrirClasse(classe.id);
      const sansNom = sansPrenomDansLOrdre(eleves);
      if (!sansNom.length) {
        messager("message-classe", "Tous les élèves de cette classe ont déjà un prénom. Pour en changer un, écris directement dans la liste.", "erreur");
        return;
      }
      const reponse = await demander(
        `Colle les prénoms, un par ligne, dans l’ordre de la feuille imprimée (numéros 1, 2, 3…). Ils iront ${sansNom.length > 1 ? `aux ${sansNom.length} élèves qui n’ont` : "à l’élève qui n’a"} pas encore de nom. Vérifie l’aperçu avant d’enregistrer.`,
        [{nom: "liste", libelle: "Un prénom par ligne (tu peux ajouter l’initiale : « Léa B »)", multiligne: true}],
        {apercu: valeurs => apercuCollage(decouperPrenoms(valeurs.liste), sansNom), oui: "Enregistrer les prénoms"});
      if (!reponse) return;
      const prenoms = decouperPrenoms(reponse.liste);
      if (!prenoms.length) {
        messager("message-classe", "Aucun prénom trouvé dans ce que tu as collé.", "erreur");
        return;
      }
      if (prenoms.length > sansNom.length) {
        messager("message-classe",
          `Tu as collé ${prenoms.length} prénoms pour ${sansNom.length} élève${sansNom.length > 1 ? "s" : ""} sans nom. Ajoute d’abord des élèves, ou enlève les prénoms en trop.`,
          "erreur");
        return;
      }
      messager("message-classe", "Saisie en cours…", "");
      for (let index = 0; index < prenoms.length; index += 1) {
        const eleve = sansNom[index];
        const {prenom, initiale} = lireNom(prenoms[index]);
        await api("eleves.nommer", {eleve_id: eleve.id, prenom, initiale});
      }
      await ouvrirClasse(classe.id);
      messager("message-classe",
        `${prenoms.length > 1 ? `${prenoms.length} prénoms enregistrés` : "1 prénom enregistré"}. Vérifie-les dans la liste, puis imprime les bandelettes (à distribuer) et la feuille prénom ↔ code (à garder).`,
        "ok");
    } catch (erreur) { surErreur(erreur, "message-classe"); }
    finally { bouton.disabled = false; }
  });

  // « Voir son parcours » (lot 3, « Voir sa fiche » à l'époque) : un billet
  // de lecture, à usage unique, valable deux minutes, glissé dans l'adresse
  // de l'appli à la place du code — le code n'entre plus dans l'historique de
  // ce navigateur. L'onglet est ouvert AVANT d'attendre le serveur (les
  // navigateurs ne laissent ouvrir une fenêtre que dans le geste du clic),
  // puis dirigé vers le parcours. L'adresse reste « #b=…&vue=fiche » : le site
  // et cette page se mettent à jour dans n'importe quel ordre. Lot 5f : c'est
  // « Ouvrir dans un onglet », sous le prénom dans la fenêtre de Défi tables
  // (montrerParcours y montre le même parcours, dans la fenêtre).
  async function voirFiche(eleve, bouton) {
    const fenetre = window.open("about:blank", "_blank");
    if (fenetre) { try { fenetre.opener = null; } catch (_) {} }
    if (bouton) bouton.disabled = true;
    try {
      const r = await api("eleves.fiche", {eleve_id: eleve.id});
      const adresse = `https://mathsgo.re/outils/calcul_mental/defi_tables.html#b=${encodeURIComponent(r.billet)}&vue=fiche`;
      if (fenetre) fenetre.location.href = adresse;
      else window.location.assign(adresse);
    } catch (erreur) {
      if (fenetre) { try { fenetre.close(); } catch (_) {} }
      // Correctif des lots 5 (point 5) : la fenêtre de l'élève est encore
      // ouverte — le message s'y lit (avant, dans le tableau, derrière elle).
      const texte = `Le parcours ${deNom(nomAffiche(eleve) || "cet élève")} n’a pas pu s’ouvrir. ${raisonDe(erreur)}`;
      if ($("fenetre-eleve").open && erreur.statut !== 401) {
        messager("fe-message", texte, "erreur");
        // Au téléphone, la fenêtre défile : le message vient sous les yeux.
        try { $("fe-message").scrollIntoView({block: "nearest"}); } catch (_) {}
      } else if (erreur.statut !== 401 && zoneVisible("message-appli")) {
        // La fenêtre a été fermée pendant l'attente du billet — le message
        // au-dessus du tableau, et la page y remonte s'il est hors de
        // l'écran (lot 5f).
        messager("message-appli", texte, "erreur");
        try { $("message-appli").scrollIntoView({block: "nearest"}); } catch (_) {}
      } else {
        surErreur(erreur, "message-appli");
      }
    } finally {
      if (bouton) bouton.disabled = false;
    }
  }

  async function regenerer(eleve) {
    const reponse = await demander(
      `Donner un nouveau code à ${nomAffiche(eleve) || "cet élève"} ? L’ancien (${eleve.code}) ne marchera plus. La progression est conservée.`,
      null, {oui: "Donner un nouveau code"});
    if (!reponse) return;
    const classeId = classe && classe.id;
    try {
      const donnees = await api("eleves.regenerer", {eleve_id: eleve.id});
      // Troisième relecture Codex : la classe a été relue pendant l'attente
      // (tous les codes changés, par exemple) — cet élève est un objet
      // d'avant, son code peut déjà être dépassé. On ne recopie rien : on
      // relit, et on n'imprime pas avant.
      if (!eleves.includes(eleve)) {
        if (!classeId) return;
        codesARelire.set(classeId, demandeAppli);
        if (!classe || classe.id !== classeId) return;
        const relue = await relireBornee(classeId);
        if (!classe || classe.id !== classeId) return;
        const frais = relue && droitClasse !== "lecture" && eleves.find(autre => autre.id === eleve.id && autre.code);
        messager("message-classe", frais
          ? `Nouveau code donné ; son code est maintenant ${frais.code}. Imprime sa bandelette (menu ⋯).`
          : (relue ? "Nouveau code donné." : "Nouveau code donné, mais la page n’a pas pu relire la classe : recharge-la (F5) avant d’imprimer."), frais || relue ? "ok" : "erreur");
        return;
      }
      eleve.code = donnees.code;
      reporterEleve(eleve, false, true);
      redessin.demander();
      // Les élèves sans prénom sont rangés par code : un seul code nouveau peut
      // décaler les numéros de toute la feuille. On le dit, au lieu de laisser
      // une feuille imprimée cinq minutes plus tôt devenir fausse en silence.
      messager("message-classe",
        `Nouveau code : ${donnees.code}. Imprime sa bandelette (menu ⋯) — et, si des élèves n’ont pas encore de prénom, les numéros ont pu changer : réimprime la feuille prénom ↔ code.`,
        "ok");
    } catch (erreur) { surErreur(erreur, "message-classe"); }
  }

  // « Revenir à… » : la version d'avant le dernier enregistrement, ou la fin
  // de l'une des sept journées gardées par le serveur. Deux boîtes : on
  // choisit, PUIS on confirme en nommant la date choisie — revenir en arrière
  // écrase le travail actuel, cela ne se fait pas d'un seul clic.
  function versionsProposees(eleve) {
    const options = [];
    // (Lot K2, correctif : l'état gardé par « Recommencer à zéro » vient en
    // premier — c'est lui qu'on cherche après une remise à zéro par erreur.)
    const unite = (APPLIS.find(appli => appli.cle === appliAffichee) || APPLIS[0]).unite;
    const libelleJournee = journee => `${journee.remise ? "avant la remise à zéro" : "fin de journée"} du ${jourLisible(journee.jour)} — ${journee.calculs}\u00a0`
      + (journee.calculs > 1 ? unite[1] : unite[0]);
    (eleve.journees || []).filter(journee => journee.remise).forEach(journee => {
      options.push({valeur: journee.jour, libelle: libelleJournee(journee)});
    });
    if (eleve.restaurable) {
      const quand = dateLisible(eleve.maj_le);
      options.push({valeur: "avant",
        libelle: "avant le dernier enregistrement" + (quand ? ` (du ${quand})` : "")});
    }
    // Le compteur de l'activité affichée : « 12 calculs » pour Défi tables,
    // « 13 étapes » pour SPLAT! (le serveur compte ce que lib/applis.php lui dit).
    (eleve.journees || []).filter(journee => !journee.remise).forEach(journee => {
      options.push({valeur: journee.jour, libelle: libelleJournee(journee)});
    });
    return options;
  }

  async function revenirA(eleve) {
    const options = versionsProposees(eleve);
    if (!options.length) {
      messager("message-appli", "Aucune version à restaurer pour cet élève.", "info");
      return;
    }
    const choix = await demander(
      `À quelle version revenir pour ${nomAffiche(eleve) || "cet élève"} ? Le serveur garde la fin de chacune des sept dernières journées.`,
      [{nom: "version", libelle: "Revenir à", options}], {oui: "Suivant"});
    if (!choix) return;
    const choisie = options.find(option => option.valeur === choix.version);
    if (!choisie) return;
    const reponse = await demander(
      `Revenir à « ${choisie.libelle} » pour ${nomAffiche(eleve) || "cet élève"} ? `
      + `La version actuelle devient la « précédente » : tu pourras refaire l’inverse.`,
      null, {oui: "Restaurer cette version"});
    if (!reponse) return;
    try {
      const corps = {eleve_id: eleve.id, appli: appliAffichee};
      if (choix.version !== "avant") corps.jour = choix.version;
      await api("eleves.restaurer", corps);
      await ouvrirClasse(classe.id);
      // Lot serveur B : ce n'est plus seulement « elle la récupérera », c'est
      // « elle l'adoptera ». Depuis que la restauration repose une époque plus
      // haute, un appareil resté ouvert sur l'ancien état ne le rend plus —
      // il se range. La phrase le dit, parce que c'est la question que
      // Gwenaël s'est posée devant l'écran le 06/09.
      messager("message-appli",
        `Version restaurée : ${choisie.libelle}. L’appareil de l’élève adoptera cette version à sa prochaine connexion.`, "ok");
    } catch (erreur) { surErreur(erreur, "message-appli"); }
  }

  // Lot K2 de Défi calcul : « Recommencer Défi calcul à zéro » (le « ⋯ »
  // de la ligne, finirLigne). Le serveur construit le parcours neuf
  // (eleves.recommencer) : la page n'envoie rien d'autre que l'élève et
  // l'appli.
  async function recommencerCalcul(eleve) {
    const nom = nomAffiche(eleve);
    const reponse = await demander(
      `Recommencer Défi calcul à zéro pour ${nom || "l’élève"} ?`, null,
      {oui: `Recommencer à zéro pour ${nom || "l’élève"}`, danger: true,
       detail: "Ses étoiles, sa ceinture et ses séances repartent de zéro, sur tous ses appareils. Pendant 7\u00a0jours, «\u00a0Revenir à…\u00a0» (dans le même menu «\u00a0⋯\u00a0») permet de faire marche arrière."});
    if (!reponse) return;
    try {
      await api("eleves.recommencer", {eleve_id: eleve.id, appli: "defi-calcul"});
      await ouvrirClasse(classe.id);
      messager("message-appli",
        `Défi calcul repart de zéro pour ${nom || "l’élève"}. Son appareil prendra le parcours neuf à sa prochaine connexion ; «\u00a0Revenir à…\u00a0» le défait pendant 7\u00a0jours.`, "ok");
    } catch (erreur) { surErreur(erreur, "message-appli"); }
  }

  async function supprimerEleve(eleve) {
    const reponse = await demander(
      `Supprimer ${nomAffiche(eleve) || "cet élève"} et toute sa progression ? Cette action est définitive.`,
      null, {oui: "Supprimer cet élève", danger: true});
    if (!reponse) return;
    try {
      await api("eleves.supprimer", {eleve_id: eleve.id});
      eleves = eleves.filter(autre => autre.id !== eleve.id);
      reporterEleve(eleve, true);
      redessin.demander();
      messager("message-classe", "Élève supprimé.", "ok");
      // Lot 5b : le dernier élève qui avait une appli en plus est parti — son
      // onglet reste, grisé (poserAppli le redessine, avec sa carte).
      poserAppli();
    } catch (erreur) { surErreur(erreur, "message-classe"); }
  }

  // Le bilan de l'année, montré AVANT d'effacer — jamais enregistré.
  // « Combien sont allés au bout des tables » se compte ici, avec le moteur
  // déjà chargé pour le tableau : le serveur, lui, n'ouvre jamais une
  // progression. Rien de ce bilan ne survit à la suppression ; c'est pour ça
  // que la confirmation dit de le noter maintenant si on y tient.
  function combienAuBoutDesTables(liste) {
    if (!PARCOURS || !PARCOURS.TABLES) return null;
    if (!liste) return null;
    return liste.filter(eleve => eleve.lu.lisible && eleve.lu.acquises.length === PARCOURS.TABLES.length).length;
  }

  // Combien de prénoms sont RÉELLEMENT saisis — pas combien il y a d'élèves.
  // Lot 11 : la confirmation annonçait « Les 3 prénoms … seront supprimés »
  // dans une classe de trois élèves dont deux seulement étaient nommés. Elle
  // promettait d'effacer un prénom qui n'existait pas ; le professeur, lui,
  // relit ce chiffre pour savoir ce qu'il perd.
  function combienDePrenoms() {
    return eleves.filter(eleve => (eleve.prenom || "").trim() !== "").length;
  }

  // Lot « splat-suivi-4 » : le bilan parle des tables, quel que soit l'onglet
  // ouvert. `tables` : les élèves lus pour Défi tables (listeDefiTables) ; null
  // pour une classe sans Défi tables — le bilan dit alors seulement combien
  // d'élèves, et combien se sont entraînés.
  function texteBilanDeLaClasse(tables) {
    const auBout = combienAuBoutDesTables(tables);
    const actifs = (tables || eleves).filter(eleve => eleve.maj_le).length;
    return `${eleves.length} élève${eleves.length > 1 ? "s" : ""}, `
      + `${actifs} entraîné${actifs > 1 ? "s" : ""}`
      + (auBout === null ? "" : `, ${auBout} au bout des tables`);
  }

  // Les élèves de la classe lus pour Défi tables : ceux déjà lus, sinon un
  // appel « tableau » (depuis l'onglet SPLAT!). Classe sans Défi tables, ou
  // serveur qui ne répond pas : null, et le bilan se contente des élèves.
  async function listeDefiTables() {
    if (!applisDeLaClasse().includes("defi-tables")) return null;
    if (tableaux["defi-tables"]) return tableaux["defi-tables"];
    try {
      const donnees = await api("tableau", {classe_id: classe.id, appli: "defi-tables"});
      tableaux["defi-tables"] = elevesLus("defi-tables", donnees.eleves);
      return tableaux["defi-tables"];
    } catch (_) { return null; }
  }

  $("supprimer-classe").addEventListener("click", async () => {
    const bouton = $("supprimer-classe");
    if (bouton.disabled) return;
    const nommes = combienDePrenoms();
    // Depuis l'onglet SPLAT!, la liste de Défi tables peut demander un appel :
    // un second clic pendant ce temps n'ouvre pas une seconde question.
    bouton.disabled = true;
    const tables = await listeDefiTables();
    bouton.disabled = false;
    const reponse = await demander(
      `Supprimer la classe ${classe.libelle} ?\n\n`
      + `Bilan de l’année : ${texteBilanDeLaClasse(tables)}. Note ces chiffres maintenant si tu veux les `
      + `garder : rien n’en sera conservé.\n\n`
      + (nommes === 0 ? "Aucun prénom n’a été saisi. " : (nommes === 1 ? "Le prénom saisi, " : `Les ${nommes} prénoms saisis, `))
      + `${nommes === 0 ? "Les" : "les"} ${eleves.length} code${eleves.length > 1 ? "s" : ""} et toutes les progressions seront `
      + `supprimés. Cette action est définitive — seule la sauvegarde du mois les contient encore.`,
      null, {oui: "Supprimer la classe", danger: true});
    if (!reponse) return;
    bouton.disabled = true;
    const partie = classe.libelle;
    try { await api("classes.supprimer", {classe_id: classe.id}); }
    catch (erreur) { surErreur(erreur, "message-supprimer"); bouton.disabled = false; return; }
    bouton.disabled = false;
    // Correctif des lots 5 (relecture Codex, point 3) : la classe n'existe
    // plus — la page l'oublie TOUT DE SUITE (prénoms, codes, tableaux), même
    // si la suite ne peut pas être lue. Avant, une panne de la liste laissait
    // la classe supprimée à l'écran, utilisable, et « supprimée » effaçait le
    // message de la panne.
    quitterLaClasse();
    // Lot 5d : une autre classe s'ouvre (ou « Crée ta première classe »).
    const dit = `Classe ${partie} supprimée : il n’en reste rien.`;
    if (await allerSansPerdre(dit)) messager(zoneClasses(), dit, "ok");
  });

  // Un menu « ⋯ » se referme au clic ailleurs et dès que la page défile
  // (il est en position fixe : il ne suivrait pas sa ligne).
  document.addEventListener("click", fermerMenus);
  window.addEventListener("scroll", () => fermerMenus(null), true);
  window.addEventListener("resize", () => fermerMenus(null));
  // Serveur pro, lot 5b : « Régler … ». Annuler, ✕ ou Échap ferment sans
  // rien envoyer, sauf pendant un enregistrement (la fenêtre attend sa fin).
  $("regler-annuler").addEventListener("click", () => { if (!reglageEnCours) $("regler").close(); });
  $("regler-croix").addEventListener("click", () => { if (!reglageEnCours) $("regler").close(); });
  $("regler-enregistrer").addEventListener("click", enregistrerRegler);
  $("regler").addEventListener("cancel", evenement => { if (reglageEnCours) evenement.preventDefault(); });
  $("regler").addEventListener("close", fermerRegler);
  // Serveur pro, lot 5c : la fenêtre de l'élève. ‹ › (et les flèches du
  // clavier) passent au voisin dans le tableau ; « Fermer », ✕ (lot 5f) ou
  // Échap la ferment, et elle oublie l'élève. « Ouvrir dans un onglet »
  // (Défi tables) ouvre l'écran Mon parcours par un billet de lecture
  // (voirFiche). Lot 5f : « Revenir à… » n'est plus dans la fenêtre (le « ⋯ »
  // de la ligne).
  $("fe-precedent").addEventListener("click", () => changerEleveDeLaFenetre(-1));
  $("fe-suivant").addEventListener("click", () => changerEleveDeLaFenetre(1));
  $("fe-croix").addEventListener("click", fermerFenetreEleve);
  $("fe-fermer").addEventListener("click", fermerFenetreEleve);
  $("fenetre-eleve").addEventListener("close", surFermetureFenetre);
  $("fenetre-eleve").addEventListener("keydown", evenement => {
    if (evenement.altKey || evenement.ctrlKey || evenement.metaKey) return;
    if (evenement.key === "ArrowLeft") { evenement.preventDefault(); changerEleveDeLaFenetre(-1); }
    else if (evenement.key === "ArrowRight") { evenement.preventDefault(); changerEleveDeLaFenetre(1); }
  });
  $("fe-parcours").addEventListener("click", () => {
    const eleve = eleveDeLaFenetre();
    if (eleve) voirFiche(eleve, $("fe-parcours"));
  });
  // Anzan : « Voir les séances précédentes » et « Imprimer ».
  $("pa-imprimer").addEventListener("click", imprimerParcoursAnzan);
  // Défi calcul (lot 2b) : la fiche de l'élève (fenêtre), la grille (onglet).
  $("dc-imprimer").addEventListener("click", () => imprimerCalcul("eleve"));
  $("dc-imprimer-grille").addEventListener("click", () => imprimerCalcul("grille"));
  $("pa-plus").addEventListener("click", plusDeSeancesAnzan);
  // La recherche : chaque lettre redessine le tableau (la file de redessin :
  // jamais par-dessus un prénom en cours d'enregistrement).
  $("chercher-eleve").addEventListener("input", evenement => {
    recherche = String(evenement.target.value || "").slice(0, 40);
    redessin.demander();
  });

  $("imprimer-bandelettes").addEventListener("click", () => imprimer("bandelettes"));
  $("imprimer-recap").addEventListener("click", () => imprimer("recap"));
  // Lot 5d : « + Nouvelle classe », au bout du menu « 405 ▾ » (avant,
  // « Toutes mes classes »). Le menu se ferme avant la petite fenêtre.
  $("nouvelle-classe").addEventListener("click", () => { fermerMenuClasses(); creerClasse(); });
  $("premiere-classe").addEventListener("click", creerClasse);
  // Correctif des lots 5 (point 3) : « Réessayer », quand la liste ou la
  // classe à ouvrir n'ont pas pu être lues.
  $("reessayer-classe").addEventListener("click", () => { vue = "appli"; allerSansPerdre("", lireDerniereClasse()); });
  // Le menu des classes (serveur pro, lot 5a) : le nom l'ouvre et le ferme ;
  // Échap le ferme et rend la main au nom ; un clic ailleurs le ferme.
  $("bouton-classes").addEventListener("click", () => {
    if ($("menu-classes").hidden) ouvrirMenuClasses(); else fermerMenuClasses(true);
  });
  $("bouton-classes-colle").addEventListener("click", () => {
    if ($("menu-classes").hidden) ouvrirMenuClasses($("bouton-classes-colle")); else fermerMenuClasses(true);
  });
  window.addEventListener("scroll", () => {
    if (menuOuvertPar === $("bouton-classes-colle")) fermerMenuClasses();
    marquerBarreCollee();
  }, {passive: true});
  $("choix-appli").addEventListener("click", evenement => {
    if (evenement.target.closest && evenement.target.closest("button[data-appli]")) remonterALaBarre();
  });
  document.querySelectorAll(".onglets-classe > button").forEach(bouton => bouton.addEventListener("click", remonterALaBarre));
  document.addEventListener("keydown", evenement => {
    if (evenement.key === "Escape" && !$("menu-classes").hidden) { evenement.preventDefault(); fermerMenuClasses(true); }
    if (evenement.key === "Escape" && !$("menu-applis").hidden) { evenement.preventDefault(); fermerMenuApplis(true); }
  });
  document.addEventListener("click", evenement => {
    if (!evenement.target.closest || !evenement.target.closest(".choix-classe, #bouton-classes-colle")) fermerMenuClasses();
    if (!evenement.target.closest || !evenement.target.closest(".choix-appli-menu")) fermerMenuApplis();
  });
  $("bouton-applis").addEventListener("click", () => {
    if ($("menu-applis").hidden) ouvrirMenuApplis(); else fermerMenuApplis(true);
  });
  $("choix-appli").addEventListener("scroll", marquerSuiteOnglets, {passive: true});
  window.addEventListener("resize", () => { if (classe) { marquerBarreCollee(); montrerOngletChoisi(); } });
  // Lot S4b : la liste des prénoms est placée sous ce qu'on a touché ; une
  // autre largeur (la fenêtre, le téléphone tourné) la ferme. Au téléphone,
  // la barre d'adresse qui se cache change la hauteur seulement : elle reste.
  let largeurPop = window.innerWidth;
  window.addEventListener("resize", () => {
    if (window.innerWidth === largeurPop) return;
    largeurPop = window.innerWidth;
    fermerPopEleves();
  });
  $("onglet-eleves").addEventListener("click", ouvrirEleves);
  // Lot S2 : « La classe ».
  $("onglet-classe").addEventListener("click", () => { remonterALaBarre(); ouvrirLaClasse(); });
  // La liste des élèves d'une barre de « Où en est la classe » se ferme d'un
  // clic ailleurs, d'Échap, ou quand la page défile.
  // Lot S4b : un clic DANS la fiche ne la ferme pas (on revient à la liste
  // en fermant la fiche) ; Échap ferme d'abord la fiche ; même chose pour
  // la liste des prénoms d'un « 5 élèves ». La bulle d'une case de
  // compétence se ferme d'un clic ailleurs ou d'Échap.
  // Le chemin du clic est celui du moment où il a eu lieu : un bouton que
  // son propre clic redessine (un jour du calendrier) compte toujours comme
  // « dans la fiche ».
  document.addEventListener("click", evenement => {
    const chemin = typeof evenement.composedPath === "function" ? evenement.composedPath() : [evenement.target];
    const dans = choix => chemin.some(noeud => noeud && typeof noeud.matches === "function" && noeud.matches(choix));
    if (!dans("#pop-eleves, dialog")) fermerPopEleves();
    if (!dans(".dc-case, .detail-monde .et")) cacherBulleCase();
  });
  document.addEventListener("keydown", evenement => {
    if (evenement.key !== "Escape") return;
    cacherBulleCase();
    if (document.querySelector("dialog[open]")) return;
    fermerPopEleves();
  });
  $("onglet-reglages").addEventListener("click", ouvrirReglages);
  // Lot B2 : la carte « Aujourd'hui, dans Mon espace ».
  $("jour-auto").addEventListener("change", () => choisirModeDuJour("auto"));
  $("jour-liste").addEventListener("change", () => choisirModeDuJour("liste"));
  $("jour-aucun").addEventListener("change", () => choisirModeDuJour("aucun"));
  [1, 2, 3].forEach(n => $(`jour-${n}`).addEventListener("change", evenement => choisirEtapeDuJour(n - 1, evenement.target.value)));
  $("jour-enregistrer").addEventListener("click", enregistrerJour);
  // Renommer la classe (lot « Ma classe : réglages ») : classes.modifier avec
  // le seul nom — les activités et leurs réglages ne bougent pas. Le serveur
  // nettoie le nom (espaces, caractères de commande, 40 au plus) ; on affiche
  // celui qu'il a gardé, relu avec la classe.
  $("form-nom-classe").addEventListener("submit", async evenement => {
    evenement.preventDefault();
    if (!classe) return;
    const libelle = $("nom-classe").value.trim();
    if (!libelle) { messager("message-nom", "Donne un nom à la classe.", "erreur"); return; }
    if (libelle === classe.libelle) { messager("message-nom", "", ""); return; }
    const bouton = $("renommer-classe");
    if (bouton.disabled) return;
    bouton.disabled = true;
    try {
      await api("classes.modifier", {classe_id: classe.id, libelle});
      await ouvrirClasse(classe.id);
      $("nom-classe").value = classe.libelle;
      messager("message-nom", `La classe s’appelle maintenant ${classe.libelle}.`, "ok");
    } catch (erreur) { surErreur(erreur, "message-nom"); }
    finally { bouton.disabled = false; }
  });
  document.querySelectorAll("#choix-appli button[data-appli]").forEach(bouton => {
    // Un onglet d'activité sort des Réglages (lot « Ma classe : réglages »).
    bouton.addEventListener("click", () => { vue = "appli"; afficherAppli(bouton.dataset.appli); });
  });
  // Serveur pro, lot 5b : « Régler … » en haut de l'onglet, et les deux
  // boutons de la carte d'un onglet grisé.
  $("regler-appli").addEventListener("click", () => ouvrirRegler(appliAffichee));
  $("af-quelques").addEventListener("click", () => ouvrirRegler(appliAffichee));
  $("af-toute").addEventListener("click", ouvrirATouteLaClasse);
  $("records-plein-ecran").addEventListener("click", ouvrirRecordsPleinEcran);

  // Lot S4c : Coffres, « Depuis le début » ou « Cette semaine ».
  document.querySelectorAll("#periode-coffres button").forEach(bouton => {
    bouton.addEventListener("click", () => choisirPeriodeCoffres(bouton.dataset.periode));
  });
  document.querySelectorAll("th button[data-tri]").forEach(bouton => {
    bouton.addEventListener("click", () => {
      const colonne = bouton.dataset.tri;
      tri = {colonne, sens: tri.colonne === colonne ? -tri.sens : (colonne === "prenom" ? 1 : -1)};
      // Passe par la file : un tri déclenché juste après une saisie de prénom
      // attend la réponse du serveur au lieu d'effacer la correction à l'écran.
      redessin.demander();
    });
  });

  // « + Nouvelle classe » (lot « Ma classe : élèves », 18/10/2026) : la petite
  // fenêtre, puis la classe s'ouvre — sur Élèves, puisqu'elle est vide.
  let creationEnCours = false;
  async function creerClasse() {
    if (creationEnCours) return;
    const reponse = await demander("Nouvelle classe",
      [{nom: "libelle", libelle: "Nom de la classe", maxlength: 40, placeholder: "405"}],
      {oui: "Créer la classe"});
    if (!reponse) return;
    const libelle = String(reponse.libelle || "").trim();
    if (!libelle) { messager(zoneClasses(), "Donne un nom à la classe.", "erreur"); return; }
    // Une création à la fois : deux clics faisaient deux classes du même nom,
    // impossibles à distinguer dans la liste.
    creationEnCours = true;
    try {
      let donnees;
      try { donnees = await api("classes.creer", {libelle, applis: ["defi-tables"]}); }
      catch (erreur) { surErreur(erreur, zoneClasses()); return; }
      // Correctif des lots 5 : le même chemin que les autres (une réponse
      // périmée ne change rien ; une panne se dit avec ce qui a réussi).
      await allerSansPerdre(`La classe ${libelle} est créée.`, donnees.id);
    } finally { creationEnCours = false; }
  }

  $("form-connexion").addEventListener("submit", async event => {
    event.preventDefault();
    messager("erreur-connexion", "", "");
    try {
      const reponse = await fetch("../api/prof.php", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          action: "connexion",
          identifiant: $("identifiant").value,
          motdepasse: $("motdepasse").value
        })
      });
      const donnees = await reponse.json().catch(() => null);
      if (!reponse.ok || !donnees || !donnees.ok) {
        messager("erreur-connexion", (donnees && donnees.erreur) || "Connexion impossible.", "erreur");
        return;
      }
      jeton = donnees.jeton;
      try { sessionStorage.setItem(CLE_JETON, jeton); } catch (_) {}
      $("motdepasse").value = "";
      veille.demarrer(Date.now());
      venaitDeSeConnecter = true;
      demarrer().finally(() => { venaitDeSeConnecter = false; });
    } catch (_) {
      messager("erreur-connexion", "Le serveur ne répond pas.", "erreur");
    }
  });

  // Le rechargement est la seule façon d'être sûr que RIEN n'est resté dans le
  // document — une zone oubliée dans viderZones() ne survit pas à un reload.
  $("deconnexion").addEventListener("click", () => deconnecter({recharger: true}));

  // L'écran du tableau est une autre page : la session et l'instant du dernier
  // geste la suivent (sessionStorage de l'onglet), la classe est dite dans
  // l'ancre — un numéro de classe n'est pas un secret, et le serveur revérifie
  // le droit à chaque appel.
  $("seance-direct").addEventListener("click", () => {
    if (classe) window.location.assign("direct.php#classe=" + encodeURIComponent(classe.id));
  });

  // ---------------------------------------------------------- veille du poste
  // Audit Codex du 07/12/2026, constat 7 : le serveur tient lui aussi les
  // trente minutes, et il ne voit que les appels. Un professeur qui lit son
  // tableau sans rien demander au serveur serait pour lui absent : un geste
  // envoie donc « presence », une fois par minute au plus. Les relectures
  // automatiques (évaluation ouverte) ne comptent pas côté serveur.
  // Un geste reçu pendant la minute d'attente n'est plus perdu (relecture
  // Codex de #1401, constat 7) : « presence » part à la fin de la minute.
  let dernierePresence = Date.now();
  let presenceEnAttente = 0;
  function envoyerPresence() {
    presenceEnAttente = 0;
    if (!jeton || !veille.active()) return;
    dernierePresence = Date.now();
    api("presence").catch(() => {});
  }
  function signalerPresence(maintenant) {
    if (!jeton || !veille.active() || presenceEnAttente) return;
    const attente = 60000 - (maintenant - dernierePresence);
    if (attente <= 0) envoyerPresence();
    else presenceEnAttente = window.setTimeout(envoyerPresence, attente);
  }
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(evenement => {
    window.addEventListener(evenement, () => {
      const maintenant = Date.now();
      veille.geste(maintenant);
      signalerPresence(maintenant);
    }, {capture: true, passive: true});
  });
  function controlerVeille() {
    if (veille.doitFermer(Date.now())) deconnecter({recharger: true, avis: "inactivite"});
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") controlerVeille();
  });
  setInterval(controlerVeille, 60000);

  // ------------------------------------------------------------------ mon compte

  function ouvrirCompte() {
    $("compte-qui").textContent = identifiant ? `Connecté en tant ${queNom(identifiant)}.` : "";
    $("bandeau-temporaire").hidden = !mdpTemporaire;
    messager("message-compte", "", "");
    ["mdp-ancien", "mdp-nouveau", "mdp-confirme"].forEach(id => { $(id).value = ""; });
    montrer("ecran-compte");
    // Lot 5d : Professeurs est ici (avant, sous les tuiles de « Mes classes »).
    // Administrateur seulement — et pas tant que son mot de passe est
    // temporaire : le serveur refuse alors tout le reste.
    const avecProfs = estAdmin && !mdpTemporaire;
    $("bloc-profs").hidden = !avecProfs;
    messager("message-profs", "", "");
    if (avecProfs) chargerProfs();
    $("mdp-ancien").focus();
  }

  $("mon-compte").addEventListener("click", ouvrirCompte);
  // « ‹ Ma classe » : la classe qu'on avait ouverte (lot 5d), sur son tableau
  // — jamais sur ses codes ni ses Réglages : la vue ne se retient pas (lot
  // « Ma classe : élèves »), et ouvrirClasse prendrait la classe pour la
  // « même » et garderait la vue.
  // Correctif des lots 5 (point 4) : une panne se lit sur Mon compte, et
  // « Ma classe » reste là pour réessayer.
  $("retour-compte").addEventListener("click", () => { vue = "appli"; allerSansPerdre("", classe && classe.id); });

  $("form-motdepasse").addEventListener("submit", async event => {
    event.preventDefault();
    const ancien = $("mdp-ancien").value;
    const nouveau = $("mdp-nouveau").value;
    // La même règle que le serveur, et comptée pareil : en OCTETS (M-03).
    // `nouveau.length` compte des caractères — « é » en vaut un ici, deux pour
    // bcrypt. Un contrôle en caractères laisserait donc passer une phrase que
    // le serveur refuse, et la collègue verrait un message venu d'ailleurs.
    const octets = new TextEncoder().encode(nouveau).length;
    if (octets < 12) { messager("message-compte", "Le nouveau mot de passe doit faire 12 à 72 caractères : celui-ci est trop court.", "erreur"); return; }
    if (octets > 72) { messager("message-compte", "Le nouveau mot de passe doit faire 12 à 72 caractères : celui-ci est trop long (les lettres accentuées comptent double).", "erreur"); return; }
    if (nouveau !== $("mdp-confirme").value) { messager("message-compte", "Les deux saisies du nouveau mot de passe ne sont pas identiques.", "erreur"); return; }
    try { await api("profs.motdepasse", {ancien, nouveau}); }
    catch (erreur) { surErreur(erreur, "message-compte"); return; }
    mdpTemporaire = false;
    ["mdp-ancien", "mdp-nouveau", "mdp-confirme"].forEach(id => { $(id).value = ""; });
    vue = "appli";
    // Correctif des lots 5 (point 10) : la classe du lien « #classe=… » par
    // lequel il est arrivé, gardée pendant le changement obligatoire, passe
    // d'abord (si elle est dans SA liste) ; elle ne sert qu'une fois.
    const duLien = classeApresMotDePasse;
    classeApresMotDePasse = 0;
    const dit = "Mot de passe changé. Tes autres appareils sont déconnectés.";
    if (await allerSansPerdre(dit, duLien, classe && classe.id, lireDerniereClasse())) messager(zoneClasses(), dit, "ok");
  });

  // Retour du tableau de la séance en direct (17/10/2026) : « Ma classe » y
  // ramène dans LA classe (direct.php#classe=… → ./#classe=…). L'ancre est
  // effacée aussitôt : un rechargement ne la rejoue pas. Une classe absente
  // de la liste (supprimée, partage retiré) n'ouvre rien : allerDansUneClasse
  // passe à la suivante (lot 5d).
  function classeDemandee() {
    const demandee = Number((/(?:^|[#&])classe=(\d+)/.exec(window.location.hash) || [])[1]) || 0;
    if (window.location.hash) {
      try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch (_) {}
    }
    return demandee;
  }

  // Une seule porte d'entrée : on demande qui on est (et si on est administrateur),
  // puis une classe s'ouvre (lot 5d : plus d'écran « Mes classes »).
  function demarrer() {
    veille.reprendre(Date.now());
    // Correctif des lots 5 (point 1) : « moi » demandé avant une déconnexion
    // ne touche plus à la page.
    const depart = generation;
    return api("moi").then(donnees => {
      if (depart !== generation) return undefined;
      identifiant = donnees.identifiant;
      $("qui").textContent = donnees.identifiant;
      estAdmin = Boolean(donnees.admin);
      directPermis = donnees.direct === true;
      mdpTemporaire = Boolean(donnees.mdp_temporaire);
      // Correctif des lots 5 (point 10) : l'ancre est lue (et effacée) AVANT
      // le mot de passe temporaire — elle sert une fois, après son changement.
      const duLien = classeDemandee();
      if (mdpTemporaire) { classeApresMotDePasse = duLien; ouvrirCompte(); return undefined; }
      // Une panne de la liste ou du tableau n'est pas une session finie :
      // « Ta classe n'a pas pu s'ouvrir », avec « Réessayer » (point 3).
      return allerSansPerdre("", duLien, lireDerniereClasse());
    }).catch(erreur => {
      if (depart !== generation) return;
      deconnecter({silencieux: true});
      if (!erreur) return;
      // Un refus juste après avoir tapé son mot de passe n'est PAS une session
      // expirée : c'est que le serveur n'a pas reçu le jeton qu'il vient de
      // donner. On le dit, au lieu de renvoyer l'utilisateur à un écran muet.
      if (erreur.statut === 401) {
        if (!venaitDeSeConnecter) return;
        messager("erreur-connexion",
          "Le serveur n'a pas gardé ta connexion. Préviens Gwenaël : le jeton de session ne lui parvient pas.",
          "erreur");
        return;
      }
      messager("erreur-connexion", erreur.message || "Le serveur ne répond pas.", "erreur");
    });
  }

  const avis = lireAvis();
  if (avis) messager("erreur-connexion", avis, "erreur");
  if (jeton) {
    // Poste partagé : on décide AVANT d'afficher quoi que ce soit. Si la page
    // a été laissée plus de 30 minutes, le jeton part et l'écran de connexion
    // s'affiche — celui qui trouve l'onglet ne voit jamais les classes.
    veille.reprendre(Date.now());
    if (veille.doitFermer(Date.now())) deconnecter({recharger: true, avis: "inactivite"});
    else demarrer();
  }
})();
</script>
</body>
</html>
