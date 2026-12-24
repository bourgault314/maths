<?php
// En-têtes de sécurité, envoyés par PHP sur chaque réponse (pages et API).
//
// Ils ne dépendent pas de .htaccess : chez un hébergeur sans mod_headers, ou
// dans les tests (serveur intégré de PHP), ils sortent quand même. Le
// .htaccess pose les mêmes sur le seul fichier que PHP ne sert pas (le moteur
// JS copié dans prof/), et sur lui seulement : chez OVH, une directive Header
// posée sur tout le dossier s'ajoutait à ceux-ci au lieu de les remplacer.

declare(strict_types=1);

// Les en-têtes communs à toute réponse.
function entetes_securite(): void
{
    // Lot 11 (05/09/2026) : PHP annonce sa version exacte dans « X-Powered-By »
    // (constaté : « PHP/8.4.21 »). Ce n'est pas une faille, c'est un panneau
    // indicateur : le jour où une version précise a un défaut connu, le serveur
    // dit lui-même s'il est concerné. On le retire ici, dans PHP, et pas par
    // « expose_php = Off » : ce réglage est de niveau système (php.ini), un
    // fichier .user.ini déposé dans le dossier ne le change pas — c'est écrit
    // dans la documentation de PHP, et c'est pourquoi la piste .user.ini a été
    // abandonnée. header_remove() marche partout, y compris chez OVH.
    header_remove('X-Powered-By');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    // Aucune page d'ici ne se met dans un cadre : ni le formulaire de code,
    // ni « Ma classe » (un cadre invisible est la base du détournement de clic).
    header('X-Frame-Options: DENY');
    // Le sous-domaine est en HTTPS seul depuis le début : un an de mémoire.
    header('Strict-Transport-Security: max-age=31536000');
}

// Pour une page HTML : les en-têtes communs plus la politique de contenu.
// Renvoie le nonce à poser sur chaque <script> en ligne de la page — un script
// injecté d'une manière ou d'une autre ne l'aura pas, et ne s'exécutera pas.
//
// - script-src 'self' 'nonce-…' : nos scripts, et rien d'un autre domaine —
//   c'est pour cela que le moteur de Défi tables est servi d'ici (prof/) et
//   plus depuis mathsgo.re : un script d'ailleurs s'exécuterait avec les
//   droits de la session du professeur.
// - style-src 'self' 'unsafe-inline' : les feuilles de style sont dans les
//   pages (pas de script possible par un style).
// - img-src 'self' data: : depuis le lot 7, le logo et les icônes sont copiés
//   ici (racine du suivi). Avant, mathsgo.re — et tout ce qui est devant lui —
//   apprenait l'adresse IP et l'horaire de chaque ouverture de l'espace des
//   professeurs, y compris avant la connexion.
// - connect-src 'self' : les appels d'API restent sur suivi.mathsgo.re.
// - frame-ancestors 'none' : la version moderne de X-Frame-Options: DENY.
//   Une seule exception (24/12/2026) : Mon espace, par LUI-MÊME seulement
//   ('self', SAMEORIGIN), jamais par un autre site — voir fenetre-applis.js.
//   Il demande aussi à mathsgo.re (connect-src) si la page d'une appli répond,
//   pour ne pas laisser l'élève devant un cadre vide.
// - frame-src : l'inverse — ce que la page peut, ELLE, montrer dans un cadre.
//   Par défaut rien d'autre qu'elle-même (default-src 'self'). Serveur pro,
//   lot 5f (28/10/2026) : « Ma classe » seule passe 'https://mathsgo.re', pour
//   l'écran Mon parcours d'un élève dans sa fenêtre. Le cadre est enfermé
//   (sandbox, sans allow-top-navigation) et c'est un autre site pour le
//   navigateur : il ne lit pas la page, ne change pas son adresse, et
//   n'exécute rien dans la session du professeur (script-src reste 'self').
function entetes_page(string $cadres = '', bool $parSoiMeme = false): string
{
    entetes_securite();
    if ($parSoiMeme) header('X-Frame-Options: SAMEORIGIN');
    $nonce = base64_encode(random_bytes(16));
    // Une page du suivi n'a rien à faire dans le cache disque du navigateur :
    // elle ne contient pas de donnée d'élève (l'API répond déjà en no-store),
    // mais sur un poste partagé la coquille revient parfois hors ligne, et
    // « pas de cache » est la règle la plus simple à tenir.
    header('Cache-Control: no-store');
    header("Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-$nonce'; "
        . "style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
        . "connect-src 'self'" . ($parSoiMeme ? ' https://mathsgo.re' : '') . "; font-src 'self'; object-src 'none'; base-uri 'self'; "
        . "form-action 'self'; frame-ancestors " . ($parSoiMeme ? "'self'" : "'none'")
        . ($cadres !== '' ? "; frame-src $cadres" : ''));
    return $nonce;
}
