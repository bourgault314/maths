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
// Les faits (ce qui est enregistré, où, pour combien de temps) sont ceux du
// paragraphe « Le suivi de classe, sur code » de confidentialite.html : cette
// page-ci ne dit rien de plus, ni rien d'autre. Si l'un des deux textes
// change, l'autre doit suivre.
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
<title>Ton espace, en clair | maths&amp;go</title>
<link rel="stylesheet" href="suivi.css?v=<?= htmlspecialchars($versionCharte, ENT_QUOTES) ?>">
<style>
  /* Serveur pro, lot 7 (31/10/2026) : la charte (suivi.css) donne les
     couleurs, le texte, l'en-tête, la carte et le bouton. Côté élève, les
     titres restent GRAS (choix de Gwenaël, 31/10/2026). */
  body { line-height: 1.6; }
  h1 { font-weight: 700; line-height: 1.15; }
  .sous-titre { margin: 0 0 22px; color: var(--muted); }
  .carte > h2:first-child { margin: 0 0 8px; font-weight: 700; }
  .carte p { margin: 0; }
  .carte p + p { margin-top: 8px; }
  .carte + .carte { margin-top: 12px; }
  /* Le bloc des parents s'adresse à quelqu'un d'autre : il se repère d'un coup
     d'œil, et c'est le seul qui se lit au vouvoiement. */
  .parents { border-left: 5px solid var(--teal); background: var(--teal-pale); }
  .parents > h2:first-child { color: var(--teal-texte); }
  /* Les trois blocs administratifs : plus discrets, parce qu'un élève n'a pas
     besoin de les lire pour comprendre son espace. Ils doivent être là, pas
     au premier plan. */
  .administratif { color: var(--muted); font-size: var(--texte-secondaire); }
  .administratif > h2:first-child { font: 700 var(--texte)/1.4 var(--sans); color: var(--muted); }
  .administratif p + p { margin-top: 4px; }
  /* Une cible tapable au doigt (44 px de haut) même dans le petit texte. */
  .administratif a { display: inline-block; padding: 11px 2px; font-weight: 700; }
  /* Le seul geste de la page. En bas, centré, et il ramène chez soi. */
  .retour { display: flex; width: fit-content; max-width: 100%; margin: 24px auto 0; white-space: normal; }
</style>
</head>
<body>
<div class="barre"></div>
<header class="entete">
  <img src="mathsgo-logo.png" alt="maths&go">
</header>

