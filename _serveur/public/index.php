<?php
// Page d'accueil des élèves : un code, et les applis de sa classe. Rien d'autre.
// Depuis le lot 3 (03/09/2026), les liens vers les applis portent un billet
// d'entrée à usage unique (lib/billets.php), jamais le code lui-même.
require_once __DIR__ . '/lib/entetes.php';
header('Content-Type: text/html; charset=utf-8');
// Politique de contenu (voir lib/entetes.php) : seul le script portant ce
// nonce s'exécute dans la page.
// (Le cadre des applis, page ouverte par l'icône : fenetre-applis.js.)
$nonce = entetes_page("'self' https://mathsgo.re", true);
$fenetre = __DIR__ . '/fenetre-applis.js';
$versionFenetre = is_file($fenetre) ? substr(md5_file($fenetre), 0, 10) : '0';
// Les moteurs des activites, copies du depot servies d'ici (prof/), sont
// charges par la page pour lire un parcours : eux seuls connaissent les regles
// (tables acquises, rang ; etapes reussies, mondes finis). Leur version dans
// l'adresse suit leur contenu, comme dans prof/index.php : un nouveau fichier
// depose n'est jamais masque par le cache.
function version_moteur(string $fichier): string
{
    $chemin = __DIR__ . '/prof/' . $fichier;
    return is_file($chemin) ? substr(md5_file($chemin), 0, 10) : '0';
}
$versionMoteur = version_moteur('defi_tables_mon_parcours.js');
$versionSplat = version_moteur('splat-parcours.js');
$versionCoffres = version_moteur('coffres-parcours.js');
$versionAnzan = version_moteur('flash_anzan_parcours.js');
$versionAnzanFois = version_moteur('anzan_fois_parcours.js');
$versionCalculCore = version_moteur('defi_calcul_core.js');
$versionCalcul = version_moteur('defi_calcul_mon_parcours.js');
// Lot « les petits problèmes » (23/12/2026) : leurs énoncés et leur tirage,
// que le noyau lit en se chargeant.
$versionCalculEnonces = version_moteur('defi_calcul_enonces.js');
$versionCalculProblemes = version_moteur('defi_calcul_problemes.js');
// Défi conversions (lot 5, 06/12/2026) : la carte (paliers, étoiles) puis le
// moteur de la progression.
$versionConversionsCarte = version_moteur('conversions_carte.js');
$versionConversions = version_moteur('defi_conversions_parcours.js');
// Solèy (étape 3, 18/12/2026) : la copie du moteur du jeu (resumeTuile).
$versionSoley = version_moteur('soley-parcours.js');
// Mon boulier (25/12/2026) : la copie du moteur de sa progression.
$versionMonBoulier = version_moteur('mon_boulier_parcours.js');
// Correctif K1 de Défi calcul (26/11/2026, relecture de Codex) : le FORMAT
// que sait lire un moteur servi d'ici (sa ligne « const VERSION = 12; »). La
// page l'annonce en lisant le parcours (api/parcours.php : le serveur ne sert
// pas une progression à une page qui ne dit pas savoir la lire). Avant, Mon
// espace lisait sans rien dire : pris pour une page d'avant le lot K1, il
// recevait un refus pour toute progression de version 12, et la tuile Défi
// calcul restait vide pour tous les élèves. Lu dans le fichier même que la
// page chargera (son empreinte est dans l'adresse) : les deux vont ensemble.
function format_moteur(string $fichier): ?int
{
    $chemin = __DIR__ . '/prof/' . $fichier;
    $texte = is_file($chemin) ? file_get_contents($chemin) : false;
    if (!is_string($texte) || preg_match('/^\s*const VERSION = (\d{1,3});/m', $texte, $trouve) !== 1) return null;
    return (int)$trouve[1];
}
$formatCalcul = format_moteur('defi_calcul_mon_parcours.js');
// Les marches du Flash (relecture Codex du 29/11/2026) : Anzan aussi protège
// sa lecture par version depuis sa version 2 ; sans ce format annoncé, la
// tuile d'Anzan recevait un refus et restait vide dès le FTP.
$formatAnzan = format_moteur('flash_anzan_parcours.js');
$formatAnzanFois = format_moteur('anzan_fois_parcours.js');
// Défi conversions (lot 5) : sa lecture est protégée de la même façon (version 3).
$formatConversions = format_moteur('defi_conversions_parcours.js');
$formatMonBoulier = format_moteur('mon_boulier_parcours.js');
// Serveur pro (31/10/2026) : la charte commune, chargée AVANT le style de la
// page, avec son empreinte dans l'adresse (comme prof/index.php).
$charte = __DIR__ . '/suivi.css';
$versionCharte = is_file($charte) ? substr(md5_file($charte), 0, 10) : '0';
// Lot « code en cases » : le dessin du code en six cases, commun avec les
// applis (copie octet pour octet de assets/js/code-en-cases.js), chargé dans
// <head> pour que les cases soient dessinées dès le premier rendu.
$cases = __DIR__ . '/code-en-cases.js';
$versionCases = is_file($cases) ? substr(md5_file($cases), 0, 10) : '0';
// Lot B1 « Mon espace redessiné » : Nunito, servie d'ici (font-src 'self'),
// avec son empreinte dans l'adresse — gardée un an (lot A, .htaccess).
$nunito = __DIR__ . '/polices/nunito-latin-wght-normal.woff2';
$versionNunito = is_file($nunito) ? substr(md5_file($nunito), 0, 10) : '0';
$nunitoExt = __DIR__ . '/polices/nunito-latin-ext-wght-normal.woff2';
$versionNunitoExt = is_file($nunitoExt) ? substr(md5_file($nunitoExt), 0, 10) : '0';
// Le menu des élèves (23/12/2026) : les images des portes, servies d'ici
// (images/menu), avec UNE empreinte pour tout le dossier — gardées un an.
$versionImages = substr(md5(implode('', array_map('md5_file', glob(__DIR__ . '/images/menu/*.webp') ?: []))), 0, 10);
// L'image avec le M au lancement par l'icône (iPhone, iPad).
require_once __DIR__ . '/lib/lancement.php';
?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- Lot 8 (retours du 31/10/2026) : l'élève qui REVIENT dans cet onglet (son
     code y est encore, et ce n'est pas « Se déconnecter ») ne voit plus
     passer l'écran du code le temps que le serveur réponde — « comme s'il
     refaisait une identification ». Ce script, avant tout le reste, le cache
     dès le premier rendu ; la page le remontre si le code ne vaut plus rien.
     Il porte un nom (« avant-tout ») : le grand script de la page reste le
     seul sans nom, celui que lisent les tests. -->
<script src="fenetre-applis.js?v=<?= htmlspecialchars($versionFenetre, ENT_QUOTES) ?>"></script>
<script id="avant-tout" nonce="<?= htmlspecialchars($nonce, ENT_QUOTES) ?>">
try {
  if (/^[A-Z0-9]{6}$/.test(window.sessionStorage.getItem("mathsgo-suivi-code") || "")
      && !/[?&]oublier=1(&|$)/.test(window.location.search)) {
    document.documentElement.classList.add("retour");
  }
} catch (_) {}
</script>
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="Espace élèves de maths&go : entre ton code pour retrouver tes activités.">
<!-- Lot 7 : icônes et logo servis d'ICI (copies du dépôt, vérifiées par un
     test). La politique de contenu n'autorise plus d'image d'un autre domaine. -->
<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<!-- Lot E « Arriver » (21/11/2026) : l'icône sur l'écran d'accueil du téléphone.
     Le nom sous l'icône (choix de Gwenaël : « maths&go »), et pour Android le
     manifeste avec les images du M. Pas de theme-color : la barre du navigateur
     ne change pas de couleur.
     24/12/2026 : sur ANDROID, app-android.webmanifest (« standalone ») — le seul
     moyen que le téléphone propose lui-même « Installer » ; Mon espace s'ouvre
     alors en plein écran, et les applis de mathsgo.re dans la même fenêtre, sous
     une barre d'adresse. Le même pour Safari d'avant iOS 26 (25/12/2026), qui
     sinon ouvre l'icône dans un onglet : voir lib/lancement.php. Partout
     ailleurs, app.webmanifest reste en « browser ». -->
