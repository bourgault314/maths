<?php
// Page d'information de l'espace élève : confidentialité, mentions légales,
// licence, contact — écrite POUR UN ÉLÈVE, et sans une seule porte de sortie.
//
// Pourquoi elle existe (08/09/2026). L'espace élève renvoyait vers
// mathsgo.re/confidentialite.html, une page écrite pour un visiteur du site :
// elle parle de cookies, de mesure d'audience et de tous les jeux, elle dit
// « maths&go ne crée pas de compte élève » à un enfant qui, lui, a
// l'impression d'être connecté quelque part, et son bouton « Retour à
// l'accueil » le déposait sur l'accueil du site. Un élève entré par son code
// ne doit jamais quitter son espace : tout ce qui le concerne est donc redit
// ici, dans ses mots, avec un seul bouton — retour chez lui.
//
// Refaite le 24/12/2026 avec Gwenaël (« mettre les choses importantes pour les
// élèves, pour les parents ») : quatre lignes pour l'élève, sans rien à
// ouvrir ; TOUT le détail, une seule fois, sous « Pour les parents ». Ce que
// l'information aux familles doit dire (quoi, pourquoi, qui, combien de temps,
// comment faire effacer) est là : une donnée de plus au serveur, c'est une
// phrase de plus ici. confidentialite.html, sur le site, renvoie à cette page.
//
// En haut, « Installer l'appli » : un simple lien vers Mon espace, qui montre
// les gestes (index.php, #installer). Pas ici : le téléphone garde l'adresse de
// la page ouverte, et l'icône mènerait à Infos. Caché sur ordinateur.
//
// Aucun lien ne sort d'ici : les adresses du site (confidentialité complète,
// licence) sont écrites en TEXTE. Un test le vérifie.
require_once __DIR__ . '/lib/entetes.php';
header('Content-Type: text/html; charset=utf-8');
// Mêmes en-têtes que la page d'accueil : politique de contenu, no-store.
// Cette page n'a aucun script — le nonce n'a rien à porter, la politique est
// envoyée quand même.
entetes_page();
// Serveur pro, lot 7 (31/10/2026) : la charte commune, chargée AVANT le
// style de la page, avec son empreinte dans l'adresse (comme Mon espace).
$charte = __DIR__ . '/suivi.css';
$versionCharte = is_file($charte) ? substr(md5_file($charte), 0, 10) : '0';
$nunito = __DIR__ . '/polices/nunito-latin-wght-normal.woff2';
$versionNunito = is_file($nunito) ? substr(md5_file($nunito), 0, 10) : '0';
$nunitoExt = __DIR__ . '/polices/nunito-latin-ext-wght-normal.woff2';
$versionNunitoExt = is_file($nunitoExt) ? substr(md5_file($nunitoExt), 0, 10) : '0';
?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="Ce que l’espace élèves de maths&go enregistre, et qui peut le voir.">
<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<title>Infos et confidentialité | maths&amp;go</title>
<link rel="stylesheet" href="suivi.css?v=<?= htmlspecialchars($versionCharte, ENT_QUOTES) ?>">
<style>
  /* Le visage de Mon espace (24/12/2026) : Nunito, le bleu du ciel en haut,
     des ronds de couleur. */
  @font-face { font-family: "Nunito"; font-style: normal; font-display: swap; font-weight: 200 1000;
    src: url(polices/nunito-latin-wght-normal.woff2?v=<?= htmlspecialchars($versionNunito, ENT_QUOTES) ?>) format("woff2");
    unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
  @font-face { font-family: "Nunito"; font-style: normal; font-display: swap; font-weight: 200 1000;
    src: url(polices/nunito-latin-ext-wght-normal.woff2?v=<?= htmlspecialchars($versionNunitoExt, ENT_QUOTES) ?>) format("woff2");
    unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF; }
  body { --sans: "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-family: var(--sans); font-weight: 600;
         background: #fbfcfe linear-gradient(180deg, #d3eaff 0, #fbfcfe 560px) no-repeat; }
  /* iPhone (iOS 26 et 27), page ouverte par l'icône : le téléphone floute le
     haut de l'écran quand rien d'opaque n'y est posé, et « Bonjour » avec
     (Gwenaël, 24/12/2026). Une bande fixe, de la couleur du fond, l'enlève. */
  .haut-net { display: none; }
  @media (hover: none) and (pointer: coarse) { .haut-net { display: block; position: fixed; top: 0; left: 0; right: 0; z-index: 3; height: 12px; background: #d3eaff; } }
  main.etroit { max-width: 652px; padding: 14px 16px 36px; }
  .haut { display: flex; align-items: center; gap: 12px; margin: 0 0 16px; }
  .retour { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: #fff; color: var(--blue); box-shadow: 0 2px 8px rgba(5, 47, 103, .1); }
  .retour svg { width: 22px; height: 22px; }
  .retour:focus-visible, .installer a:focus-visible { outline: 3px solid var(--blue-dark); outline-offset: 2px; }
  h1 { margin: 0; font: 800 26px/1.15 var(--sans); letter-spacing: -.015em; color: var(--blue-dark); }
  h2 { margin: 24px 4px 10px; font: 800 18px/1.3 var(--sans); color: var(--blue-dark); }
  .bloc { background: #fff; border-radius: 22px; box-shadow: 0 2px 6px rgba(5, 47, 103, .03), 0 14px 34px rgba(5, 47, 103, .07); overflow: hidden; }
  .bloc + .bloc { margin-top: 12px; }
  .bloc strong { display: block; font: 800 17px/1.25 var(--sans); color: var(--blue-dark); }
  .bloc small { display: block; margin-top: 1px; font: 600 15px/1.35 var(--sans); color: #51647d; }
  .installer { display: flex; align-items: center; gap: 14px; padding: 16px; }
  .installer img { flex: none; width: 62px; height: 62px; border-radius: 15px; box-shadow: 0 4px 10px rgba(8, 40, 90, .22); }
  .installer span { flex: 1; min-width: 0; }
  .installer a { flex: none; display: grid; place-items: center; min-height: 46px; padding: 0 18px; border-radius: 99px; background: var(--blue); color: #fff; font: 800 16px/1 var(--sans); text-decoration: none; }
  @media (max-width: 359px) { .installer small { display: none; } }
  /* Téléphone et tablette seulement, et pas une fois l’icône posée. */
  @media (hover: hover) and (pointer: fine), (display-mode: standalone) { .installer { display: none; } }
  .lignes { list-style: none; margin: 0; padding: 0; }
  .lignes li, summary { display: flex; align-items: center; gap: 14px; padding: 13px 16px; }
  .lignes li + li { border-top: 1px solid var(--filet-doux); }
  .lignes span, summary span { flex: 1; min-width: 0; }
  .rond { flex: none; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 50%; color: #fff; }
  .rond svg { width: 25px; height: 25px; }
  .cle { background: linear-gradient(160deg, #0b67b2, #063f86); }
  .garde { background: linear-gradient(160deg, #ffa347, #f07a12); }
  .oeil { background: linear-gradient(160deg, #26c7a7, #078f80); }
  .bouclier { background: linear-gradient(160deg, #f0705f, #d53a30); }
  .parents { background: linear-gradient(160deg, #26b5c7, #067184); }
  summary { min-height: 48px; list-style: none; cursor: pointer; }
  summary::-webkit-details-marker { display: none; }
  summary::after { content: ""; flex: none; width: 10px; height: 10px; margin-right: 4px; border: solid #8ea1b8; border-width: 0 2.5px 2.5px 0; transform: translateY(-3px) rotate(45deg); }
  details[open] > summary::after { transform: translateY(3px) rotate(225deg); }
  summary:focus-visible { outline: 3px solid var(--blue); outline-offset: -3px; border-radius: 22px; }
  .detail { padding: 0 18px 20px; }
  .detail h3 { margin: 18px 0 6px; font: 800 17px/1.3 var(--sans); color: var(--blue-dark); }
  .detail h3:first-child { margin-top: 4px; }
  .detail p { margin: 0 0 10px; font-size: 15.5px; line-height: 1.5; }
  .detail p:last-child { margin-bottom: 0; }
  .discret strong { font-weight: 700; font-size: 15px; color: #51647d; }
  .discret .detail p { color: #51647d; font-size: 14.5px; margin: 0 0 4px; }
  /* Une cible tapable au doigt (44 px de haut) même dans le petit texte. */
  .discret a { display: inline-block; padding: 11px 2px; font-weight: 700; }
</style>
</head>
<body>
<div class="haut-net" aria-hidden="true"></div>
<main class="etroit">
  <div class="haut">
    <a class="retour" href="./" aria-label="Retour à mon espace"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7"/></svg></a>
    <h1>Infos et confidentialité</h1>
  </div>

  <section class="bloc installer">
    <img src="apple-touch-icon.png" width="62" height="62" alt="">
    <span><strong>Installer l’appli</strong><small>maths&amp;go sur ton écran d’accueil</small></span>
    <a href="./#installer" aria-label="Installer l’appli">Installer</a>
  </section>

  <h2>Ton espace, en clair</h2>
  <ul class="bloc lignes">
    <li><i class="rond cle"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4.5"/><path d="M11.3 11.7L20 3M16 7l3 3"/></svg></i><span><strong>Ton code</strong><small>Il ouvre ton espace. Garde-le pour toi, et déconnecte-toi si l’appareil sert à d’autres.</small></span></li>
    <li><i class="rond garde"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20v-7M12 20V4M19 20v-11"/></svg></i><span><strong>Ce qu’on garde</strong><small>Ton prénom, tes progrès, tes erreurs et ton temps de travail, pour t’aider.</small></span></li>
    <li><i class="rond oeil"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></i><span><strong>Qui le voit</strong><small>Ton professeur, et les collègues à qui il ouvre ta classe.</small></span></li>
    <li><i class="rond bouclier"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8l8 3v6c0 5-3.4 8-8 9.6C7.4 19.800 4 16.800 4 11.800v-6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/></svg></i><span><strong>Pas de pub, pas de cookie</strong><small>Et tes progrès sont effacés après la fin de l’année.</small></span></li>
  </ul>

  <h2>Pour les parents</h2>
  <details class="bloc" id="parents">
    <summary><i class="rond parents"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.500" cy="7.500" r="3.500"/><circle cx="17" cy="10" r="2.500"/><path d="M2.500 20c0-4 2.500-6.500 6-6.500s6 2.500 6 6.500M16 15c3 0 5.500 1.500 5.500 5"/></svg></i><span><strong>Tout le détail</strong><small>Ce qui est gardé, qui le voit, comment l’effacer.</small></span></summary>
    <div class="detail">
      <h3>À quoi ça sert</h3>
      <p>Le professeur de mathématiques suit le travail de sa classe et voit ce qu’il faut retravailler. Ce suivi est mis en place dans le cadre du collège.</p>
      <p>L’élève entre avec un code de 6 caractères. Ce n’est pas un compte : il n’y a pas d’identifiant, pas de mot de passe, pas d’adresse mail.</p>

      <h3>Ce qui est gardé</h3>
      <p>Le prénom et l’initiale du nom (écrits par le professeur), la classe, la progression dans chaque activité et le jour de la dernière activité. Pas de nom de famille, pas d’adresse.</p>
      <p>Dans chaque activité : les jours de travail et le nombre de réussites. Dans Défi calcul et Défi conversions, le temps de travail de chaque jour aussi.</p>
      <p>Pour Défi calcul et Défi conversions, sont conservées au plus les 100 dernières erreurs de chaque appli, avec la réponse de l’élève et la bonne réponse, afin que le professeur voie ce qu’il faut retravailler.</p>
      <p>Pour Défi calcul et Défi conversions, on garde aussi le journal des étoiles : le jour où l’élève gagne, perd ou regagne une étoile, la rate quand elle revient, rate un essai ou arrête une leçon. Quand le journal est plein, les jours les plus anciens partent.</p>
      <p>Dans ces deux applis, on garde aussi, pour chaque étoile, les types de questions réussis ou à revoir dans « J’apprends ». Tout s’efface quand l’étoile est perdue.</p>
      <p>Dans Mon boulier, on garde les 2 000 dernières questions : le jour et l’heure, l’activité, le nombre demandé, les réponses fausses, l’aide demandée, les chiffres écrits à l’envers et, quand l’enfant construit un nombre, combien de fois il a poussé des billes, afin de voir quels nombres retravailler. On garde aussi ses évaluations (le jour et l’heure, la note, et pour chaque question le nombre demandé et la réponse), et le nombre de questions et de réussites de chaque jour et, pour « Le nombre du jour », la carte en cours, les nombres déjà donnés et, pour chaque compétence revue, le jour et l’heure de la dernière fois, réussie ou ratée, le jour de la dernière réussite et de l’échec d’avant, et quand elle revient. Ni la voix, ni les chiffres tracés au doigt.</p>
      <p>Pour les cours, seul le jour de la dernière ouverture de chaque fiche est conservé : ni le nombre d’ouvertures, ni le temps passé.</p>

      <h3>Pendant une évaluation</h3>
      <p>Pendant une évaluation des tables ou une séance en direct, les réponses et l’heure où l’élève commence sont gardées le temps que le professeur les récupère, puis effacées au plus tard le lendemain.</p>
      <p>Pour une évaluation de Défi calcul, on garde les scores, ceux des entraînements comme celui de l’évaluation, et pour chaque calcul : le calcul, la réponse, la bonne réponse et le temps mis. Seul le détail des dix derniers entraînements est gardé. Tout part quand le professeur efface l’évaluation, et au plus tard à la fin de l’année scolaire.</p>

      <!-- Solèy (étape 3, 18/12/2026) : ce que le jeu de fractions garde, tel
           qu'il l'envoie (lib/applis.php, ses clés). -->
      <h3 id="soley">Dans Solèy, le jeu de fractions</h3>
      <p>Ce que Solèy garde : pour chaque niveau, le jour où il a été ouvert, réussi et joué pour la dernière fois, les dix premiers jours de jeu avant la réussite, le meilleur nombre de fruits, le plus petit nombre de pièces et si le coup de pouce a été ouvert. On garde aussi les points de cours vus, les jours de jeu avec le nombre de victoires et de niveaux réussis, et le jour de la dernière victoire. Jamais l’heure.</p>
      <p>Jusqu’à la première réussite d’un niveau, puis jusqu’à ce que l’élève ait tous ses fruits, on garde le nombre de pièces posées et la durée de jeu. Ces mesures servent à juger la difficulté des niveaux : le professeur les lit en totaux, toutes ses classes ensemble, sans prénom.</p>
      <p>Un élève peut proposer un niveau qu’il a inventé, avec un titre et un pseudo qu’il écrit. Il ne doit y mettre ni son vrai prénom, ni un nom. Sont gardés le niveau, son titre, le pseudo, le jour de l’envoi et la réponse du professeur, qui lit tout avant que le niveau paraisse. Le niveau accepté est vu, avec son titre et son pseudo, par les élèves du professeur ou par tout le site. Le vrai prénom n’est montré qu’au professeur, et à un collègue avec qui il partage la classe.</p>
      <p>L’élève peut enlever son niveau quand il veut. Un niveau refusé est effacé au bout de 90 jours ; ce qui est en attente ou refusé part avec l’élève. Un niveau accepté reste d’une année à l’autre, sans plus aucun lien avec l’élève ; le professeur, ou l’administrateur si le niveau est ouvert à tout le site, peut le retirer à tout moment.</p>
      <p>Quand un élève joue au niveau d’un autre, on garde s’il l’a essayé et réussi, sans date ; l’auteur n’en voit que le nombre. L’élève peut aussi copier le lien d’un niveau pour un camarade : ce lien ne porte ni le titre, ni le pseudo.</p>

      <h3>Qui peut le voir</h3>
      <p>Le professeur de mathématiques, et les collègues à qui ce professeur ouvre la classe.</p>
      <p>Et toute personne qui connaît le code : vous pouvez donc regarder avec votre enfant, mais ce code ne se prête pas. Si quelqu’un d’autre l’a, le professeur en donne un nouveau, et l’ancien ne marche plus.</p>
      <p>Dans Défi tables, si la classe a les records, le meilleur temps de l’élève apparaît dans un classement que voient les élèves des classes du professeur. Le nom y est « Mystère », sauf si votre enfant choisit d’afficher son prénom (suivi de l’initiale du nom si un autre élève a le même prénom).</p>

      <h3>Où, et combien de temps</h3>
      <p>Sur un serveur hébergé par OVH, en France. Une copie de la progression reste aussi sur l’appareil utilisé, sans le code ni le prénom.</p>
      <p>Tout est effacé à partir du 1er août qui suit l’année scolaire, dès que la classe n’a plus servi depuis trois semaines (sauf les niveaux de Solèy acceptés). Pour pouvoir réparer une erreur, on garde aussi l’état de la progression des sept derniers jours, et une copie de secours chiffrée chaque mois, trois mois au plus.</p>
      <p>Cet espace ne pose aucun cookie, n’affiche pas de publicité et ne suit pas les visites. Le code reste dans la mémoire de l’onglet, jamais dans l’adresse de la page. L’appareil retient aussi la réponse à « Mettre maths&amp;go sur ton écran d’accueil ? ».</p>

      <h3>Corriger ou effacer</h3>
      <p>Pour voir, corriger ou faire effacer ces données, à tout moment, adressez-vous au professeur de mathématiques de votre enfant. En cas de désaccord, vous pouvez aussi saisir la CNIL (cnil.fr).</p>
      <p>Le texte complet de la politique de confidentialité de maths&amp;go est à l’adresse mathsgo.re/confidentialite.html</p>
    </div>
  </details>

  <details class="bloc discret">
    <summary><span><strong>Mentions légales et contact</strong></span></summary>
    <div class="detail">
      <p>Éditeur et directeur de la publication : Gwenaël Bourgault, à titre non professionnel.</p>
      <!-- Le seul lien cliquable de la page qui ne reste pas dans l'espace, et il
           ne fait sortir personne : « mailto: » ouvre l'application de messagerie
           de l'appareil, la page reste ouverte derrière. L'objet est pré-rempli
           pour que Gwenaël voie d'où vient le message. -->
      <p>Contact : <a href="mailto:gwenael@mathsgo.re?subject=Espace%20%C3%A9l%C3%A8ves%20maths%26go">gwenael@mathsgo.re</a></p>
      <p>Hébergeur de cet espace : OVH SAS, 2 rue Kellermann, 59100 Roubaix, France.</p>
      <p>Les contenus de maths&amp;go sont publiés sous licence CC BY-NC-SA 4.0 (mathsgo.re/licence.html).</p>
      <p>Une question sur ton espace ? Demande à ton professeur.</p>
    </div>
  </details>
</main>
</body>
</html>
