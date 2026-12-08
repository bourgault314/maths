<?php
// Réponses JSON, CORS et lecture du corps de requête.

declare(strict_types=1);

require_once __DIR__ . '/entetes.php';

function origines_autorisees(): array
{
    $c = config();
    return $c['origines'] ?? ['https://mathsgo.re'];
}

function cors(): void
{
    entetes_securite();
    $origine = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origine !== '' && in_array($origine, origines_autorisees(), true)) {
        header('Access-Control-Allow-Origin: ' . $origine);
        header('Vary: Origin');
    }
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    // Sans cette ligne, un script de mathsgo.re ne verrait jamais Retry-After
    // sur un 429 : le navigateur ne lui montre que les en-têtes « simples ».
    header('Access-Control-Expose-Headers: Retry-After');
    header('Access-Control-Max-Age: 86400');
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

// $entetes : en-têtes supplémentaires, nom => valeur (ex. Retry-After sur un 429).
function repondre(array $donnees, int $code = 200, array $entetes = []): never
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    foreach ($entetes as $nom => $valeur) {
        header($nom . ': ' . $valeur);
    }
    echo json_encode($donnees, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function erreur(string $message, int $code = 400, array $entetes = []): never
{
    repondre(['ok' => false, 'erreur' => $message], $code, $entetes);
}

// Le corps de la requête, lu UNE SEULE FOIS et décodé UNE SEULE FOIS.
//
// Audit Codex du 07/12/2026, constat 10. Avant : file_get_contents() lisait
// tout le corps, QUELLE QUE SOIT sa taille, et la limite n'était comparée
// qu'après ; api/parcours.php le lisait trois fois (contrôle de taille,
// corps_json, puis le décodage « objets gardés objets ») et le décodait deux
// fois. Désormais :
//  - un Content-Length annoncé plus grand que la limite est refusé sans rien
//    lire ;
//  - sinon on lit AU PLUS la limite + 1 octet : un octet de trop suffit à
//    savoir que c'est trop, le reste n'entre jamais en mémoire ;
//  - le texte est décodé une fois, objets gardés objets (« {} » reste « {} ») ;
//    corps_json() en tire la forme en tableaux, champ_est_liste_json() et
//    corps_objets() relisent la même forme ;
//  - la racine doit être un OBJET JSON : une liste (« [1,2] ») est refusée,
//    là où elle passait pour un objet de champs.
// Le type de contenu n'est PAS contrôlé : les applis élèves envoient leur
// JSON en text/plain (sendBeacon, et le signal d'ouverture de cours), exprès,
// pour ne pas déclencher de requête préalable CORS.
//
// La première lecture fixe la limite : un point d'entrée appelle d'abord
// corps_json() (ou lire_corps()) avec SA limite, et c'est tout.
function &corps_memoire(): array
{
    static $memoire = ['lu' => false, 'texte' => '', 'trop' => false, 'decode' => false, 'objet' => null];
    return $memoire;
}

// Le texte du corps, ou null s'il dépasse $maxOctets.
function lire_corps(int $maxOctets): ?string
{
    $m = &corps_memoire();
    if (!$m['lu']) {
        $m['lu'] = true;
        $annonce = $_SERVER['CONTENT_LENGTH'] ?? '';
        if (is_string($annonce) && ctype_digit($annonce) && strlen($annonce) < 19 && (int)$annonce > $maxOctets) {
            $m['trop'] = true;
            return null;
        }
        $flux = fopen('php://input', 'rb');
        $texte = $flux === false ? false : stream_get_contents($flux, $maxOctets + 1);
        if ($flux !== false) fclose($flux);
        $m['texte'] = is_string($texte) ? $texte : '';
        $m['trop'] = strlen($m['texte']) > $maxOctets;
    }
    if ($m['trop'] || strlen($m['texte']) > $maxOctets) return null;
    return $m['texte'];
}

// Le corps décodé, objets gardés objets (stdClass). Vide : un objet vide.
// Refuse (400) ce qui n'est pas un objet JSON, (413) ce qui est trop gros.
function corps_objets(int $maxOctets): stdClass
{
    $texte = lire_corps($maxOctets);
    if ($texte === null) {
        erreur("Envoi trop volumineux.", 413);
    }
    $m = &corps_memoire();
    if (!$m['decode']) {
        $m['decode'] = true;
        $m['objet'] = $texte === '' ? new stdClass() : json_decode($texte, false);
    }
    if (!($m['objet'] instanceof stdClass)) {
        erreur("Corps de requête illisible.", 400);
    }
    return $m['objet'];
}

// Un objet décodé (stdClass) en tableaux PHP, comme json_decode(…, true).
function objets_en_tableaux(mixed $valeur): mixed
{
    if ($valeur instanceof stdClass) $valeur = get_object_vars($valeur);
    if (is_array($valeur)) {
        foreach ($valeur as $cle => $sous) $valeur[$cle] = objets_en_tableaux($sous);
    }
    return $valeur;
}

// Lot B2, correctif (relecture Codex, point 4) : corps_json rend les objets
// JSON en tableaux PHP — « {} » y devient « [] », et {"0": "splat"} une liste.
// Pour un champ qui doit être une LISTE JSON (« jour », « avant.jour »), cette
// fonction relit la forme décodée gardée (objets gardés objets) et dit si la
// valeur à ce chemin est bien un tableau JSON. Absente : faux.
function champ_est_liste_json(string ...$chemin): bool
{
    $m = &corps_memoire();
    $valeur = $m['decode'] ? $m['objet'] : null;
    foreach ($chemin as $cle) {
        if (!is_object($valeur) || !property_exists($valeur, $cle)) return false;
        $valeur = $valeur->$cle;
    }
    return is_array($valeur);
}

function corps_json(int $maxOctets): array
{
    return objets_en_tableaux(corps_objets($maxOctets));
}
