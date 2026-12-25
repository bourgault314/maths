<?php
declare(strict_types=1);

// L'image de lancement (24/12/2026) : l'iPhone et l'iPad laissaient un écran
// blanc entre le toucher de l'icône et la page. Un PNG exact par écran (largeur,
// hauteur en points, densité), fait par outils/images-lancement.py. Apple ne le
// montre qu'avec la balise « apple-mobile-web-app-capable ».
// 25/12/2026 (iPad de Gwenaël) : avant iOS 26, sans cette balise et avec un
// manifeste « browser », l'icône ouvrait un simple onglet de Safari. Elle est
// donc donnée à tous, avec le manifeste « standalone » pour ces systèmes-là : les
// applis s'ouvrent dans la même fenêtre (fenetre-applis.js). L'icône déjà posée
// garde l'ancienne façon : il faut l'enlever et la remettre.
// (Ouverte par l'icône, la page n'a plus de « Version/ » dans son nom de
// navigateur. Chrome, Firefox et Edge non plus : ils ne reçoivent rien.)
const LANCEMENT_IPHONE = [[375, 667, 2], [375, 812, 3], [390, 844, 3], [393, 852, 3], [402, 874, 3], [414, 896, 2],
    [414, 896, 3], [420, 912, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3]];
const LANCEMENT_IPAD = [[744, 1133, 2], [768, 1024, 2], [810, 1080, 2], [820, 1180, 2], [834, 1112, 2], [834, 1194, 2],
    [834, 1210, 2], [1024, 1366, 2], [1032, 1376, 2]];
function safari_apple(string $navigateur): bool
{
    return preg_match('/iPhone|iPod|iPad|Macintosh.*AppleWebKit(?!.*Chrom)/', $navigateur) === 1
        && preg_match('/CriOS|FxiOS|EdgiOS/', $navigateur) !== 1;
}
// Le manifeste : « standalone » sur Android et dans Safari d'avant iOS 26 ;
// ailleurs « browser », comme avant (iOS 26 ouvre toute icône en plein écran).
function manifeste_icone(string $navigateur): string
{
    $ancien = safari_apple($navigateur) && preg_match('/Version\/(\d+)/', $navigateur, $trouve) === 1 && (int)$trouve[1] < 26;
    return $ancien || str_contains($navigateur, 'Android') ? 'app-android.webmanifest' : 'app.webmanifest';
}
function images_lancement(string $navigateur): string
{
    if (!safari_apple($navigateur)) return '';
    $lignes = ['<meta name="apple-mobile-web-app-capable" content="yes">'];
    $ajouter = function (int $l, int $h, int $r, string $sens) use (&$lignes): void {
        // (Apple donne toujours la largeur et la hauteur de l'écran tenu debout.)
        $nom = $sens === 'portrait' ? ($l * $r) . 'x' . ($h * $r) : ($h * $r) . 'x' . ($l * $r);
        $lignes[] = "<link rel=\"apple-touch-startup-image\" media=\"screen and (device-width: {$l}px) and (device-height: {$h}px)"
            . " and (-webkit-device-pixel-ratio: $r) and (orientation: $sens)\" href=\"images/lancement/$nom.png\">";
    };
    foreach (LANCEMENT_IPHONE as [$l, $h, $r]) $ajouter($l, $h, $r, 'portrait');
    foreach (LANCEMENT_IPAD as [$l, $h, $r]) { $ajouter($l, $h, $r, 'portrait'); $ajouter($l, $h, $r, 'landscape'); }
    return implode("\n", $lignes) . "\n";
}