<meta name="apple-mobile-web-app-title" content="maths&amp;go">
<link rel="manifest" href="<?= manifeste_icone((string)($_SERVER['HTTP_USER_AGENT'] ?? '')) ?>">
<?= images_lancement((string)($_SERVER['HTTP_USER_AGENT'] ?? '')) ?><title>Mon espace | maths&amp;go</title>
<link rel="stylesheet" href="suivi.css?v=<?= htmlspecialchars($versionCharte, ENT_QUOTES) ?>">
<link rel="preload" href="polices/nunito-latin-wght-normal.woff2?v=<?= htmlspecialchars($versionNunito, ENT_QUOTES) ?>" as="font" type="font/woff2" crossorigin>
<script src="code-en-cases.js?v=<?= htmlspecialchars($versionCases, ENT_QUOTES) ?>"></script>
<style>
  /* Serveur pro (31/10/2026) : la charte (suivi.css) donne les couleurs, le
     texte, l'en-tête, la carte, les boutons, le message et le pied ; ne
     restent ici que les six cases du code et les tuiles avec leurs jauges.
     Seule exception voulue (choix de Gwenaël, 31/10/2026) : côté élève, les
     titres restent GRAS (« Mon espace », « Bonjour Rania ») ; la charte les
     dessine fins pour le professeur. */
  h1 { font-weight: 700; }
  /* Le nom de la classe vient du professeur (40 caractères au plus) : au
     téléphone, il passe à la ligne et « Se déconnecter » reste à l'écran. */
  #classe { white-space: normal; overflow-wrap: anywhere; }
  #changer { flex: none; }
  .sous-titre { margin: 0 0 22px; color: var(--muted); }
  /* « Entrer » (04/10/2026) : sous la case du code, centrée, le bouton était
     collé à gauche. Téléphone : toute la largeur, comme la case ; ordinateur :
     centré, largeur moyenne. */
  #form-code .actions button { flex: 1 1 100%; }
  @media (min-width: 600px) {
    #form-code .actions { justify-content: center; }
    #form-code .actions button { flex: 0 0 auto; min-width: 240px; }
  }
  /* Le premier écran (05/10/2026, Gwenaël : « c'est le premier écran que
     voient les élèves, on peut leur faire un beau premier écran ») : sur
     l'écran du code seulement, plus de barre d'en-tête ; le logo, grand,
     centré, le titre et la carte centrés dessous. La carte reste en HAUT de
     l'écran : sur un téléphone, le clavier cache toute la moitié du bas. Une
     fois l'élève entré, son espace retrouve l'en-tête (sa classe, « Se
     déconnecter »). */
  #ecran-code { text-align: center; padding-top: 10px; }
  /* Lot 8 : posée par le script du haut quand l'élève revient avec son code. */
  html.retour #ecran-code { display: none; }
  .logo-accueil { display: block; width: 180px; height: auto; margin: 4px auto 16px; }
  #ecran-code h1 { font-size: 2.15rem; line-height: 1.15; }
  #ecran-code .sous-titre { margin-bottom: 22px; }
  #ecran-code .carte { max-width: 430px; margin: 0 auto; padding: 22px 18px; text-align: left; }
  /* Le code en six cases (05/10/2026) : l'élève voit qu'il en faut six et
     combien il en reste, et compare case par case avec sa bandelette. Une
     seule vraie case de saisie, invisible, posée sur les six cases dessinées :
     le clavier, effacer, la touche « OK » restent ceux d'une case normale.
     On écrit toujours au bout et on efface depuis le bout (voir
     dessinerCases) : toucher la 1re case ne doit pas glisser une lettre au
     milieu du code. */
  .pour-lecteur { position: absolute; width: 1px; height: 1px; overflow: hidden;
                  clip: rect(0 0 0 0); white-space: nowrap; }
  /* Lot « code en cases » (11/2026) : le dessin vit dans le module commun
     code-en-cases.js (le même que la question « C'est toujours toi ? » des
     applis) ; ici, seulement ses mesures et la charte — l'entrée garde
     exactement sa taille d'avant. Ce que le module ajoute : toucher une case
     pleine la choisit, la lettre tapée la remplace. */
  #cases { --cec-max: 372px; --cec-ecart: 8px; --cec-hauteur: 62px; --cec-police: 1.75rem;
           --cec-ecart-etroit: 5px; --cec-hauteur-etroite: 56px; --cec-police-etroite: 1.45rem;
           --cec-ligne: var(--line); --cec-bleu: var(--blue); --cec-encre: var(--blue-dark); }
  /* Lot E « Arriver » (21/11/2026, planches E-1 à E-3) : sur ordinateur, l'écran
     du code était petit et perdu au milieu d'un grand vide. À partir de 900 px :
     logo, titre, carte, cases et bouton plus grands ; le bloc descend d'une
     hauteur FIXE (pas centré : un message d'erreur ferait remonter la page).
     Le message s'ajoute sous le bouton : rien au-dessus ne bouge. La carte tient
     entière à 1366 × 657 (écran 1366 × 768 moins les barres du navigateur).
     En dessous de 900 px, rien ne change. */
  @media (min-width: 900px) {
    #ecran-code { padding-top: clamp(4px, 4vh, 48px); }
    #ecran-code .logo-accueil { width: 240px; height: auto; margin: 0 auto 22px; }
    #ecran-code h1 { font-size: 3rem; }
    #ecran-code .sous-titre { font-size: 1.2rem; margin-bottom: 30px; }
    #ecran-code .carte { max-width: 600px; padding: 34px 40px 36px; border-radius: 22px; }
    #cases { --cec-max: 516px; --cec-ecart: 12px; --cec-hauteur: 84px; --cec-police: 2.5rem; }
    #form-code .actions { margin-top: 24px; }
    #form-code .actions button { min-width: 320px; min-height: 56px; font-size: 1.15rem; border-radius: 14px; }
    #ecran-code .message { font-size: 1.05rem; }
  }
  /* Une seule mise en page pour toutes les tailles de liste : une colonne tant
     qu'il n'y a qu'une ou deux activités (la tuile reste large et la page ne
     paraît pas vide), deux ou trois dès qu'il y en a plus — sans rien réécrire
     le jour où une appli de plus est proposée à la classe. */
  ul { list-style: none; margin: 18px 0 0; padding: 0;
       display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
  .appli { display: flex; align-items: center; gap: 13px; padding: 15px 16px; height: 100%;
           background: var(--paper); border: 1px solid var(--line); border-left: 5px solid var(--teal);
           border-radius: 12px; text-decoration: none; color: inherit; min-height: 44px; }
  /* Lot « cours-ouvertures » (10/11/2026) : le survol seulement avec une
     souris. Sur iPhone, un toucher pose le survol et l’y laisse — la dernière
     carte touchée restait bleue au retour d'une fiche. */
  @media (hover: hover) {
    .appli:hover { border-color: var(--blue); border-left-color: var(--blue); background: var(--survol); }
  }
  .appli .texte { min-width: 0; }
  .appli strong { display: block; font-size: var(--texte); color: var(--blue-dark); }
  .appli span { color: var(--muted); font-size: var(--texte-secondaire); }
  .appli .fleche { margin-left: auto; flex: 0 0 auto; color: var(--blue); }
  /* Le dessin ne remplace jamais le nom : à 40 px, aucun pictogramme ne dit
     « critères de divisibilité ». Il sert à retrouver d'un coup d'œil une
     activité déjà connue, pas à la deviner. */
  .icone { flex: 0 0 auto; display: block; }
  /* Lot « retours de classe » (06/10/2026, décision de Gwenaël) : plus de
     tuiles « Bientôt » — une appli n'apparaît que lorsqu'elle existe (le
     serveur ne les envoie plus, lib/applis.php). */
  /* SPLAT! : une pastille par monde — vide, à moitié (en cours), pleine (fini). */
  .monde-p { display: block; flex: 0 0 auto; overflow: visible; }
  .a-lire-seul { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
  li.aide { margin-top: 20px; grid-column: 1 / -1; }
  /* Lot S3 « Mon espace côté élève » (chantier « Suivre ses élèves », choix
     de Gwenaël du 07/11/2026, planches 4 et 5) : « Ma semaine », sept cases
     du lundi au dimanche, ✓ les jours où l'élève a travaillé, toutes applis
     ensemble ; on parle de JOURS (des élèves travaillent le matin), jamais
     d'un temps passé. Rien de rouge : un jour sans travail est une case
     vide, comme un jour à venir (en pointillés). La carte est posée entre
     les tuiles du haut (séance en direct, évaluation) et les activités ; elle
     reste dans le document même cachée, pour que l'écart au-dessus des
     activités ne bouge pas (12 px, comme après les tuiles du haut). */
  .semaine { margin: 12px 0 0; padding: 14px 16px 15px; background: var(--paper);
             border: 1px solid var(--line); border-radius: 12px; }
  .semaine h2 { margin: 0 0 10px; font: 700 var(--texte)/1.3 var(--sans); color: var(--blue-dark); }
  .semaine + ul { margin-top: 12px; }
  .semaine-ligne { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px 22px; }
  .semaine-jours { list-style: none; margin: 0; padding: 0; display: grid;
                   grid-template-columns: repeat(7, minmax(0, 40px)); gap: 8px; flex: 0 1 328px; }
  .semaine-jours li { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 0; }
  .semaine-jours .lettre { color: var(--muted); font-size: .74rem; font-weight: 700; line-height: 1; }
  .semaine-jours .case-jour { display: grid; place-items: center; width: 100%; aspect-ratio: 1;
                              border: 1.5px solid #cfdae6; border-radius: 9px; background: #fff; }
  .semaine-jours .fait .case-jour { border-color: #147447; background: #147447; }
  .semaine-jours .case-jour svg { width: 58%; height: auto; }
  .semaine-jours .aujourdhui .case-jour { box-shadow: 0 0 0 2px #fff, 0 0 0 4px var(--blue); }
  .semaine-jours .aujourdhui .lettre { color: var(--blue-dark); }
  .semaine-compte { margin: 0 0 4px; color: var(--ink); font-size: var(--texte-secondaire); }
  .semaine-compte:empty { display: none; }
  .semaine-compte strong { font-weight: 800; }
  /* L'appli Cours (lot « cours-appli », 08/11/2026, choix de Gwenaël) : la
     tuile « Mes cours » est la PREMIÈRE de la liste des activités, comme les
     autres (« est-ce qu'on sépare vraiment Mes cours ? … tu peux tout
     laisser ») ; dessous, le nombre de chapitres ouverts, pas de phrase.
     Puis deux écrans dans la page : la liste des chapitres et le sommaire
     d'un chapitre (#cours, #cours=3e-PYT). Trois touches jusqu'à une fiche ;
     « ← » remonte d'un niveau. */
  .cours-tete { position: relative; display: flex; align-items: center; min-height: 44px; margin: 0 0 16px; }
  .cours-tete .rond { flex: 0 0 auto; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center;
                      background: var(--paper); border: 1.5px solid var(--line); color: var(--blue); }
  @media (hover: hover) { .cours-tete .rond:hover { background: var(--survol); } }
  .cours-tete h1 { position: absolute; left: 54px; right: 54px; margin: 0; text-align: center; font-size: 24px; }
  #cours-corps ul { grid-template-columns: 1fr; margin-top: 0; gap: 10px; }
  #cours-corps .appli { height: auto; }
  /* Lot « cours-appli-2 » (13/11/2026, choix de Gwenaël sur planches, version 1) :
     dans la liste des chapitres, la bande de gauche prend la couleur du DOMAINE
     (celles du catalogue du site), le nom du domaine est écrit au-dessus, en
     petites capitales, et le chapitre porte son nom court, en gros (le titre
     long reste en haut de l'écran du chapitre). Le domaine est ÉCRIT : la
     couleur n'est qu'un repère en plus. Une classe à plusieurs niveaux : la
     liste est rangée sous « 4e », puis « 3e ». */
  .cours-niveau { display: flex; align-items: center; gap: 10px; margin: 22px 0 10px;
                  font: 400 22px/1.2 var(--serif); color: var(--blue-dark); }
  .cours-niveau:first-child { margin-top: 4px; }
  .cours-niveau::after { content: ""; flex: 1 1 auto; height: 1px; background: var(--line); }
  /* Lot « retouches visuelles » (24/12/2026, choix de Gwenaël sur images) : la
     bande de gauche devient une tuile à la couleur du domaine, avec un dessin
     par chapitre (DESSINS_COURS) ; plus de bord, une ombre légère. */
  #cours-corps .cours-chap { gap: 13px; padding: 9px 12px 9px 9px; border: 0; border-radius: 18px;
                             box-shadow: 0 3px 12px rgba(20, 60, 100, .09); }
  .cours-dessin { flex: none; display: grid; place-items: center; width: 54px; height: 54px; border-radius: 15px;
                  background: linear-gradient(150deg, rgba(255, 255, 255, .28), rgba(255, 255, 255, 0)) var(--domaine, #4f5fb3); }
  .cours-dessin svg { display: block; width: 44px; height: 44px; }
  .cours-bandeau { display: flex; align-items: center; gap: 14px; margin: 0 0 16px; padding: 14px; border-radius: 20px; color: #fff;
                   background: linear-gradient(120deg, rgba(255, 255, 255, .2), rgba(255, 255, 255, 0) 45%) var(--domaine, #4f5fb3); }
  .cours-bandeau .cours-dessin { background: rgba(255, 255, 255, .2); }
  .cours-bandeau h2 { margin: 0; color: #fff; font: 900 21px/1.2 var(--sans); }
  .cours-bandeau p { margin: 3px 0 0; color: #fff; font-size: 14.5px; font-weight: 700; line-height: 1.3; }
  .cours-chap .cours-domaine { display: block; margin: 0 0 2px; color: var(--domaine-texte); font-size: 12.5px; font-weight: 800;
                               letter-spacing: .05em; text-transform: uppercase; }
  .cours-chap .cours-domaine:empty { display: none; }
  .cours-chap strong { font-size: 19px; line-height: 1.25; }
  .som-liste { display: grid; gap: 10px; }
  .som-carte { display: flex; align-items: center; gap: 12px; padding: 13px 14px; background: var(--paper);
               border-radius: 16px; box-shadow: 0 3px 12px rgba(20, 60, 100, .09); color: inherit; text-decoration: none; }
  @media (hover: hover) { .som-carte:hover, .som-autre:hover { border-color: var(--blue); background: var(--survol); } }
  .som-carte .n { flex: 0 0 32px; height: 32px; border-radius: 50%; display: grid; place-items: center;
                  background: var(--domaine, #4f5fb3); color: #fff; font-weight: 800; }
  .som-carte .t { flex: 1 1 auto; min-width: 0; }
  .som-carte .t b { display: block; color: var(--blue-dark); line-height: 1.3; }
  .som-carte .t small { display: block; margin-top: 5px; color: var(--muted); font-size: var(--texte-secondaire); }
  .som-carte .fleche { flex: 0 0 auto; color: var(--blue); }
  .som-autre { display: block; margin: 12px 0 0; padding: 12px 14px; background: var(--paper); border: 1.5px solid var(--ink);
               border-radius: 14px; color: var(--blue-dark); font-weight: 700; text-decoration: none; }
  .som-autre small { display: block; font-weight: 400; color: var(--muted); font-size: var(--texte-secondaire); }
  /* « C'est toujours toi ? » (lot « code en cases », 11/2026) : la même
     question que dans les applis, après dix minutes sans geste. La carte est
     posée PAR-DESSUS l'écran : rien ne bouge dessous, et tout ce qui est
     dessous est inerte tant qu'elle est là. La ligne d'erreur garde sa place
     même vide (la carte ne grandit pas). Au téléphone, la carte est en haut :
     le clavier couvre le bas. */
  .garde { position: fixed; inset: 0; z-index: 100; display: flex; align-items: center; justify-content: center;
           padding: 16px; background: rgba(20, 52, 81, .55); }
  .garde[hidden] { display: none; }
  /* Lot « toujours toi » (11/11/2026, choix de Gwenaël) : la carte est une
     petite copie de l'écran d'entrée (titre, une ligne, le cadre blanc des six
     cases avec « Entrer »). Son dessin vit dans le module commun
     code-en-cases.js (.cec-garde), le même que dans les applis ; ici, le titre
     dans la police des titres de Mon espace et les couleurs de la charte. */
  .garde-carte .cec-garde-titre { font-family: var(--serif); font-weight: 700; color: var(--blue-dark); }
  #garde-cases { --cec-ligne: var(--line); --cec-bleu: var(--blue); --cec-encre: var(--blue-dark); }
  @media (max-width: 700px), (max-height: 560px) {
    .garde { align-items: flex-start; padding-top: max(16px, min(9vh, 80px)); overflow-y: auto; }
  }

  /* ======================================================================
     Lot B1 « Mon espace redessiné » (audit du 20/11/2026, maquette validée
     par Gwenaël le 21/11). Nunito côté élève — Mon espace et Mes cours ;
     l'écran du code et la question « C'est toujours toi ? » ne changent pas.
     ====================================================================== */
  @font-face { font-family: "Nunito"; font-style: normal; font-display: swap; font-weight: 200 1000;
    src: url(polices/nunito-latin-wght-normal.woff2?v=<?= htmlspecialchars($versionNunito, ENT_QUOTES) ?>) format("woff2");
    unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
  @font-face { font-family: "Nunito"; font-style: normal; font-display: swap; font-weight: 200 1000;
    src: url(polices/nunito-latin-ext-wght-normal.woff2?v=<?= htmlspecialchars($versionNunitoExt, ENT_QUOTES) ?>) format("woff2");
    unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF; }
  #ecran-espace, #ecran-cours, #feuille-installer { --sans: "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    --serif: var(--sans); font-family: var(--sans); }
  /* Lot E « Arriver » (21/11/2026, choix de Gwenaël, planche E-4) : l'écran
     du code passe en Nunito, comme Mon espace juste derrière — au téléphone
     aussi. Seule la police change au téléphone, pas les tailles. */
  #ecran-code { --sans: "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-family: var(--sans); }
  #ecran-code h1 { font-family: var(--sans); font-weight: 900; letter-spacing: -.01em; }
  #ecran-code .sous-titre { font-weight: 600; text-wrap: balance; }  /* 320 px : pas de « donné. » seul sur sa ligne */
  #ecran-espace h1, #ecran-cours h1 { font-family: var(--sans); font-weight: 900; letter-spacing: -.01em; }

  /* ======================================================================
     Le menu des élèves (« version 3 », 23/12/2026), épuré : un fond presque
     blanc à la teinte légère, qui change chaque lundi ; le prénom ; « Ma
     semaine » et le prochain contrôle ; puis un rond en 3D par activité,
     posé sur le fond, sans tuile. Le bleu ne sert qu'à agir.
     ====================================================================== */
  #ecran-espace, #feuille-installer { --encre: var(--blue-dark); --doux: var(--muted); --action: var(--blue);
    --ombre: 0 1px 1px rgba(5, 47, 103, .03), 0 2px 6px rgba(5, 47, 103, .03), 0 14px 34px rgba(5, 47, 103, .07); }
  /* L'appli dans la même fenêtre (fenetre-applis.js). La couleur UNIE de la
     boîte est celle que l'iPhone donne à la bande de l'heure : ne pas en mettre
     une autre sur ce qu'elle contient (d'où les dégradés de l'attente). */
  .fenetre-appli { position: fixed; inset: 0; z-index: 200; padding-bottom: env(safe-area-inset-bottom); background-color: #f6f8fb; }
  /* (La couleur ne sert qu'à l'heure, en haut : le bas de l'écran reste blanc.) */
  .fenetre-appli.coloree { background: #fff linear-gradient(#fff, #fff) 0 100% / 100% 50% no-repeat; }
  .fenetre-appli iframe { position: absolute; inset: 0; width: 100%; height: calc(100% - env(safe-area-inset-bottom)); border: 0; opacity: 0; pointer-events: none; }
  /* iPhone tenu debout : le trait du bas touchait les boutons de Défi calcul (Gwenaël, 25/12/2026). */
  @media (orientation: portrait) { .trait-du-bas .fenetre-appli[data-cle="defi-calcul"] iframe { height: calc(100% - max(22px, env(safe-area-inset-bottom))); } }
  .fenetre-appli.prete iframe { opacity: 1; pointer-events: auto; }
  /* L'attente : le fond de l'appli ouverte, et l'image de sa porte. */
  .fenetre-attente { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 28px; height: 100%; }
  .fenetre-appli:is([data-cle^="defi-"], [data-cle="flash-anzan"], [data-cle="anzan-fois"], [data-cle="coffres"]) .fenetre-attente { background-image: radial-gradient(circle at 8% 5%, rgba(8, 168, 159, .14), transparent 26rem), radial-gradient(circle at 92% 7%, rgba(250, 204, 21, .18), transparent 24rem), linear-gradient(#fbfdff, #edf5fb); }
  @media (max-width: 700px) { .fenetre-appli:not([data-cle="soley"]) .fenetre-attente { background-image: none; } }
  .fenetre-appli[data-cle="soley"]:not(.panne) .fenetre-attente { background-image: linear-gradient(180deg, #241b4d 0%, #4a2560 40%, #a34a66 74%, #e0785a 100%); }
  .fenetre-attente img { width: 132px; height: 132px; opacity: 0; animation: attente-parait .25s ease-out .3s forwards; }
  .fenetre-attente p { margin: 0; padding: 0 24px; text-align: center; font: 700 18px/1.4 var(--sans); }
  .fenetre-attente p:empty, .fenetre-appli:not(.longue, .panne) .fenetre-attente button { display: none; }
  /* Réseau lent : l'appli est montrée mais n'a pas fini d'arriver. La sortie
     passe au-dessus d'elle, à la place de sa flèche (relecture Codex, 24/12). */
  .fenetre-appli.prete.longue:not(.finie) .fenetre-attente button { position: absolute; z-index: 1; top: 12px; left: 12px; }
  /* (Au pixel près la place de l'image dans Défi calcul, au-dessus de son nom.) */
  .fenetre-appli[data-cle="defi-calcul"]:not(.longue, .panne) .fenetre-attente img { margin-bottom: 42.4px; }
  @keyframes attente-parait { to { opacity: 1; } }
  /* L'écran du code, au téléphone : plus de barre de couleurs, l'iPhone la
     floutait sous l'heure. Sa place reste vide : le logo ne bouge pas. */
  @media (hover: none) and (pointer: coarse) { .barre { margin-top: 12px; background: none; } }
  /* iPhone (iOS 26 et 27), page ouverte par l'icône : le téléphone floute le
     haut de la page, sous l'heure. Gwenaël préfère ce flou à une bande unie
     (24/12/2026) : le titre descend juste assez pour rester net. */
  /* Et la page ne bouge plus sous le doigt quand tout tient à l'écran ; plus
     haute que l'écran, elle défile comme avant. */
  html.par-icone-iphone { overscroll-behavior: none; }
  html.par-icone-iphone main.etroit:has(#ecran-espace:not([hidden]), #ecran-cours:not([hidden])) { padding-top: 30px; }
  @media (max-width: 599px) { html.par-icone-iphone main.etroit:has(#ecran-espace:not([hidden])) { padding-bottom: 6px; } html.par-icone-iphone body:not(.sur-code) .pied { padding: 4px 0 14px; } html.par-icone-iphone #ecran-espace #applis:has(> li:nth-child(7)) { row-gap: 7px; margin-top: 9px; } }
  body:not(.sur-code) .barre { display: none; }
  body:not(.sur-code) .pied { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 14px 0 24px; background: none; border: 0; }
  body.sur-code .pied { background: none; border: 0; }
  /* La page du code : le bleu de l'accueil, jusqu'en haut par l'icône (Gwenaël, 25/12/2026). */
  body.sur-code { background: #fbfcfe linear-gradient(180deg, var(--haut) 0, #fbfcfe 560px) no-repeat; }
  @media (max-width: 899px) { #ecran-code .logo-accueil { width: 216px; } }
  /* Tablette, clavier ouvert : la carte monte (code-en-cases.js) ; pas de logo coupé en haut. */
  #ecran-code.cec-monte .logo-accueil { visibility: hidden; }
  body.sur-code .pied img { display: none; }
  main.etroit:has(#ecran-espace:not([hidden])) { max-width: 720px; padding-top: 22px; }
  #ecran-espace h1 { margin: 0; text-align: center; font-size: 34px; line-height: 1.12; font-weight: 800; letter-spacing: -.022em; color: var(--encre); }

  /* La classe et « Se déconnecter » sur une seule ligne, sous le prénom : plus
     rien de perdu dans un coin (retour de Gwenaël, 23/12/2026). */
  .identite { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 0 6px; margin: 0; }
  .identite .classe { margin: 0; font: 700 15px/1.3 var(--sans); color: #43546c; }
  .identite .classe:not([hidden]) + #changer::before { content: ""; width: 4px; height: 4px; margin-right: 1px; border-radius: 50%; background: currentColor; opacity: .55; }
  .identite #changer { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 6px; border: 0; border-radius: 12px;
    background: none; box-shadow: none; color: var(--action); font: 700 15px/1 var(--sans); }
  .identite #changer svg { display: block; flex: none; }
  @media (hover: hover) { .identite #changer:hover span { text-decoration: underline; text-underline-offset: 3px; } }
  .identite #changer:focus-visible { box-shadow: var(--focus); }

  /* --- Le fond : presque blanc, une teinte légère en haut, qui change chaque
     lundi (poserTeinte). Aucun décor : « épuré » (Gwenaël, 23/12/2026). ---- */
  body:is(.sur-code, :has(#ecran-espace:not([hidden]), #ecran-cours:not([hidden]))) { --haut: #d3eaff; }
  body:has(#ecran-espace:not([hidden])) { background: #fbfcfe linear-gradient(180deg, var(--haut) 0, #fbfcfe 560px) no-repeat; }
  /* « Mes cours » prend le même haut que Mon espace (24/12/2026). */
  body:has(#ecran-cours:not([hidden])) { background: #f6f8fb linear-gradient(180deg, var(--haut) 0, #f6f8fb 260px) no-repeat; }
  /* Par l'icône, l'iPhone peint l'heure avec la couleur de FOND de la page (pas
     son dégradé), et floute la limite : la couleur du haut, donc, pour que rien
     ne se voie (photos de Gwenaël, 24/12/2026). Couché, elle déborderait sur
     les côtés. Pour revenir en arrière : enlever cette règle. */
  @media (orientation: portrait) { html.par-icone-iphone body:is(.sur-code, :has(#ecran-espace:not([hidden]), #ecran-cours:not([hidden]))) { background-color: var(--haut); } }
  body:has(#ecran-espace:not([hidden]), #ecran-cours:not([hidden]))[data-teinte="menthe"] { --haut: #cdf3e4; }
  body:has(#ecran-espace:not([hidden]), #ecran-cours:not([hidden]))[data-teinte="lavande"] { --haut: #e2dcff; }
  body:has(#ecran-espace:not([hidden]), #ecran-cours:not([hidden]))[data-teinte="peche"] { --haut: #ffe2cf; }

  /* --- En haut, quand il y en a une : la séance en direct ou l'évaluation
     (deux cartes à la même place, une seule se voit). -------------------- */
  .jour-zone { margin: 24px 0 14px; }
  .jour-carte { position: relative; display: flex; flex-direction: column; gap: 11px; min-height: 204px;
                padding: 16px 18px 18px; border-radius: 30px; background: #fff; color: var(--encre);
                text-decoration: none; box-shadow: var(--ombre); }
  .jour-zone > a:not([hidden]) ~ .jour-carte { display: none; }
  /* Aucune des deux : la zone ne prend aucune place, pas même sa marge. */
  .jour-zone:not(:has(> .jour-carte:not([hidden]))) { display: none; }
  .jour-haut { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; min-height: 20px; }
  .jour-tete { display: block; flex: none; margin: 0; color: var(--orange-texte); font: 800 16px/20px var(--sans); white-space: nowrap; }
  .jour-quoi { display: flex; align-items: center; gap: 12px; min-height: 76px; }
  .jour-icone { flex: 0 0 76px; width: 76px; height: 76px; display: grid; place-items: center; }
  .jour-icone .icone { width: 76px; height: 76px; }
  .jour-icone svg.icone { width: 60px; height: 60px; }
  .jour-textes { min-width: 0; }
  .jour-textes strong { display: block; font-size: 22px; line-height: 1.15; font-weight: 800; letter-spacing: -.012em; color: var(--encre); }
  .jour-textes span { display: block; margin-top: 2px; font-size: 15.5px; line-height: 1.3; font-weight: 600; color: var(--doux); }
  .jour-bouton { display: flex; align-items: center; justify-content: center; min-height: 50px; margin-top: auto;
                 padding: 0 16px; border-radius: 999px; background: var(--action); color: #fff;
                 box-shadow: 0 8px 18px -8px rgba(6, 63, 134, .55); font: 800 19px/1.2 var(--sans); text-decoration: none; }
  @media (hover: hover) { .jour-bouton:hover, a.jour-carte:hover .jour-bouton { background: var(--blue-dark); color: #fff; } }
  @media (max-width: 359px) { .jour-carte { min-height: 226px; } }
  .jour-carte .jour-bouton:focus-visible, a.jour-carte:focus-visible, .porte:focus-visible {
    outline: 3px solid var(--action); outline-offset: 3px; }
  .jour-direct .jour-tete::before { content: ""; display: inline-block; width: 10px; height: 10px; margin-right: 7px;
                                    border-radius: 50%; background: var(--orange); vertical-align: 1px; }

  /* --- Ma semaine : sept coupelles en porcelaine, la lettre du jour dedans.
     Un jour de travail s'allume : une perle verte, lettre blanche ; pas de
     coche, elle est gardée aux séances finies (24/12/2026, choix de
     Gwenaël). Aujourd'hui : un petit point bleu
     (pas de cercle doré, choix de Gwenaël). Les jours sans travail ont TOUS
     la même coupelle, passés comme à venir. La même carte avec ou sans
     travail à faire. ------------------------------------------------ */
  /* Une seule bande (24/12/2026, choix de Gwenaël) : la semaine et, quand il y
     en a un, le prochain contrôle ; sans contrôle, la semaine prend tout. */
  .bande { display: flex; align-items: center; gap: 14px 20px; box-sizing: border-box; margin: 18px 0 14px; padding: 17px 14px 16px; background: #fff;
           border-radius: 28px; box-shadow: var(--ombre); }
  .bande:not(:has(> :not([hidden]))) { display: none; }
  .jour-zone:has(> .jour-carte:not([hidden])) + .bande { margin-top: 0; }
  #ecran-espace .semaine { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 13px;
    margin: 0; padding: 0; background: none; border: 0; border-radius: 0; box-shadow: none; }
  #ecran-espace .semaine[hidden] { display: none; }
  #ecran-espace .semaine h2 { margin: 0; text-align: center; font: 800 17px/1.2 var(--sans); color: var(--encre); }
  #ecran-espace .semaine-ligne { display: flex; flex-direction: column; flex-wrap: nowrap; align-items: center; gap: 13px; }
  #ecran-espace .semaine-jours { --entre: clamp(3px, 1.8vw, 8px); --rond: min(42px, calc((100vw - 60px - 6 * var(--entre)) / 7));
    display: grid; flex: none; grid-template-columns: repeat(7, var(--rond)); gap: 0 var(--entre); margin: 0; padding: 0 0 6px; }
  #ecran-espace .semaine-jours li { position: relative; }
  #ecran-espace .case-jour { position: relative; display: block; width: var(--rond); height: var(--rond); aspect-ratio: auto;
                             border: 0; border-radius: 50%; background: none; box-shadow: none; }
  /* La coupelle occupe 80 % de son image (le reste : son ombre). */
  .case-jour img { position: absolute; left: -12.5%; top: -12.5%; display: block; width: 125%; height: 125%; max-width: none; }
  #ecran-espace .semaine-jours .lettre { position: absolute; z-index: 1; inset: 0; display: grid; place-items: center; color: #55667b;
    font-size: calc(var(--rond) * .43); font-weight: 800; line-height: 1; }
  #ecran-espace .semaine-jours .fait .lettre { color: #fff; text-shadow: 0 1px 1px rgba(0, 60, 50, .4); }
  .semaine-jours .aujourdhui::after { content: ""; position: absolute; bottom: -8px; left: 50%; width: 5px; height: 5px;
                                      margin-left: -2.5px; border-radius: 50%; background: var(--action); }
  /* Un jour travaillé se touche : il ouvre la feuille de ce jour. */
  #ecran-espace .semaine-jours button { position: relative; display: block; margin: 0; padding: 0; min-height: 0;
    border: 0; border-radius: 50%; background: none; box-shadow: none; color: inherit; font: inherit; cursor: pointer; transition: transform .15s ease;
    -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
  #ecran-espace .semaine-jours button:active { transform: scale(.92); }
  #ecran-espace .semaine-jours button:focus-visible { outline: 3px solid var(--action); outline-offset: 3px; }
  @media (hover: hover) { #ecran-espace .semaine-jours button:hover { background: none; transform: translateY(-2px); } }
  @media (prefers-reduced-motion: reduce) { #ecran-espace .semaine-jours button { transition: none; transform: none !important; } }
  #ecran-espace .semaine-compte { margin: 0; text-align: center; color: var(--doux); font-size: 15px; line-height: 1.25; font-weight: 600; }
  #ecran-espace .semaine-compte strong { color: var(--encre); font-weight: 800; }

  /* --- Le prochain contrôle : un petit calendrier (une image 3D vierge, le
     mois et le jour écrits dessus), toujours à la date du contrôle. Le toucher
     montre ce qu'il faut revoir. ------------------------------------------ */
  .bande .controle { display: flex; align-items: center; gap: 13px; flex: 0 1 auto; min-width: 0; min-height: 0; margin: 0; padding: 10px 16px 10px 12px;
    border: 0; border-radius: 20px; background: #fdeef0; box-shadow: none; color: #a3182c; font-family: var(--sans); text-align: left; transform: none;
    cursor: pointer; touch-action: manipulation; }
  .bande .controle[hidden] { display: none; }
  .bande .controle:focus-visible { outline: 3px solid var(--action); outline-offset: 2px; }
  @media (hover: hover) { .bande .controle:hover { background: #fbe0e4; color: #a3182c; transform: none; } }
  .calendrier { --l: 46px; position: relative; flex: none; width: var(--l); height: calc(var(--l) * 1.074); text-align: center; filter: drop-shadow(0 2px 2.5px rgba(8, 40, 90, .22)); }
  .calendrier img { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
  .calendrier small, .calendrier b { position: absolute; left: 0; width: 100%; font-family: var(--sans); font-weight: 800; }
  .calendrier small { top: calc(var(--l) * .185); color: #fff; font-size: calc(var(--l) * .207); line-height: 1.16; }
  .calendrier b { top: calc(var(--l) * .49); color: var(--encre); font-size: calc(var(--l) * .413); line-height: 1.16; }
  .controle-textes { min-width: 0; white-space: normal; overflow-wrap: break-word; } /* un bouton du site ne va pas à la ligne */
  .controle-textes strong { display: block; font: 800 16px/1.2 var(--sans); }
  #controle-chapitres { display: block; margin-top: 2px; font: 600 14px/1.25 var(--sans); color: var(--doux); }
  .feuille-quand { margin: -2px 0 6px; font: 600 16px/1.35 var(--sans); color: var(--doux); }

  /* --- La feuille d'un jour (23/12/2026) : elle monte du bas au téléphone,
     elle se pose au milieu sur un grand écran. --------------------------- */
  .feuille { box-sizing: border-box; width: 100%; max-width: 560px; max-height: min(86dvh, 720px); margin: auto auto 0; padding: 22px 20px calc(22px + env(safe-area-inset-bottom));
             overflow-y: auto; overscroll-behavior: contain; border: 0; border-radius: 28px 28px 0 0; background: #fff; color: var(--encre); font-family: var(--sans); }
  .feuille::backdrop { background: rgba(11, 37, 70, .4); }
  body:has(.feuille[open]) { overflow: hidden; }
  .feuille-tete { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 6px; }
  .feuille-tete h2 { margin: 0; font: 800 23px/1.2 var(--sans); letter-spacing: -.012em; color: var(--encre); }
  /* Le titre reçoit le focus pour les lecteurs d'écran ; il n'est pas un
     bouton : ni contour, ni le halo de la charte (24/12/2026). */
  .feuille-tete h2:focus, .feuille .inst-tete h2:focus { outline: none; box-shadow: none; }
  .feuille .feuille-fermer { flex: none; display: grid; place-items: center; width: 44px; height: 44px; min-height: 0; margin: -4px -4px -4px 0; padding: 0; border: 0; border-radius: 50%;
                    background: #eef3f9; box-shadow: none; color: var(--encre); cursor: pointer; }
  .feuille h3 { margin: 20px 0 2px; font: 800 17px/1.3 var(--sans); color: var(--encre); }
  .feuille ul { display: block; margin: 0; padding: 0; list-style: none; }
  .feuille ul[hidden] { display: none; }
  .feuille li { display: flex; align-items: center; gap: 13px; margin: 0; padding: 10px 0; border-bottom: 1px solid #e6ecf3; }
  .feuille li:last-child { border-bottom: 0; }
  .feuille .icone { flex: none; width: 50px; height: 50px; }
  .feuille .boulier { display: block; }
  .feuille-textes { flex: 1; min-width: 0; }
  .feuille-textes > * { display: block; overflow-wrap: anywhere; }
  .feuille-textes strong { font: 800 16.5px/1.25 var(--sans); }
  .feuille-textes span { font: 600 15px/1.35 var(--sans); color: var(--doux); }
  .feuille-textes .gagne { color: #0a6b43; font-weight: 700; }
  .feuille .revoir { flex: none; display: grid; place-items: center; min-height: 44px; box-sizing: border-box; padding: 0 18px; border-radius: 99px; background: var(--action); color: #fff; font: 800 15px/1.2 var(--sans); text-decoration: none; }
  .feuille .revoir:focus-visible, .feuille .feuille-fermer:focus-visible { outline: 3px solid var(--encre); outline-offset: 2px; }
  /* « Mettre maths&go sur ton écran d'accueil ? » et ses gestes (24/12/2026). */
  .inst-tete { display: flex; align-items: center; gap: 16px; }
  .inst-tete img { flex: none; width: 68px; height: 68px; border-radius: 16px; box-shadow: 0 4px 10px rgba(8, 40, 90, .22); }
  .inst-tete h2 { margin: 0; font: 800 22px/1.25 var(--sans); letter-spacing: -.012em; color: var(--encre); }
  .feuille .inst-mot { margin: 12px 0 0; font: 600 16px/1.4 var(--sans); color: var(--doux); }
  /* Les gestes : les boutons du téléphone, dessinés comme là-bas, numérotés. */
  .inst-gestes { list-style: none; counter-reset: geste; margin: 18px 0 0; padding: 0; }
  .feuille .inst-gestes li { counter-increment: geste; gap: 12px; padding: 5px 0; border: 0; }
  .inst-gestes li::before { content: counter(geste); flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: var(--action); color: #fff; font: 800 16px/1 var(--sans); }
  .inst-gestes b { display: inline-flex; align-items: center; gap: 12px; min-height: 50px; padding: 0 18px; border: 1px solid #dcdfe6; border-radius: 14px; background: #eef0f4; color: #111; font: 500 17px/1.2 system-ui, -apple-system, Roboto, sans-serif; }
  .inst-gestes b svg { flex: none; }
  .inst-gestes .signe { justify-content: center; width: 50px; padding: 0; border-radius: 50%; }
  /* La barre d'adresse de l'iPhone (iOS 27), son bouton entouré. */
  .inst-gestes .adresse-ios { gap: 8px; padding: 0 14px 0 6px; border-radius: 99px; font-size: 16px; }
  .inst-gestes .adresse-ios i { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 3px var(--action); }
  .inst-gestes .plein { border-color: #0a6ae0; border-radius: 99px; background: #0a6ae0; color: #fff; font-weight: 600; }
  .inst-gestes small { font: 600 15px/1.3 var(--sans); color: var(--doux); }
  .inst-boutons { display: flex; gap: 12px; margin-top: 20px; }
  .feuille .inst-boutons button { flex: 1; min-height: 52px; border: 0; border-radius: 99px; background: var(--action); color: #fff; font: 800 17px/1 var(--sans); }
  .feuille .inst-boutons .non { background: #eef3f9; color: var(--encre); }
  .feuille .inst-boutons button:focus-visible { outline: 3px solid var(--encre); outline-offset: 2px; }
  @media (min-width: 600px) { .feuille { margin: auto; padding: 26px 28px; border-radius: 28px; } }
  /* Téléphone couché : ce qui est fait à gauche, « À retravailler » à droite. */
  @media (min-width: 600px) and (max-height: 520px) {
    .feuille[open]:has(#feuille-revoir:not([hidden])) { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: auto auto 1fr; column-gap: 32px; max-width: 800px; padding: 18px 24px; }
    .feuille:has(#feuille-revoir:not([hidden])) .feuille-tete { grid-column: 1 / -1; }
    .feuille:has(#feuille-revoir:not([hidden])) #feuille-faits { grid-column: 1; grid-row: 2 / 4; }
    .feuille h3 { margin-top: 8px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .feuille[open] { animation: feuille-monte .22s ease-out; }
    @keyframes feuille-monte { from { transform: translateY(40px); opacity: 0; } }
  }

  /* --- Les portes ------------------------------------------------------ */
  /* Une porte : un grand rond en 3D, son nom et UNE information, posés sur le
     fond. Le nombre par rangée (--colonnes) dépend de l'écran et du nombre
     d'activités ; la dernière rangée est toujours centrée. */
  #applis { --colonnes: 2; --ecart: 14px; display: flex; flex-wrap: wrap; justify-content: center; gap: 26px var(--ecart); margin: 30px 0 0; }
  #applis > li { flex: none; width: calc((100% - (var(--colonnes) - 1) * var(--ecart)) / var(--colonnes) - .1px); }
  #applis > li.aide { width: 100%; }
  .porte { position: relative; display: flex; flex-direction: column; align-items: center; height: 100%;
           padding: 0 0 4px; border-radius: 28px; text-decoration: none; background: none; color: var(--encre); transition: transform .18s ease; }
  @media (hover: hover) { a.porte:hover { color: var(--encre); transform: translateY(-3px); } }
  @media (prefers-reduced-motion: reduce) { .porte { transition: none; } a.porte:hover { transform: none; } }
  .porte { --icone: min(100%, 166px); }
  .rond-porte { position: relative; display: block; width: var(--icone); flex: none; }
  .porte .icone { display: block; width: 100%; height: auto; aspect-ratio: 1; flex: none; filter: drop-shadow(0 10px 11px rgba(8, 40, 90, .2)); }
  .porte svg.icone { padding: 22px; box-sizing: border-box; border-radius: 50%; background: #fff; }
  .boulier { position: relative; }
  .boulier img { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
  .boulier img + img { transform: translateX(-9.583%) scale(.88); }
  .porte-textes { display: block; max-width: 100%; margin-top: 8px; text-align: center; }
  .porte-nom { display: block; font-size: clamp(16px, 4.87vw, 19px); line-height: 1.2; font-weight: 800; letter-spacing: -.012em; color: var(--encre); }
  .porte-ligne { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; column-gap: 6px; min-height: 25px;
                 font-size: 14.5px; line-height: 1.25; font-weight: 600; color: var(--doux); }
  .porte-ligne svg { display: block; flex: none; }
  /* L'accueil s'affiche d'un coup (24/12/2026) : une progression PAS ENCORE LUE
     n'est pas « rien fait ». Sa place est gardée par un trait gris, et la
     semaine est pâle ; quand tout est lu, rien ne bouge. */
  .porte-ligne.attend::before { content: ""; width: min(58%, 74px); height: 10px; border-radius: 5px; background: #dfe7ef; }
  .semaine.attend .semaine-jours { opacity: .4; }
  #valider.en-cours { position: relative; }
  @media (prefers-reduced-motion: no-preference) {
    .semaine-jours { transition: opacity .2s; }
    #applis.arrive .porte-ligne { animation: arrive .2s ease-out; }
    @keyframes arrive { from { opacity: 0; } }
  }
  /* Entre « Entrer » et l'espace : trois points dans le bouton, après 0,3 s. */
  #valider.en-cours::after { content: "● ● ●"; position: absolute; inset: 0; display: grid; place-items: center; border-radius: inherit;
    background: inherit; font-size: .7em; letter-spacing: .15em; opacity: 0; animation: patiente 0s .3s forwards; }
  @keyframes patiente { to { opacity: 1; } }
  .porte-ligne .ceinture, .porte-ligne .ceinture-conv { overflow: visible; margin-top: 4px; }
  .porte-ligne .ceinture-3d { flex: none; width: 50px; height: auto; margin-top: 3px; }
  .porte-ligne .medaille { width: 14px; height: 14px; border-radius: 50%; background: #d9a300; box-shadow: inset 0 0 0 1.5px rgba(6, 63, 134, .18); }
  .porte-ligne .medaille.bronze { background: #c98446; }
  .porte-ligne .medaille.argent { background: #c4ccd6; }
  .porte-ligne .medaille.platine { background: #a9dbe8; }
  .porte-ligne .mondes { display: flex; gap: 3px; margin-top: 4px; }
  .porte-ligne .monde-p { width: clamp(20px, 6.4vw, 25px); height: clamp(20px, 6.4vw, 25px); }
  /* Une séance du jour pas encore finie (24/12/2026, choix de Gwenaël) : un
     point orange posé sur le bord du rond, en haut à droite. La ligne dit
     toujours où l'élève en est ; le point seul dit « à faire ». */
  .point-a-faire { position: absolute; top: 14.6%; right: 14.6%; box-sizing: border-box; width: clamp(17px, 17%, 26px); aspect-ratio: 1; transform: translate(50%, -50%);
    border: 2.5px solid #fff; border-radius: 50%; background: #f26a1b; box-shadow: 0 2px 5px rgba(8, 40, 90, .28); }
  /* L'effet quand on appuie (26/12/2026, idée de Gwenaël) : la tache de SPLAT!
     s'écrase et rebondit (animerPortes). Au repos on voit l'icône entière ; ses
     morceaux (fond, ombre, tache) ne la remplacent que pendant l'effet. */
  .splat-morceaux { position: absolute; top: 0; left: 0; width: 100%; height: 100%; visibility: hidden; filter: drop-shadow(0 10px 11px rgba(8, 40, 90, .2)); pointer-events: none; }
  .splat-morceaux img { position: absolute; top: 0; left: 0; display: block; width: 100%; height: 100%; }
  .splat-joue .splat-morceaux { visibility: visible; }
  .splat-joue > .icone { visibility: hidden; }
  .splat-goutte { position: fixed; z-index: 5; border-radius: 50%; pointer-events: none; background: radial-gradient(circle at 34% 28%, #dbe6ff 0 9%, #3f7bff 24%, #1458ee 58%, #0a3fbd); }
  /* Solèy fermé (étape 3, 18/12/2026) : la porte reste à sa place, éteinte,
     sans lien ; la phrase dit ce qui l'ouvre. */
  .porte.fermee { cursor: default; }
  .porte.fermee .icone { opacity: .5; filter: grayscale(.75); }
  /* Tablette et ordinateur : les rangées sont pleines, la dernière est centrée,
     quel que soit le nombre d'activités. */
  @media (min-width: 600px) {
    #applis:has(> li:nth-child(5)) { --colonnes: 3; }
    .porte-ligne { min-height: 32px; } /* la hauteur d'une ceinture */
    /* « 2 jours cette semaine » : sa ligne est gardée, vide ou pas encore lue,
       pour que rien ne descende quand elle arrive (24/12/2026). */
    #ecran-espace .semaine-compte:empty { display: block; min-height: 1.25em; }
  }
  @media (min-width: 740px) { #applis:has(> li:nth-child(7)) { --colonnes: 4; } }
  @media (min-width: 600px) and (max-width: 899px) { #applis:has(> li:nth-child(7)) .porte-nom { font-size: 17px; } #applis:has(> li:nth-child(7)) .monde-p { width: 23px; height: 23px; } }
  /* --- Grand écran (900 px et plus) : la même page, plus large. --------- */
  @media (min-width: 900px) {
    main.etroit:has(#ecran-espace:not([hidden])) { max-width: 1040px; padding-top: 30px; }
    #ecran-espace { display: grid; grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); column-gap: 20px; align-items: stretch; }
    #ecran-espace > .entete-espace, #ecran-espace > #applis { grid-column: 1 / -1; }
    #ecran-espace h1 { font-size: 50px; letter-spacing: -.028em; }
    .identite .classe, .identite #changer { font-size: 17px; }
    #ecran-espace > .jour-zone { grid-column: 1; margin: 26px 0 0; display: flex; }
    #ecran-espace > .jour-zone:not(:has(> .jour-carte:not([hidden]))) { display: none; }
    /* La bande : toute la largeur ; à droite de la séance en direct ou de
       l'évaluation quand il y en a une, le contrôle passe alors dessous. */
    #ecran-espace > .bande { grid-column: 1 / -1; margin: 26px 0 0; padding: 20px 26px; }
    #ecran-espace .semaine, #ecran-espace .semaine-ligne { gap: 15px; }
    #ecran-espace .semaine h2 { font-size: 18px; }
    #ecran-espace .semaine-jours { --rond: 54px; --entre: 18px; }
    .bande .controle { padding: 14px 22px 14px 16px; gap: 16px; max-width: 380px; }
    .calendrier { --l: 62px; }
    .controle-textes strong { font-size: 19px; }
    #controle-chapitres { font-size: 16.5px; }
    #ecran-espace > .jour-zone:has(> .jour-carte:not([hidden])) + .bande { grid-column: 2; flex-direction: column; justify-content: center; padding: 18px; }
    #ecran-espace > .jour-zone:has(> .jour-carte:not([hidden])) + .bande .semaine { flex: none; }
    #ecran-espace > .jour-zone:has(> .jour-carte:not([hidden])) + .bande .semaine-jours { --rond: 40px; --entre: 6px; }
    #ecran-espace > .jour-zone:has(> .jour-carte:not([hidden])) + .bande .controle { padding: 8px 14px; }
    #ecran-espace > .jour-zone:has(> .jour-carte:not([hidden])) + .bande .calendrier { --l: 44px; }
    #ecran-espace > .jour-zone:has(+ .bande:not(:has(> :not([hidden])))) { grid-column: 1 / -1; }
    /* Les portes : toutes de la même taille (retour de Gwenaël, 21/11). Le nombre
       de colonnes suit le nombre de portes (--portes, posé par la page) : une
       seule rangée jusqu'à cinq, trois colonnes pour six, quatre au-delà. */
    #applis, #applis:has(> li:nth-child(5)) { --colonnes: var(--portes, 4); --ecart: 22px; row-gap: 34px; margin-top: 38px; }
    .porte { --icone: min(100%, 222px); }
    .porte .icone { filter: drop-shadow(0 14px 14px rgba(8, 40, 90, .22)); }
    .porte-nom { font-size: 23px; }
    #applis[data-portes="5"] .porte-nom { font-size: 20px; }
    .porte-ligne { font-size: 16px; min-height: 32px; }
    @media (max-width: 1023px) { #applis#applis[data-portes="5"] { --colonnes: 3; } }
    /* Le bouton à droite de l'activité : la carte se lit d'un coup d'œil. */
    .jour-carte { flex: 1; min-width: 0; min-height: 164px; padding: 22px 28px 24px; display: grid; grid-template-columns: minmax(0, 1fr) auto;
                                    grid-template-rows: auto 1fr; align-items: center; gap: 4px 24px; }
    .jour-icone { flex-basis: 112px; width: 112px; height: 112px; margin: -6px 0 -6px -8px; }
    .jour-icone .icone { width: 112px; height: 112px; }
    .jour-icone svg.icone { width: 80px; height: 80px; }
    .jour-textes strong { font-size: 28px; letter-spacing: -.02em; }
    .jour-textes span { font-size: 16.5px; }
    .jour-haut { grid-column: 1 / -1; align-self: start; }
    .jour-bouton { margin: 0; min-width: 210px; min-height: 54px; font-size: 20px; }
  }
  /* --- Tablette couchée, dès deux rangées : tout tient sur l'écran (iPad
     de Gwenaël, 25/12/2026 : la deuxième rangée était coupée). Le haut est plus
     serré, « Ma semaine » passe sur une ligne, et les ronds prennent la hauteur
     qui reste. Debout, à la souris et au téléphone, rien ne change. -------- */
  @media (min-width: 900px) and (min-height: 600px) and (max-height: 1080px) and (orientation: landscape) and (hover: none) and (pointer: coarse) {
    #ecran-espace:has(#applis > li:nth-child(6)) { --reste: 412px; }
    #ecran-espace:has(#applis > li:nth-child(6)):has(> .jour-zone > .jour-carte:not([hidden])) { --reste: 482px; }
    body:not(.sur-code):has(#applis > li:nth-child(6)) .barre { margin-top: 0; }
    main.etroit:has(#ecran-espace:not([hidden]) > #applis > li:nth-child(6)) { padding-top: 12px; padding-bottom: 0; }
    #ecran-espace:has(#applis > li:nth-child(6)) h1 { font-size: 38px; }
    #ecran-espace:has(#applis > li:nth-child(6)) > .jour-zone, #ecran-espace:has(#applis > li:nth-child(6)) > .bande { margin-top: 8px; }
    #ecran-espace:has(#applis > li:nth-child(6)) > .bande { padding: 12px 26px; }
    #ecran-espace:has(#applis > li:nth-child(6)) .jour-carte { min-height: 140px; padding: 14px 24px 16px; }
    #ecran-espace:has(#applis > li:nth-child(6)) .jour-carte .jour-icone, #ecran-espace:has(#applis > li:nth-child(6)) .jour-carte .jour-icone .icone { width: 96px; height: 96px; }
    #ecran-espace:has(#applis > li:nth-child(6)) .jour-carte .jour-icone { flex-basis: 96px; }
    #ecran-espace:has(#applis > li:nth-child(6)):not(:has(> .jour-zone > .jour-carte:not([hidden]))) > .bande .semaine-jours { --rond: 46px; --entre: 13px; }
    #ecran-espace:has(#applis > li:nth-child(6)) > .bande .controle { padding: 2px 18px 2px 12px; }
    #ecran-espace:has(#applis > li:nth-child(6)) > .bande .calendrier { --l: 46px; }
    #ecran-espace:has(#applis > li:nth-child(6)):not(:has(> .jour-zone > .jour-carte:not([hidden]))) > .bande :is(h2, .semaine-compte, #controle-chapitres) { white-space: nowrap; }
    #ecran-espace:has(#applis > li:nth-child(6)):not(:has(> .jour-zone > .jour-carte:not([hidden]))) > .bande :is(.controle-textes, #controle-chapitres) { overflow: hidden; text-overflow: ellipsis; }
    #ecran-espace:has(#applis > li:nth-child(6)):not(:has(> .jour-zone > .jour-carte:not([hidden]))) > .bande .semaine:has(+ .controle:not([hidden])) .semaine-compte { display: none; } /* la place du contrôle */
    #ecran-espace:has(#applis > li:nth-child(6)):not(:has(> .jour-zone > .jour-carte:not([hidden]))) > .bande :is(.semaine, .semaine-ligne) { flex-direction: row; gap: 26px; }
    #ecran-espace:has(#applis > li:nth-child(6)) > #applis { row-gap: 14px; margin-top: 18px; }
    #ecran-espace:has(#applis > li:nth-child(6)) .porte { --icone: min(100%, 222px, max(110px, calc((100svh - var(--reste)) / 2))); }
    #ecran-espace:has(#applis > li:nth-child(6)) .porte-nom { font-size: 20px; }
    #ecran-espace:has(#applis > li:nth-child(6)) .porte-textes { margin-top: 5px; }
    body:not(.sur-code):has(#applis > li:nth-child(6)) .pied { padding: 8px 0 12px; }
  }
  /* --- Téléphone : tout sur un écran (Gwenaël, 23 et 24/12/2026). Le prénom,
     puis la classe et « Se déconnecter », la bande dessous, et les ronds
     prennent la hauteur VISIBLE qui reste (100svh : barres du navigateur affichées). Trois par rangée dès cinq
     activités, comme l'écran d'accueil d'un téléphone, deux en dessous ; la
     dernière rangée est centrée. Les ronds gardent une taille minimale : sur
     un tout petit téléphone, la page défile un peu plutôt que de devenir
     illisible. ---------------------------------------------------------- */
  @media (max-width: 599px) {
    main.etroit:has(#ecran-espace:not([hidden])) { padding-top: 10px; }
    /* Tout au centre, comme sur tablette et ordinateur, aligné sur les ronds
       (24/12/2026, choix de Gwenaël). Un prénom trop long passe à la ligne ;
       une classe trop longue finit par « … », « Se déconnecter » reste entier. */
    #ecran-espace h1 { font-size: 28px; line-height: 34px; overflow-wrap: anywhere; }
    .identite { flex-wrap: nowrap; gap: 0 4px; margin: -6px 0 -2px; }
    .identite .classe, .identite #changer { font-size: 14.5px; }
    #classe { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .identite #changer { gap: 5px; padding: 0 2px; white-space: nowrap; }
    .identite #changer svg { width: 16px; height: 16px; }
    .bande { gap: 8px 12px; margin: 6px 0 0; padding: 11px 14px 12px; border-radius: 24px; }
    .jour-zone { margin: 8px 0 12px; }
    #ecran-espace .semaine-ligne { gap: 0; width: 100%; }
    #ecran-espace .semaine { align-items: stretch; gap: 9px; }
    #ecran-espace .semaine h2 { font-size: 16px; line-height: 20px; }
    #ecran-espace .semaine-compte { display: none; }
    #ecran-espace .semaine-jours { --rond: min(34px, calc((100vw - 64px - 6 * var(--entre)) / 7)); width: 100%; justify-content: space-between; }
    /* À côté de la semaine, le calendrier et « Contrôle » ; le jour et les
       chapitres restent dits au lecteur d'écran. */
    .semaine:not([hidden]) + .controle { position: relative; flex: none; flex-direction: column; gap: 1px; margin: -5px -6px -6px 0; padding: 6px 9px 5px; border-radius: 16px; }
    .semaine:not([hidden]) + .controle .calendrier { --l: 42px; }
    .semaine:not([hidden]) + .controle .controle-textes strong { font-size: 12px; line-height: 15px; }
    .semaine:not([hidden]) + .controle :is(#controle-suite, #controle-chapitres) { position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    #ecran-espace .semaine:has(+ .controle:not([hidden])) .semaine-jours { --entre: 3px; --rond: min(32px, calc((100vw - 146px - 6 * var(--entre)) / 7)); }
    /* --dessus : la hauteur de l'en-tête et de la bande, posée par la page. */
    #applis { --rangees: 2; --reste: calc(219px + var(--dessus, 130px)); row-gap: 16px; margin-top: 18px; }
    #applis > li.aide { margin-top: 4px; }
    .porte { --icone: min(100%, 166px, max(112px, calc((100svh - var(--reste)) / var(--rangees)))); }
    .porte-textes { margin-top: 6px; }
    #applis:has(> li:nth-child(5)) { --colonnes: 3; --ecart: 4px; --reste: calc(150px + var(--dessus, 130px)); row-gap: 10px; margin: 14px -8px 0; }
    #applis:has(> li:nth-child(7)) { --rangees: 3; --reste: calc(207px + var(--dessus, 130px)); }
    #applis:has(> li:nth-child(5)) .porte { --icone: min(100% - 4px, 122px, max(64px, calc((100svh - var(--reste)) / var(--rangees)))); }
    #applis:has(> li:nth-child(5)) .porte-textes { margin-top: 5px; }
    #applis:has(> li:nth-child(5)) .porte-nom { font-size: clamp(12.5px, 3.5vw, 15px); letter-spacing: -.02em; }
    #applis:has(> li:nth-child(5)) .porte-ligne { min-height: 20px; column-gap: 4px; font-size: clamp(11.5px, 3.2vw, 13px); }
    #applis:has(> li:nth-child(5)) .ceinture-3d { width: 32px; margin-top: 1px; }
    #applis:has(> li:nth-child(5)) .mondes { gap: 1.5px; margin-top: 2px; }
    #applis:has(> li:nth-child(5)) .monde-p { width: clamp(14px, 4.3vw, 18px); height: clamp(14px, 4.3vw, 18px); }
  }
</style>
</head>
<body class="sur-code">
<div class="barre"></div>
<main class="etroit">
  <section id="ecran-code">
    <img class="logo-accueil" src="mathsgo-logo.png" alt="maths&amp;go" width="180" height="84">
    <h1>Mon espace</h1>
    <p class="sous-titre">Entre le code que ton professeur t’a donné.</p>
    <div class="carte">
      <!-- method="post" : en usage normal le JavaScript intercepte l'envoi, mais
           s'il ne s'exécute pas, le navigateur enverrait le formulaire lui-même —
           et en GET le code de l'élève se retrouverait dans la barre d'adresse. -->
      <form id="form-code" method="post" autocomplete="off">
        <label for="code" class="pour-lecteur">Ton code, 6 caractères</label>
        <div class="cec" id="cases">
          <input id="code" class="cec-champ" name="code" type="text" inputmode="latin" maxlength="6"
                 spellcheck="false" autocapitalize="characters" autocorrect="off" required>
          <span class="cec-case" aria-hidden="true"></span><span class="cec-case" aria-hidden="true"></span><span class="cec-case" aria-hidden="true"></span><span class="cec-case" aria-hidden="true"></span><span class="cec-case" aria-hidden="true"></span><span class="cec-case" aria-hidden="true"></span>
        </div>
        <div class="actions">
          <button type="submit" id="valider">Entrer</button>
        </div>
      </form>
      <p class="message erreur" id="erreur" hidden></p>
    </div>
    <!-- 05/10/2026 : plus de phrase sous la carte — les six cases disent qu'il
         faut six caractères. -->
  </section>

  <section id="ecran-espace" hidden>
    <div class="entete-espace">
    <h1 id="titre">Mon espace</h1>
    <div class="identite">
      <span class="classe" id="classe" hidden></span>
      <button type="button" class="secondaire" id="changer"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15.5 8l4 4-4 4M19 12H10"/></svg><span>Se déconnecter</span></button>
    </div>
    </div>
    <!-- La séance en direct et l'évaluation : la première visible cache
         l'autre (règle CSS). -->
    <div class="jour-zone" id="jour-zone">
      <a class="jour-carte jour-direct" id="direct-lien" href="direct.php" hidden>
        <span class="jour-haut"><span class="jour-tete">En direct</span></span>
        <span class="jour-quoi"><span class="jour-icone"><img class="icone" src="images/menu/direct.webp?v=<?= $versionImages ?>" width="480" height="480" alt="" decoding="async"></span><span class="jour-textes"><strong>Séance en direct</strong><span>Ton professeur a lancé une séance.</span></span></span>
        <span class="jour-bouton">Rejoindre la classe</span>
      </a>
      <a class="jour-carte" id="evaluation-lien" href="#" hidden>
        <span class="jour-haut"><span class="jour-tete">Aujourd’hui</span></span>
        <span class="jour-quoi"><span class="jour-icone"><img class="icone" src="images/menu/defi-tables.webp?v=<?= $versionImages ?>" width="480" height="480" alt="" decoding="async"></span><span class="jour-textes"><strong>Évaluation de tables</strong><span id="evaluation-lien-texte">Commencer l’évaluation.</span></span></span>
        <span class="jour-bouton">Commencer</span>
      </a>
    </div>
    <!-- La bande : ce que l'élève a fait cette semaine, et son prochain
         contrôle. Le travail à faire se voit sur les ronds. -->
    <div class="bande">
      <section class="semaine" id="semaine" aria-labelledby="semaine-titre" hidden>
        <h2 id="semaine-titre">Ma semaine</h2>
        <div class="semaine-ligne">
          <ol class="semaine-jours" id="semaine-jours"></ol>
          <p class="semaine-compte" id="semaine-compte"></p>
        </div>
      </section>
      <button type="button" class="controle" id="controle" aria-haspopup="dialog" hidden>
        <span class="calendrier" aria-hidden="true"><img src="images/menu/calendrier-rouge.webp?v=<?= $versionImages ?>" width="176" height="189" alt="" decoding="async"><small id="controle-mois"></small><b id="controle-numero"></b></span>
        <span class="controle-textes"><strong>Contrôle<span id="controle-suite"></span></strong><span id="controle-chapitres"></span></span>
      </button>
    </div>
    <h2 class="a-lire-seul" id="portes-titre">Mes activités</h2>
    <ul id="applis" aria-labelledby="portes-titre"></ul>
    <!-- Toucher un jour de « Ma semaine » (choix de Gwenaël, 23/12/2026) : ce
         que l'élève a fait ce jour-là, puis « À retravailler ». Remplie par la
         page (remplirFeuille), en textContent. -->
    <dialog class="feuille" id="feuille-jour" aria-labelledby="feuille-titre">
      <div class="feuille-tete"><h2 id="feuille-titre" tabindex="-1"></h2>
        <button type="button" class="feuille-fermer" id="feuille-fermer" aria-label="Fermer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <ul id="feuille-faits"></ul>
      <h3 id="feuille-revoir-titre" hidden>À retravailler</h3>
      <ul id="feuille-revoir" aria-labelledby="feuille-revoir-titre" hidden></ul>
    </dialog>
    <!-- Le prochain contrôle : ses chapitres à revoir, chacun avec sa porte. -->
    <dialog class="feuille" id="feuille-controle" aria-labelledby="feuille-controle-titre">
      <div class="feuille-tete"><h2 id="feuille-controle-titre" tabindex="-1"></h2>
        <button type="button" class="feuille-fermer" id="feuille-controle-fermer" aria-label="Fermer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <p class="feuille-quand" id="feuille-controle-quand"></p>
      <ul id="feuille-controle-chapitres"></ul>
    </dialog>
    <!-- Une porte touchée quand le serveur ne donne pas de billet d'entrée. -->
    <dialog class="feuille" id="feuille-panne" aria-labelledby="feuille-panne-titre" aria-describedby="feuille-panne-mot">
      <div class="feuille-tete"><h2 id="feuille-panne-titre">L’activité ne s’ouvre pas</h2></div>
      <p class="inst-mot" id="feuille-panne-mot">Réessaie dans un moment.</p>
      <div class="inst-boutons"><button type="button" id="feuille-panne-fermer">D’accord</button></div>
    </dialog>
  </section>

  <!-- L'appli Cours : la liste des chapitres (#cours) et le sommaire d'un
       chapitre (#cours=3e-PYT), dessinés par la page (dessinerCours) avec
       textContent : rien du serveur ne devient du HTML. Une fiche s'ouvre sur
       mathsgo.re, dans le même onglet ; son bouton « ◀ Mes cours » ramène ici,
       au chapitre (#cours=…). Seul le JOUR où l'élève touche une fiche est
       noté pour son professeur (lot « cours-ouvertures », noterOuverture). -->
  <section id="ecran-cours" hidden>
    <div class="cours-tete">
      <a class="rond" id="cours-retour" href="#" aria-label="Mon espace"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M19 12H5M11 6l-6 6 6 6"></path></svg></a>
      <h1>Mes cours</h1>
    </div>
    <div id="cours-corps"></div>
  </section>

  <!-- Mettre maths&go sur l'écran d'accueil (24/12/2026, choix de Gwenaël) : la
       question, une fois, puis les gestes ; hors des écrans, pour s'ouvrir
       aussi depuis Infos (#installer) sur l'écran du code. -->
  <dialog class="feuille" id="feuille-installer" aria-labelledby="installer-titre">
    <div class="inst-tete"><img src="apple-touch-icon.png" width="68" height="68" alt=""><h2 id="installer-titre" tabindex="-1"></h2></div>
    <div id="installer-question">
      <p class="inst-mot">Tu touches l’icône, tu tapes ton code, et tu y es.</p>
      <div class="inst-boutons"><button type="button" class="non" id="installer-non"></button><button type="button" id="installer-oui">Oui</button></div>
    </div>
    <div id="installer-gestes" hidden>
      <ol class="inst-gestes" data-appareil="iphone-27" hidden>
        <li><b class="adresse-ios" role="img" aria-label="Les trois lignes, à gauche de l’adresse, en bas"><i><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h10"/></svg></i><span>suivi.mathsgo.re</span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M19 12a7 7 0 1 1-2.5-5.4M17 3v4h-4"/></svg></b></li>
        <li><b><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2"/></svg>Partager</b></li>
        <li><b class="signe" role="img" aria-label="En voir plus"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg></b><small>En voir plus</small></li>
        <li><b><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>Sur l’écran d’accueil</b></li>
        <li><b class="plein">Ajouter</b><small>en haut, à droite</small></li>
      </ol>
      <ol class="inst-gestes" data-appareil="iphone-26" hidden>
        <li><b class="signe" role="img" aria-label="Les trois points"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></g></svg></b><small>en bas, à droite</small></li>
        <li><b><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2"/></svg>Partager</b></li>
        <li><b class="signe" role="img" aria-label="En voir plus"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg></b><small>En voir plus</small></li>
        <li><b><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>Sur l’écran d’accueil</b></li>
        <li><b class="plein">Ajouter</b><small>en haut, à droite</small></li>
      </ol>
      <ol class="inst-gestes" data-appareil="iphone" hidden>
        <li><b class="signe" role="img" aria-label="Partager"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2"/></svg></b><small>en bas, au milieu</small></li>
        <li><b><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>Sur l’écran d’accueil</b></li>
        <li><b class="plein">Ajouter</b><small>en haut, à droite</small></li>
      </ol>
      <ol class="inst-gestes" data-appareil="haut-26" hidden>
        <li><b class="signe" role="img" aria-label="Partager"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2"/></svg></b><small>en haut, à droite</small></li>
        <li><b class="signe" role="img" aria-label="En voir plus"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg></b><small>En voir plus</small></li>
        <li><b><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>Sur l’écran d’accueil</b></li>
        <li><b class="plein">Ajouter</b><small>en haut, à droite</small></li>
      </ol>
      <ol class="inst-gestes" data-appareil="haut" hidden>
        <li><b class="signe" role="img" aria-label="Partager"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2"/></svg></b><small>en haut, à droite</small></li>
        <li><b><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>Sur l’écran d’accueil</b></li>
        <li><b class="plein">Ajouter</b><small>en haut, à droite</small></li>
      </ol>
      <ol class="inst-gestes" data-appareil="android" hidden>
        <li><b class="signe" role="img" aria-label="Les trois points"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/></g></svg></b><small>en haut, à droite</small></li>
        <li><b><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>Ajouter à l’écran d’accueil</b></li>
        <li><b class="plein">Installer</b></li>
      </ol>
      <ol class="inst-gestes" data-appareil="samsung" hidden>
        <li><b class="signe" role="img" aria-label="Les trois traits"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg></b><small>en bas, à droite</small></li>
        <li><b><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>Ajouter la page à</b></li>
        <li><b>Écran d’accueil</b></li>
        <li><b class="plein">Ajouter</b></li>
      </ol>
      <div class="inst-boutons"><button type="button" class="non" id="installer-apres">Plus tard</button><button type="button" id="installer-fait">C’est fait</button></div>
    </div>
  </dialog>
</main>

<!-- 08/09/2026 : le pied ne propose plus qu'une seule chose, et elle reste
     ici. Il offrait auparavant deux sorties vers mathsgo.re, dont une page de
     confidentialité écrite pour un visiteur du site — elle parle de cookies et
     de mesure d'audience, elle dit « maths&go ne crée pas de compte élève » à
     un enfant qui se croit connecté, et son bouton « Retour à l'accueil » le
     déposait sur l'accueil du site. La licence n'est plus rappelée ici :
     l'espace est un service, pas un document ; elle est dite dans infos.php. -->
<footer class="pied">
  <img src="favicon.svg?v=<?= substr(md5_file(__DIR__ . '/favicon.svg'), 0, 10) ?>" width="26" height="26" alt="maths&amp;go">
  <a href="infos.php">Infos et confidentialité</a>
</footer>

<!-- « C'est toujours toi ? » : hors de <main>, de l'en-tête et du pied, qui
     deviennent inertes tant qu'elle est posée. Les mots sont ceux des applis. -->
<div id="garde" class="garde" role="dialog" aria-modal="true" aria-labelledby="garde-titre" hidden>
  <div class="garde-carte cec-garde">
    <p id="garde-titre" class="cec-garde-titre">C’est toujours toi&nbsp;?</p>
    <div class="cec-garde-ligne">
      <p id="garde-erreur" class="cec-garde-erreur" role="alert" hidden></p>
      <p class="cec-garde-consigne">Retape ton code pour continuer.</p>
    </div>
    <form id="garde-form" class="cec-garde-cadre" method="post" autocomplete="off">
      <label class="pour-lecteur" for="garde-code">Ton code, 6 caractères</label>
      <div class="cec" id="garde-cases">
        <input id="garde-code" class="cec-champ" type="text" inputmode="latin" maxlength="6" autocapitalize="characters"
               autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="garde-erreur">
        <span class="cec-case" aria-hidden="true"></span><span class="cec-case" aria-hidden="true"></span><span class="cec-case" aria-hidden="true"></span><span class="cec-case" aria-hidden="true"></span><span class="cec-case" aria-hidden="true"></span><span class="cec-case" aria-hidden="true"></span>
      </div>
      <button type="submit" id="garde-oui" class="cec-garde-entrer">Entrer</button>
    </form>
    <button type="button" id="garde-non" class="cec-garde-non">Non, ce n’est pas moi</button>
  </div>
</div>

<script nonce="<?= htmlspecialchars($nonce, ENT_QUOTES) ?>">
(() => {
  "use strict";
  // Revenue dans le cadre d'une appli : la page qui l'entoure s'en occupe.
  if (window.MATHSGO_DANS_FENETRE) return;
  const CLE = "mathsgo-suivi-code";
  // « Se déconnecter » vide aussi la mémoire de l'onglet côté mathsgo.re
  // (08/11/2026) : l'accueil du site, avec ?sortie=1, la vide et renvoie ici
  // avec ?oublier=1 (assets/js/eleve-retour-espace.js). Adresse fixe.
  const SORTIE_PAR_LE_SITE = "https://mathsgo.re/?sortie=1";
  const $ = id => document.getElementById(id);

  // Le code n'est retenu que le temps de l'onglet (sessionStorage), pas d'une
  // visite à l'autre : sur un poste partagé au collège, l'espace ne doit pas
  // rouvrir « Bonjour Léa » au camarade suivant. Retaper six caractères est
  // le geste qui dit « c'est moi ». Les applis, sur mathsgo.re, gardent leur
  // propre copie du code dans la mémoire de LEUR onglet (sessionStorage du
  // site, que cette page ne peut pas toucher) : « Se déconnecter » vide les
  // deux, ici par revenirAuCode, là-bas par le passage par ?sortie=1.
  function stockage() {
    try { return window.sessionStorage; } catch (_) { return null; }
  }
  function lireCode() {
    try { return stockage()?.getItem(CLE) || ""; } catch (_) { return ""; }
  }
  function ecrireCode(code) {
    try { code ? stockage()?.setItem(CLE, code) : stockage()?.removeItem(CLE); } catch (_) {}
    // Lot 8 : la copie de l'espace part avec le code (« Se déconnecter »,
    // ?oublier=1, un code que le serveur ne connaît plus).
    if (!code) { oublierCopie(); oublierGeste(); }
  }

  // Lot 8 (retours du 31/10/2026) : la DERNIÈRE COPIE de l'espace — prénom,
  // classe, tuiles dans leur ordre, jauges, tuiles du haut (séance en direct,
  // évaluation). Elle vit dans le même sessionStorage que le code, le même
  // temps (l'onglet), et part avec lui. Au retour d'une appli, elle est
  // redessinée tout de suite, puis remplacée par la réponse du serveur.
  // Rien n'y entre que ce que la page a déjà affiché ; tout en ressort par
  // textContent, et une tuile ne mène qu'à une adresse de mathsgo.re.
  const CLE_COPIE = "mathsgo-suivi-espace";
  // Relecture Codex n°2 de Solèy (B1, 18/12/2026) : une porte que le serveur
  // dit FERMÉE (« ferme » : sa phrase, Solèy) le reste dans la copie — avant,
  // au retour d'une appli (ou hors ligne), la tuile fermée redevenait un lien.
  // Une chaîne courte seulement (120 signes), relue à chaque passage :
  // lireCopie, garderCopie et ouvrir le font chacune sur place (une ligne),
  // pour rester des fonctions qui se suffisent.
  function oublierCopie() {
    try { stockage()?.removeItem(CLE_COPIE); } catch (_) {}
  }
  function lireCopie(code) {
    let copie = null;
    try { copie = JSON.parse(stockage()?.getItem(CLE_COPIE) || "null"); } catch (_) { return null; }
    if (!copie || typeof copie !== "object" || copie.code !== code || !Array.isArray(copie.applis)) return null;
    copie.applis = copie.applis.filter(appli => appli && typeof appli === "object" && typeof appli.cle === "string"
      && typeof appli.url === "string" && /^https:\/\/mathsgo\.re\//.test(appli.url));
    // (B1 : « ferme » relu comme ce qui vient du serveur, sinon retiré.)
    copie.applis.forEach(appli => {
      const ferme = typeof appli.ferme === "string" ? appli.ferme.trim().slice(0, 120) : "";
      if (ferme) appli.ferme = ferme; else delete appli.ferme;
    });
    if (!copie.jauges || typeof copie.jauges !== "object" || Array.isArray(copie.jauges)) copie.jauges = {};
    if (!copie.haut || typeof copie.haut !== "object") copie.haut = null;
    return copie;
  }
  function ecrireCopie(copie) {
    try { stockage()?.setItem(CLE_COPIE, JSON.stringify(copie)); } catch (_) {}
  }
  // « Le travail du jour » (24/12/2026) : les séances cochées par le professeur
  // que l'élève n'a pas encore finies aujourd'hui. Le SERVEUR le dit
  // (api/eleve.php, « aFaire » : {jour, cles} ; lib/applis.php, seance_finie,
  // la règle qui ouvre aussi Solèy). Relu ici, réponse ou copie de l'onglet :
  // seulement des applis de l'élève, et seulement le jour même (une copie
  // d'hier n'allume rien).
  function seancesAFaire(donnees) {
    const lu = donnees.aFaire;
    if (!lu || typeof lu !== "object" || lu.jour !== jourDeLAppareil() || !Array.isArray(lu.cles)) return [];
    return (donnees.applis || []).filter(appli => appli.disponible && appli.url && lu.cles.includes(appli.cle)).map(appli => appli.cle);
  }
  function garderCopie(code, donnees, jauges) {
    if (lireCode() !== code) return;
    const ancienne = lireCopie(code);
    const copie = {
      code,
      prenom: typeof donnees.prenom === "string" ? donnees.prenom : "",
      classe: typeof donnees.classe === "string" ? donnees.classe : "",
      applis: (donnees.applis || []).filter(appli => appli.disponible && appli.url).map(appli => Object.assign({
        cle: appli.cle, nom: appli.nom, description: appli.description, url: appli.url,
        ancre: appli.ancre || null, disponible: true},
        typeof appli.ferme === "string" && appli.ferme.trim() ? {ferme: appli.ferme.trim().slice(0, 120)} : {})),
      jauges: jauges || {},
      haut: hautCourant || (ancienne ? ancienne.haut : null),
      // (Relu par seancesAFaire à chaque dessin.)
      aFaire: donnees.aFaire || null
    };
    // L'appli Cours (lot « cours-appli ») : ses chapitres, seulement si la
    // classe l'a — au retour d'une fiche, l'écran du chapitre se dessine tout
    // de suite, sans passer par Mon espace. Relus par coursLus, comme ce qui
    // vient du serveur.
    if (Array.isArray(donnees.cours)) copie.cours = donnees.cours;
    // (Le prochain contrôle, relu par controleLu à chaque dessin.)
    if (donnees.controle && typeof donnees.controle === "object") copie.controle = donnees.controle;
    ecrireCopie(copie);
  }
  // Les tuiles du haut, notées à chaque lecture de api/direct.php : elles
  // reviennent à leur place au retour, au lieu de pousser la grille après.
  function noterHaut(code, haut) {
    const copie = lireCopie(code);
    if (!copie || lireCode() !== code) return;
    copie.haut = haut;
    ecrireCopie(copie);
  }
  function nettoyer(brut) {
    return (brut || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  }
  // Les six cases (module commun code-en-cases.js, lot « code en cases ») :
  // elles recopient la vraie case de saisie, invisible ; la case suivante à
  // remplir est entourée de bleu, et quand les six sont pleines aucune ne
  // l'est (le geste suivant, c'est « Entrer »). Toucher une case pleine la
  // choisit : la lettre tapée la remplace. Le curseur du navigateur, lui,
  // reste toujours au bout (loupe et double-tap de l'iPhone compris).
  const casesCode = window.MathsGoCodeEnCases.monter($("code"), {nettoyer});
  function dessinerCases() { casesCode.dessiner(); }
  function afficherErreur(message) {
    $("erreur").textContent = message;
    $("erreur").hidden = !message;
  }

  // ------------------------------------------------ « C'est toujours toi ? »
  //
  // Lot « code en cases » (décidé par Gwenaël le 09/11/2026 ; constat F01 de
  // l'audit GPT du 09/11). Jusqu'ici, Mon espace n'avait AUCUN délai : laissé
  // ouvert, n'importe qui ouvrait une appli sous le nom de l'élève (une tuile
  // demande un billet neuf, et l'appli repart avec dix minutes devant elle).
  // Désormais, la même question que dans les applis : après dix minutes sans
  // geste, la carte « C'est toujours toi, Léa ? » couvre l'écran ; le bon code
  // (comparé ICI, aucun appel au serveur) rend l'écran, « Non » ou trois
  // erreurs font exactement « Se déconnecter ».
  //
  // Tant que la question est posée, rien ne part : pas de billet (les tuiles
  // et le reste de la page sont inertes, et chaque geste est retenu avant
  // qu'il n'arrive à une tuile), pas d'ouverture de fiche notée, plus de
  // lecture de la séance en direct. Le même contrôle est fait au chargement
  // (avant de dessiner quoi que ce soit), au retour dans l'onglet, au retour
  // par « précédent », et chaque minute.
  //
  // L'instant du dernier geste vit dans la mémoire de l'ONGLET, à côté du code :
  // un F5 ne remet pas le compteur à zéro. Un code sans instant (onglet ouvert
  // avant ce lot, mémoire abîmée, instant venu du futur) vaut « trop vieux » :
  // la question, jamais « actif depuis maintenant » (repris de l'audit GPT).
  // Dix minutes pile suffisent (>=, repris de l'audit GPT : les applis
  // disaient « plus de dix minutes »).
  const GARDE_INACTIVITE_MS = 10 * 60 * 1000;
  const GARDE_ESSAIS_MAX = 3;
  const CLE_GESTE = "mathsgo-suivi-dernier-geste";
  let gardeVisible = false;
  let gardeEssais = 0;

  function lireGeste() {
    let brut = null;
    try { brut = stockage()?.getItem(CLE_GESTE); } catch (_) { return 0; }
    const lu = Number(brut);
    return Number.isSafeInteger(lu) && lu > 0 && lu <= Date.now() ? lu : 0;
  }
  function noterGeste(instant) {
    try { stockage()?.setItem(CLE_GESTE, String(instant)); } catch (_) {}
  }
  function oublierGeste() {
    try { stockage()?.removeItem(CLE_GESTE); } catch (_) {}
  }
  function absenceTropLongue() {
    return nettoyer(lireCode()).length === 6 && Date.now() - lireGeste() >= GARDE_INACTIVITE_MS;
  }

  // Le RETOUR D'UNE APPLI (la flèche ←, ou le lien « Mon espace » de la ligne
  // de suivi) : l'élève y travaillait, Mon espace ne l'a pas vu. Le compteur
  // repart de zéro au chargement SEULEMENT si les trois choses sont vraies :
  //  — l'adresse porte ?retour=1 (seuls les liens de retour DES APPLIS le
  //    mettent ; pas le bouton « Mon espace » de l'accueil du site, ni les
  //    fiches de cours) ;
  //  — on arrive par un lien (navigation « navigate ») : ni F5, ni précédent ;
  //  — la page d'avant est sur le site (l'origine de SORTIE_PAR_LE_SITE) :
  //    une adresse tapée à la main n'a pas de page d'avant.
  // Ces liens ne se touchent que dans une appli qui ne pose pas sa propre
  // question (elle retient tous les gestes tant qu'elle la pose). L'adresse
  // est nettoyée tout de suite : un F5 ou un retour arrière ne la rejoue pas.
  // Ce n'est pas une preuve d'identité (l'audit GPT le rappelle) : c'est
  // l'activité vue par l'appli qu'on reprend ; voir « Et un pirate ? » de la
  // notice pour les cas qui restent.
  function retourDepuisAppli() {
    let demande = false;
    try { demande = new URLSearchParams(window.location.search).get("retour") === "1"; } catch (_) {}
    if (!demande) return false;
    try { window.history.replaceState(null, "", window.location.pathname + window.location.hash); } catch (_) {}
    let type = "";
    try { type = (performance.getEntriesByType("navigation")[0] || {}).type || ""; } catch (_) {}
    let origine = "";
    try { origine = document.referrer ? new URL(document.referrer).origin : ""; } catch (_) {}
    let site = "";
    try { site = new URL(SORTIE_PAR_LE_SITE).origin; } catch (_) { return false; }
    return type === "navigate" && origine !== "" && origine === site;
  }

  // Tout ce qui est sous la carte devient inerte : ni doigt, ni clavier, ni
  // lecteur d'écran n'y arrivent, et rien n'y bouge.
  function poserInerte(oui) {
    document.querySelectorAll("main, footer.pied").forEach(bloc => { bloc.inert = oui; });
  }

  const casesGarde = window.MathsGoCodeEnCases.monter($("garde-code"), {nettoyer});
  function erreurGarde(message) {
    $("garde-erreur").textContent = message;
    $("garde-erreur").hidden = !message;
  }

  function montrerGarde() {
    if (gardeVisible) return;
    gardeVisible = true;
    gardeEssais = 0;
    // Une ouverture encore en route ne redessine plus rien, et la séance en
    // direct n'est plus lue (ses tuiles restent où elles sont, dessous).
    ouverture += 1;
    directTour += 1;
    window.clearTimeout(directMinuteur);
    poserInerte(true);
    // (La feuille d'un jour est au-dessus de tout : elle se ferme d'abord.)
    fermerFeuille();
    fermerInstaller();
    const copie = lireCopie(nettoyer(lireCode()));
    const prenom = copie && typeof copie.prenom === "string" ? copie.prenom : "";
    $("garde-titre").textContent = prenom ? `C’est toujours toi, ${prenom} ?` : "C’est toujours toi ?";
    erreurGarde("");
    casesGarde.vider();
    $("garde").hidden = false;
    try { $("garde-code").focus({preventScroll: true}); } catch (_) {}
  }

  function cacherGarde() {
    gardeVisible = false;
    gardeEssais = 0;
    erreurGarde("");
    casesGarde.vider();
    $("garde").hidden = true;
    poserInerte(false);
  }

  // Une appli ouverte par-dessus : c'est elle qui pose la question. Ici, elle
  // s'ouvrirait DERRIÈRE et retiendrait tous les gestes.
  function sousUneAppli() { return Boolean(window.MATHSGO_FENETRE && window.MATHSGO_FENETRE.ouverte()); }

  function verifierGarde() {
    if (sousUneAppli()) return false;
    if (!gardeVisible && absenceTropLongue()) montrerGarde();
    return gardeVisible;
  }

  // « C'est moi » : le code tapé doit être celui de l'onglet. Bon : l'écran
  // revient, relu depuis le serveur (billets neufs, séance en direct).
  // « Non », ou trois erreurs : « Se déconnecter », exactement.
  function repondreGarde(cestMoi) {
    if (!gardeVisible) return;
    if (!cestMoi) { seDeconnecter(); return; }
    const code = nettoyer(lireCode());
    if (code.length === 6 && casesGarde.valeur() === code) {
      noterGeste(Date.now());
      cacherGarde();
      // La question a arrêté cette lecture : la séance en direct et
      // l'évaluation qui commencent s'annoncent de nouveau.
      if (directCode) surveillerDirect(directCode);
      ouvrir(code, true);
      return;
    }
    gardeEssais += 1;
    if (gardeEssais >= GARDE_ESSAIS_MAX) { seDeconnecter(); return; }
    erreurGarde("Ce n’est pas le bon code.");
  }

  $("garde-form").addEventListener("submit", event => {
    event.preventDefault();
    repondreGarde(true);
  });
  $("garde-non").addEventListener("click", () => repondreGarde(false));

  // Chaque geste passe d'abord ici, avant d'arriver à ce qu'il touche (phase
  // de capture). Question posée : seuls les gestes DANS la carte passent.
  // Absence trop longue : le geste est retenu et la question posée — il
  // n'ouvre rien. Sinon : il compte comme activité. Le clic et le clic du
  // milieu sont regardés aussi : un lien s'ouvre parfois sans « pointerdown »
  // (clavier, clic du milieu ; repris de l'audit GPT).
  function retenir(event) {
    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
  }
  function noterActivite(event) {
    const cible = event.target;
    const dansLaGarde = cible && typeof cible.closest === "function" && cible.closest("#garde");
    // (« ← Mon espace » referme ; ouvrir() pose alors la question s'il le faut.)
    if (sousUneAppli()) return;
    if (gardeVisible) { if (!dansLaGarde) retenir(event); return; }
    if (absenceTropLongue()) { retenir(event); montrerGarde(); return; }
    if (nettoyer(lireCode()).length === 6) noterGeste(Date.now());
  }
  ["pointerdown", "touchstart", "keydown", "click", "auxclick"].forEach(type => {
    document.addEventListener(type, noterActivite, {capture: true, passive: false});
  });
  // Un contrôle par minute : la question est déjà là quand la classe
  // suivante s'installe.
  window.setInterval(verifierGarde, 60000);

  // « Se déconnecter » dans l'appli renvoie ici avec ?oublier=1 : l'espace
  // oublie à son tour le code de cet onglet — les deux domaines ont chacun
  // leur mémoire, un seul geste doit vider les deux — et l'adresse est
  // nettoyée pour qu'un rechargement ne recommence pas.
  function oublierSiDemande() {
    let demande = false;
    try { demande = new URLSearchParams(window.location.search).get("oublier") === "1"; } catch (_) {}
    if (!demande) return false;
    ecrireCode("");
    try { window.localStorage.removeItem(CLE); } catch (_) {}
    try { window.history.replaceState(null, "", window.location.pathname); } catch (_) {}
    return true;
  }

  // Les dessins vivent dans la PAGE, pas dans la réponse du serveur : la
  // politique de contenu interdit une image d'un autre domaine, et surtout
  // rien de ce qui vient du serveur ne doit entrer dans la page autrement que
  // par textContent. La clé de l'appli (« defi-tables ») ne sert donc qu'à
  // choisir dans ce tableau ; une appli inconnue prend le dessin par défaut.
  // Le 23/12/2026 (menu refait avec Gwenaël, « version 3 ») : chaque appli a
  // son objet dans un rond de couleur, modelé en 3D et rendu une fois pour
  // toutes (images/menu, 480 px, sources dans le dossier de travail). Une
  // appli sans image garde un petit dessin.
  // (Les deux Anzan n'y sont pas : leur porte est un boulier, voir boulier().)
  const ANZANS = ["flash-anzan", "anzan-fois"];
  const IMAGES = ["cours", "defi-tables", "coffres", "defi-calcul", "defi-conversions", "splat", "soley", "mon-boulier"];
  const VERSION_IMAGES = <?= json_encode($versionImages) ?>;
  const image = (nom, classe) => `<img${classe ? ` class="${classe}"` : ""} src="images/menu/${nom}.webp?v=${VERSION_IMAGES}" width="480" height="480" alt="" decoding="sync">`;
  function noeudImage(nom, largeur, hauteur) {
    const img = document.createElement("img");
    img.src = `images/menu/${nom}.webp?v=${VERSION_IMAGES}`;
    img.width = largeur;
    img.height = hauteur;
    img.alt = "";
    img.decoding = "sync";
    return img;
  }
  // L'accueil s'affiche d'un coup (24/12/2026). Un redessin reprend les images
  // déjà à l'écran (même adresse) au lieu d'en refaire : une image neuve,
  // même gardée par le téléphone, laisse un blanc le temps d'être décodée.
  function reprendreImages(anciennes, boite) {
    const reste = Array.from(anciennes);
    boite.querySelectorAll("img").forEach(neuve => {
      const i = reste.findIndex(img => img.getAttribute("src") === neuve.getAttribute("src"));
      if (i < 0) return;
      const [gardee] = reste.splice(i, 1);
      gardee.className = neuve.className;
      neuve.replaceWith(gardee);
    });
  }
  // Pendant que l'élève tape son code : les images des portes, puis les
  // moteurs (téléchargés, pas encore lancés : la saisie ne doit pas ramer).
  // Rien de l'élève ici, les mêmes fichiers pour tous, gardés un an.
  const imagesPretes = [];
  function imagePrete(nom) {
    const img = noeudImage(nom, 480, 480);
    imagesPretes.push(img);
    return typeof img.decode === "function" ? img.decode().catch(() => {}) : null;
  }
  function preparerEspace() {
    if (imagesPretes.length) return;
    const noms = [...IMAGES, "boulier-plus", "boulier-fois", "boulier-epreuves", "jour-fait", "jour-vide", ...CEINTURES_3D.map(nom => `ceinture-${nom}`)];
    Promise.all(noms.map(imagePrete)).then(() => {
      Object.values(JAUGES).flatMap(jauge => [jauge.avant, jauge]).filter(Boolean).forEach(({url, global}) => {
        if (window[global]) return;
        const lien = document.createElement("link");
        lien.rel = "preload";
        lien.as = "script";
        lien.href = url;
        document.head.append(lien);
      });
    });
  }
  // Une fois l'accueil complet : les scripts de Défi calcul (1,2 Mo), la seule
  // appli longue à ouvrir la première fois, arrivent en silence pendant que
  // l'élève regarde ses portes (demande de Gwenaël, 24/12/2026). La page de
  // l'appli est lue pour connaître ses fichiers et leurs ?v= du jour : rien à
  // tenir à jour ici. Téléchargés, jamais lancés. Il faut `link rel=preload` :
  // le moteur de Safari ne réutilise pas ce qu'un fetch() a rapporté. Le nonce
  // passe la règle script-src sans l'ouvrir à un autre site. Un échec ne se
  // voit pas : l'appli se chargera au clic, comme avant.
  const APPLI_LOURDE = "defi-calcul";
  let appliPreparee = false;
  function preparerAppli(donnees) {
    const appli = (donnees.applis || []).find(a => a.cle === APPLI_LOURDE && a.disponible && a.url);
    if (appliPreparee || !appli || (navigator.connection && navigator.connection.saveData)) return;
    appliPreparee = true;
    window.setTimeout(async () => {
      try {
        const reponse = await fetch(appli.url, {credentials: "omit"});
        if (!reponse.ok) return;
        const nonce = document.querySelector("script[nonce]").nonce;
        const page = new DOMParser().parseFromString(await reponse.text(), "text/html");
        page.querySelectorAll("script[src]").forEach(script => {
          const url = new URL(script.getAttribute("src"), appli.url);
          if (url.origin !== new URL(appli.url).origin) return;
          const lien = document.createElement("link");
          lien.rel = "preload";
          lien.as = "script";
          lien.nonce = nonce;
          lien.fetchPriority = "low";
          lien.href = url.href;
          document.head.append(lien);
        });
      } catch (_) {}
    }, 300);
  }
  const ICONES = {
    "automatismes":
      '<svg class="icone" width="40" height="40" viewBox="0 0 64 64" aria-hidden="true"><path d="m18 53 6-43h16l6 4'
      + '3Z" fill="#eff6ff" stroke="#0b67b2" stroke-width="2.4" stroke-linejoin="round"/><g stroke="#08aaa5" stroke-w'
      + 'idth="1.7" stroke-linecap="round"><path d="M26.5 24h11"/><path d="M26.5 30h11"/><path d="M26.5 36h11"/><path'
      + ' d="M26.5 42h11"/></g><g data-mathsgo-metronome-needle="" transform="rotate(0 32 14.75)"><path d="M32 14.75V'
      + '45" fill="none" stroke="#f58220" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="45" r="3.1" '
      + 'fill="#f58220" stroke="#a8440b" stroke-width="1.2"/></g><rect data-mathsgo-metronome-pivot="" x="28.5" y="12'
      + '" width="7" height="5.5" rx="1.4" fill="#f9bf3b" stroke="#a85b08" stroke-width="1.2"/><path d="M15 53h34v6H1'
      + '5Z" fill="#0b67b2" stroke="#063f86" stroke-width="1.8" stroke-linejoin="round"/></svg>'
  };
  const ICONE_DEFAUT =
    '<svg class="icone" width="40" height="40" viewBox="0 0 46 46" aria-hidden="true" focusable="false">'
    + '<rect width="46" height="46" rx="12" fill="#eaf1fa"/><g fill="#063f86">'
    + '<circle cx="17" cy="17" r="4"/><circle cx="29" cy="17" r="4"/>'
    + '<circle cx="17" cy="29" r="4"/><circle cx="29" cy="29" r="4"/></g></svg>';

  function icone(cle) {
    if (ANZANS.includes(cle)) return boulier(0, cle);
    if (IMAGES.includes(cle)) return image(cle, "icone");
    return Object.prototype.hasOwnProperty.call(ICONES, cle) ? ICONES[cle] : ICONE_DEFAUT;
  }

  // Anzan : un soroban (une bille en haut, quatre en bas) qui AFFICHE les
  // jours d'entraînement de l'élève, de 0 à 999 (idée de Gwenaël,
  // 23/12/2026). L'image « boulier » montre zéro ; par-dessus, une bande par
  // tige (c, d, u) pose ses billes pour les chiffres de 1 à 9. Une seule
  // bille est rouge : la première des unités, le repère de la colonne.
  // Les deux Anzan (26/12/2026) ont le même boulier, avec + − ou × ÷ à côté : il
  // y est un peu plus petit et décalé, et les bandes suivent (.boulier img + img ;
  // les dessins : _sources/anzan-icones/composer.py).
  function boulier(jours, cle) {
    const n = Math.max(0, Math.min(999, Math.floor(Number(jours)) || 0));
    const bandes = [["c", Math.floor(n / 100)], ["d", Math.floor(n / 10) % 10], ["u", n % 10]]
      .filter(([, chiffre]) => chiffre > 0).map(([tige, chiffre]) => image(`boulier-${tige}${chiffre}`)).join("");
    return `<span class="icone boulier">${image(cle === "anzan-fois" ? "boulier-fois" : "boulier-plus")}${bandes}</span>`;
  }

  // La teinte légère du haut de la page change chaque lundi (idée de Gwenaël,
  // 23/12/2026), la même pour toute la classe, dans l'ordre de la liste. Pour
  // en ajouter une : son nom ici et sa couleur dans le style (--haut).
  const TEINTES = ["ciel", "menthe", "lavande", "peche"];
  function teinteDuJour(jour) {
    const semaine = Math.floor((Date.parse(`${lundiDeJour(jour)}T00:00:00Z`) / 86400000) / 7);
    return TEINTES[((semaine % TEINTES.length) + TEINTES.length) % TEINTES.length];
  }

  const FLECHE = '<svg class="fleche" width="22" height="22" viewBox="0 0 24 24" fill="none" '
    + 'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" '
    + 'aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  // L'adresse de l'appli, avec le BILLET d'entrée (lot 3) — jamais le code :
  // une adresse entre dans l'historique du navigateur, et sur un poste
  // partagé l'historique garderait tous les codes de la classe. Le billet est
  // délivré par le serveur, vaut deux minutes et ne sert qu'une fois ; l'appli
  // l'échange contre le code et nettoie l'adresse.
  // Sans billet, pas d'adresse : l'appli s'ouvrirait avec le code que l'onglet
  // garde d'avant, peut-être celui d'un autre élève.
  function adresseAppli(appli, billet) {
    if (!billet) return "#";
    return `${appli.url}#b=${encodeURIComponent(billet)}`
      + (appli.ancre ? `&ouvrir=${encodeURIComponent(appli.ancre)}` : "");
  }

  // Un clic ordinaire sur une tuile : un billet frais, puis l'appli. Le clic
  // du milieu ou « ouvrir dans un nouvel onglet » prennent l'adresse de la
  // tuile, avec le billet de l'entrée.
  // La dernière porte touchée : elle seule s'ouvre.
  let derniereDemande = null;
  async function ouvrirAppli(event, lien, appli, code, billetEntree) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Défense en profondeur : le geste a déjà été retenu plus haut.
    if (verifierGarde()) return;
    // (Notée avant : Anzan, Coffres, puis Anzan qui attend encore, c'est Anzan.)
    derniereDemande = lien;
    if (lien.dataset.enCours) return;
    lien.dataset.enCours = "1";
    const billet = await billetFrais(code, appli);
    // La question a pu être posée, ou l'élève a pu partir, pendant l'attente :
    // on ne part pas.
    if (gardeVisible || lireCode() !== code) { delete lien.dataset.enCours; return; }
    // Correctif S3 (Codex, nº 4) : le serveur ne connaît plus ce code — on
    // ne part pas avec l'ancien billet, on fait le ménage.
    if (billet === null) {
      delete lien.dataset.enCours;
      if (lireCode() === code) revenirAuCode();
      return;
    }
    // Lot B2, correctif (relecture Codex, point 11) : la porte n'est plus
    // ouverte à l'élève (ou son adresse a changé) depuis le dessin — l'espace
    // est relu au lieu de partir vers une appli fermée.
    if (billet === false) {
      delete lien.dataset.enCours;
      ouvrir(code, true);
      return;
    }
    // Une autre porte touchée depuis : seule la dernière s'ouvre.
    if (derniereDemande !== lien) { delete lien.dataset.enCours; return; }
    // Aucun billet, ni neuf ni d'entrée (serveur en panne) : on ne part pas.
    if (!billet && !billetEntree) { delete lien.dataset.enCours; direPanne(); return; }
    (window.MATHSGO_FENETRE || window.location).assign(adresseAppli(appli, billet || billetEntree), appli.cle);
    window.setTimeout(() => { delete lien.dataset.enCours; }, 2000);
  }

  // « L'activité ne s'ouvre pas. Réessaie dans un moment. » Fermée aussi par la
  // question « C'est toujours toi ? » et au départ de l'élève (fermerFeuille).
  function direPanne() {
    const boite = $("feuille-panne");
    if (typeof boite.showModal !== "function") boite.setAttribute("open", "");
    else if (!boite.open) boite.showModal();
  }
  function fermerPanne() {
    const boite = $("feuille-panne");
    if (boite.open && typeof boite.close === "function") boite.close(); else boite.removeAttribute("open");
  }
  $("feuille-panne-fermer").addEventListener("click", fermerPanne);

  // L'effet quand on appuie sur une porte (26/12/2026, essayé et gardé par
  // Gwenaël) : la tache de SPLAT! s'écrase sous le doigt, rebondit et lance
  // quelques gouttes ; les autres icônes s'enfoncent un peu. Un décor, rien de
  // plus : il part au toucher, n'attend rien et ne retarde jamais l'ouverture.
  // Aucun mouvement si l'appareil demande de réduire les animations.
  // Un seul écouteur pour toute la grille : une porte redessinée garde l'effet.
  const MORCEAUX_SPLAT = document.createElement("span");
  MORCEAUX_SPLAT.className = "splat-morceaux";
  MORCEAUX_SPLAT.setAttribute("aria-hidden", "true");
  function animerPortes(grille) {
    let relacher = null, doigt = null;
    const lacher = tape => { doigt = null; if (relacher) { const suite = relacher; relacher = null; suite(tape); } };
    const appuyer = (porte, x, y) => {
      const rond = porte.querySelector(".rond-porte");
      if (!rond || typeof rond.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const images = Array.from(MORCEAUX_SPLAT.children);
      const tache = porte.dataset.cle === "splat" && images.length && images.every(img => img.complete && img.naturalWidth);
      relacher = tache ? ecraserTache(rond, x, y) : enfoncerIcone(rond);
    };
    const porteDuGeste = event => (event.target instanceof Element ? event.target.closest("a.porte") : null);
    grille.addEventListener("pointerdown", event => {
      const porte = event.button === 0 && porteDuGeste(event);
      if (!porte) return;
      lacher(false);
      doigt = event.pointerId;
      const cadre = porte.querySelector(".rond-porte").getBoundingClientRect();
      appuyer(porte, (event.clientX - cadre.left) / cadre.width, (event.clientY - cadre.top) / cadre.height);
    });
    // Partout sur la page : le doigt ou la souris a pu quitter l'icône.
    document.addEventListener("pointerup", event => { if (event.pointerId === doigt) lacher(Boolean(porteDuGeste(event))); });
    // Le doigt fait défiler la page : l'icône remonte, sans gouttes.
    document.addEventListener("pointercancel", event => { if (event.pointerId === doigt) lacher(false); });
    // La page quittée en plein appui, puis retrouvée : aucune icône ne reste enfoncée.
    window.addEventListener("pagehide", () => lacher(false));
    // Au clavier.
    grille.addEventListener("click", event => {
      const porte = event.detail === 0 && porteDuGeste(event);
      if (porte) { lacher(false); appuyer(porte, .5, .5); lacher(true); }
    });
    // Les morceaux de la tache, une fois la page arrivée (44 Ko, gardés un an).
    // Pas encore là : SPLAT! s'enfonce comme les autres.
    window.addEventListener("load", () => MORCEAUX_SPLAT.append(...["fond", "ombre", "tache"].map(nom => noeudImage(`splat-${nom}`, 480, 480))));
  }
  function enfoncerIcone(rond) {
    rond.getAnimations().forEach(animation => animation.cancel());
    const bas = {transform: "scale(.92)"}, haut = {transform: "none"};
    const descente = rond.animate([haut, bas], {duration: 80, easing: "ease-out", fill: "forwards"});
    return () => {
      const remonter = () => {
        descente.cancel();
        rond.animate([bas, {transform: "scale(1.03)", offset: .55}, haut], {duration: 240, easing: "ease-out"});
      };
      if (descente.playState === "finished") remonter(); else descente.onfinish = remonter;
    };
  }
  function ecraserTache(rond, x, y) {
    const [, ombre, tache] = MORCEAUX_SPLAT.children;
    // La tache s'étale depuis le doigt, sans jamais trop sortir du rond.
    const borne = v => `${Math.max(.3, Math.min(.7, v)) * 100}%`;
    [tache, ombre].forEach(img => {
      img.getAnimations().forEach(animation => animation.cancel());
      img.style.transformOrigin = `${borne(x)} ${borne(y)}`;
    });
    // Juste au-dessus de l'icône, sous le point « à faire ».
    if (MORCEAUX_SPLAT.parentNode !== rond) rond.querySelector(".icone").after(MORCEAUX_SPLAT);
    rond.classList.add("splat-joue");
    const etale = {duration: 90, easing: "cubic-bezier(.2, .8, .4, 1)", fill: "forwards"};
    const descente = tache.animate([{transform: "none"}, {transform: "scale(1.17, 1.1) rotate(-3deg)"}], etale);
    ombre.animate([{transform: "none", opacity: 1}, {transform: "scale(1.13, 1.06) rotate(-3deg)", opacity: .75}], etale);
    let parties = false;
    const gouttes = () => { if (!parties) { parties = true; lancerGouttes(rond); } };
    let abandon = false;
    const remonter = () => {
      // Largeur, hauteur, angle, moment : une gelée qui se calme.
      const pas = [[1.17, 1.1, -3, 0], [.86, .93, 3, .2], [1.09, 1.03, -2, .42], [.955, .985, 1.2, .62], [1.02, 1.005, -.5, .8], [1, 1, 0, 1]];
      const rebond = force => pas.map(([l, h, angle, offset]) => ({offset, easing: "ease-in-out",
        transform: `scale(${1 + (l - 1) * force}, ${1 + (h - 1) * force}) rotate(${angle}deg)`}));
      ombre.getAnimations().forEach(animation => animation.cancel());
      ombre.animate(rebond(.8), {duration: 560});
      const retour = tache.animate(rebond(1), {duration: 560});
      descente.cancel();
      retour.onfinish = () => rond.classList.remove("splat-joue");
    };
    let relachee = false;
    descente.onfinish = () => { if (!abandon) gouttes(); if (relachee) remonter(); };
    return tape => {
      if (tape) gouttes(); else abandon = true;
      relachee = true;
      if (descente.playState === "finished") remonter();
    };
  }
  // Vers les cinq pointes de la tache, puis quatre plus petites entre elles.
  // Posées sur la page (position fixe) : elles ne l'élargissent jamais.
  function lancerGouttes(rond) {
    const cadre = rond.getBoundingClientRect(), cote = cadre.width;
    [-128, -62, -3, 82, 158, -95, -30, 38, 120].forEach((degres, i) => {
      const grosse = i < 5;
      const taille = cote * (grosse ? .075 : .045) * (.8 + Math.random() * .4);
      const loin = cote * (grosse ? .6 : .5) * (.93 + Math.random() * .2);
      const angle = (degres + Math.random() * 14 - 7) * Math.PI / 180;
      const goutte = document.createElement("i");
      goutte.className = "splat-goutte";
      goutte.setAttribute("aria-hidden", "true");
      goutte.style.width = goutte.style.height = `${taille}px`;
      goutte.style.left = `${cadre.left + (cote - taille) / 2}px`;
      goutte.style.top = `${cadre.top + (cadre.height - taille) / 2}px`;
      const pose = (distance, echelle, chute) => `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance + chute}px) scale(${echelle})`;
      document.body.append(goutte);
      goutte.animate([
        {transform: pose(cote * .3, .4, 0)},
        {transform: pose(loin, 1.15, 0), offset: .42, easing: "ease-in"},
        {transform: pose(loin * 1.03, 1, cote * .03), offset: .62, easing: "ease-in"},
        {transform: pose(loin * 1.03, 0, cote * .1)}
      ], {duration: 480 + Math.random() * 120, easing: "cubic-bezier(.1, .7, .3, 1)"}).onfinish = () => goutte.remove();
    });
  }
  animerPortes($("applis"));

  // Un billet neuf au moment du clic : celui reçu à l'entrée peut avoir
  // expiré si l'élève a pris son temps. Si le serveur ne répond pas, on part
  // avec le billet de l'entrée — il vaut peut-être encore ; sans lui, on ne
  // part pas. null : le serveur dit que ce code n'existe plus (404).
  // Lot B2, correctif (Codex, point 11) : la réponse dit aussi les portes
  // ouvertes à l'élève MAINTENANT ; si celle du clic n'y est plus, ou plus à la
  // même adresse, false : on ne part pas.
  async function billetFrais(code, appli) {
    try {
      const reponse = await fetch("api/eleve.php", {
        method: "POST",
        headers: {"Content-Type": "text/plain;charset=UTF-8"},
        // (Étape 3 de Solèy, 18/12/2026 : la page dit pour QUELLE appli —
        // le serveur ne tire pas de billet pour une appli fermée ; sans
        // appli, « undefined » ne part pas.)
        body: JSON.stringify({code, billet: true, appli: (appli && appli.cle) || undefined}),
        cache: "no-store"
      });
      const donnees = await reponse.json().catch(() => null);
      // Fermée depuis le dessin (Solèy, « ferme ») : on ne part pas, l'espace
      // est relu et la tuile se redessine fermée.
      if (reponse.ok && donnees && donnees.ok && Array.isArray(donnees.applis) && appli
        && donnees.applis.some(a => a && a.cle === appli.cle && typeof a.ferme === "string" && a.ferme.trim())) return false;
      if (reponse.ok && donnees && donnees.ok && typeof donnees.billet === "string") {
        if (appli && Array.isArray(donnees.applis)
          && !donnees.applis.some(a => a && a.cle === appli.cle && a.disponible && a.url === appli.url)) return false;
        return donnees.billet;
      }
      if (reponse.status === 404) return null;
    } catch (_) {}
    return "";
  }

  // ------------------------------------------------------------------ la jauge
  //
  // Ce que la tuile d'une activité COMMENCÉE montre en plus : pour Défi tables,
  // une barre, le compte (« 4 tables passées sur 9 ») et le rang ; pour SPLAT!,
  // une pastille par monde et le compte (« 13 étapes réussies sur 37 »). Trois
  // règles tiennent tout ce qui suit :
  //  1. la grille ne dépend jamais de la jauge. Depuis le lot 8 (31/10/2026),
  //     elle attend ses jauges un court instant (ATTENTE_JAUGES) pour
  //     s'afficher d'un coup, puis s'affiche sans elles. Un serveur muet, une
  //     réponse illisible, un moteur qui ne se charge pas : la tuile reste
  //     exactement ce qu'elle était, sans message d'erreur. L'élève doit
  //     pouvoir ouvrir son activité même quand la jauge échoue ;
  //  2. rien de ce que le serveur renvoie n'entre dans la page autrement que
  //     par textContent — c'est la règle du serveur depuis le premier lot, et
  //     un parcours est un objet fabriqué par un appareil d'élève ;
  //  3. c'est le MOTEUR de l'activité qui lit son parcours, jamais cette page :
  //     « acquise », « rang », « étape réussie », « monde fini » sont ses
  //     règles à lui, et elles changent (celles de Défi tables ont changé le
  //     08/09/2026). La page ne fait que l'appeler.
  //
  // Une entrée par activité qui sait se raconter : où est son moteur (servi
  // d'ici, copie du dépôt — politique de contenu : jamais un script de
  // mathsgo.re dans cette page), sous quel nom il s'installe dans la fenêtre,
  // et son lecteur. Tant qu'une activité n'a pas d'entrée ici, elle n'a pas de
  // jauge — et rien ne casse.
  const JAUGES = {
    "defi-tables": {
      url: "prof/defi_tables_mon_parcours.js?v=<?= htmlspecialchars($versionMoteur, ENT_QUOTES) ?>",
      global: "MATHSGO_DEFI_TABLES_MON_PARCOURS",
      lecteur: (P, brut, reglages) => {
        // Un parcours illisible (pas un objet) : rien du tout, comme avant —
        // le moteur en ferait un parcours neuf, et la pastille « la table
        // de 2 » d'un élève qui n'a rien.
        if (!brut || typeof brut !== "object" || Array.isArray(brut)) return null;
        const parcours = P.normaliserParcours(brut);
        const etat = P.etatAffichage(parcours);
        const fait = etat.acquises.length;
        const total = P.TABLES.length;
        const aujourdhui = aujourdhuiDefiTables(P, parcours, reglages);
        // Pas de barre ni de compte tant qu'AUCUNE table n'est acquise :
        // activité ouverte et jouée sans encore réussir une table — il faut
        // 20 bonnes réponses en 1 min 30 avec 2 erreurs au plus, et le jour de
        // la distribution des codes, c'est toute la classe. « 0 table acquise
        // sur 9 » au-dessus d'une barre vide est le reproche qu'on refuse ;
        // c'est le même seuil que la carte de classe du professeur (09/09/2026).
        // Lot « fignolage du 22/10 » (choix de Gwenaël) : la pastille
        // « Aujourd'hui » seule, elle, se montre (« la table de 2 »). Un élève
        // qui n'a jamais ouvert Défi tables n'a pas de parcours sur le
        // serveur : le lecteur n'est même pas appelé, il n'a rien.
        if (!fait) return aujourdhui ? {aujourdhui} : null;
        return {
          fait, total,
          // Mot pour mot la phrase de l'accueil de Défi tables.
          compte: `${fait} table${fait > 1 ? "s" : ""} passée${fait > 1 ? "s" : ""} sur ${total}`,
          rang: badgeDefiTables(P, etat),
          // Plus de « Mon mélange à faire » : le mélange est libre (lot « un
          // seul système », 05/10/2026).
          note: "",
          aujourdhui
        };
      }
    },
    // SPLAT! (lot « splat-suivi-3 », 07/10/2026, choix B de Gwenaël) : les six
    // mondes en pastilles — vide, à moitié (en cours), pleine (fini) — et le
    // compte des étapes réussies, les Bonus à part. Le total est celui de la
    // carte (37 étapes), jamais écrit ici.
    // Lot « splat-suivi-5 » (08/10/2026, choix de Gwenaël) : quand le professeur
    // n'a pas ouvert tous les mondes à la classe, les mondes fermés sont des
    // pastilles grises en pointillés, et les comptes ne portent que sur les
    // mondes ouverts (« 9 étapes réussies sur 9 » quand les mondes 1 et 2 sont
    // finis). C'est le moteur qui lit la liste rendue par le serveur.
    "splat": {
      url: "prof/splat-parcours.js?v=<?= htmlspecialchars($versionSplat, ENT_QUOTES) ?>",
      global: "MathsGoSplatParcours",
      lecteur: (P, brut, reglages) => {
        const ouverts = typeof P.mondesDeReglages === "function" ? P.mondesDeReglages(reglages) : null;
        const ouvert = numero => !ouverts || ouverts.includes(numero);
        const tout = P.resumeProf(brut);
        const resume = ouverts
          ? P.resumeProf(brut, P.CARTE.ETAPES.filter(etape => ouvert(etape[4])), P.CARTE.BONUS.filter(etape => ouvert(etape[4])))
          : tout;
        const fait = resume.faits;
        // Même règle que Défi tables : rien tant qu'aucune étape n'est réussie
        // (une série en cours, ou un Bonus seul, ne fait pas encore de jauge).
        if (!fait) return null;
        const bonus = resume.bonus.faits;
        return {
          fait, total: resume.total,
          compte: `${fait} étape${fait > 1 ? "s" : ""} réussie${fait > 1 ? "s" : ""} sur ${resume.total}`,
          bonus: bonus ? `✨ ${bonus} bonus` : "",
          mondes: tout.mondes.map(monde => ({numero: monde.numero, etat: ouvert(monde.numero) ? monde.etat : "ferme"}))
        };
      }
    },
    // Coffres magiques (lot « Coffres magiques sur le suivi », 21/10/2026,
    // planche validée par Gwenaël) : une ligne par niveau commencé — « Niveau
    // 1 : 5 trésors », « Niveau 3 : pas encore de trésor » — et, au bout de
    // la ligne du niveau de la partie en cours, « 🔑 6 / 10 ». Rien tant que
    // l'élève n'a ni trésor ni partie en cours (une partie à 0 clé n'est
    // qu'un choix de réglages : elle ne se montre pas). C'est le moteur qui
    // lit le parcours (resumeTuile) ; les mots sont écrits ici.
    "coffres": {
      url: "prof/coffres-parcours.js?v=<?= htmlspecialchars($versionCoffres, ENT_QUOTES) ?>",
      global: "MathsGoCoffresParcours",
      lecteur: (P, brut) => {
        const resume = P.resumeTuile(brut);
        if (resume.vide) return null;
        // Lot « le chemin des coffres et le cadeau Gloubi » (09/11/2026,
        // choix A de Gwenaël) : « Niveau 1 » puis ses trois coffres (bronze,
        // argent, or : gagnés en couleur, à gagner en pointillés), comme sur la
        // carte « Tes coffres » de l'appli ; rien de Gloubi.
        const lignes = resume.lignes.map(ligne => ({
          texte: `Niveau ${ligne.niveau}`,
          coffres: Math.max(0, Math.min(3, ligne.coffres || 0)),
          bonus: ligne.cles !== null ? `\u{1F511} ${ligne.cles} / ${ligne.total}` : ""
        }));
        // Lot B1 : le plus haut niveau où un coffre est gagné, et le niveau de
        // la partie en cours (sinon ce même niveau), ses trois coffres et la clé.
        const gagnes = resume.lignes.filter(ligne => ligne.coffres > 0);
        const enCours = resume.lignes.find(ligne => ligne.cles !== null) || gagnes[gagnes.length - 1] || resume.lignes[0];
        return {
          lignes,
          niveauGagne: gagnes.length ? gagnes[gagnes.length - 1].niveau : 0,
          niveau: enCours.niveau,
          coffres: Math.max(0, Math.min(3, enCours.coffres || 0)),
          cles: enCours.cles !== null ? `\u{1F511} ${enCours.cles} / ${enCours.total}` : ""
        };
      }
    },
    // Anzan (lot « Qui voit quoi », lot 4a, 23/10/2026, choix de Gwenaël) :
    // une seule ligne, « 230 calculs · 5 jours d'entraînement » — on compte
    // des calculs, pas des séances (une séance fait 5, 10 ou 20 calculs), et
    // des jours distincts. Rien tant qu'aucun calcul n'est fait. Les mots
    // sont ceux du moteur (texteResume) : les mêmes dans « Mon historique ».
    "flash-anzan": {
      url: "prof/flash_anzan_parcours.js?v=<?= htmlspecialchars($versionAnzan, ENT_QUOTES) ?>",
      global: "MathsGoFlashAnzanParcours",
      // Le format que lit ce moteur, annoncé à la lecture (comme Défi calcul).
      version: Number("<?= $formatAnzan === null ? '' : (int)$formatAnzan ?>") || null,
      lecteur: (P, brut) => {
        const resume = P.resumeTuile(brut);
        if (resume.vide) return null;
        // Lot B1 : les grades réussis, nommés par le moteur (« 10e kyu »).
        const prof = typeof P.resumeProf === "function" ? P.resumeProf(brut) : {};
        const nom = n => (n && typeof P.nomGrade === "function" ? P.nomGrade(n) : "");
        return {lignes: [{texte: resume.texte, bonus: ""}], texte: resume.texte,
          grade: nom(prof.grade), colonne: nom(prof.gradeColonne),
          // (23/12/2026 : le boulier de la porte affiche ce nombre.)
          jours: Number.isInteger(prof.jours) ? prof.jours : 0};
      }
    },
    // Anzan × ÷ (26/12/2026) : la même porte ; le grade dit son opération.
    "anzan-fois": {
      url: "prof/anzan_fois_parcours.js?v=<?= htmlspecialchars($versionAnzanFois, ENT_QUOTES) ?>",
      global: "MathsGoAnzanFoisParcours",
      version: Number("<?= $formatAnzanFois === null ? '' : (int)$formatAnzanFois ?>") || null,
      lecteur: (P, brut) => {
        const resume = P.resumeTuile(brut);
        if (resume.vide) return null;
        const prof = P.resumeProf(brut);
        const nom = operation => (prof.parMode[operation].grade ? `${P.signe(operation)} ${P.nomGrade(prof.parMode[operation].grade)}` : "");
        return {lignes: [{texte: resume.texte, bonus: ""}], texte: resume.texte, grade: nom("fois"), colonne: nom("divise"), jours: prof.jours};
      }
    },
    // Défi calcul (lot 2b, 31/10/2026, planche validée par Gwenaël) : une
    // jauge et « 6 compétences sues sur 129 » — le compte de l'accueil de
    // l'appli (la carte, par le noyau). Rien tant qu'aucune compétence n'est
    // sue (une barre vide ressemble à un reproche : même règle que Défi
    // tables). Deux moteurs : le noyau d'abord (la carte), puis la
    // progression (resumeProf), le même fichier que la page du professeur.
    "defi-calcul": {
      avant: {url: "prof/defi_calcul_core.js?v=<?= htmlspecialchars($versionCalculCore, ENT_QUOTES) ?>", global: "MATHSGO_DEFI_CALCUL_CORE"},
      // Les petits problèmes, avant le noyau (sans eux, il marche : leurs
      // étoiles manquent seulement au compte).
      dabord: [
        {url: "prof/defi_calcul_enonces.js?v=<?= htmlspecialchars($versionCalculEnonces, ENT_QUOTES) ?>", global: "MATHSGO_DEFI_CALCUL_ENONCES"},
        {url: "prof/defi_calcul_problemes.js?v=<?= htmlspecialchars($versionCalculProblemes, ENT_QUOTES) ?>", global: "MATHSGO_DEFI_CALCUL_PROBLEMES"}
      ],
      url: "prof/defi_calcul_mon_parcours.js?v=<?= htmlspecialchars($versionCalcul, ENT_QUOTES) ?>",
      global: "MATHSGO_DEFI_CALCUL_MON_PARCOURS",
      // Correctif K1 : le format que lit ce moteur, annoncé à la lecture du
      // parcours (voir lireParcours). null : le fichier manque.
      version: Number("<?= $formatCalcul === null ? '' : (int)$formatCalcul ?>") || null,
      // Lot K1 « la carte » (25/11/2026) : la ceinture de l'étage en cours,
      // remplie de sa couleur quart par quart, et « Ceinture jaune · 17
      // étoiles sur 44 » — le compte de l'accueil de l'appli, jusqu'à l'étage
      // réglé pour l'élève. Rien tant qu'aucune étoile n'est gagnée.
      lecteur: (P, brut, reglages) => {
        const CORE = window.MATHSGO_DEFI_CALCUL_CORE;
        if (!brut || !CORE || typeof P.carteEleve !== "function") return null;
        // (Lot K1b : six étages ; le défaut est celui du moteur.)
        // (Lot « ceinture de départ » : la ceinture en cours est celle d'où il part.)
        const regles = typeof P.reglagesDeSeance === "function" ? P.reglagesDeSeance(reglages) : {palier: P.SEUILS.seance.paliers};
        const carte = P.carteEleve(brut, CORE.carte(), {palier: regles.palier, depart: regles.depart || 1});
        // Rien tant qu'aucune étoile n'est gagnée — sauf une ceinture déjà
        // acquise (elle ne se reprend jamais : correctif K1, elle
        // disparaissait de la tuile quand plus aucune étoile n'était tenue).
        // Pas encore d'étoile : la blanche du départ (Gwenaël, 23/12/2026).
        if (!carte.etoiles && !carte.etages.some(e => e.ceinture)) return {neuve: true, portee: 0};
        const etage = carte.etages.find(e => e.etage === carte.courant) || carte.etages[0];
        if (!etage) return null;
        const ceinture = CORE.CEINTURES && CORE.CEINTURES[etage.etage];
        const n = etage.etoiles;
        // (Un étage qui vient de s'ouvrir : on garde la ceinture
        // gagnée juste avant, pleine, plutôt qu'une ceinture vide.)
        const avant = !n && carte.etages.find(e => e.etage === etage.etage - 1 && e.ceinture);
        const portee = carte.etages.reduce((haut, e) => (e.ceinture && e.etage > haut ? e.etage : haut), 0);
        return {
          fait: n, total: etage.total,
          // (23/12/2026 : la porte montre la ceinture PORTÉE, la plus haute
          // gagnée ; 0, la blanche du départ, comme au judo.)
          portee,
          // (24/12/2026 : son nom aussi, pour la dessiner au retour d'une
          // appli, depuis la copie, avant que le noyau soit chargé.)
          nomPortee: CORE.CEINTURES && CORE.CEINTURES[portee] ? CORE.CEINTURES[portee].court : "",
          compte: `${ceinture ? `${ceinture.nom} · ` : ""}${n} étoile${n > 1 ? "s" : ""} sur ${etage.total}`,
          ceinture: ceinture && typeof CORE.elementCeinture === "function" ? (avant ? {n: avant.etage, rempli: 1} : {n: etage.etage, rempli: etage.ceinture ? 1 : etage.quarts / 4}) : null,
          bonus: ""
        };
      }
    },
    // Défi conversions (lot 5, 06/12/2026) : comme Défi calcul — la ceinture
    // en cours et « Ceinture jaune · 7 étoiles sur 10 », le compte de la
    // carte de l'appli (resumeTuile). Rien tant qu'aucune étoile n'est
    // tenue. Deux fichiers : la carte d'abord, puis le moteur.
    "defi-conversions": {
      avant: {url: "prof/conversions_carte.js?v=<?= htmlspecialchars($versionConversionsCarte, ENT_QUOTES) ?>", global: "MATHSGO_CONVERSIONS_CARTE"},
      url: "prof/defi_conversions_parcours.js?v=<?= htmlspecialchars($versionConversions, ENT_QUOTES) ?>",
      global: "MATHSGO_DEFI_CONVERSIONS_PARCOURS",
      version: Number("<?= $formatConversions === null ? '' : (int)$formatConversions ?>") || null,
      // (08/12/2026, demande de Gwenaël : la case « faisait vide » pour un
      // élève qui n'a encore rien fait — `brut` nul : elle a sa jauge aussi.
      // 23/12/2026 : elle montre la plus haute ceinture gagnée.)
      lecteur: (P, brut) => {
        const CARTE = window.MATHSGO_CONVERSIONS_CARTE;
        if (!CARTE || typeof P.carteEleve !== "function") return null;
        const c = P.carteEleve(brut, CARTE);
        const paliers = CARTE.PALIERS || [];
        const couleurDe = n => { const x = paliers.find(y => y.n === n); return x ? x.couleur : ""; };
        const liste = (c.ceintures || []).map(x => ({n: x.n, nom: x.nom, couleur: couleurDe(x.n), gagnee: Boolean(x.gagnee)}));
        if (!liste.length) return null;
        const total = (c.ceintures || []).reduce((t, x) => t + x.total, 0);
        const fait = c.tenues || 0;
        return {fait, total, compte: `${fait} étoile${fait > 1 ? "s" : ""} sur ${total}`, ceinturesConv: liste};
      }
    },
    // Solèy (étape 3, 18/12/2026) : son monde et les
    // petits soleils gagnés (« ☀ 9 »). Rien tant qu'aucun
    // niveau n'est réussi (la règle commune). Les mots du compte sont ceux du
    // moteur (resumeTuile), le même fichier que l'appli.
    "soley": {
      url: "prof/soley-parcours.js?v=<?= htmlspecialchars($versionSoley, ENT_QUOTES) ?>",
      global: "MathsGoSoleyParcours",
      lecteur: (P, brut) => {
        const resume = P.resumeTuile(brut);
        if (!resume || resume.vide || !Number.isInteger(resume.reussis) || resume.reussis < 1) return {neuve: true, monde: {id: "lagon", nom: "Le lagon"}, soleils: 0};
        // (23/12/2026 : le monde où il en est, le plus loin où il a joué.)
        const mondes = P.resumeProf(brut).mondes;
        let rang = -1;
        mondes.forEach((m, i) => { if (m.niveaux.some(n => n.reussi || n.dernierPassage)) rang = i; });
        const ici = mondes[rang];
        return {
          monde: ici ? {id: ici.id, nom: ici.nom} : null,
          fait: resume.reussis, total: resume.total,
          compte: typeof resume.lignes[0] === "string" ? resume.lignes[0] : "",
          soleils: Number.isInteger(resume.soleils) && resume.soleils > 0 ? resume.soleils : 0
        };
      }
    },
    // Mon boulier (25/12/2026) : ses bonnes réponses du premier coup ; rien tant
    // qu'il n'y en a pas.
    "mon-boulier": {
      url: "prof/mon_boulier_parcours.js?v=<?= htmlspecialchars($versionMonBoulier, ENT_QUOTES) ?>",
      global: "MonBoulierParcours",
      version: Number("<?= $formatMonBoulier === null ? '' : (int)$formatMonBoulier ?>") || null,
      lecteur: (P, brut) => {
        const resume = P.resumeTuile(brut);
        return resume.vide ? null : {compte: resume.texte};
      }
    }
  };
  const moteursEnCours = {};

  // Lot « fignolage du 22/10 » (planche 3, choix de Gwenaël). Le badge de la
  // tuile Défi tables : Bronze, Argent, Or, Platine tant qu'aucune étoile
  // n'est gagnée (les rangs de l'appli, inchangés) ; puis les étoiles (★ à
  // ★★★★) ; à la couronne, « 👑 Légende des tables ». « Diamant » (4 étoiles)
  // n'apparaît plus ici — l'écart avec l'en-tête de l'appli est accepté.
  // Le nombre d'étoiles est celui que rend le moteur (etat.expert.niveau).
  function badgeDefiTables(P, etat) {
    const etoiles = Number(etat.expert && etat.expert.niveau) || 0;
    if (etoiles >= P.ETOILES_MAX) return P.rang(P.RANGS.length - 1);
    if (etoiles >= 1) return {niveau: etoiles, cle: "etoiles", nom: "★".repeat(etoiles),
      lu: `${etoiles} étoile${etoiles > 1 ? "s" : ""}`};
    return etat.rang && etat.rang.niveau > 4 ? P.rang(4) : etat.rang;
  }

  // Lot « fignolage du 22/10 » : ce que dit la pastille « Aujourd'hui » de la
  // tuile Défi tables — la PROCHAINE chose à faire, lue dans la séance du jour
  // par le moteur (ouvrirSeance + programmeDeSeance, la même source que la
  // carte « Ma séance du jour » de l'appli) ; rien n'est deviné ici, et le
  // moteur n'est pas modifié.
  //  - la séance pas encore jouée, ou commencée : « 🔔 Aujourd'hui : » + la
  //    1re étape qui reste, puis la 1re étape qui se dit autrement (quatre
  //    marches de la table de 5 ne font qu'une « table de 5 ») ;
  //  - une séance finie aujourd'hui et rien en cours : « ✓ Séance du jour
  //    faite », ou « ✓ Séance faite · encore 26 calculs » s'il reste des
  //    calculs dus.
  // Les records : la classe les a fermés (réglage de Ma classe) → la séance
  // d'une Légende rejoue la couronne (« puis 👑 ») ; sinon elle court
  // (« puis ton record »).
  // Limite connue : la table que l'élève a choisie (« Changer de table ») vit
  // sur son appareil, pas sur le serveur. La pastille annonce la table que la
  // séance prend d'elle-même (tableDeSeance) : elle ne ment pas sur ce qu'il
  // y a à faire, au pire sur le numéro de la table.
  function motEtapeDefiTables(P, etape) {
    if (etape.type === "revision") return `${etape.calculs}\u00a0calcul${etape.calculs > 1 ? "s" : ""}`;
    if (etape.type === "melange") return "Mon mélange";
    if (etape.type === "etoile") return P.symboleEtoile(etape.etoile);
    if (etape.type === "course") return "ton record";
    if (Number.isInteger(etape.table)) return `la table de\u00a0${etape.table}`;
    return "";
  }

  function aujourdhuiDefiTables(P, parcours, reglages) {
    const jour = P.jourLocal();
    const seance = P.ouvrirSeance(parcours, {aujourdhui: jour});
    if (!seance.faites.length && P.bilanSeances(parcours, jour).aujourdhui > 0) {
      const dus = P.dusDuJour(parcours, jour).length;
      return dus
        ? {faite: true, texte: `✓ Séance faite · encore ${dus}\u00a0calcul${dus > 1 ? "s" : ""}`}
        : {faite: true, texte: "✓ Séance du jour faite"};
    }
    const reglage = reglages && typeof reglages === "object" ? reglages["defi-tables"] : null;
    const records = !(reglage && typeof reglage === "object" && reglage.records === false);
    const options = records ? {records: {meilleur: null}} : {};
    const mots = P.programmeDeSeance(parcours, seance, jour, options).etapes
      .map(etape => motEtapeDefiTables(P, etape)).filter(Boolean);
    if (!mots.length) return null;
    const ensuite = mots.find(mot => mot !== mots[0]);
    const quoi = `${mots[0]}${ensuite ? `, puis ${ensuite}` : ""}`;
    return {faite: false, texte: `\u{1F514} Aujourd’hui\u00a0: ${quoi}`, quoi};
  }

  // Un moteur est chargé UNE fois, et seulement si son activité a un parcours
  // à habiller : 70 ko qu'un élève qui n'a rien commencé n'a aucune raison de
  // télécharger. C'est le même fichier que celui de la page du professeur,
  // gardé identique au dépôt par un test.
  // Lot 2b de Défi calcul : une activité peut demander un script AVANT son
  // moteur (`avant` : le noyau, que le moteur lit) ; s'il manque, pas de
  // jauge.
  function chargerScript(url, global) {
    if (window[global]) return Promise.resolve(window[global]);
    return new Promise(resolve => {
      const script = document.createElement("script");
      script.src = url;
      script.addEventListener("load", () => resolve(window[global] || null));
      script.addEventListener("error", () => resolve(null));
      document.head.appendChild(script);
    });
  }

  function chargerMoteur(cle) {
    const jauge = JAUGES[cle];
    if (window[jauge.global] && (!jauge.avant || window[jauge.avant.global])) return Promise.resolve(window[jauge.global]);
    if (moteursEnCours[cle]) return moteursEnCours[cle];
    const dabord = (jauge.dabord || []).reduce((suite, script) => suite.then(() => chargerScript(script.url, script.global)), Promise.resolve(true));
    moteursEnCours[cle] = dabord.then(() => jauge.avant ? chargerScript(jauge.avant.url, jauge.avant.global) : Promise.resolve(true))
      .then(prealable => (prealable ? chargerScript(jauge.url, jauge.global) : null));
    return moteursEnCours[cle];
  }

  // Le parcours d'une activité, lu comme tout le reste : le code dans le CORPS
  // d'un POST, jamais dans l'adresse. Toute avarie rend null.
  // Correctif K1 : une activité dont la lecture est protégée par version
  // (Défi calcul, Anzan depuis les marches du Flash) annonce le format que lit son moteur, celui que la page
  // chargera (JAUGES, « version ») ; les autres ne disent rien, comme avant.
  // Retouches du 08/12/2026 (relecture Codex de #1404) : `absents`, s'il est
  // donné, reçoit la clé quand le serveur répond VRAIMENT « pas de parcours »
  // (ok, existe: false) — une avarie, elle, reste un simple null.
  async function lireParcours(code, cle, absents) {
    try {
      const format = JAUGES[cle] && Number.isInteger(JAUGES[cle].version) ? {version: JAUGES[cle].version} : {};
      const reponse = await fetch("api/parcours.php", {
        method: "POST",
        headers: {"Content-Type": "text/plain;charset=UTF-8"},
        body: JSON.stringify(Object.assign({code, appli: cle, lire: true}, format)),
        cache: "no-store"
      });
      if (!reponse.ok) return null;
      const donnees = await reponse.json().catch(() => null);
      if (donnees && donnees.ok === true && donnees.existe === false && absents) absents.add(cle);
      if (!donnees || !donnees.ok || !donnees.existe || !donnees.parcours) return null;
      return donnees.parcours;
    } catch (_) { return null; }
  }

  const ETATS_MONDE = {vide: "pas commencé", cours: "en cours", fini: "fini", ferme: "fermé pour ta classe"};
  const SVG = "http://www.w3.org/2000/svg";

  function elementSvg(nom, attributs) {
    const element = document.createElementNS(SVG, nom);
    Object.keys(attributs).forEach(cle => element.setAttribute(cle, attributs[cle]));
    return element;
  }

  // Une pastille de monde : une petite boule à la couleur du monde dans le jeu
  // (outils/splat_univers.html, comme Ma classe) et son numéro. L'état se lit
  // sans la couleur : pleine et brillante (fini), à moitié remplie (en cours),
  // vide (pas commencé), en pointillés gris (fermé).
  // Dessinée en SVG pour que le chiffre soit centré quelle que soit la police :
  // son pied est posé 0,35 em sous le centre, la moitié de la hauteur d'un
  // chiffre.
  const COULEURS_MONDES = ["#d9690c", "#0b67b2", "#be185d", "#92400e", "#08857f", "#7b42b4"];
  let numeroBoule = 0;
  function pastilleMonde(monde) {
    const etat = Object.prototype.hasOwnProperty.call(ETATS_MONDE, monde.etat) ? monde.etat : "vide";
    const couleur = COULEURS_MONDES[Number(monde.numero) - 1] || "#0b67b2";
    const id = `boule-${numeroBoule += 1}`;
    const dessin = elementSvg("svg", {class: `monde-p ${etat}`, width: "24", height: "24", viewBox: "0 0 24 24",
      "aria-hidden": "true", focusable: "false"});
    // La lumière vient d'en haut à gauche : un voile blanc, puis une ombre.
    const lumiere = elementSvg("radialGradient", {id, cx: ".36", cy: ".28", r: ".85"});
    [["0", "#fff", ".5"], [".5", "#fff", "0"], [".62", "#000", "0"], ["1", "#000", ".34"]].forEach(([offset, teinte, force]) =>
      lumiere.append(elementSvg("stop", {offset, "stop-color": teinte, "stop-opacity": force})));
    const defs = elementSvg("defs", {});
    defs.append(lumiere);
    dessin.append(defs);
    if (etat === "fini") {
      dessin.append(elementSvg("circle", {cx: "12", cy: "12", r: "11.5", fill: couleur}), elementSvg("circle", {cx: "12", cy: "12", r: "11.5", fill: `url(#${id})`}),
        elementSvg("ellipse", {cx: "8.8", cy: "5.6", rx: "3.4", ry: "1.7", fill: "#fff", opacity: ".7", transform: "rotate(-28 8.8 5.6)"}));
    } else {
      dessin.append(elementSvg("circle", Object.assign({cx: "12", cy: "12", r: "10.7", fill: etat === "ferme" ? "none" : "#fff", stroke: etat === "ferme" ? "#5c6c82" : couleur, "stroke-width": "1.5"},
        etat === "ferme" ? {"stroke-dasharray": "3.2 2.4"} : {})));
      if (etat === "cours") dessin.append(elementSvg("path", {d: "M1.3 12.6Q6.6 10.8 12 12.6T22.7 12.6A10.7 10.7 0 0 1 1.3 12.6Z", fill: couleur}));
    }
    const chiffre = elementSvg("text", Object.assign({x: "12", y: "16.375", "text-anchor": "middle", "font-size": "12.5",
      "font-weight": "900", fill: etat === "fini" ? "#fff" : etat === "ferme" ? "#5c6c82" : couleur},
      etat === "cours" ? {stroke: "#fff", "stroke-width": "3", "stroke-linejoin": "round", "paint-order": "stroke"} : {}));
    chiffre.textContent = String(monde.numero);
    dessin.append(chiffre);
    return dessin;
  }

  // Lot 8 (retours du 31/10/2026) : la LECTURE des jauges est séparée de leur
  // POSE. lireJauges ne touche pas à la page : elle rend {clé: jauge} (rien
  // pour une activité sans parcours, illisible, ou dont le moteur manque).
  // La page pose ensuite toutes les jauges d'un coup, avant de montrer la
  // grille (afficherEspace) : plus de tuiles qui se remplissent ni qui
  // remontent sous les yeux de l'élève.
  // ------------------------------------------- lot S3 : Ma semaine, les gains
  //
  // Chantier « Suivre ses élèves », lot S3 (choix de Gwenaël du 07/11/2026).
  // RIEN DE NOUVEAU N'EST DEMANDÉ AU SERVEUR : la page relit les parcours
  // qu'elle lit déjà pour les jauges, et chaque moteur rend le même résumé
  // que pour la page du professeur (resumeSuivi, lot S1) — des jours et des
  // nombres, jamais un temps passé (« aider l'élève, pas le fliquer »).
  //  - un jour de travail : la règle de chaque moteur (une séance finie, une
  //    étape jouée, un trésor ouvert) ; une connexion seule ne compte pas ;
  //  - les gains : ceux de « À féliciter » (une table passée, un monde fini,
  //    un grade), et pour Défi calcul les étoiles gagnées (lot K1) ;
  //  - la tuile épurée : la phrase sous le nom de l'appli reste tant que le
  //    serveur n'a aucun parcours de l'élève pour elle (jamais ouverte).
  // Le tout est rangé avec les jauges sous la clé CLE_ESPACE (une clé
  // d'appli ne commence jamais par « @ ») : la copie de l'onglet le garde
  // avec elles, et poserLesJauges ne lit que les clés des applis.
  const CLE_ESPACE = "@espace";

  // La date de l'appareil de l'élève, « 2026-11-12 » : celle qu'utilisent
  // les applis elles-mêmes pour dater une séance.
  function jourDeLAppareil(instant) {
    const d = instant instanceof Date ? instant : new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function jourDecale(jour, nombre) {
    const d = new Date(`${jour}T12:00:00`);
    if (Number.isNaN(d.getTime())) return jour;
    d.setDate(d.getDate() + nombre);
    return jourDeLAppareil(d);
  }
  function lundiDeJour(jour) {
    const d = new Date(`${jour}T12:00:00`);
    return Number.isNaN(d.getTime()) ? jour : jourDecale(jour, -((d.getDay() + 6) % 7));
  }
  const JOUR_VALIDE = /^\d{4}-\d{2}-\d{2}$/;
  // Correctif S3 (Codex, nº 5) : une VRAIE date du calendrier (« 2026-02-31 »
  // a la forme, mais pas la date).
  function jourValide(jour) {
    if (typeof jour !== "string" || !JOUR_VALIDE.test(jour)) return false;
    const d = new Date(`${jour}T12:00:00`);
    return !Number.isNaN(d.getTime()) && jourDeLAppareil(d) === jour;
  }

  // Ce qu'une appli dit de la semaine : ses jours de travail depuis lundi,
  // et s'il a déjà travaillé une fois. null : le moteur
  // ne sait pas le dire (une copie d'avant le lot S1).
  function semaineDe(P, brut, aujourdhui) {
    if (!P || typeof P.resumeSuivi !== "function") return null;
    const resume = P.resumeSuivi(brut, {aujourdhui});
    if (!resume || !Array.isArray(resume.jours)) return null;
    const lundi = lundiDeJour(aujourdhui);
    return {
      jours: resume.jours.map(j => j && j.jour).filter(j => jourValide(j) && j >= lundi && j <= aujourdhui),
      // (23/12/2026 : le détail de ces jours-là, pour la feuille du jour.)
      details: resume.jours.filter(j => j && jourValide(j.jour) && j.jour >= lundi && j.jour <= aujourdhui)
        .map(j => ({jour: j.jour, lignes: Array.isArray(j.lignes) ? j.lignes.filter(l => l && typeof l === "object") : []})),
      travail: Boolean(resume.dernier),
      // (24/12/2026 : déjà venu travailler un autre jour ? Voir proposerInstaller.)
      avant: resume.jours.some(j => j && jourValide(j.jour) && j.jour < aujourdhui) || (jourValide(resume.dernier) && resume.dernier < aujourdhui)
    };
  }

  // « 4 », « 4 et 6 », « 2, 4 et 6 ».
  function enListe(nombres) {
    return nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} et ${nombres[nombres.length - 1]}` : String(nombres[0]);
  }

  // ---------------------------------------------------- la feuille d'un jour
  //
  // Toucher un jour de « Ma semaine » (choix de Gwenaël, 23/12/2026) : ce que
  // l'élève a fait ce jour-là, une ligne par appli, ce qu'il a gagné en vert,
  // puis « À retravailler ». Les mêmes résumés que la page du professeur,
  // mais avec les mots de l'élève : jamais un temps passé, jamais un échec —
  // un score sous la moitié ne dit que le nombre de calculs, un test raté ne
  // s'écrit pas (son contenu revient dans « À retravailler »).
  const nombreSur = v => (Number.isInteger(v) && v > 0 ? v : 0);
  const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs || `${un}s` : un}`;
  function scoreDuJour(lignes, justes, total, mot) {
    const connues = lignes.filter(l => nombreSur(l[total]));
    const n = connues.reduce((t, l) => t + l[total], 0);
    if (!n) return "";
    const bons = connues.reduce((t, l) => t + nombreSur(l[justes]), 0);
    return connues.every(l => Number.isInteger(l[justes])) && bons * 2 >= n && bons <= n
      ? `${pluriel(bons, "juste")} sur ${n}` : pluriel(n, mot);
  }
  // {fait, gagne} : la ligne grise et la ligne verte d'une appli ce jour-là.
  function detailDuJour(cle, P, brut, jour, lignes, aujourdhui) {
    const somme = champ => lignes.reduce((t, l) => t + nombreSur(l[champ]), 0);
    const uniques = liste => [...new Set(liste)];
    const fait = [];
    const gagne = [];
    if (cle === "defi-tables") {
      const tables = uniques(lignes.map(l => nombreSur(l.table)).filter(Boolean)).sort((a, b) => a - b);
      if (tables.length) fait.push(`${tables.length > 1 ? "Tables" : "Table"} de ${enListe(tables)}`);
      if (lignes.some(l => l.mesCalculs === 1)) fait.push("Mes calculs du jour");
      const melange = lignes.filter(l => l.melange === 1);
      if (melange.length) fait.push("Mon mélange");
      const score = scoreDuJour(lignes, "justes", "calculs", "calcul");
      if (score) fait.push(score);
      if (!fait.length) fait.push("Révisions");
      const reussies = uniques(lignes.filter(l => l.test === 1 && nombreSur(l.table)).map(l => l.table)).sort((a, b) => a - b);
      if (reussies.length) gagne.push(reussies.length > 1 ? `Tests des tables de ${enListe(reussies)} réussis` : `Test de la table de ${reussies[0]} réussi`);
    } else if (cle === "defi-calcul") {
      const CORE = window.MATHSGO_DEFI_CALCUL_CORE;
      const noms = uniques(lignes.flatMap(l => (Array.isArray(l.modules) ? l.modules : []))).map(id => {
        const fiche = CORE && typeof CORE.moduleDe === "function" ? CORE.moduleDe(id) : null;
        return fiche && typeof fiche.nom === "string" ? fiche.nom : "";
      }).filter(Boolean);
      if (noms.length) fait.push(noms.length > 2 ? `${noms.slice(0, 2).join(", ")}…` : noms.join(", "));
      const score = scoreDuJour(lignes, "justes", "calculs", "calcul");
      if (score) fait.push(score);
      if (!fait.length) fait.push("Des calculs");
      let n = 0;
      if (CORE && typeof P.resumeProf === "function") {
        (P.resumeProf(brut, CORE.carte(), aujourdhui).modules || []).forEach(m => (m.entrees || []).forEach(d => { if (d === jour) n += 1; }));
      }
      if (n) gagne.push(pluriel(n, "étoile gagnée", "étoiles gagnées"));
    } else if (cle === "defi-conversions") {
      const lecons = somme("lecons");
      if (lecons) fait.push(pluriel(lecons, "leçon"));
      const score = scoreDuJour(lignes, "justes", "retours", "conversion");
      if (score) fait.push(score);
      if (!fait.length) fait.push("Des conversions");
      const n = somme("gagnees");
      if (n) gagne.push(pluriel(n, "étoile gagnée", "étoiles gagnées"));
    } else if (ANZANS.includes(cle)) {
      const score = scoreDuJour(lignes, "justes", "calculs", "calcul");
      fait.push(score || "Des calculs");
      // Le dernier passage réussi du jour : un grade, ou l'une de ses étapes.
      const passages = lignes.filter(l => l.mode === "grade" && l.reussi === 1 && nombreSur(l.grade));
      const l = passages[passages.length - 1];
      const nom = l && typeof P.nomGrade === "function" ? `${cle === "anzan-fois" ? `${P.signe(P.operationDuGrade(l.grade))} ` : ""}${P.nomGrade(l.grade)}` : "";
      if (nom) gagne.push(nombreSur(l.sur) > 1 && nombreSur(l.etape) < l.sur ? `${nom} : étape ${l.etape} réussie` : `${nom} réussi`);
    } else if (cle === "splat") {
      const series = somme("series");
      fait.push(series ? pluriel(series, "série") : "Une série");
      const etapes = uniques(lignes.flatMap(l => (Array.isArray(l.etapes) ? l.etapes : [])).filter(nombreSur)).sort((a, b) => a - b);
      if (etapes.length) gagne.push(`${etapes.length > 1 ? "Étapes" : "Étape"} ${enListe(etapes)} ${etapes.length > 1 ? "réussies" : "réussie"}`);
      const bonus = somme("bonus");
      if (bonus) gagne.push(pluriel(bonus, "bonus réussi", "bonus réussis"));
    } else if (cle === "coffres") {
      const cles = somme("cles");
      fait.push(cles ? pluriel(cles, "clé gagnée", "clés gagnées") : "Une partie");
      const tresors = somme("tresors");
      if (tresors) gagne.push(pluriel(tresors, "trésor ouvert", "trésors ouverts"));
    } else if (cle === "soley") {
      const victoires = somme("victoires");
      const nouveaux = somme("nouveaux");
      if (nouveaux) gagne.push(pluriel(nouveaux, "nouveau niveau réussi", "nouveaux niveaux réussis"));
      if (victoires > nouveaux) fait.push(pluriel(victoires - nouveaux, "niveau rejoué", "niveaux rejoués"));
      if (!fait.length && !gagne.length) fait.push("Une partie");
    } else if (cle === "mon-boulier") {
      fait.push(scoreDuJour(lignes, "justes", "questions", "question") || "Du boulier");
    }
    return {cle, fait: fait.join(" · "), gagne: gagne.join(" · ")};
  }

  // « À retravailler » : UNE chose par appli, la plus récente ou celle à
  // regagner, tirée de ce que l'appli elle-même fera revoir. Vide : rien.
  function aRevoirDe(cle, P, brut, reglages, aujourdhui) {
    if (cle === "defi-tables" && typeof P.calculsATravailler === "function") {
      return P.calculsATravailler(P.normaliserParcours(brut)).slice(0, 2).map(c => c.replace("-", " × ")).join(" et ");
    }
    if (cle === "defi-calcul") {
      const CORE = window.MATHSGO_DEFI_CALCUL_CORE;
      if (!CORE || typeof P.carteEleve !== "function") return "";
      const jusqua = typeof P.reglagesDeSeance === "function" ? P.reglagesDeSeance(reglages).palier : P.SEUILS.seance.paliers;
      const essais = new Map((P.resumeProf(brut, CORE.carte(), aujourdhui).modules || []).map(m => [m.id, m.tenteLe || []]));
      const quand = e => (essais.get(e.module) || [])[e.niveau - 1] || "";
      const etoiles = P.carteEleve(brut, CORE.carte(), {palier: jusqua, aujourdhui}).etages.flatMap(e => e.lignes.flatMap(l => l.etoiles))
        .filter(e => e.visible && e.etat === "aGagner" && !e.aVoir && (e.aRegagner || e.rate))
        .sort((a, b) => Number(b.aRegagner) - Number(a.aRegagner) || quand(b).localeCompare(quand(a)));
      return etoiles.map(e => CORE.nomCompetence(e.module, e.niveau)).find(Boolean) || "";
    }
    if (cle === "defi-conversions") {
      const CARTE = window.MATHSGO_CONVERSIONS_CARTE;
      if (!CARTE || typeof P.etatsDeLaLigne !== "function") return "";
      // (Jusqu'à la dernière ceinture que son professeur lui montre.)
      const jusqua = typeof P.reglagesDeSeance === "function" ? P.reglagesDeSeance(reglages).palier : 6;
      const etats = P.CODES.filter(code => CARTE.etoile(code).palier <= jusqua).map(code => P.etatsDeLaLigne(brut, [code])[0]).filter(e => e && e.etat === "aGagner" && !e.aVoir && (e.perdue || e.tentes > 0));
      const choisi = etats.find(e => e.perdue) || etats[0];
      const etoile = choisi ? CARTE.etoile(choisi.code) : null;
      return etoile && typeof etoile.nom === "string" ? etoile.nom : "";
    }
    return "";
  }

  // Retouches du 08/12/2026 : Défi conversions montre ses six ceintures même
  // à un élève qui n'a encore rien fait — SEULEMENT quand le serveur a dit
  // « pas de parcours » (une lecture en panne ne montre pas « 0 étoile »), et
  // À PART : son moteur se charge sans retenir les autres jauges ; la jauge
  // arrive par `auNeuf(cle, jauge)` quand elle est prête (relecture Codex).
  // 23/12/2026 : Défi calcul aussi (la ceinture blanche du départ) et Solèy (le
  // lagon, son premier monde) — sans charger leurs moteurs, rien n'est à lire.
  const NEUVES = ["defi-conversions", "defi-calcul", "soley"];
  const DEPARTS = {"defi-calcul": {neuve: true, portee: 0}, "soley": {neuve: true, monde: {id: "lagon", nom: "Le lagon"}, soleils: 0}};
  function jaugeNeuve(cle, donnees, auNeuf) {
    if (DEPARTS[cle]) { auNeuf(cle, Object.assign({}, DEPARTS[cle])); return; }
    chargerMoteur(cle).then(P => {
      if (!P) return;
      let neuve = null;
      try { neuve = JAUGES[cle].lecteur(P, null, donnees.reglages || {}); } catch (_) { neuve = null; }
      if (neuve) auNeuf(cle, neuve);
    }).catch(() => {});
  }

  async function lireJauges(donnees, code, auNeuf) {
    const jauges = {};
    const aLire = (donnees.applis || [])
      .filter(appli => appli.disponible && appli.url && JAUGES[appli.cle])
      .map(appli => appli.cle);
    if (!aLire.length) return jauges;
    const absents = new Set();
    // Un moteur par activité, et seulement pour celles qui ont un parcours ; il
    // part dès que SON parcours est lu, sans attendre les autres.
    const lectures = aLire.map(cle => lireParcours(code, cle, absents));
    const enRoute = lectures.map((lecture, i) => lecture.then(lu => (lu ? chargerMoteur(aLire[i]) : null)));
    const parcours = await Promise.all(lectures);
    if (typeof auNeuf === "function") aLire.forEach(cle => { if (NEUVES.includes(cle) && absents.has(cle)) jaugeNeuve(cle, donnees, auNeuf); });
    const moteurs = await Promise.all(enRoute);
    // Lot S3 : la semaine, toutes applis ensemble. « connue » : du
    // travail lu, ou aucune lecture en panne. Sinon la page ne dit pas « pas de
    // travail » d'un jour qu'elle n'a pas pu lire.
    const aujourdhui = jourDeLAppareil();
    const lues = new Set(absents);
    const espace = {aujourdhui, jours: [], connue: false,
      // (23/12/2026 : la feuille d'un jour, {jour: [{cle, fait, gagne}]}, et « À retravailler ».)
      details: {}, revoir: []};
    aLire.forEach((cle, i) => {
      const P = moteurs[i];
      if (!parcours[i] || !P) return;
      let jauge = null;
      try { jauge = JAUGES[cle].lecteur(P, parcours[i], donnees.reglages || {}); } catch (_) { jauge = null; }
      let semaine = null;
      try { semaine = semaineDe(P, parcours[i], aujourdhui); } catch (_) { semaine = null; }
      if (semaine) {
        semaine.jours.forEach(jour => { if (!espace.jours.includes(jour)) espace.jours.push(jour); });
        lues.add(cle);
        if (semaine.travail) espace.connue = true;
        if (semaine.avant) espace.avant = true;
        semaine.details.forEach(({jour, lignes}) => {
          let detail = {cle, fait: "", gagne: ""};
          try { detail = detailDuJour(cle, P, parcours[i], jour, lignes, aujourdhui); } catch (_) { /* le nom de l'appli reste */ }
          (espace.details[jour] = espace.details[jour] || []).push(detail);
        });
      }
      let revoir = "";
      try { revoir = aRevoirDe(cle, P, parcours[i], donnees.reglages || {}, aujourdhui); } catch (_) { revoir = ""; }
      if (revoir && espace.revoir.length < 3) espace.revoir.push({cle, quoi: revoir});
      if (jauge) jauges[cle] = jauge;
    });
    if (aLire.every(cle => lues.has(cle))) espace.connue = true;
    espace.jours.sort();
    jauges[CLE_ESPACE] = espace;
    // Les chiffres du boulier de CET élève, prêts avant le dessin.
    await Promise.all(ANZANS.filter(cle => jauges[cle])
      .flatMap(cle => boulier(jauges[cle].jours, cle).match(/boulier-[cdu][1-9]/g) || []).map(imagePrete));
    return jauges;
  }


  // ======================================================== lot B1 : les portes
  //
  // Lot B1 « Mon espace redessiné » (21/11/2026, maquette et planches validées
  // par Gwenaël). Une porte par activité, sur deux colonnes (quatre au grand
  // écran) ; SPLAT! (ses six mondes) et Mes cours en portes longues. L'ORDRE
  // NE CHANGE JAMAIS — Mes cours, les activités de la classe, SPLAT! : l'élève
  // retrouve ses portes à la même place, et rien ne remonte quand une jauge
  // arrive après coup. Tout est écrit par textContent ou createElement : rien
  // du serveur ni de la copie de l'onglet ne devient du HTML.
  // Le 23/12/2026 (menu refait avec Gwenaël) : un grand rond en 3D, le nom et
  // UNE seule information avec sa petite image — le rang, le niveau, la
  // ceinture portée, le monde.
  // La couronne de Défi tables (le dessin de l'appli, defi_tables.html).
  const COURONNE = "M2 6.5 7.2 11 12 3l4.8 8L22 6.5 19.6 17H4.4Z M4.4 18.5h15.2v1.5H4.4Z";

  function dessinCouronne() {
    const svg = elementSvg("svg", {width: "20", height: "17", viewBox: "0 0 24 20", "aria-hidden": "true", focusable: "false"});
    svg.append(elementSvg("path", {d: COURONNE, fill: "#e5a400"}));
    return svg;
  }
  const texteCourt = valeur => (typeof valeur === "string" ? valeur.slice(0, 60) : "");

  const CLES_RANG = ["bronze", "argent", "or", "platine", "diamant", "legende", "etoiles"];
  // Une ceinture de Défi conversions, la forme de l'appli (AIDES.ceinture) :
  // le tour de taille, le nœud, les deux pans. Couleur vérifiée (#rrggbb),
  // sinon blanche, la ceinture du départ.
  function dessinCeintureConv(couleur, taille) {
    const svg = elementSvg("svg", {"class": "ceinture-conv", viewBox: "0 4 64 35", width: String(taille), height: String(Math.round(taille * 35 / 64)), "aria-hidden": "true", focusable: "false"});
    const g = elementSvg("g", {fill: /^#[0-9a-f]{6}$/i.test(couleur || "") ? couleur : "#ffffff", stroke: "#143451", "stroke-width": "1.7", "stroke-linejoin": "round"});
    g.append(elementSvg("path", {d: "M27 17L33 18.5L23.5 37.5L16.5 35.5Z"}), elementSvg("path", {d: "M31 18.5L37 17L47.5 35.5L40.5 37.5Z"}),
      elementSvg("rect", {x: "2", y: "9", width: "60", height: "9", rx: "2.2"}), elementSvg("rect", {x: "24.5", y: "5.5", width: "15", height: "15.5", rx: "3"}));
    svg.append(g);
    return svg;
  }
  const TAILLE_CEINTURE = 44;
  // Les ceintures des portes, en 3D comme le reste (images/menu). Un nom sans
  // image (« noire, 1er dan » prend la noire) garde le dessin de l'appli.
  const CEINTURES_3D = ["blanche", "blanche-jaune", "jaune", "jaune-orange", "orange", "verte", "bleue", "violette", "marron", "noire"];
  function imageCeinture(nom) {
    const base = String(nom || "").toLowerCase().split(",")[0].trim();
    if (!CEINTURES_3D.includes(base)) return null;
    const img = noeudImage(`ceinture-${base}`, 46, 24);
    img.className = "ceinture-3d";
    return img;
  }
  const majuscule = mot => mot.charAt(0).toUpperCase() + mot.slice(1);

  // Le monde de Solèy d'une jauge (elle peut venir de la copie de l'onglet :
  // tout est revérifié), ou null.
  function mondeSoley(jauge) {
    const m = jauge && typeof jauge === "object" ? jauge.monde : null;
    if (!m || typeof m !== "object" || typeof m.nom !== "string" || !m.nom) return null;
    return {id: m.id, nom: texteCourt(m.nom)};
  }

  // Le dessin d'une porte pour CET élève : son boulier compte ses jours.
  function dessinDePorte(cle, jauge) {
    return ANZANS.includes(cle) ? boulier(jauge && jauge.jours, cle) : icone(cle);
  }

  // La ligne sous le nom : UNE information, avec sa petite image. Rien pour
  // une appli jamais ouverte (choix de Gwenaël, 21/11), sauf Solèy, un jeu en
  // récompense, qui dit ce qu'on y fait.
  function ligneDe(cle, jauge, nCours) {
    const ligne = document.createElement("span");
    ligne.className = "porte-ligne";
    // `avant` et `apres` : dits au lecteur d'écran seulement (« Ceinture »
    // devant « Jaune »), le dessin les dit à l'œil.
    const ecrire = (texte, avant = "", apres = "") => {
      [[avant, true], [texte, false], [apres, true]].filter(([mots]) => mots).forEach(([mots, cache]) => {
        const mot = document.createElement("span");
        if (cache) mot.className = "a-lire-seul";
        mot.textContent = mots;
        ligne.append(mot);
      });
      return ligne;
    };
    if (cle === "cours") return ecrire(nCours > 1 ? `${nCours} chapitres` : "1 chapitre");
    if (!jauge || typeof jauge !== "object") return cle === "soley" ? ecrire("Partage les rayons du soleil") : ligne;
    if (cle === "defi-tables") {
      const r = jauge.rang;
      if (!r || !r.niveau || !CLES_RANG.includes(r.cle)) return ligne;
      if (r.cle === "legende") { ligne.append(dessinCouronne()); return ecrire("Légende", "Mon rang : "); }
      if (r.cle !== "etoiles") {
        const medaille = document.createElement("span");
        medaille.className = `medaille ${r.cle}`;
        medaille.setAttribute("aria-hidden", "true");
        ligne.append(medaille);
      }
      return ecrire(texteCourt(r.nom), r.cle === "etoiles" ? `Mon rang : ${texteCourt(r.lu)} ` : "Mon rang : ");
    }
    if (cle === "coffres") {
      // Le plus haut niveau atteint : un coffre gagné, ou la partie en cours.
      const niveau = Math.max(...[jauge.niveauGagne, jauge.niveau].map(n => (Number.isInteger(n) ? n : 0)));
      return niveau > 0 ? ecrire(`Niveau ${niveau}`) : ligne;
    }
    if (ANZANS.includes(cle)) {
      const jours = Number.isInteger(jauge.jours) && jauge.jours > 0 ? `${jauge.jours} jour${jauge.jours > 1 ? "s" : ""}` : "";
      // × ÷ : les deux grades, s'il y en a deux (le boulier dit déjà les jours).
      if (cle === "anzan-fois" && texteCourt(jauge.grade) && texteCourt(jauge.colonne)) return ecrire(`${texteCourt(jauge.grade)} · ${texteCourt(jauge.colonne)}`);
      const grade = texteCourt(jauge.grade) || texteCourt(jauge.colonne);
      return ecrire([grade, jours].filter(Boolean).join(" · "), "", jours ? " d’entraînement" : "");
    }
    if (cle === "defi-calcul") {
      const CORE = window.MATHSGO_DEFI_CALCUL_CORE;
      const n = Number.isInteger(jauge.portee) ? jauge.portee : -1;
      if (n === 0) { ligne.append(imageCeinture("blanche")); return ecrire("Blanche", "Ceinture "); }
      const nom = n > 0 ? texteCourt(jauge.nomPortee) : "";
      const connue = imageCeinture(nom);
      if (connue) { ligne.append(connue); return ecrire(majuscule(nom), "Ceinture "); }
      const ceinture = CORE && CORE.CEINTURES && CORE.CEINTURES[n];
      if (!ceinture || typeof CORE.elementCeinture !== "function") return ligne;
      ligne.append(imageCeinture(ceinture.court) || CORE.elementCeinture(document, n, {taille: TAILLE_CEINTURE}));
      return ecrire(majuscule(ceinture.court), "Ceinture ");
    }
    if (cle === "defi-conversions") {
      // La plus haute ceinture gagnée ; aucune : la blanche du départ, même
      // pour un élève qui n'a encore rien fait.
      if (!Array.isArray(jauge.ceinturesConv)) return ligne;
      const gagnees = jauge.ceinturesConv.filter(x => x && x.gagnee);
      const portee = gagnees[gagnees.length - 1];
      const nom = portee ? texteCourt(portee.nom) : "blanche";
      ligne.append(imageCeinture(nom) || dessinCeintureConv(portee ? portee.couleur : "#ffffff", TAILLE_CEINTURE));
      return ecrire(majuscule(nom), "Ceinture ");
    }
    if (cle === "splat") {
      if (!Array.isArray(jauge.mondes)) return ligne;
      // Les six mondes, à faire dans l'ordre qu'on veut : on les montre tous.
      const mondes = document.createElement("span");
      mondes.className = "mondes";
      mondes.setAttribute("role", "img");
      mondes.setAttribute("aria-label", jauge.mondes
        .map(monde => `Monde ${monde.numero} : ${ETATS_MONDE[monde.etat] || ETATS_MONDE.vide}`).join(", "));
      jauge.mondes.forEach(monde => mondes.append(pastilleMonde(monde)));
      ligne.append(mondes);
      return ligne;
    }
    if (cle === "soley") {
      const monde = mondeSoley(jauge);
      const n = Number.isInteger(jauge.soleils) && jauge.soleils > 0 ? jauge.soleils : 0;
      return ecrire([monde ? monde.nom : "", n ? `☀\u00a0${n}` : ""].filter(Boolean).join(" · "), "", n ? ` soleil${n > 1 ? "s" : ""}` : "");
    }
    if (cle === "mon-boulier") return typeof jauge.compte === "string" ? ecrire(texteCourt(jauge.compte)) : ligne;
    return typeof jauge.compte === "string" ? ecrire(texteCourt(jauge.compte)) : ligne;
  }

  // Solèy (étape 3, 18/12/2026) : une porte que le serveur dit FERMÉE
  // (« ferme » : la phrase, api/eleve.php) — le réglage d'ouverture de la
  // classe. Seulement une chaîne courte ; tout le reste vaut « ouverte ».
  function phraseFermee(appli) {
    return appli && typeof appli.ferme === "string" && appli.ferme.trim() ? appli.ferme.trim().slice(0, 120) : "";
  }

  // Les épreuves de soroban à imprimer (26/12/2026, demande de Gwenaël) : une
  // porte pour l'élève qui a Anzan ou Anzan × ÷. Ce n'est pas une appli suivie :
  // ni billet, ni code, ni rien d'enregistré — une adresse, et « ?espace=1 » pour
  // que la flèche de la page ramène ici.
  function porteEpreuves() {
    const li = document.createElement("li");
    const porte = document.createElement("a");
    porte.className = "porte";
    porte.dataset.cle = "epreuves-soroban";
    porte.href = "https://mathsgo.re/outils/calcul_mental/epreuves_soroban.html?espace=1";
    const rond = document.createElement("span");
    rond.className = "rond-porte";
    const dessin = noeudImage("boulier-epreuves", 480, 480);
    dessin.className = "icone";
    rond.append(dessin);
    const textes = document.createElement("span");
    textes.className = "porte-textes";
    const nom = document.createElement("strong");
    nom.className = "porte-nom";
    nom.textContent = "Épreuves";
    const ligne = document.createElement("span");
    ligne.className = "porte-ligne";
    ligne.textContent = "À imprimer";
    textes.append(nom, ligne);
    porte.append(rond, textes);
    li.append(porte);
    return li;
  }

  function porteDe(appli, jauge, donnees, code, nCours, aFaire, attend) {
    const li = document.createElement("li");
    const fermee = phraseFermee(appli);
    // Une porte fermée n'est pas un lien : on ne peut pas l'ouvrir (le
    // serveur ne donnerait pas de billet), elle dit seulement ce qui l'ouvre.
    const porte = document.createElement(fermee ? "div" : "a");
    porte.className = fermee ? "porte fermee" : "porte";
    // La clé vient du catalogue du serveur, pas de l'élève.
    porte.dataset.cle = appli.cle;
    if (fermee) {
      porte.setAttribute("aria-disabled", "true");
    } else if (appli.cle === "cours") { porte.id = "cours-lien"; porte.href = "#cours"; }
    else {
      // Le billet de l'entrée sert de secours (clic du milieu, « ouvrir dans
      // un nouvel onglet ») ; un clic ordinaire en demande un frais.
      porte.href = adresseAppli(appli, donnees.billet || "");
      porte.addEventListener("click", event => ouvrirAppli(event, porte, appli, code, donnees.billet || ""));
    }
    const rond = document.createElement("span");
    rond.className = "rond-porte";
    rond.innerHTML = dessinDePorte(appli.cle, jauge);
    const textes = document.createElement("span");
    textes.className = "porte-textes";
    const nom = document.createElement("strong");
    nom.className = "porte-nom";
    nom.textContent = appli.nom;
    let ligne;
    if (fermee) {
      // La phrase à la place de la ligne : « Solèy s'ouvre après ta séance
      // de Défi calcul. »
      ligne = document.createElement("span");
      ligne.className = "porte-ligne ferme";
      ligne.textContent = fermee;
    } else {
      // Pas encore lue : une place gardée, jamais « rien fait ».
      const pasLue = attend && !jauge && Object.prototype.hasOwnProperty.call(JAUGES, appli.cle);
      ligne = pasLue ? document.createElement("span") : ligneDe(appli.cle, jauge, nCours);
      if (pasLue) ligne.className = "porte-ligne attend";
      if (aFaire) {
        const point = document.createElement("span");
        point.className = "point-a-faire";
        point.setAttribute("aria-hidden", "true");
        rond.append(point);
        // Le point ne se voit pas au lecteur d'écran : les mots, pour lui seul.
        const mots = document.createElement("span");
        mots.className = "a-lire-seul";
        mots.textContent = " À faire aujourd’hui";
        ligne.append(mots);
      }
    }
    textes.append(nom, ligne);
    porte.append(rond, textes);
    li.append(porte);
    return li;
  }

  // ------------------------------------------------------- la séance en direct
  //
  // Tant que l'élève est sur son espace, la page demande de temps en temps au
  // serveur si le professeur mène une séance avec sa classe (api/direct.php,
  // le code dans le corps). Si oui, la tuile « Séance en direct » apparaît
  // au-dessus des activités ; sinon elle n'existe pas. Trois règles :
  //  - c'est une lecture, sans rien à l'écran quand elle échoue : un serveur
  //    muet ne doit ni afficher d'erreur ni empêcher d'ouvrir une activité ;
  //  - onglet caché, on ne demande rien ;
  //  - le rythme est dit par le serveur (quelques secondes), borné ici.
  let directCode = "";
  let directMinuteur = 0;
  // Lot 8 : chaque surveillance a son numéro — une lecture partie avant un
  // redémarrage ne relance pas une seconde boucle.
  let directTour = 0;
  // Lot 8 : la dernière lecture de api/direct.php (tuiles du haut), pour les
  // reposer quand la grille est redessinée et les garder dans la copie.
  let hautCourant = null;

  function arreterDirect() {
    directCode = "";
    directTour += 1;
    hautCourant = null;
    window.clearTimeout(directMinuteur);
    $("direct-lien").hidden = true;
    poserTuileEvaluation(null);
  }

  // Lot E4 (16/10/2026, choix de Gwenaël) : tant que l'évaluation de Défi
  // tables est ouverte et que l'élève ne l'a pas finie (ni été arrêté par sa
  // fenêtre), la tuile « Évaluation de tables » apparaît AU-DESSUS des
  // activités, à la place de la séance en direct, et mène droit à Défi
  // tables (la carte « Je commence » y est en tête). Sans Défi tables ouvert
  // à la classe, pas de tuile. Rien d'autre ne vient du serveur que l'état ;
  // le texte est écrit ici, par textContent.
  let appliEvaluation = null;   // l'entrée « defi-tables » de la liste du serveur
  function poserTuileEvaluation(etat) {
    const ouverte = Boolean(appliEvaluation && etat && etat.etat === "ouverte" && !etat.fini && !etat.close);
    $("evaluation-lien").hidden = !ouverte;
    if (ouverte) $("evaluation-lien-texte").textContent = etat.commence ? "Continuer l’évaluation." : "Commencer l’évaluation.";
  }

  // Lot 8 : ce que la copie garde de l'évaluation (quatre mots, rien d'autre).
  function resumeEvaluation(etat) {
    if (!etat || typeof etat !== "object") return null;
    return {etat: etat.etat === "ouverte" ? "ouverte" : "", fini: Boolean(etat.fini), close: Boolean(etat.close), commence: Boolean(etat.commence)};
  }

  async function demanderDirect(code) {
    let attente = 6000;
    try {
      const reponse = await fetch("api/direct.php", {
        method: "POST",
        headers: {"Content-Type": "text/plain;charset=UTF-8"},
        body: JSON.stringify({code}),
        cache: "no-store"
      });
      const donnees = await reponse.json().catch(() => null);
      // Entre-temps, l'élève s'est peut-être déconnecté : on ne touche à rien.
      if (directCode !== code) return 0;
      if (reponse.ok && donnees && donnees.ok) {
        $("direct-lien").hidden = !donnees.direct;
        poserTuileEvaluation(donnees.evaluation);
        hautCourant = {direct: Boolean(donnees.direct), evaluation: resumeEvaluation(donnees.evaluation)};
        noterHaut(code, hautCourant);
        // Une séance en direct ou une évaluation commence pendant que la question
        // est posée : la question s'efface (pas les gestes demandés par l'élève).
        if ((!$("direct-lien").hidden || !$("evaluation-lien").hidden) && $("feuille-installer").dataset.seule) fermerInstaller();
        const propose = Number(donnees.rythme);
        if (propose >= 2000 && propose <= 60000) attente = propose;
      } else if (reponse.status === 404) {
        // Correctif S3 (Codex, nº 4) : le serveur dit que ce code n'existe
        // plus (supprimé par le professeur) — tout part tout de suite, copie
        // comprise, comme avec « Se déconnecter ». Une panne (503…) ne fait
        // rien oublier.
        if (lireCode() === code) revenirAuCode();
        return 0;
      }
    } catch (_) {
      attente = 15000;
    }
    return attente;
  }

  // Rend la promesse de la PREMIÈRE lecture (lot 8 : la première entrée
  // l'attend, avec les jauges, pour tout dessiner d'un coup). Pour le même
  // élève (onglet qui redevient visible), les tuiles restent où elles sont
  // pendant la nouvelle lecture.
  function surveillerDirect(code) {
    if (directCode !== code) arreterDirect();
    window.clearTimeout(directMinuteur);
    directCode = code;
    const moi = ++directTour;
    const tour = async () => {
      if (directCode !== code || moi !== directTour) return;
      if (document.visibilityState === "hidden" || gardeVisible) return;
      const attente = await demanderDirect(code);
      if (directCode !== code || moi !== directTour || !attente) return;
      directMinuteur = window.setTimeout(tour, attente);
    };
    return tour();
  }

  document.addEventListener("visibilitychange", () => {
    // L'onglet revient au premier plan après une longue absence : la question
    // d'abord, rien d'autre.
    if (document.visibilityState === "visible" && verifierGarde()) { window.clearTimeout(directMinuteur); return; }
    if (document.visibilityState === "visible" && directCode) surveillerDirect(directCode);
    else window.clearTimeout(directMinuteur);
    // Correctif S3 (Codex, nº 3) : la page laissée ouverte (veille, autre
    // onglet) depuis la veille se redessine pour le nouveau jour.
    if (document.visibilityState === "visible") revoirSiNouveauJour();
  });

  // Lot S3 : ce que la lecture des jauges a rangé sous CLE_ESPACE, vérifié
  // (la copie de l'onglet peut être ancienne ou abîmée) : des dates et des
  // clés d'applis, rien d'autre. null : rien de lu. Correctif S3 (Codex,
  // nº 5) : de vraies dates, et seulement les applis que la page connaît ;
  // nº 2 : le jour de la lecture est gardé (« aujourdhui », vide s'il n'est
  // pas une vraie date).
  function espaceLu(jauges) {
    const brut = jauges && typeof jauges === "object" ? jauges[CLE_ESPACE] : null;
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) return null;
    // La feuille d'un jour (23/12/2026) : des applis connues, une fois
    // chacune, et des phrases courtes.
    const court = v => (typeof v === "string" ? v.slice(0, 160) : "");
    const connues = liste => (Array.isArray(liste) ? liste : []).filter((x, i, tous) => x && typeof x === "object" && typeof x.cle === "string"
      && Object.prototype.hasOwnProperty.call(JAUGES, x.cle) && tous.findIndex(y => y && y.cle === x.cle) === i);
    const details = {};
    if (brut.details && typeof brut.details === "object") {
      Object.keys(brut.details).filter(jourValide).forEach(jour => {
        const lignes = connues(brut.details[jour]).map(x => ({cle: x.cle, fait: court(x.fait), gagne: court(x.gagne)}));
        if (lignes.length) details[jour] = lignes;
      });
    }
    return {
      details,
      revoir: connues(brut.revoir).map(x => ({cle: x.cle, quoi: court(x.quoi)})).filter(x => x.quoi).slice(0, 3),
      aujourdhui: jourValide(brut.aujourdhui) ? brut.aujourdhui : "",
      jours: Array.isArray(brut.jours) ? brut.jours.filter(jourValide) : [],
      connue: brut.connue === true
    };
  }

  const JOURS_LETTRES = [["L", "lundi"], ["M", "mardi"], ["M", "mercredi"], ["J", "jeudi"], ["V", "vendredi"], ["S", "samedi"], ["D", "dimanche"]];

  // « Ma semaine » : sept cases du lundi au dimanche de la semaine EN COURS
  // (la date de l'appareil au moment du dessin : une copie de la veille se
  // redessine juste), ✓ les jours de travail, toutes applis ensemble. TOUJOURS
  // là quand un élève est affiché (24/12/2026, choix de Gwenaël) : qu'il ait
  // déjà travaillé ou non, et même avant que son travail soit lu — les jours
  // sont alors sans ✓. Tout est construit par createElement et textContent.
  // `portes` : {applis, code, billet}, pour la feuille d'un jour (23/12/2026) :
  // un jour travaillé dont la page sait dire quelque chose devient un bouton.
  function poserSemaine(espace, portes, attend) {
    feuille = espace && portes ? {espace, portes} : null;
    const carte = $("semaine");
    const cases = $("semaine-jours");
    const anciennes = cases.querySelectorAll("img");
    carte.classList.toggle("attend", Boolean(attend));
    cases.textContent = "";
    $("semaine-compte").textContent = "";
    if (!portes) { carte.hidden = true; fermerFeuille(); return; }
    const joursFaits = espace ? espace.jours : [];
    const connue = !!espace && espace.connue;
    const aujourdhui = jourDeLAppareil();
    const lundi = lundiDeJour(aujourdhui);
    let compte = 0;
    JOURS_LETTRES.forEach(([lettre, nom], i) => {
      const jour = jourDecale(lundi, i);
      const fait = jour <= aujourdhui && joursFaits.includes(jour);
      if (fait) compte += 1;
      const li = document.createElement("li");
      li.className = [fait ? "fait" : "", jour === aujourdhui ? "aujourdhui" : ""].filter(Boolean).join(" ");
      const haut = document.createElement("span");
      haut.className = "lettre";
      haut.setAttribute("aria-hidden", "true");
      haut.textContent = lettre;
      const boite = document.createElement("span");
      boite.className = "case-jour";
      boite.append(noeudImage(fait ? "jour-fait" : "jour-vide", 160, 160));
      const mots = `${nom}${jour === aujourdhui ? " (aujourd’hui)" : ""}${fait ? " : travaillé" : jour > aujourdhui ? " : à venir" : connue ? " : pas de travail" : ""}`;
      if (fait && feuille && lignesDuJour(jour).length) {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.dataset.jour = jour;
        bouton.setAttribute("aria-haspopup", "dialog");
        bouton.setAttribute("aria-label", `${mots}, voir ce que j’ai fait`);
        bouton.addEventListener("click", () => ouvrirFeuille(jour));
        bouton.append(haut, boite);
        li.append(bouton);
      } else {
        li.setAttribute("aria-label", mots);
        li.append(haut, boite);
      }
      cases.append(li);
    });
    reprendreImages(anciennes, cases);
    if (compte) {
      const nombre = document.createElement("strong");
      nombre.textContent = `${compte} jour${compte > 1 ? "s" : ""}`;
      $("semaine-compte").append(nombre, " cette semaine");
    }
    carte.hidden = false;
    // L'espace vient d'être redessiné (la réponse du serveur après la copie) :
    // la feuille ouverte suit, ou se ferme si son jour n'est plus là.
    if (jourOuvertFeuille) {
      if (feuille && jourOuvertFeuille >= lundi && lignesDuJour(jourOuvertFeuille).length) remplirFeuille(jourOuvertFeuille);
      else fermerFeuille();
    }
  }

  // ------------------------------------------- la feuille d'un jour (23/12/2026)
  //
  // Une vraie boîte de dialogue du navigateur : Échap la ferme, le reste de la
  // page est inerte, le lecteur d'écran y entre. Elle ne montre que des applis
  // ouvertes à l'élève en ce moment ; « Revoir » entre dans l'appli comme sa
  // porte (un billet frais au clic).
  let feuille = null;             // {espace, portes} du dernier dessin
  let jourOuvertFeuille = "";     // le jour montré, vide : fermée
  let empreinteFeuille = "";
  const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

  function porteOuverte(cle) {
    return feuille.portes.applis.find(appli => appli.cle === cle && !appli.ferme) || null;
  }
  function lignesDuJour(jour) {
    return (feuille.espace.details[jour] || []).filter(ligne => feuille.portes.applis.some(appli => appli.cle === ligne.cle));
  }
  function ligneFeuille(cle, titre, textes) {
    const li = document.createElement("li");
    const dessin = document.createElement("span");
    dessin.setAttribute("aria-hidden", "true");
    dessin.innerHTML = icone(cle);
    const mots = document.createElement("div");
    mots.className = "feuille-textes";
    const nom = document.createElement("strong");
    nom.textContent = titre;
    mots.append(nom);
    textes.filter(([texte]) => texte).forEach(([texte, classe]) => {
      const span = document.createElement("span");
      if (classe) span.className = classe;
      span.textContent = texte;
      mots.append(span);
    });
    li.append(dessin.firstElementChild || dessin, mots);
    return li;
  }
  function remplirFeuille(jour) {
    const {espace, portes} = feuille;
    const nomDe = cle => (portes.applis.find(appli => appli.cle === cle) || {}).nom || "";
    const lignes = lignesDuJour(jour);
    const revoir = espace.revoir.filter(x => porteOuverte(x.cle));
    // Rien n'a changé : on ne redessine pas sous le doigt de l'élève.
    const empreinte = JSON.stringify([jour, lignes, revoir, portes]);
    if (empreinte === empreinteFeuille) return;
    empreinteFeuille = empreinte;
    const d = new Date(`${jour}T12:00:00`);
    $("feuille-titre").textContent = majuscule(`${JOURS_LETTRES[(d.getDay() + 6) % 7][1]} ${d.getDate() === 1 ? "1er" : d.getDate()} ${MOIS[d.getMonth()]}`);
    $("feuille-faits").textContent = "";
    lignes.forEach(ligne => $("feuille-faits").append(ligneFeuille(ligne.cle, nomDe(ligne.cle), [[ligne.fait, ""], [ligne.gagne, "gagne"]])));
    $("feuille-revoir").textContent = "";
    $("feuille-revoir").hidden = !revoir.length;
    $("feuille-revoir-titre").hidden = !revoir.length;
    revoir.forEach(x => {
      const appli = porteOuverte(x.cle);
      const li = ligneFeuille(x.cle, majuscule(x.quoi), [[appli.nom, ""]]);
      const lien = document.createElement("a");
      lien.className = "revoir";
      lien.href = adresseAppli(appli, portes.billet);
      lien.textContent = "Revoir";
      lien.setAttribute("aria-label", `Revoir ${x.quoi} dans ${appli.nom}`);
      lien.addEventListener("click", event => ouvrirAppli(event, lien, appli, portes.code, portes.billet));
      li.append(lien);
      $("feuille-revoir").append(li);
    });
  }
  function ouvrirFeuille(jour) {
    if (verifierGarde() || !feuille || !lignesDuJour(jour).length) return;
    const boite = $("feuille-jour");
    remplirFeuille(jour);
    jourOuvertFeuille = jour;
    if (typeof boite.showModal === "function") { if (!boite.open) boite.showModal(); } else boite.setAttribute("open", "");
    boite.scrollTop = 0;
    $("feuille-titre").focus({preventScroll: true});
  }
  // Fermée par le bouton, le voile, Échap, la question « C'est toujours toi ? »
  // ou le départ de l'élève : rien de lui n'y reste.
  function fermerFeuille() {
    fermerControle();
    fermerPanne();
    if (!jourOuvertFeuille) return;
    const boite = $("feuille-jour");
    if (typeof boite.close === "function") boite.close(); else boite.removeAttribute("open");
    viderFeuille();
  }
  function viderFeuille() {
    const jour = jourOuvertFeuille;
    jourOuvertFeuille = "";
    empreinteFeuille = "";
    ["feuille-titre", "feuille-faits", "feuille-revoir"].forEach(id => { $(id).textContent = ""; });
    // Le doigt (ou le clavier) revient au jour touché, même redessiné depuis.
    if (jour && !gardeVisible) $("semaine-jours").querySelector(`[data-jour="${jour}"]`)?.focus({preventScroll: true});
  }
  $("feuille-fermer").addEventListener("click", fermerFeuille);
  $("feuille-jour").addEventListener("close", () => { if (jourOuvertFeuille && !$("feuille-jour").open) viderFeuille(); });
  ["feuille-jour", "feuille-controle"].forEach(id => $(id).addEventListener("click", event => {
    // Le voile : un clic sur la boîte elle-même, hors de son cadre.
    if (event.target !== $(id)) return;
    const cadre = $(id).getBoundingClientRect();
    if (event.clientY < cadre.top || event.clientY > cadre.bottom || event.clientX < cadre.left || event.clientX > cadre.right) fermerFeuille();
  }));

  // ------------------------------------------- « Mon prochain contrôle » (24/12/2026)
  //
  // Une date et des chapitres choisis par le professeur (api/eleve.php,
  // « controle »). L'élève voit un petit calendrier à cette date, jusqu'au
  // jour du contrôle compris ; le toucher montre les cours à revoir. Rien
  // d'autre : ni rappel, ni compte de ce qu'il n'a pas ouvert.
  let controleCourant = null;
  const MOIS_COURTS = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

  // Relu (réponse du serveur ou copie de l'onglet) : une vraie date, pas
  // passée, et des chapitres que l'élève a. null : pas de calendrier.
  function controleLu(brut, cours) {
    if (!brut || typeof brut !== "object" || !jourValide(brut.jour) || !Array.isArray(brut.chapitres)) return null;
    if (brut.jour < jourDeLAppareil()) return null;
    const chapitres = (cours || []).filter(c => brut.chapitres.includes(c.id));
    return chapitres.length ? {jour: brut.jour, chapitres} : null;
  }
  // {titre, quand} : « Contrôle mardi », « 24 novembre, dans 5 jours. ».
  function motsDuControle(jour) {
    const d = new Date(`${jour}T12:00:00`);
    const dans = Math.round((d - new Date(`${jourDeLAppareil()}T12:00:00`)) / 86400000);
    const date = `${d.getDate() === 1 ? "1er" : d.getDate()} ${MOIS[d.getMonth()]}`;
    const nom = JOURS_LETTRES[(d.getDay() + 6) % 7][1];
    if (dans === 0) return {titre: "Contrôle aujourd’hui", quand: `${majuscule(nom)} ${date}.`};
    if (dans === 1) return {titre: "Contrôle demain", quand: `${majuscule(nom)} ${date}.`};
    return {titre: `Contrôle ${nom}${dans > 6 ? ` ${date}` : ""}`, quand: `${dans > 6 ? "Dans" : `${majuscule(date)}, dans`} ${dans} jours.`};
  }
  function poserControle(brut, cours) {
    controleCourant = controleLu(brut, cours);
    const c = controleCourant;
    $("controle").hidden = !c;
    if (!c) {
      ["controle-mois", "controle-numero", "controle-suite", "controle-chapitres"].forEach(id => { $(id).textContent = ""; });
      fermerControle();
      return;
    }
    const d = new Date(`${c.jour}T12:00:00`);
    $("controle-mois").textContent = MOIS_COURTS[d.getMonth()];
    $("controle-numero").textContent = String(d.getDate());
    $("controle-suite").textContent = motsDuControle(c.jour).titre.replace(/^Contrôle/, "");
    $("controle-chapitres").textContent = c.chapitres.map(x => x.chapitre || x.titre).join(", ");
    if ($("feuille-controle").open) remplirControle();
  }
  function remplirControle() {
    const {titre, quand} = motsDuControle(controleCourant.jour);
    $("feuille-controle-titre").textContent = titre;
    $("feuille-controle-quand").textContent = `${quand} À revoir :`;
    const liste = $("feuille-controle-chapitres");
    liste.textContent = "";
    controleCourant.chapitres.forEach(chapitre => {
      const nom = chapitre.chapitre || chapitre.titre;
      const n = chapitre.fiches.length;
      const li = ligneFeuille("cours", nom, [[[n ? pluriel(n, "fiche") : "", chapitre.brevet ? nomBrevet(chapitre).toLowerCase() : ""].filter(Boolean).join(", "), ""]]);
      const lien = document.createElement("a");
      lien.className = "revoir";
      lien.href = `#cours=${chapitre.id}`;
      lien.textContent = "Ouvrir";
      lien.setAttribute("aria-label", `Ouvrir le cours : ${nom}`);
      lien.addEventListener("click", () => fermerControle());
      li.append(lien);
      liste.append(li);
    });
  }
  function fermerControle() {
    const boite = $("feuille-controle");
    if (boite.open && typeof boite.close === "function") boite.close(); else boite.removeAttribute("open");
    ["feuille-controle-titre", "feuille-controle-quand", "feuille-controle-chapitres"].forEach(id => { $(id).textContent = ""; });
  }
  $("controle").addEventListener("click", () => {
    if (verifierGarde() || !controleCourant) return;
    const boite = $("feuille-controle");
    remplirControle();
    if (typeof boite.showModal === "function") boite.showModal(); else boite.setAttribute("open", "");
    $("feuille-controle-titre").focus({preventScroll: true});
  });
  $("feuille-controle-fermer").addEventListener("click", fermerControle);

  // Correctif S3 (Codex, nº 1 et 3) : le code de l'élève dont l'écran montre
  // l'espace (vide : l'écran du code), et le jour de l'appareil à ce dessin.
  let codeAffiche = "";
  let jourAffiche = "";

  // Le jour a changé depuis le dernier dessin (page restée ouverte la nuit,
  // retour du lundi) : on rouvre l'espace comme au retour dans l'onglet — la
  // copie redessinée tout de suite pour le nouveau jour (semaine, gains),
  // puis la réponse du serveur, d'un coup.
  function revoirSiNouveauJour() {
    if (!codeAffiche || $("ecran-espace").hidden || lireCode() !== codeAffiche) return;
    if (jourDeLAppareil() === jourAffiche) return;
    ouvrir(codeAffiche, true);
  }

  // Lot 8 : dessinée d'un coup, jauges comprises. Appelée avec la copie de
  // l'onglet (au retour), puis avec la réponse du serveur : quand rien n'a
  // changé, la seconde redessine la même chose — rien ne bouge à l'écran.
  // La surveillance de la séance en direct n'est lancée qu'une fois.
  function afficherEspace(donnees, code, jauges, haut, attend) {
    const dejaSuivi = directCode === code;
    // Correctif S3 (Codex, nº 1 et 3) : à qui est l'écran, et pour quel jour.
    codeAffiche = code;
    jourAffiche = jourDeLAppareil();
    $("titre").textContent = donnees.prenom ? `Bonjour ${donnees.prenom}` : "Mon espace";
    $("classe").textContent = donnees.classe || "";
    $("classe").hidden = !donnees.classe;

    // Lot S3 : « Ma semaine », lue avec les
    // jauges (rien quand elles ne sont pas encore là).
    const espace = espaceLu(jauges);
    document.body.dataset.teinte = teinteDuJour(jourAffiche);
    poserSemaine(espace, {applis: (donnees.applis || []).filter(a => a.disponible && a.url), code, billet: donnees.billet || ""}, attend);

    const liste = $("applis");
    const anciennes = liste.querySelectorAll("img");
    liste.classList.toggle("arrive", Boolean(liste.querySelector(".attend")));
    liste.textContent = "";
    const disponibles = (donnees.applis || []).filter(a => a.disponible && a.url);
    const cours = coursLus(donnees.cours);
    coursOuverts = cours;
    const aFaire = seancesAFaire(donnees);
    poserControle(donnees.controle, cours);
    const nCours = cours ? cours.length : 0;
    const visibles = disponibles.filter(a => a.cle !== "cours" || nCours);
    // L'ordre : Mes cours, puis les activités de la classe, puis SPLAT! (porte
    // longue) — fixe, quoi que disent les jauges.
    const rang = a => (a.cle === "cours" ? 0 : a.cle === "splat" ? 2 : 1);
    const portes = visibles.map((a, i) => [a, i]).sort((x, y) => rang(x[0]) - rang(y[0]) || x[1] - y[1]).map(x => x[0]);
    // Après le dernier Anzan que l'élève voit : ses épreuves à imprimer.
    const dernierAnzan = portes.filter(a => ANZANS.includes(a.cle) && !phraseFermee(a)).pop();
    // La dernière rangée est centrée par la feuille de style, quel que soit
    // le nombre de portes.
    portes.forEach(appli => {
      const li = porteDe(appli, (jauges || {})[appli.cle] || null, donnees, code, nCours, aFaire.includes(appli.cle), attend);
      liste.append(li);
      if (appli === dernierAnzan) liste.append(porteEpreuves());
    });
    reprendreImages(anciennes, liste);
    // Grand écran : les portes toutes égales, une rangée jusqu'à cinq, trois
    // colonnes pour six (deux rangées pleines), quatre au-delà.
    const n = liste.children.length;
    liste.style.setProperty("--portes", String(n <= 5 ? Math.max(n, 1) : n === 6 ? 3 : 4));
    liste.dataset.portes = String(n);
    appliEvaluation = disponibles.find(appli => appli.cle === "defi-tables") || null;
    const tuileEvaluation = $("evaluation-lien");
    if (!dejaSuivi) tuileEvaluation.hidden = true;
    tuileEvaluation.href = appliEvaluation ? adresseAppli(appliEvaluation, donnees.billet || "") : "#";
    tuileEvaluation.onclick = appliEvaluation
      ? event => ouvrirAppli(event, tuileEvaluation, appliEvaluation, code, donnees.billet || "")
      : event => event.preventDefault();
    if (!liste.children.length) {
      const li = document.createElement("li");
      li.className = "aide";
      li.textContent = "Aucune activité n’est proposée à ta classe pour l’instant.";
      liste.appendChild(li);
    }

    // Les jauges sont posées AVANT que la grille se montre (lot 8) : un seul
    // dessin, à sa place définitive. Celles qui manquent (serveur muet,
    // moteur absent) ne manquent qu'à leur tuile.

    $("ecran-code").hidden = true;
    $("ecran-espace").hidden = false;
    document.body.classList.remove("sur-code");
    // Sur téléphone, les ronds prennent la hauteur qui reste (feuille de style,
    // --reste) : ce qu'il y a au-dessus, lu quand l'écran est montré.
    liste.style.setProperty("--dessus", `${[".entete-espace", ".bande"].reduce((h, x) => h + document.querySelector(x).offsetHeight, document.documentElement.classList.contains("par-icone-iphone") ? 20 : 0)}px`);

    if (!dejaSuivi) surveillerDirect(code);
    // Les tuiles du haut : la dernière lecture de api/direct.php si elle est
    // déjà là, sinon celles de la copie (la lecture qui suit les corrige).
    const enHaut = hautCourant || haut;
    if (enHaut) {
      $("direct-lien").hidden = !enHaut.direct;
      poserTuileEvaluation(enHaut.evaluation || null);
    }
    // L'appli Cours : l'écran que demande l'adresse (#cours=… au retour
    // d'une fiche).
    suivreAdresse();
  }

  // ------------------------------------------- l'appli Cours (lot « cours-appli », 08/11/2026)
  //
  // api/eleve.php rend `cours` : les chapitres que le professeur a ouverts à
  // la classe, dans l'ordre de la progression, avec leurs fiches ouvertes et
  // les adresses toutes faites (lib/cours.php). Depuis le lot
  // « cours-ouvertures » (10/11/2026), le serveur note le JOUR où l'élève
  // touche une fiche (noterOuverture) — rien d'autre, et rien dans le
  // téléphone.
  // L'écran suit l'adresse : #cours (la liste), #cours=3e-PYT (un chapitre) ;
  // le bouton « ◀ Mes cours » d'une fiche ramène à #cours=<son chapitre>.
  // Ce qui vient du serveur (ou de la copie de l'onglet) est relu ici : une
  // adresse qui n'est pas une fiche du dossier cours/ de mathsgo.re est
  // écartée, et tout s'écrit en textContent.
  const MOTIF_CHAPITRE = /^[0-9]e-[A-Z]{2,8}$/;
  const ADRESSE_COURS = /^https:\/\/mathsgo\.re\/cours\/[0-9]e\/[0-9]e-[A-Z]{2,8}-(?:[0-9]{2}|brevet|imprimable)\.html#ch=[0-9]e-[A-Z]{2,8}$/;
  let coursOuverts = null;   // null : la classe n'a pas l'appli Cours

  // Lot « cours-appli-2 » (13/11/2026, choix de Gwenaël) : les domaines du
  // catalogue du site (outils/index.html : mêmes couleurs), sous leurs noms
  // courts. `texte` : la couleur du nom écrit, assez foncée pour se lire
  // (l'orange du catalogue est trop clair en petit : celui des textes orange
  // de cette page). `tuile` : la couleur des dessins, quand celle du catalogue
  // est trop claire sous un dessin blanc. Le serveur ne donne que la clé (lib/cours.php).
  const DOMAINES_COURS = {
    nombres: {nom: "Nombres et calculs", couleur: "#0b67b2", texte: "#0b67b2"},
    algebre: {nom: "Algèbre", couleur: "#7b42b4", texte: "#7b42b4"},
    proportionnalite: {nom: "Proportionnalité et fonctions", couleur: "#d86b16", texte: "#a15c11", tuile: "#b8560c"},
    geometrie: {nom: "Espace et géométrie", couleur: "#087f78", texte: "#087f78"},
    donnees: {nom: "Données et probabilités", couleur: "#be3e68", texte: "#be3e68"},
    informatique: {nom: "Pensée informatique", couleur: "#4f5fb3", texte: "#4f5fb3"}
  };
  // Lot « retouches visuelles » (24/12/2026, choix de Gwenaël sur images) : un
  // dessin blanc par chapitre, sur la tuile à la couleur du domaine. Rangé,
  // comme les domaines, par le code du chapitre (« 3e-PYT » → « PYT ») ; un
  // chapitre sans dessin garde un livre ouvert.
  const TRAIT_COURS = 'fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  const traitCours = d => `<path ${TRAIT_COURS} d="${d}"/>`;
  const texteCours = (texte, taille, x = 24, y = 24 + taille * .35) =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-weight="900" font-size="${taille}" fill="#fff">${texte}</text>`;
  const DESSINS_COURS = {
    PYT: traitCours("M11 37V11L38 37ZM11 30h7v7"),
    TRI: traitCours("M11 37V11L38 37ZM11 30h7v7"),
    INE: traitCours("M8 37H40L27 16ZM19 12a20 20 0 0 1 14 9M34 10a22 22 0 0 0-12 12"),
    THA: traitCours("M24 8L8 40H40ZM16 24H32"),
    TRG: traitCours("M39 11L9 37H39M20 37a11 11 0 0 0-3-8"),
    COS: texteCours("cos", 21),
    ANG: traitCours("M35 10L9 36H41M24 36a15 15 0 0 0-5-10"),
    REP: traitCours("M12 7V40M8 36H41") + '<circle cx="28" cy="19" r="4" fill="#fff"/>'
      + `<path ${TRAIT_COURS} stroke-dasharray="1 5" d="M28 25V34M22 19H14"/>`,
    FON: traitCours("M10 8V38H41M14 32C20 32 21 14 27 14S33 24 39 12"),
    PCT: texteCours("%", 30),
    PRP: traitCours("M10 12H38V36H10ZM10 24H38M24 12V36"),
    RAC: traitCours("M9 26l5-3 6 14 7-25H40"),
    FRA: traitCours("M13 24H35") + texteCours("3", 17, 24, 19) + texteCours("4", 17, 24, 41),
    REL: traitCours("M8 24H20M28 24H40M34 18V30"),
    PUI: texteCours("10", 22, 21, 33) + texteCours("3", 14, 38, 21),
    ARI: texteCours("2×3", 18),
    CAL: traitCours("M9 16H21M15 10V22M29 16H40M11 30l8 8M19 30l-8 8M29 34H40M34.500 28.500v.1M34.500 39.500v.1"),
    // Le 𝑥 rond et le 2 des fiches (KaTeX), en tracés : la page n'a pas leur police.
    LIT: '<path fill="#fff" d="M7.2 23.4Q7 23.2 7 23Q7.1 22 8.2 20.4Q9.9 17.7 12.6 17.3Q13.2 17.2 13.4 17.2Q14.8 17.2 15.9 17.9Q17 18.6 17.5 19.6Q18 19 18.1 18.8Q19.5 17.2 21.3 17.2Q22.9 17.2 23.9 18.1Q24.8 19 24.8 20.3Q24.8 21.5 24.2 22.3Q23.5 23.1 22.4 23.1Q21.7 23.1 21.2 22.6Q20.8 22.2 20.8 21.5Q20.8 19.8 22.7 19.1Q22.7 19.1 22.3 18.9Q21.9 18.6 21.1 18.6Q20.7 18.6 20.4 18.7Q19 19.3 18.3 21.2Q18.2 21.5 17.2 25.5Q16.2 29.4 16.1 29.9Q16 30.5 16 31Q16 31.9 16.6 32.5Q17.1 33 18 33Q19.6 33 20.8 31.7Q22.1 30.3 22.6 28.7Q22.7 28.3 22.8 28.2Q22.9 28.2 23.4 28.2Q24.2 28.2 24.2 28.5Q24.2 28.5 24.1 28.9Q23.4 31.3 21.4 33Q19.6 34.4 17.7 34.4Q15 34.4 13.6 32Q12.5 33.7 10.8 34.3Q10.5 34.4 9.8 34.4Q7.6 34.4 6.7 32.8Q6.3 32.2 6.3 31.3Q6.3 30.2 7 29.4Q7.7 28.6 8.8 28.6Q10.4 28.6 10.4 30.2Q10.4 31.6 9.1 32.2Q9 32.3 8.9 32.3Q8.8 32.4 8.7 32.4Q8.6 32.4 8.6 32.4L8.5 32.5Q8.5 32.6 9 32.8Q9.5 33 10 33Q11.4 33 12.4 31.3Q12.8 30.6 13.9 26.4Q14.1 25.5 14.3 24.4Q14.6 23.4 14.7 22.8Q14.9 22.2 14.9 22.1Q15.1 21.1 15.1 20.6Q15.1 19.7 14.6 19.2Q14.1 18.6 13.2 18.6Q11.5 18.6 10.3 20Q9 21.3 8.5 23Q8.5 23.3 8.4 23.4Q8.3 23.4 7.7 23.4ZM33.1 11.3Q33.1 12 32.7 12.4Q32.3 12.8 31.6 12.8Q30.7 12.8 30.3 12.1Q30.1 11.8 30.1 11.3Q30.1 10.6 30.4 10.2Q30.8 9.5 31.8 9Q32.7 8.6 33.9 8.6Q35.3 8.6 36.3 8.9Q37.4 9.4 38 10.1Q38.8 11 38.8 12.3Q38.8 13.6 37.7 14.6Q37.2 15.1 36 16Q35.5 16.4 34 17.5L33 18.3H34.2Q36.9 18.3 37.2 18.2Q37.3 18.2 37.5 17.4L37.6 16.5H38.8L38.2 21H30.1V20.5Q30.1 19.9 31.1 19Q32 18 33.1 16.9Q34.2 15.8 34.5 15.5Q35.4 14.4 35.7 13.4Q35.9 12.9 35.9 12.3Q35.9 11.2 35.2 10.5Q34.5 9.8 33.4 9.8Q32.3 9.9 32.3 10Q32.4 10 32.5 10.1Q33.1 10.5 33.1 11.3Z"/>',
    EQU: traitCours("M24 9V38M15 39H33M9 15H39M9 15L5 26H13ZM39 15L35 26H43Z"),
    SEC: texteCours("2de", 18)
  };
  const LIVRE_COURS = traitCours("M24 14C19 10 13 10 8 11V36C13 35 19 35 24 39C29 35 35 35 40 36V11C35 10 29 10 24 14ZM24 14V38");
  function dessinCours(chapitre) {
    const code = chapitre.id.slice(3);
    const dessin = document.createElement("span");
    dessin.className = "cours-dessin";
    dessin.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">'
      + (Object.prototype.hasOwnProperty.call(DESSINS_COURS, code) ? DESSINS_COURS[code] : LIVRE_COURS) + "</svg>";
    return dessin;
  }
  // L'ordre des niveaux sous lesquels la liste se range (« 4e » puis « 3e »).
  const ORDRE_NIVEAUX = ["CM2", "6e", "5e", "4e", "3e", "2de"];
  function chapitresParNiveau(chapitres) {
    const niveaux = [];
    chapitres.forEach(c => { if (!niveaux.includes(c.niveau)) niveaux.push(c.niveau); });
    const rang = n => (ORDRE_NIVEAUX.includes(n) ? ORDRE_NIVEAUX.indexOf(n) : ORDRE_NIVEAUX.length);
    // Tri stable : un niveau inconnu garde sa place d'arrivée, après les connus.
    return niveaux.map((n, i) => [n, i]).sort((a, b) => rang(a[0]) - rang(b[0]) || a[1] - b[1])
      .map(([n]) => ({niveau: n, chapitres: chapitres.filter(c => c.niveau === n)}));
  }


  function texteDe(valeur) {
    return typeof valeur === "string" ? valeur : "";
  }
  function adresseCours(valeur) {
    return typeof valeur === "string" && ADRESSE_COURS.test(valeur) ? valeur : null;
  }
  function coursLus(brut) {
    if (!Array.isArray(brut)) return null;
    return brut.filter(c => c && typeof c === "object" && typeof c.id === "string" && MOTIF_CHAPITRE.test(c.id))
      .map(c => ({
        id: c.id, niveau: texteDe(c.niveau), chapitre: texteDe(c.chapitre), titre: texteDe(c.titre),
        // Lot « cours-appli-2 » : une clé connue de la page, sinon rien.
        domaine: Object.prototype.hasOwnProperty.call(DOMAINES_COURS, c.domaine) ? c.domaine : "",
        fiches: (Array.isArray(c.fiches) ? c.fiches : [])
          .filter(f => f && typeof f === "object" && adresseCours(f.url))
          .map(f => ({n: Number.isInteger(f.n) && f.n > 0 ? f.n : 0, h1: texteDe(f.h1), type: texteDe(f.type), url: f.url})),
        brevet: adresseCours(c.brevet),
        imprimable: adresseCours(c.imprimable)
      }))
      .filter(c => c.fiches.length || c.brevet);
  }

  // En haut d'un chapitre : le bandeau à la couleur du domaine, le dessin, le
  // nom court, et dessous le titre long (24/12/2026). Pas d'étiquette
  // « 3e / 4e » (choix de Gwenaël, 09/11/2026 : l'élève est dans SON chapitre).
  function bandeauCours(chapitre) {
    const bandeau = document.createElement("div");
    bandeau.className = "cours-bandeau";
    const texte = document.createElement("div");
    const nom = document.createElement("h2");
    nom.textContent = chapitre.chapitre || chapitre.titre;
    texte.append(nom);
    if (chapitre.titre && chapitre.titre !== nom.textContent) {
      const titre = document.createElement("p");
      titre.textContent = chapitre.titre;
      texte.append(titre);
    }
    bandeau.append(dessinCours(chapitre), texte);
    return bandeau;
  }
  // En 4e, pas de brevet : la page des sujets s'appelle « Exercices type » (09/11/2026).
  function nomBrevet(chapitre) {
    return chapitre.niveau === "4e" ? "Exercices type" : "Entraînement brevet";
  }
  function lienAutre(href, titre, precision) {
    const lien = document.createElement("a");
    lien.className = "som-autre";
    lien.href = href;
    const petit = document.createElement("small");
    petit.textContent = precision;
    lien.append(titre, petit);
    return lien;
  }

  // Lot « cours-ouvertures » (10/11/2026, décidé par Gwenaël) : toucher une
  // fiche (ou l'Entraînement brevet) dans « Mes cours » note le JOUR de cette
  // ouverture pour le professeur — « ouverte le … », ni nombre de fois, ni
  // durée. La page part tout de suite vers la fiche : l'envoi est un
  // sendBeacon (il survit au départ de la page), sinon un fetch « keepalive »,
  // et personne n'attend sa réponse — un échec ne retient jamais l'élève. On
  // n'envoie que le chemin de la fiche : le serveur la retrouve parmi celles
  // que CET élève voit, et prend son propre jour. La version imprimable n'est
  // pas une fiche : rien n'est noté.
  function noterOuverture(url) {
    if (gardeVisible || absenceTropLongue()) return;
    const code = lireCode();
    if (!code || code !== codeAffiche) return;
    let page = "";
    try { page = new URL(url).pathname; } catch (_) { return; }
    const corps = JSON.stringify({code, page});
    try {
      if (navigator.sendBeacon && navigator.sendBeacon("api/cours.php", corps)) return;
    } catch (_) {}
    try {
      fetch("api/cours.php", {method: "POST", headers: {"Content-Type": "text/plain;charset=UTF-8"},
        body: corps, keepalive: true, cache: "no-store"}).catch(() => {});
    } catch (_) {}
  }
  // Le clic ordinaire, le clic du milieu (nouvel onglet) et la touche
  // Entrée (un clic pour le navigateur) ; pas le clic droit.
  function suivreOuverture(lien) {
    lien.addEventListener("click", () => noterOuverture(lien.href));
    lien.addEventListener("auxclick", event => { if (event.button === 1) noterOuverture(lien.href); });
    return lien;
  }

  // La liste des chapitres (#cours) : le retour mène à Mon espace.
  // Lot « cours-appli-2 » : une classe qui a des chapitres de plusieurs
  // niveaux voit sa liste rangée sous « 4e » puis « 3e » (une classe à un
  // seul niveau n'a pas de titre) ; chaque chapitre : le domaine écrit en
  // petit, le nom court du chapitre en gros, le nombre de fiches dessous.
  function dessinerListeCours() {
    $("cours-retour").href = "#";
    $("cours-retour").setAttribute("aria-label", "Mon espace");
    const corps = $("cours-corps");
    corps.textContent = "";
    corps.style.removeProperty("--domaine");
    const groupes = chapitresParNiveau(coursOuverts);
    groupes.forEach(groupe => {
      if (groupes.length > 1) {
        const titre = document.createElement("h2");
        titre.className = "cours-niveau";
        titre.textContent = groupe.niveau;
        corps.append(titre);
      }
      const liste = document.createElement("ul");
      groupe.chapitres.forEach(chapitre => {
        const li = document.createElement("li");
        const lien = document.createElement("a");
        lien.className = "appli cours-chap";
        lien.href = `#cours=${chapitre.id}`;
        lien.innerHTML = `<div class="texte"><small class="cours-domaine"></small><strong></strong><span></span></div>${FLECHE}`;
        const domaine = DOMAINES_COURS[chapitre.domaine];
        if (domaine) {
          lien.style.setProperty("--domaine", domaine.tuile || domaine.couleur);
          lien.style.setProperty("--domaine-texte", domaine.texte);
          lien.querySelector(".cours-domaine").textContent = domaine.nom;
        }
        lien.prepend(dessinCours(chapitre));
        lien.querySelector("strong").textContent = chapitre.chapitre || chapitre.titre;
        const n = chapitre.fiches.length;
        lien.querySelector(".texte span").textContent =
          [n ? `${n} fiche${n > 1 ? "s" : ""}` : "", chapitre.brevet ? nomBrevet(chapitre) : ""].filter(Boolean).join(" · ");
        li.append(lien);
        liste.append(li);
      });
      corps.append(liste);
    });
  }

  // Le sommaire d'un chapitre (#cours=3e-PYT) : le retour mène à la liste.
  // Les numéros sont ceux du chapitre, même si le professeur a fermé une
  // fiche : « ouvrez la fiche 4 » veut dire la même chose pour toute la classe.
  function dessinerChapitre(chapitre) {
    $("cours-retour").href = "#cours";
    $("cours-retour").setAttribute("aria-label", "Mes cours");
    const corps = $("cours-corps");
    corps.textContent = "";
    const domaine = DOMAINES_COURS[chapitre.domaine];
    if (domaine) corps.style.setProperty("--domaine", domaine.tuile || domaine.couleur);
    else corps.style.removeProperty("--domaine");
    const liste = document.createElement("div");
    liste.className = "som-liste";
    chapitre.fiches.forEach(fiche => {
      const lien = document.createElement("a");
      lien.className = "som-carte";
      lien.href = fiche.url;
      lien.innerHTML = `<span class="n"></span><span class="t"><b></b><small></small></span>${FLECHE}`;
      lien.querySelector(".n").textContent = fiche.n ? String(fiche.n) : "•";
      lien.querySelector("b").textContent = fiche.h1;
      const petit = lien.querySelector("small");
      if (fiche.type) petit.append(fiche.type);
      liste.append(suivreOuverture(lien));
    });
    corps.append(bandeauCours(chapitre), liste);
    if (chapitre.brevet) corps.append(suivreOuverture(chapitre.niveau === "4e"
      ? lienAutre(chapitre.brevet, "🎯 Exercices type", "De vrais problèmes, corrigés pas à pas.")
      : lienAutre(chapitre.brevet, "🎯 Entraînement brevet", "De vrais sujets du brevet, corrigés pas à pas.")));
    if (chapitre.imprimable) corps.append(lienAutre(chapitre.imprimable, "🖨 Tout le chapitre à imprimer", "Toutes les fiches, avec les exemples rédigés et les réponses."));
  }

  // L'écran que demande l'adresse : Mon espace, la liste ou un chapitre. Un
  // chapitre qui n'est plus ouvert (le professeur l'a fermé) : la liste.
  function suivreAdresse() {
    if (!codeAffiche) return;
    const adresse = window.location.hash;
    const demande = /^#cours(?:=([0-9]e-[A-Z]{2,8}))?$/.exec(adresse);
    const montrer = Boolean(demande) && Boolean(coursOuverts && coursOuverts.length);
    $("ecran-espace").hidden = montrer;
    $("ecran-cours").hidden = !montrer;
    if (!montrer) { $("cours-corps").textContent = ""; return; }
    const chapitre = demande[1] ? coursOuverts.find(c => c.id === demande[1]) : null;
    if (chapitre) dessinerChapitre(chapitre); else dessinerListeCours();
  }
  window.addEventListener("hashchange", () => {
    // On change d'écran : une porte encore en route ne s'ouvre plus, et rien
    // ne reste ouvert dans l'écran caché (invisible, il bloquerait tout).
    derniereDemande = null;
    fermerFeuille();
    suivreAdresse();
    window.scrollTo(0, 0);
  });

  // Lot 8 : à la première entrée (code tapé), la grille attend ses jauges
  // au plus ce temps ; au-delà, elle se montre sans elles et se redessine
  // d'un coup quand elles arrivent. L'élève peut toujours ouvrir son
  // activité, même quand une jauge échoue.
  const ATTENTE_JAUGES = 1000;
  // Une seule ouverture compte : la dernière (deux « Entrer » de suite).
  let ouverture = 0;

  function attendre(ms) {
    return new Promise(resolve => window.setTimeout(() => resolve(null), ms));
  }

  async function ouvrir(code, silencieux) {
    // Une réouverture (retour dans l'onglet, précédent, fin de la question)
    // ne demande rien au serveur si l'absence a duré : la question d'abord.
    if (silencieux && verifierGarde()) return;
    // Les portes fermées d'une liste de tuiles, en un texte comparable (la
    // copie et la réponse du serveur disent-elles la même chose ? B1).
    const fermes = applis => JSON.stringify((Array.isArray(applis) ? applis : [])
      .filter(appli => appli && typeof appli.ferme === "string" && appli.ferme.trim())
      .map(appli => [appli.cle, appli.ferme.trim().slice(0, 120)]));
    const moi = ++ouverture;
    afficherErreur("");
    // Lot 8 : au retour dans l'onglet, la dernière copie de l'espace est
    // dessinée tout de suite ; la réponse du serveur la remplace ensuite.
    let copie = silencieux ? lireCopie(code) : null;
    // Une copie illisible (ancien format, trafiquée) ne bloque rien : elle est
    // oubliée, et la page attend le serveur comme s'il n'y en avait pas.
    if (copie) {
      try { afficherEspace(copie, code, copie.jauges, copie.haut); }
      catch (_) { copie = null; oublierCopie(); }
    }
    try {
      // Le code part dans le CORPS de la requête, jamais dans l'adresse : une
      // adresse s'inscrit en clair dans les journaux de l'hébergeur.
      // « billet: true » : le serveur joint un billet d'entrée, pour les liens.
      const reponse = await fetch("api/eleve.php", {
        method: "POST",
        headers: {"Content-Type": "text/plain;charset=UTF-8"},
        body: JSON.stringify({code, billet: true}),
        cache: "no-store"
      });
      const donnees = await reponse.json().catch(() => null);
      if (moi !== ouverture) return;
      if (!reponse.ok || !donnees || !donnees.ok) {
        // Seul un 404 prouve que le code ne vaut plus rien. Un serveur en
        // panne ou trop sollicité ne doit pas faire oublier un bon code.
        if (reponse.status === 404) ecrireCode("");
        // Le code ne vaut plus rien (supprimé par le professeur) : retour à
        // l'écran du code, vide, comme avant le lot 8 — l'espace dessiné
        // depuis la copie part avec le ménage.
        if (silencieux && reponse.status === 404) { revenirAuCode(); return; }
        // Le serveur ne répond pas, mais l'espace est déjà là (la copie) :
        // il reste, les tuiles s'ouvrent quand même.
        if (copie) return;
        document.documentElement.classList.remove("retour");
        if (silencieux) { $("code").value = code; dessinerCases(); }
        afficherErreur(reponse.status === 404
          ? "Ce code n’existe pas. Vérifie-le, ou demande à ton professeur."
          : (donnees && donnees.erreur) || "Le serveur ne répond pas. Réessaie dans un instant.");
        return;
      }
      ecrireCode(code);
      // Le code vient d'être tapé (ou l'élève vient de répondre « C'est
      // moi ») : l'activité part de maintenant. Une réouverture silencieuse
      // garde l'instant de l'onglet.
      if (!silencieux) noterGeste(Date.now());
      // (Retouches du 08/12/2026 : la jauge d'un élève neuf arrive à part ;
      // elle complète le dernier dessin, ou attend le premier.)
      const neuves = {};
      let dessinees = null;
      const avecNeuves = j => Object.assign({}, j || {}, neuves);
      const auNeuf = (cle, jauge) => {
        if (moi !== ouverture || lireCode() !== code) return;
        neuves[cle] = jauge;
        if (!dessinees) return;
        dessinees = avecNeuves(dessinees);
        afficherEspace(donnees, code, dessinees);
        garderCopie(code, donnees, dessinees);
      };
      const lecture = lireJauges(donnees, code, auNeuf).catch(() => ({}));
      // Au retour dans l'onglet, une réponse qui CHANGE ce que la copie vient de
      // dessiner — une séance finie (cochée dans « À faire »), une porte qui
      // s'ouvre ou se ferme (Solèy) — s'applique et se garde tout de suite,
      // avec les jauges de la copie, sans attendre une jauge lente. Sinon : un
      // seul redessin.
      if (copie && (seancesAFaire(donnees).join() !== seancesAFaire(copie).join() || fermes(donnees.applis) !== fermes(copie.applis))) {
        afficherEspace(donnees, code, copie.jauges);
        garderCopie(code, donnees, copie.jauges);
      }
      // Première entrée : les tuiles du haut (séance en direct, évaluation)
      // sont lues en même temps, pour arriver dans le même dessin.
      const pret = copie ? lecture
        : Promise.all([lecture, surveillerDirect(code)]).then(([lues]) => lues);
      const jauges = copie ? await lecture : await Promise.race([pret, attendre(ATTENTE_JAUGES)]);
      if (moi !== ouverture || lireCode() !== code) return;
      afficherEspace(donnees, code, jauges ? avecNeuves(jauges) : {}, undefined, !jauges);
      if (jauges) { dessinees = avecNeuves(jauges); garderCopie(code, donnees, dessinees); if (!silencieux) proposerInstaller(code, jauges); if (!silencieux) preparerAppli(donnees); return; }
      const tardives = await lecture;
      if (moi !== ouverture || lireCode() !== code) return;
      dessinees = avecNeuves(tardives);
      afficherEspace(donnees, code, dessinees);
      garderCopie(code, donnees, dessinees);
      if (!silencieux) proposerInstaller(code, tardives);
      if (!silencieux) preparerAppli(donnees);
    } catch (_) {
      if (moi !== ouverture || copie) return;
      document.documentElement.classList.remove("retour");
      if (silencieux) { $("code").value = code; dessinerCases(); }
      afficherErreur("Pas de connexion. Réessaie dans un instant.");
    }
  }

  // ------------------------------------------- l'icône sur l'écran d'accueil (24/12/2026)
  //
  // Choix de Gwenaël : pas de bouton qui reste (« c'est moche »). La question
  // est posée une fois, sur téléphone et tablette, quand l'élève tape son code
  // et qu'il a déjà travaillé un AUTRE jour. « Plus tard » : elle revient une
  // semaine après, et là c'est Oui ou Non ; « Non » est définitif. Celui qui
  // change d'avis la trouve en haut de la page Infos (./#installer).
  // La réponse est gardée PAR APPAREIL (l'icône y est aussi), sans cookie : le
  // seul rangement durable de cette page, un mot et un jour, rien de l'élève.
  // Un iPhone peut l'oublier après une semaine sans visite : la question
  // revient alors (dit à Gwenaël, qui garde « aucun cookie »).
  // « Oui » : sur Android, le téléphone demande lui-même « Installer ? »
  // (beforeinstallprompt, gardé ici : sans cela Chrome montrerait sa propre
  // barre). Sur iPhone, Apple ne le permet pas : on montre les boutons à
  // toucher, numérotés, sans « si » (Gwenaël : « j'ai rien compris »), et
  // seulement ceux de CET appareil. De même si le navigateur ne propose rien.
  let inviteInstaller = null;
  window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); inviteInstaller = event; });
  window.addEventListener("appinstalled", () => { inviteInstaller = null; noterInstaller("oui"); fermerInstaller(); });
  const CLE_INSTALLER = "mathsgo-suivi-installer";
  // La question toute seule, à l'entrée du code : allumée après l'essai de
  // Gwenaël sur son iPhone (24/12/2026). false l'éteint ; « Installer l'appli »,
  // dans la page Infos, marche toujours.
  const INSTALLER_AUTO = true;
  const INSTALLER_JOURS = 7;
  function lireInstaller() {
    try {
      const lu = JSON.parse(window.localStorage.getItem(CLE_INSTALLER) || "null");
      return lu && typeof lu === "object" && ["oui", "non", "plus-tard", "gestes"].includes(lu.reponse) && jourValide(lu.jour) ? lu : null;
    } catch (_) { return null; }
  }
  // Vrai si la réponse est bien gardée (navigation privée, mémoire pleine : non).
  function noterInstaller(reponse) {
    try { window.localStorage.setItem(CLE_INSTALLER, JSON.stringify({reponse, jour: jourDeLAppareil()})); } catch (_) { return false; }
    const lu = lireInstaller();
    return Boolean(lu) && lu.reponse === reponse;
  }
  // Les gestes à montrer, ou rien (ordinateur, ou déjà ouverte par l'icône).
  // iPhone : Safari a rangé Partager sous « ··· » avec iOS 26, puis sous les trois
  // lignes à gauche de l'adresse avec iOS 27 (vu sur l'iPhone de Gwenaël) ; sur
  // iPad et dans Chrome, Partager est en haut. L'iPad se dit Mac : ses doigts le trahissent.
  function appareilInstaller(nav, enAppli) {
    const ua = String(nav.userAgent || "");
    if (enAppli || nav.standalone === true) return "";
    if (/iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1)) {
      const version = /(?:Version\/| OS )(\d+)/g;
      let v = 0;
      for (let m = version.exec(ua); m; m = version.exec(ua)) v = Math.max(v, /Version/.test(m[0]) || /iPhone|iPod|iPad/.test(ua) ? Number(m[1]) : 0);
      const enHaut = !/iPhone|iPod/.test(ua) || /CriOS|FxiOS|EdgiOS/.test(ua);
      if (enHaut) return v >= 26 ? "haut-26" : "haut";
      return v >= 27 ? "iphone-27" : v >= 26 ? "iphone-26" : "iphone";
    }
    if (/Android/.test(ua)) return /SamsungBrowser/.test(ua) ? "samsung" : "android";
    return "";
  }
  function cetAppareil() {
    let enAppli = false;
    try { enAppli = window.matchMedia("(display-mode: standalone)").matches; } catch (_) {}
    return appareilInstaller(window.navigator, enAppli);
  }
  // La question se pose-t-elle ? Rien de répondu, « plus tard » il y a une
  // semaine, ou les gestes montrés un autre jour sans « C'est fait » (25/12/2026).
  function installerADemander(lu, aujourdhui) {
    return !lu || (lu.reponse === "plus-tard" && jourDecale(lu.jour, INSTALLER_JOURS) <= aujourdhui)
      || (lu.reponse === "gestes" && lu.jour < aujourdhui);
  }
  function ouvrirInstaller(gestes) {
    const boite = $("feuille-installer");
    delete boite.dataset.seule; // ouverte sans que l'élève l'ait demandé : voir proposerInstaller
    $("installer-titre").textContent = gestes ? "Touche ces boutons dans l’ordre" : "Mettre maths&go sur ton écran d’accueil\u00a0?";
    $("installer-question").hidden = gestes;
    $("installer-gestes").hidden = !gestes;
    const appareil = cetAppareil();
    document.querySelectorAll("#installer-gestes ol").forEach(ol => { ol.hidden = ol.dataset.appareil !== appareil; });
    if (!boite.open) boite.showModal();
    boite.scrollTop = 0;
    $("installer-titre").focus({preventScroll: true});
  }
  function fermerInstaller() {
    if ($("feuille-installer").open) $("feuille-installer").close();
  }
  // Après l'entrée du code, l'espace une fois dessiné. Rien pendant une séance
  // en direct ou une évaluation, ni par-dessus autre chose ; et rien si
  // l'appareil ne peut pas retenir la réponse (la question reviendrait à
  // chaque fois). « Plus tard » est noté dès que la question se montre : la
  // fermer autrement (le voile, Échap, la page quittée) veut dire la même chose.
  function proposerInstaller(code, jauges) {
    if (!INSTALLER_AUTO || sousUneAppli()) return;
    const espace = jauges && jauges[CLE_ESPACE];
    if (!espace || espace.avant !== true || !cetAppareil()) return;
    if (typeof $("feuille-installer").showModal !== "function") return;
    if (codeAffiche !== code || gardeVisible || $("ecran-espace").hidden || document.visibilityState === "hidden") return;
    if (!hautCourant || !$("direct-lien").hidden || !$("evaluation-lien").hidden || document.querySelector("dialog[open]")) return;
    const lu = lireInstaller();
    if (!installerADemander(lu, jourDeLAppareil())) return;
    // Il a déjà dit « Oui » sans toucher « C'est fait » : les gestes reviennent
    // tout de suite, une fois par jour au plus. Android, quand le téléphone peut
    // demander lui-même « Installer ? » : la question, car il lui faut une touche.
    const enCours = Boolean(lu) && lu.reponse === "gestes";
    if (!noterInstaller(enCours ? "gestes" : "plus-tard")) return;
    if (enCours) {
      $("installer-non").textContent = "Plus tard";
      $("installer-non").dataset.reponse = "gestes";
      ouvrirInstaller(!inviteInstaller);
      $("feuille-installer").dataset.seule = "oui";
      return;
    }
    const deuxieme = Boolean(lu);
    $("installer-non").textContent = deuxieme ? "Non" : "Plus tard";
    $("installer-non").dataset.reponse = deuxieme ? "non" : "plus-tard";
    ouvrirInstaller(false);
    $("feuille-installer").dataset.seule = "oui";
  }
  // (« Annuler », venu de la page Infos : la réponse d'avant ne change pas.)
  $("installer-non").addEventListener("click", () => {
    if ($("installer-non").dataset.reponse) noterInstaller($("installer-non").dataset.reponse);
    fermerInstaller();
  });
  $("installer-oui").addEventListener("click", async () => {
    const invite = inviteInstaller;
    if (!invite) { noterInstaller("gestes"); ouvrirInstaller(true); return; }
    // Elle ne sert qu'une fois ; refusée au dernier moment : « plus tard ».
    inviteInstaller = null;
    fermerInstaller();
    try {
      await invite.prompt();
      const choix = await invite.userChoice;
      noterInstaller(choix && choix.outcome === "accepted" ? "oui" : "plus-tard");
    } catch (_) { noterInstaller("gestes"); ouvrirInstaller(true); }
  });
  // Seul « C'est fait » arrête la question ; fermer les gestes autrement la
  // laisse revenir un autre jour.
  $("installer-fait").addEventListener("click", () => { noterInstaller("oui"); fermerInstaller(); });
  $("installer-apres").addEventListener("click", () => { noterInstaller("gestes"); fermerInstaller(); });
  $("feuille-installer").addEventListener("click", event => {
    // Le voile : un clic hors du cadre (un clic au clavier n'a pas de place).
    if (event.target !== $("feuille-installer")) return;
    const cadre = $("feuille-installer").getBoundingClientRect();
    if (event.clientY < cadre.top || event.clientY > cadre.bottom || event.clientX < cadre.left || event.clientX > cadre.right) fermerInstaller();
  });
  // Depuis la page Infos : tout de suite. L'adresse est nettoyée d'abord :
  // c'est elle que l'iPhone garde dans l'icône. Sur Android, le téléphone ne
  // demande « Installer ? » qu'après une touche SUR CETTE PAGE : la question.
  function installerDemande() {
    if (window.location.hash !== "#installer") return;
    try { window.history.replaceState(null, "", window.location.pathname); } catch (_) {}
    const appareil = cetAppareil();
    if (gardeVisible || !appareil || typeof $("feuille-installer").showModal !== "function") return;
    $("installer-non").textContent = "Annuler";
    $("installer-non").dataset.reponse = "";
    ouvrirInstaller(!/^(?:android|samsung)$/.test(appareil));
  }

  // La saisie elle-même (lettres, ⌫, collage, flèches, curseur de l'iPhone)
  // est tenue par le module : voir code-en-cases.js.

  $("form-code").addEventListener("submit", event => {
    event.preventDefault();
    const code = nettoyer($("code").value);
    if (code.length !== 6) { afficherErreur("Le code compte exactement 6 caractères."); return; }
    const bouton = $("valider");
    bouton.classList.add("en-cours");
    ouvrir(code, false).finally(() => bouton.classList.remove("en-cours"));
  });

  // Le retour à l'écran du code. Le code est oublié, et RIEN du précédent
  // élève ne reste dans la page : ni son prénom, ni sa classe, ni ses
  // activités. Une seule fonction, appelée par deux chemins (le bouton, et le
  // retour d'un cache ci-dessous) : deux ménages écrits séparément, c'est un
  // jour où l'un des deux oublie une ligne.
  //
  // Correctif S3 (Codex, nº 1) : « garderCode » — le même ménage SANS toucher
  // au code de l'onglet, pour un écran restauré qui n'est pas celui de
  // l'élève dont l'onglet garde le code (son code, à lui, doit rester).
  function revenirAuCode(garderCode) {
    // Lot 8 : la copie montre « Se déconnecter » avant la réponse du serveur.
    // Une ouverture encore en route ne compte plus : elle remettrait le code.
    ouverture += 1;
    if (garderCode !== true) ecrireCode("");
    // Le chapitre de cours resté dans l'adresse est celui de l'élève d'avant.
    try { if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname); } catch (_) {}
    codeAffiche = "";
    jourAffiche = "";
    arreterDirect();
    document.documentElement.classList.remove("retour");
    $("code").value = "";
    $("titre").textContent = "Mon espace";
    $("classe").textContent = "";
    $("classe").hidden = true;
    $("applis").textContent = "";
    // Correctif S3 (Codex, nº 1) : la tuile de l'évaluation ne garde pas le
    // code du précédent élève dans son clic.
    $("evaluation-lien").href = "#";
    $("evaluation-lien").onclick = event => event.preventDefault();
    appliEvaluation = null;
    // Lot S3 : la semaine du précédent élève part aussi.
    poserSemaine(null);
    poserControle(null, null);
    // L'appli Cours : son écran part aussi (sa tuile est partie avec la liste).
    $("cours-corps").textContent = "";
    $("ecran-cours").hidden = true;
    afficherErreur("");
    $("ecran-espace").hidden = true;
    $("ecran-code").hidden = false;
    document.body.classList.add("sur-code");
    dessinerCases();
  }

  // « Se déconnecter » (lot 7 : le même mot que dans l'appli, un seul geste à
  // apprendre).
  //
  // 08/11/2026 (défaut confirmé par une relecture indépendante) : vider CETTE
  // page ne suffit pas. Les applis gardent le code dans la mémoire de l'onglet
  // côté mathsgo.re, que cette page ne peut pas toucher : après « Se
  // déconnecter », un Retour rouvrait l'appli au nom de l'élève précédent, et
  // l'élève suivant — même après avoir tapé SON code — pouvait travailler dans
  // le parcours de l'autre. Le ménage d'ici reste fait tout de suite (rien du
  // précédent élève à l'écran, même si le site ne répond pas), puis l'onglet
  // passe par l'accueil du site (?sortie=1), qui vide sa mémoire et revient
  // aussitôt sur l'écran du code (?oublier=1) — voir assets/js/eleve-retour-espace.js.
  // replace : ni l'espace refermé ni le passage par le site ne restent dans
  // l'historique.
  function seDeconnecter() {
    if (gardeVisible) cacherGarde();
    revenirAuCode();
    $("code").focus();
    try { (window.MATHSGO_FENETRE || window.location).replace(SORTIE_PAR_LE_SITE); } catch (_) {}
  }
  $("changer").addEventListener("click", seDeconnecter);

  // Le bouton « précédent » après une déconnexion (08/09/2026). Chrome garde
  // une page entière dans un cache arrière/avant et la RESSORT telle quelle,
  // sans réexécuter le script — y compris quand la réponse dit « no-store »,
  // tant qu'aucun cookie n'entre en jeu, et l'espace n'en pose aucun. L'écran
  // du précédent élève, prénom et activités compris, pouvait donc revenir sans
  // qu'un code ait été retapé. « persisted » ne vaut vrai QUE dans ce cas ; le
  // sessionStorage, lui, dit la vérité de l'onglet, et « Se déconnecter » l'a
  // vidé. Pas de code : on refait le ménage.
  //
  // Correctif S3 (Codex, nº 1 et 3) : un code ne suffit pas, il faut que ce
  // soit CELUI de l'écran restauré. Un autre élève : l'écran de l'ancien
  // part (données, liens, surveillance) sans effacer le code du nouveau, et
  // l'espace du nouveau s'ouvre. Le même élève : l'espace se rouvre comme au
  // retour dans l'onglet (la copie tout de suite, puis le serveur) — la page
  // restaurée peut dater d'hier, ou d'avant sa dernière séance.
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    const memorise = nettoyer(lireCode());
    if (memorise.length !== 6) { revenirAuCode(); return; }
    if (!codeAffiche) return;
    if (memorise !== codeAffiche) {
      revenirAuCode(true);
      // L'écran du code ne clignote pas pendant que l'espace du nouvel élève
      // s'ouvre (comme à l'arrivée d'un onglet qui garde un code).
      document.documentElement.classList.add("retour");
    }
    // ouvrir() pose la question au lieu de rouvrir si l'absence a duré.
    ouvrir(memorise, true);
  });

  // L'appli ouverte dans la même fenêtre (fenetre-applis.js) : Mon espace se
  // tait dessous ; au retour, les mêmes règles qu'au chargement — ?retour=1
  // compte comme un geste, ?oublier=1 déconnecte, #cours=… rend le chapitre —
  // puis l'espace est relu (étoiles, « Ma semaine »).
  document.addEventListener("mathsgo-fenetre-ouverte", () => {
    derniereDemande = null;
    fermerFeuille();
    fermerInstaller();
    arreterDirect();
    poserInerte(true);
  });
  // L'élève s'est déconnecté dans l'appli, qui finit d'envoyer sa dernière
  // réponse (deux secondes au plus) : son code part maintenant, le cadre reste.
  document.addEventListener("mathsgo-fenetre-depart", () => revenirAuCode());
  document.addEventListener("mathsgo-fenetre-fermee", event => {
    if (!gardeVisible) poserInerte(false);
    const adresse = new URL(event.detail.adresse, window.location.origin + window.location.pathname);
    if (adresse.searchParams.get("oublier") === "1") { seDeconnecter(); return; }
    const code = nettoyer(lireCode());
    if (code.length !== 6) { revenirAuCode(); return; }
    if (adresse.searchParams.get("retour") === "1") noterGeste(Date.now());
    if (adresse.hash && adresse.hash !== window.location.hash) window.location.hash = adresse.hash;
    document.querySelectorAll("[data-en-cours]").forEach(lien => { delete lien.dataset.enCours; });
    ouvrir(code, true);
  });

  dessinerCases();
  const revenuDUneAppli = retourDepuisAppli();
  if (oublierSiDemande()) {
    document.documentElement.classList.remove("retour");
    $("code").focus();
  } else {
    const memorise = nettoyer(lireCode());
    if (memorise.length === 6) {
      if (revenuDUneAppli) noterGeste(Date.now());
      // Absence trop longue : la question, et rien d'autre — ni la copie de
      // l'espace, ni un appel au serveur — tant que le code n'est pas retapé.
      ouvrir(memorise, true);
    } else document.documentElement.classList.remove("retour");
  }
  installerDemande();
  if (!lireCode()) preparerEspace();
})();
</script>
</body>
</html>
