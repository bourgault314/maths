<?php
// « Se déconnecter » pendant que l'appli envoie la dernière réponse
// (25/12/2026, deuxième relecture de Codex). L'appli, sur mathsgo.re, reste
// ouverte deux secondes au plus ; Mon espace, lui, garde le code de l'élève
// dans la mémoire de l'onglet jusqu'à ?oublier=1. Choisir Mon espace dans la
// liste du bouton « précédent » rouvrait donc l'espace de l'élève parti.
//
// Cette page vide, que l'appli met dans un cadre caché dès la déconnexion,
// efface cette mémoire tout de suite : même onglet, même adresse que Mon
// espace. Elle ne lit rien, n'affiche rien, n'envoie rien, et ne peut faire
// qu'une chose : déconnecter l'onglet qui l'ouvre. Le jeton du professeur
// (« mathsgo-suivi-jeton ») n'est pas touché.
declare(strict_types=1);
require_once __DIR__ . '/lib/entetes.php';
header('Content-Type: text/html; charset=utf-8');
$nonce = entetes_page();
// La seule page que mathsgo.re peut mettre dans un cadre ('self' : par
// l'icône, l'appli est elle-même dans Mon espace). Rien d'autre qu'un script.
header_remove('X-Frame-Options');
header("Content-Security-Policy: default-src 'none'; script-src 'nonce-$nonce'; "
    . "base-uri 'none'; form-action 'none'; frame-ancestors 'self' https://mathsgo.re");
?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<title>Déconnexion | maths&amp;go</title>
<script nonce="<?= htmlspecialchars($nonce, ENT_QUOTES) ?>">
// Les mêmes clés que « Se déconnecter » dans Mon espace (index.php).
["mathsgo-suivi-code", "mathsgo-suivi-espace", "mathsgo-suivi-dernier-geste"].forEach(function (cle) {
  try { window.sessionStorage.removeItem(cle); } catch (_) {}
});
try { window.localStorage.removeItem("mathsgo-suivi-code"); } catch (_) {}
</script>
</head>
<body></body>
</html>