<main class="etroit">
  <h1>Ton espace, en clair</h1>
  <p class="sous-titre">Ce qui est enregistré quand tu travailles ici, et qui peut le voir.</p>

  <section class="carte">
    <h2>Ton code, ton espace</h2>
    <p>Ton professeur t’a donné un code de 6 caractères. Ce code ouvre ton espace : il te montre les activités de ta classe et il envoie ta progression à ton professeur. Ce n’est pas un compte : il n’y a pas d’identifiant, pas de mot de passe, pas d’adresse mail.</p>
    <p>Quand tu fermes l’onglet ou que tu cliques sur « Se déconnecter », l’espace se referme. Si tu es sur un ordinateur ou une tablette que d’autres utilisent, clique sur « Se déconnecter » quand tu as fini.</p>
  </section>

  <section class="carte">
    <h2>Ce qui est enregistré</h2>
    <p>Ton prénom et l’initiale de ton nom (écrits par ton professeur), ta classe, ta progression dans chaque activité, et le jour de ta dernière activité. Rien d’autre : pas ton nom de famille, pas d’adresse.</p>
    <p>Dans chaque activité, ta progression, ce sont aussi les jours où tu travailles et le nombre de tes réussites.</p>
    <p>Dans Défi calcul, on garde jusqu’à 100 de tes derniers calculs ratés : ton professeur peut voir le calcul, ta réponse et la bonne réponse, quand l’appli sait les écrire. On garde aussi le journal de tes étoiles, pour t’aider à progresser : le jour où tu gagnes, perds ou regagnes une étoile, où tu rates un « Je tente » ou un retour, et où tu arrêtes « J’apprends ». Quand le journal est plein, les jours les plus anciens partent.</p>
    <p>Dans Défi conversions, on garde jusqu’à 100 de tes dernières réponses fausses : ton professeur peut voir la question, ta réponse et la bonne réponse, quand l’appli sait les écrire.</p>
    <p>Dans « Mes cours », seulement le jour où tu as ouvert chaque fiche pour la dernière fois : pas combien de fois, ni combien de temps.</p>
    <p>Pendant une évaluation des tables ou une séance en direct, tes réponses et l’heure où tu commences sont gardées le temps que ton professeur les récupère, puis effacées au plus tard le lendemain.</p>
    <p>Dans Défi calcul, quand ton professeur ouvre une évaluation, on garde tes scores, ceux de tes entraînements comme celui de l’évaluation, et pour chaque calcul : le calcul, ta réponse, la bonne réponse et le temps que tu as mis. Ton professeur et toi voyez ainsi ce qu’il reste à travailler. Seul le détail de tes dix derniers entraînements est gardé. Tout part quand ton professeur efface l’évaluation, et au plus tard à la fin de l’année scolaire.</p>
    <p>Tout est effacé à la fin de l’année scolaire. C’est à partir du 1er août, quand ta classe n’a plus servi depuis trois semaines. Tu peux aussi demander à ton professeur de l’effacer avant.</p>
    <p>Une copie de secours, chiffrée, est faite chaque mois. On garde les trois dernières : ce qui est effacé disparaît aussi des copies au bout de trois mois au plus.</p>
  </section>

  <!-- Solèy (étape 3, 18/12/2026) : ce que le jeu de fractions garde, mot
       pour mot ce qu'il envoie (lib/applis.php, ses clés). -->
  <section class="carte" id="soley">
    <h2>Ce que Solèy garde</h2>
    <p>Dans Solèy, on garde pour chaque niveau : le jour où tu l’as ouvert, le jour où tu l’as réussi, ton meilleur nombre de fruits, ton plus petit nombre de pièces, le jour de ton dernier passage, les jours de jeu avant de le réussir (les dix premiers), si tu as ouvert le coup de pouce, et, jusqu’à ta première réussite, combien de pièces tu as posées et combien de temps tu as joué. Ces deux nombres servent à savoir si le niveau est trop dur, pas à te noter. On garde aussi les points de cours que tu as vus (le jour de la première fois), chaque jour de jeu, avec le nombre de victoires et de nouveaux niveaux réussis, et le jour de ta dernière victoire.</p>
    <p>Rien d’autre : ni l’heure, ni la place de tes pièces, ni tes essais un par un. Pas de nom de famille non plus.</p>
    <p>Si tu inventes un niveau et que tu le proposes, on garde ce niveau (son plateau, son dessin, ta difficulté), le titre et le pseudo que tu écris, le jour où tu l’envoies et la réponse de ton professeur. N’écris ni ton vrai prénom, ni ton nom, ni ceux d’un camarade. Personne ne le voit sur le site avant que ton professeur l’accepte. Tu peux aussi donner toi-même le lien d’un niveau à un camarade : ce lien ne dit ni ton titre ni ton pseudo. Ensuite, on voit ton niveau, son titre et ton pseudo : les élèves de ton professeur, ou tout le site. Ton vrai prénom n’est montré qu’à ton professeur, et à un collègue avec qui il partage ta classe. Tu peux enlever ton niveau quand tu veux. Un niveau accepté reste d’une année à l’autre, avec son titre et ton pseudo, même après ton départ. Quand tu joues au niveau d’un autre, on garde si tu l’as essayé et si tu l’as réussi. Son auteur voit combien d’élèves l’ont fait, jamais qui.</p>
    <p>Ton professeur choisit quand Solèy s’ouvre : toujours, après ton travail dans Défi calcul ou Défi tables, ou quand il l’ouvre lui-même. Quand Solèy est fermé, ta tuile le dit, et rien n’est envoyé.</p>
  </section>

  <section class="carte">
    <h2>Qui peut le voir</h2>
    <p>Ton professeur, et les collègues à qui ton professeur ouvre ta classe.</p>
    <p>Et toute personne qui connaît ton code : c’est pour ça que tes parents peuvent regarder avec toi, et c’est pour ça que ton code ne se prête pas. Si tu penses que quelqu’un l’a, dis-le à ton professeur : tu auras un nouveau code, et l’ancien ne marchera plus.</p>
    <p>Dans Défi tables, si ta classe a les records, ton meilleur temps apparaît dans un classement que voient les élèves des classes de ton professeur. Ton nom y est « Mystère », sauf si tu choisis d’afficher ton prénom (avec l’initiale de ton nom si un autre élève a le même prénom).</p>
  </section>

  <section class="carte">
    <h2>Pas de cookie, pas de traceur</h2>
    <p>Cet espace ne pose aucun cookie et ne mesure rien. Ton code reste dans la mémoire de l’onglet, jamais dans l’adresse de la page.</p>
  </section>

  <section class="carte">
    <h2>Où c’est rangé</h2>
    <p>Sur un serveur hébergé par OVH, en France. Ce suivi est mis en place par ton professeur dans le cadre du collège.</p>
  </section>

  <section class="carte parents">
    <h2>Pour les parents</h2>
    <p>Vous pouvez consulter la progression de votre enfant avec son code. Pour la faire corriger ou effacer, ou pour toute question, adressez-vous à son professeur de mathématiques, qui est votre interlocuteur pour ce suivi.</p>
    <p>Pour les cours, seul le jour de la dernière ouverture de chaque fiche est conservé, afin que le professeur sache si elle a été consultée : ni le nombre d’ouvertures, ni le temps passé.</p>
    <p>Pour Défi calcul et Défi conversions, sont conservées au plus les 100 dernières erreurs de chaque appli, avec la réponse de l’élève et la bonne réponse, afin que le professeur voie ce qu’il faut retravailler.</p>
    <p>Pour Solèy, le jeu de fractions, sont conservés les niveaux réussis et leurs dates, le nombre de fruits et de pièces, les coups de pouce ouverts, les points de cours vus, les jours de jeu et, pour chaque niveau jusqu’à la première réussite, le nombre de pièces posées et la durée de jeu : jamais l’heure. Ces deux mesures servent à juger la difficulté des niveaux : le professeur les lit en totaux, toutes ses classes ensemble, sans prénom. Un élève peut aussi proposer un niveau qu’il a inventé (un plateau, un titre et un pseudo qu’il écrit) : le professeur lit tout, puis l’accepte ou le refuse avant qu’il paraisse. L’élève peut aussi copier le lien d’un niveau pour un camarade ; ce lien ne porte ni titre écrit par lui, ni pseudo. Un niveau refusé est effacé au bout de 90 jours ; ce qui est en attente ou refusé part avec l’élève. Un niveau accepté reste d’une année à l’autre avec son titre et son pseudo, sans plus aucun lien avec l’élève ; le professeur, ou l’administrateur si le niveau est ouvert à tout le site, peut le retirer à tout moment. Pour chaque niveau d’élève joué, on garde s’il a été essayé et réussi, sans date ; l’auteur n’en voit que le nombre.</p>
    <p>Voient la progression : le professeur de mathématiques, et les collègues à qui ce professeur ouvre la classe. Dans Défi tables, le classement des records montre aux autres élèves un temps, sous le nom « Mystère », sauf si votre enfant choisit d’afficher son prénom (suivi de l’initiale du nom en cas d’homonymie).</p>
    <p>Les données sont effacées à partir du 1er août qui suit l’année scolaire, dès que la classe n’a plus servi depuis trois semaines. Les copies de secours chiffrées sont gardées trois mois au plus : une donnée effacée en disparaît dans ce délai.</p>
    <p>Le texte complet de la politique de confidentialité de maths&amp;go est à l’adresse mathsgo.re/confidentialite.html</p>
  </section>

  <section class="carte administratif">
    <h2>Mentions légales</h2>
    <p>Éditeur et directeur de la publication : Gwenaël Bourgault, à titre non professionnel.</p>
    <!-- Le seul lien cliquable de la page en dehors du bouton de retour, et il
         ne fait sortir personne : « mailto: » ouvre l'application de messagerie
         de l'appareil, la page de l'espace reste ouverte derrière. L'objet est
         pré-rempli pour que Gwenaël voie d'où vient le message. -->
    <p>Contact : <a href="mailto:gwenael@mathsgo.re?subject=Espace%20%C3%A9l%C3%A8ves%20maths%26go">gwenael@mathsgo.re</a></p>
    <p>Hébergeur de cet espace : OVH SAS, 2 rue Kellermann, 59100 Roubaix, France.</p>
  </section>

  <section class="carte administratif">
    <h2>Licence</h2>
    <p>Les contenus de maths&amp;go sont publiés sous licence CC BY-NC-SA 4.0 (mathsgo.re/licence.html).</p>
  </section>

  <section class="carte administratif">
    <h2>Contact</h2>
    <p>Une question sur ton espace ? Demande à ton professeur.</p>
  </section>

  <a class="bouton retour" href="./">← Retour à mon espace</a>
</main>
</body>
</html>
