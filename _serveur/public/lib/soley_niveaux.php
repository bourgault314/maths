<?php
// Les niveaux de Solèy inventés par des élèves (étape 6, 23/12/2026).
//
// Un élève construit un niveau dans l'atelier du jeu, le gagne, puis le propose
// à son professeur. Un visiteur du site, sans code, peut en proposer un aussi.
// RIEN n'est visible avant qu'un professeur ait accepté (décision de Gwenaël).
//
// Ce qui arrive ici vient d'internet : le serveur ne croit rien. Il relit le
// plateau case par case (mêmes bornes que soley/js/partage-niveau.js), rejoue
// la solution avec les règles du jeu (soley/js/engine.js, simulate) et refuse
// un niveau qui ne se gagne pas. Texte libre : seulement le pseudo et le titre
// d'un élève à code (Gwenaël, 23/12 : « il faut que je valide, donc aucun
// risque »), courts, relus ici, rangés À PART du plateau : le lien d'un niveau
// ne les porte jamais. Internet garde les titres composés, sans auteur.
// tests/soley-niveaux-serveur.test.mjs compare ces règles à celles du jeu.
//
// États : « attente », « classe » (accepté par un professeur : ses classes le
// voient), « site » (accepté par l'administrateur : tout le monde le voit),
// « refuse ». Un niveau venu d'internet n'a pas d'élève (eleve_id NULL).

declare(strict_types=1);

require_once __DIR__ . '/bd.php';

const SOLEY_NIVEAUX_PAR_ELEVE = 10;
const SOLEY_ATTENTE_PAR_ELEVE = 2;
// Le total pour TOUT internet (Gwenaël : « si quelqu'un envoie 50, c'est bloqué »).
const SOLEY_ATTENTE_INTERNET = 50;
// Combien d'acceptés à la fois, sur le site et par professeur : la liste part entière,
// aucun accepté n'est jamais caché.
const SOLEY_NIVEAUX_SITE = 300;
const SOLEY_NIVEAUX_PAR_PROF = 300;
// Ce que ce serveur accepte, dit à l'atelier : 2 = plateaux jusqu'à 10 × 9, 14 pièces,
// 3 soleils, pièces scellées, écritures « 0,5 » et « 50 % ». Sans cette annonce, l'atelier
// retient les niveaux qui ne tenaient pas dans le format d'avant (ancienFormat).
// 3 = aussi les huit univers inventés (UNIVERS_LIEN de partage-niveau.js).
const SOLEY_NIVEAU_FORMAT = 3;
const SOLEY_NIVEAU_OCTETS = 2250;      // 3 000 caractères une fois dans un lien
const SOLEY_REFUS_GARDES_JOURS = 90;

const SOLEY_NIVEAU_MONDES = ['lagon', 'canne', 'pitons', 'foret', 'volcan', 'soleils', 'marche', 'tunnels', 'mafate',
    'espace', 'pyramides', 'dinosaures', 'banquise', 'pirates', 'retro', 'dragons', 'chats'];
const SOLEY_NIVEAU_NOMS = [
    ['Le lagon', 0], ['Le volcan', 0], ['Le piton', 0], ['Le sentier', 0], ['Le rempart', 0],
    ['Le jardin', 0], ['Le marché', 0], ['Le cirque', 0], ['Le bassin', 0], ['Le récif', 0],
    ['La cascade', 1], ['La ravine', 1], ['La forêt', 1], ['La plage', 1], ['La grotte', 1],
    ['La case', 1], ['La rivière', 1], ['La coulée', 1], ['La passe', 1], ['La varangue', 1],
];
const SOLEY_NIVEAU_ADJECTIFS = [
    ['endormi', 'endormie'], ['farceur', 'farceuse'], ['secret', 'secrète'], ['doré', 'dorée'],
    ['magique', 'magique'], ['perdu', 'perdue'], ['géant', 'géante'], ['tranquille', 'tranquille'],
    ['brûlant', 'brûlante'], ['fleuri', 'fleurie'], ['mystérieux', 'mystérieuse'], ['coquin', 'coquine'],
    ['lumineux', 'lumineuse'], ['sauvage', 'sauvage'], ['joyeux', 'joyeuse'], ['enchanté', 'enchantée'],
    ['rusé', 'rusée'], ['timide', 'timide'], ['bavard', 'bavarde'], ['gourmand', 'gourmande'],
];

function soley_niveaux_disponibles(PDO $pdo): bool
{
    return table_existe($pdo, 'soley_niveaux');
}

// ------------------------------------------------------------- le plateau reçu

function soley_titre_valide(mixed $titre): bool
{
    static $titres = null;
    if ($titres === null) {
        $titres = [];
        foreach (SOLEY_NIVEAU_NOMS as [$nom, $genre]) {
            foreach (SOLEY_NIVEAU_ADJECTIFS as $adjectif) $titres[$nom . ' ' . $adjectif[$genre]] = true;
        }
    }
    return is_string($titre) && isset($titres[$titre]);
}

function soley_entier(mixed $v, int $min, int $max): bool
{
    return is_int($v) && $v >= $min && $v <= $max;
}

function soley_liste(mixed $v, int $min, int $max): bool
{
    return is_array($v) && array_is_list($v) && count($v) >= $min && count($v) <= $max;
}

function soley_fraction(mixed $n, mixed $d): bool
{
    return soley_entier($n, 1, 48) && soley_entier($d, 1, 24) && $n <= 3 * $d;
}

// Le code court d'une pièce (« b10 », « s2102 ») → la pièce, ou null.
function soley_piece(mixed $code): ?array
{
    if (!is_string($code) || !preg_match('/^(b|s2|s3|m|x2|x3)([0-3]+)$/D', $code, $m)) return null;
    $type = $m[1];
    $n = array_map('intval', str_split($m[2]));
    if (count($n) !== ['b' => 2, 's2' => 3, 's3' => 4, 'm' => 3, 'x2' => 2, 'x3' => 2][$type]) return null;
    $retour = fn(int $x): int => ($x + 2) % 4;
    if ($type === 'b') {
        return $n[1] === ($n[0] + 1) % 4 || $n[1] === ($n[0] + 3) % 4 ? ['t' => 'b', 'entrees' => [$n[0]], 'sorties' => [$n[1]]] : null;
    }
    if ($type === 'x2' || $type === 'x3') {
        return $n[1] === $retour($n[0]) ? null : ['t' => $type, 'entrees' => [$n[0]], 'sorties' => [$n[1]]];
    }
    if ($type === 'm') {
        if ($n[0] === $n[1] || $n[2] === $retour($n[0]) || $n[2] === $retour($n[1])) return null;
        return ['t' => 'm', 'entrees' => [$n[0], $n[1]], 'sorties' => [$n[2]]];
    }
    $sorties = array_slice($n, 1);
    return count(array_unique($sorties)) === count($sorties) ? ['t' => $type, 'entrees' => [$n[0]], 'sorties' => $sorties] : null;
}

// Le pseudo ou le titre écrit par un élève : lettres latines, chiffres et
// ponctuation simple (même règle que texteValide(), soley/js/partage-niveau.js).
const SOLEY_PSEUDO_MAX = 20;
const SOLEY_TITRE_MAX = 30;
function soley_texte_libre(mixed $texte, int $max): ?string
{
    if (!is_string($texte) || !preg_match('/^[A-Za-zÀ-ÖØ-öø-ÿŒœ0-9 \'’!?,.-]{2,' . $max . '}$/uD', $texte)) return null;
    if (trim($texte) !== $texte || str_contains($texte, '  ') || !preg_match('/[A-Za-zÀ-ÖØ-öø-ÿŒœ]/u', $texte)) return null;
    return $texte;
}

// Le niveau reçu, REFAIT à neuf (seulement les clés connues, dans un ordre fixe),
// ou null s'il n'est pas valable. L'auteur est toujours effacé.
function soley_niveau_propre(mixed $o): ?array
{
    if (!is_array($o) || array_diff(array_keys($o), ['v', 't', 'a', 'd', 'e', 'w', 'c', 'r', 's', 'm', 'k', 'f', 'g', 'b', 'p', 'i', 'x', 'u']) !== []) return null;
    if (($o['v'] ?? null) !== 1 || !soley_titre_valide($o['t'] ?? null)) return null;
    if (!soley_entier($o['d'] ?? null, 0, 3) || !soley_entier($o['e'] ?? null, 0, 3)) return null;
    if (!in_array($o['w'] ?? null, SOLEY_NIVEAU_MONDES, true)) return null;
    if (!soley_entier($o['c'] ?? null, 5, 10) || !soley_entier($o['r'] ?? null, 4, 9)) return null;
    $dessin = $o['i'] ?? 0;
    if (!soley_entier($dessin, 0, 11)) return null;
    [$c, $r] = [$o['c'], $o['r']];
    $k = $o['k'] ?? [];
    $f = $o['f'] ?? [];
    $g = $o['g'] ?? [];
    $scellees = $o['x'] ?? [];
    $ecritures = $o['u'] ?? [];
    [$s, $m, $b, $p] = [$o['s'] ?? null, $o['m'] ?? null, $o['b'] ?? null, $o['p'] ?? null];
    if (!soley_liste($s, 1, 3) || !soley_liste($m, 1, 6) || !soley_liste($k, 0, $c * $r) || !soley_liste($f, 0, 6)
        || !soley_liste($g, 0, 6) || !soley_liste($scellees, 0, 4) || !soley_liste($ecritures, 0, 12)
        || !soley_liste($b, 1, 14) || !soley_liste($p, 1, 14) || count($p) > count($b)) return null;

    $occupe = [];
    $poser = function (mixed $e, array $tailles) use (&$occupe, $c, $r): bool {
        if (!is_array($e) || !array_is_list($e) || !in_array(count($e), $tailles, true)) return false;
        if (!soley_entier($e[0], 0, $c - 1) || !soley_entier($e[1], 0, $r - 1) || isset($occupe[$e[0] . ',' . $e[1]])) return false;
        return $occupe[$e[0] . ',' . $e[1]] = true;
    };
    foreach ($s as $x) {
        if (!$poser($x, [3, 5]) || !soley_entier($x[2], 0, 3) || (count($x) === 5 && !soley_fraction($x[3], $x[4]))) return null;
    }
    foreach ($m as $x) {
        if (!$poser($x, [4, 5]) || !soley_fraction($x[2], $x[3]) || (count($x) === 5 && !soley_entier($x[4], 0, 3))) return null;
    }
    foreach ($k as $x) {
        if (!$poser($x, [2])) return null;
    }
    foreach ($f as $x) {
        if (!$poser($x, [2, 4]) || (count($x) === 4 && !soley_fraction($x[2], $x[3]))) return null;
    }
    foreach ($g as $x) {
        if (!$poser($x, [4, 5]) || !soley_fraction($x[2], $x[3]) || (count($x) === 5 && $x[4] !== 1)) return null;
    }
    foreach ($scellees as $x) {
        if (!is_array($x) || !array_is_list($x) || count($x) !== 3 || soley_piece($x[0]) === null || !$poser([$x[1], $x[2]], [2])) return null;
    }
    // Une écriture se pose sur une maison ou une passe, une seule fois, et seulement si la
    // fraction a une écriture décimale exacte (trois chiffres après la virgule au plus).
    $valeurs = [];
    foreach ([...$m, ...$g] as $x) $valeurs[$x[0] . ',' . $x[1]] = [$x[2], $x[3]];
    foreach ($ecritures as $x) {
        if (!is_array($x) || !array_is_list($x) || count($x) !== 3 || !is_int($x[0]) || !is_int($x[1]) || !soley_entier($x[2], 1, 2)) return null;
        $lieu = $x[0] . ',' . $x[1];
        if (!isset($valeurs[$lieu]) || $valeurs[$lieu][0] * 1000 % $valeurs[$lieu][1] !== 0) return null;
        unset($valeurs[$lieu]);
    }
    foreach ($b as $x) {
        if (soley_piece($x) === null) return null;
    }
    $prises = [];
    foreach ($p as $x) {
        if (!is_array($x) || !array_is_list($x) || count($x) !== 3 || !soley_entier($x[0], 0, count($b) - 1) || isset($prises[$x[0]])) return null;
        $prises[$x[0]] = true;
        if (!$poser([$x[1], $x[2]], [2])) return null;
    }
    $propre = ['v' => 1, 't' => $o['t'], 'a' => '', 'd' => $o['d'], 'e' => $o['e'], 'w' => $o['w'], 'c' => $c, 'r' => $r,
        's' => $s, 'm' => $m, 'b' => $b, 'p' => $p];
    if ($dessin !== 0) $propre['i'] = $dessin;
    if ($k !== []) $propre['k'] = $k;
    if ($f !== []) $propre['f'] = $f;
    if ($g !== []) $propre['g'] = $g;
    if ($scellees !== []) $propre['x'] = $scellees;
    if ($ecritures !== []) $propre['u'] = $ecritures;
    return $propre;
}

// ------------------------------------------------------------ les règles du jeu

function soley_reduite(int $n, int $d): array
{
    [$a, $b] = [$n, $d];
    while ($b !== 0) [$a, $b] = [$b, $a % $b];
    return [intdiv($n, $a), intdiv($d, $a)];
}

// Le niveau est-il gagné avec ces pièces posées ? La même marche que simulate()
// (engine.js) : chaque maison reçoit UN rayon, et c'est la bonne fraction.
// Null : une boucle fait grandir les fractions sans fin, on n'en veut pas.
function soley_gagne(array $o, array $poses): ?bool
{
    $dx = [0, 1, 0, -1];
    $dy = [-1, 0, 1, 0];
    $cases = [];
    foreach ($o['k'] ?? [] as $x) $cases[$x[0] . ',' . $x[1]] = ['mur'];
    foreach ($o['g'] ?? [] as $x) $cases[$x[0] . ',' . $x[1]] = ['passe', $x];
    foreach ($o['m'] as $i => $x) $cases[$x[0] . ',' . $x[1]] = ['maison', $x, $i];
    $file = [];
    foreach ($o['s'] as $x) {
        $cases[$x[0] . ',' . $x[1]] = ['mur'];
        $file[] = [$x[0], $x[1], $x[2], soley_reduite($x[3] ?? 1, $x[4] ?? 1)];
    }
    foreach ($o['x'] ?? [] as $x) $cases[$x[1] . ',' . $x[2]] = ['piece', soley_piece($x[0])];
    foreach ($poses as [$piece, $x, $y]) $cases[$x . ',' . $y] = ['piece', soley_piece($o['b'][$piece])];
    $recus = array_fill(0, count($o['m']), []);
    $vus = [];
    $lentilles = [];
    for ($tour = 0; $tour < 500 && isset($file[$tour]); $tour++) {
        [$x, $y, $dir, $val] = $file[$tour];
        $cle = implode(',', [$x, $y, $dir, $val[0], $val[1]]);
        if (isset($vus[$cle])) continue;
        $vus[$cle] = true;
        while (true) {
            $x += $dx[$dir];
            $y += $dy[$dir];
            if ($x < 0 || $y < 0 || $x >= $o['c'] || $y >= $o['r']) break;
            $ici = $cases[$x . ',' . $y] ?? null;
            if ($ici === null) continue;
            if ($ici[0] === 'passe') {
                $passe = $ici[1];
                if (($dir % 2 === 0) === isset($passe[4]) && $val[0] * $passe[3] <= $passe[2] * $val[1]) continue;
                break;
            }
            if ($ici[0] === 'maison') {
                if (!isset($ici[1][4]) || ($dir + 2) % 4 === $ici[1][4]) $recus[$ici[2]][] = $val;
                break;
            }
            if ($ici[0] === 'mur') break;
            $piece = $ici[1];
            if (!in_array($dir, $piece['entrees'], true)) break;
            $sortie = $val;
            if ($piece['t'] === 's2' || $piece['t'] === 's3') $sortie = soley_reduite($val[0], $val[1] * ($piece['t'] === 's2' ? 2 : 3));
            if ($piece['t'] === 'x2' || $piece['t'] === 'x3') $sortie = soley_reduite($val[0] * ($piece['t'] === 'x2' ? 2 : 3), $val[1]);
            if ($piece['t'] === 'm') {
                $lieu = $x . ',' . $y;
                $lentilles[$lieu][$dir] ??= $val;
                if (count($lentilles[$lieu]) !== 2 || isset($lentilles[$lieu]['fait'])) break;
                [$a, $b] = [$lentilles[$lieu][$piece['entrees'][0]], $lentilles[$lieu][$piece['entrees'][1]]];
                $lentilles[$lieu]['fait'] = true;
                $sortie = soley_reduite($a[0] * $b[1] + $b[0] * $a[1], $a[1] * $b[1]);
            }
            if ($sortie[0] > 1000000 || $sortie[1] > 1000000) return null;
            foreach ($piece['sorties'] as $vers) $file[] = [$x, $y, $vers, $sortie];
            break;
        }
    }
    foreach ($o['m'] as $i => $maison) {
        if (count($recus[$i]) !== 1 || $recus[$i][0] !== soley_reduite($maison[2], $maison[3])) return false;
    }
    return true;
}

// « Digne d'être partagé » : une maison au moins demande une vraie fraction, le
// plateau vide ne gagne pas, la solution envoyée gagne.
function soley_niveau_digne(array $o): bool
{
    $fraction = false;
    foreach ($o['m'] as $maison) $fraction = $fraction || $maison[2] % $maison[3] !== 0;
    return $fraction && soley_gagne($o, []) === false && soley_gagne($o, $o['p']) === true;
}

// Deux envois du même plateau sont le même niveau, quel que soit leur titre.
function soley_niveau_empreinte(array $o): string
{
    $plateau = [$o['c'], $o['r']];
    // Un soleil de valeur 1 s'écrit avec ou sans sa valeur : c'est le même.
    $o['s'] = array_map(fn(array $s): array => array_slice(array_pad($s, 5, 1), 0, 5), $o['s']);
    // 2/4 et 1/2, c'est la même part : le même plateau.
    foreach (['s' => 3, 'm' => 2, 'f' => 2, 'g' => 2] as $cle => $rang) {
        $o[$cle] = array_map(function (array $x) use ($rang): array {
            if (isset($x[$rang + 1])) array_splice($x, $rang, 2, soley_reduite($x[$rang], $x[$rang + 1]));
            return $x;
        }, $o[$cle] ?? []);
    }
    foreach (['s', 'm', 'k', 'f', 'g', 'b'] as $cle) {
        $morceaux = array_map('json_encode', $o[$cle] ?? []);
        sort($morceaux);
        $plateau[] = $morceaux;
    }
    return hash('sha256', json_encode($plateau, JSON_THROW_ON_ERROR));
}

function soley_niveau_json(array $o): string
{
    return json_encode($o, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

// ----------------------------------------------------------------- ranger, lire

// Un geste dans une transaction, sous le verrou d'UNE ligne : l'élève pour ses
// places, le premier compte pour le total d'internet. Null si la ligne manque.
function soley_sous_verrou(PDO $pdo, string $sql, array $valeurs, callable $geste): mixed
{
    return avec_reprise($pdo, function () use ($pdo, $sql, $valeurs, $geste): mixed {
        transaction_ouvrir($pdo);
        try {
            $requete = $pdo->prepare($sql . pour_mise_a_jour($pdo));
            $requete->execute($valeurs);
            $existe = $requete->fetchColumn() !== false;
            $requete->closeCursor();
            $rendu = $existe ? $geste() : null;
            transaction_valider($pdo);
            return $rendu;
        } catch (Throwable $e) {
            transaction_annuler($pdo);
            throw $e;
        }
    });
}

// Le jour seulement, jamais l'heure (infos.php).
function soley_aujourd_hui(): int
{
    return intdiv(time(), 86400) * 86400;
}

// Relu SOUS LE VERROU : le code a pu être changé pendant qu'on rejouait le niveau.
function soley_code_encore_bon(PDO $pdo, int $eleveId, string $code): bool
{
    $requete = $pdo->prepare('SELECT code FROM eleves WHERE id = ?' . pour_mise_a_jour($pdo));
    $requete->execute([$eleveId]);
    $actuel = $requete->fetchColumn();
    $requete->closeCursor();
    return is_string($actuel) && hash_equals($actuel, $code);
}

function soley_compter_niveaux(PDO $pdo, string $ou, array $valeurs = []): int
{
    $requete = $pdo->prepare('SELECT COUNT(*) FROM soley_niveaux WHERE ' . $ou);
    $requete->execute($valeurs);
    $nombre = (int)$requete->fetchColumn();
    $requete->closeCursor();
    return $nombre;
}

// Range une proposition. Rend « ok », ou pourquoi non : « deja » (ce plateau est
// déjà là), « places », « attente » (deux attendent déjà), « plein » (internet),
// « code » (le code de l'élève vient de changer), « ferme » (Solèy vient de fermer).
function soley_proposer_niveau(PDO $pdo, ?int $eleveId, array $propre, string $code = '', ?string $titre = null, ?string $pseudo = null): string
{
    $geste = function () use ($pdo, $eleveId, $propre, $code, $titre, $pseudo): string {
        $empreinte = soley_niveau_empreinte($propre);
        if ($eleveId !== null) {
            if (!soley_code_encore_bon($pdo, $eleveId, $code)) return 'code';
            if (soley_refuse_a_l_eleve($pdo, $eleveId, jour_local()) !== null) return 'ferme';
            // Un visiteur qui a reçu le lien ne passe pas devant l'élève : son envoi, en
            // attente ou refusé, laisse la place.
            $pdo->prepare("DELETE FROM soley_niveaux WHERE empreinte = ? AND eleve_id IS NULL AND etat IN ('attente', 'refuse')")->execute([$empreinte]);
            // Le même plateau refusé puis renvoyé tel quel reste refusé.
            if (soley_compter_niveaux($pdo, 'empreinte = ?', [$empreinte]) > 0) return 'deja';
            if (soley_compter_niveaux($pdo, "eleve_id = ? AND etat = 'attente'", [$eleveId]) >= SOLEY_ATTENTE_PAR_ELEVE) return 'attente';
            if (soley_compter_niveaux($pdo, "eleve_id = ? AND etat <> 'refuse'", [$eleveId]) >= SOLEY_NIVEAUX_PAR_ELEVE) return 'places';
        } else {
            if (soley_compter_niveaux($pdo, "eleve_id IS NULL AND etat = 'attente'") >= SOLEY_ATTENTE_INTERNET) return 'plein';
            if (soley_compter_niveaux($pdo, 'empreinte = ?', [$empreinte]) > 0) return 'deja';
        }
        $pdo->prepare('INSERT INTO soley_niveaux (eleve_id, etat, empreinte, donnees, titre, pseudo, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)')
            ->execute([$eleveId, 'attente', $empreinte, soley_niveau_json($propre), $titre, $pseudo, soley_aujourd_hui()]);
        return 'ok';
    };
    try {
        return ($eleveId !== null
            ? soley_sous_verrou($pdo, 'SELECT id FROM eleves WHERE id = ?', [$eleveId], $geste)
            : soley_sous_verrou($pdo, 'SELECT id FROM profs ORDER BY id LIMIT 1', [], $geste)) ?? 'plein';
    } catch (PDOException $e) {
        // Deux envois du même plateau au même instant : l'index unique tranche.
        if (str_starts_with((string)$e->getCode(), '23')) return 'deja';
        throw $e;
    }
}

// Une ligne prête à partir : le niveau dans le code d'un lien (#n=…), et ce que
// la carte affiche. (Relecture GPT du 23/12, constat 2 : le code voyage — copié
// dans un message, il ne dit jamais qui l'a fait. Le pseudo et le titre écrits
// par l'élève restent à côté, dans « auteur » et « titre ».)
function soley_niveau_a_envoyer(array $ligne): ?array
{
    $o = json_decode((string)$ligne['donnees'], true);
    if (!is_array($o) || !isset($o['t'], $o['d'], $o['b'])) return null;
    $o['a'] = '';
    return [
        'id' => (int)$ligne['id'],
        'titre' => (string)($ligne['titre'] ?? $o['t']),
        'dessin' => $o['i'] ?? 0,
        'difficulte' => $o['d'],
        'pieces' => count($o['b']),
        'auteur' => (string)($ligne['pseudo'] ?? ''),
        'code' => rtrim(strtr(base64_encode(soley_niveau_json($o)), '+/', '-_'), '='),
    ];
}

// Ce que voit un joueur : les niveaux du site, plus ceux qu'a acceptés son
// professeur s'il a un code. L'auteur est un pseudo, lu par le professeur.
function soley_niveaux_visibles(PDO $pdo, ?int $eleveId): array
{
    $profId = 0;
    if ($eleveId !== null) {
        $requete = $pdo->prepare('SELECT c.prof_id FROM eleves e JOIN classes c ON c.id = e.classe_id WHERE e.id = ?');
        $requete->execute([$eleveId]);
        $profId = (int)$requete->fetchColumn();
        $requete->closeCursor();
    }
    $requete = $pdo->prepare(
        "SELECT n.id, n.donnees, n.titre, n.pseudo, n.eleve_id, j.reussi FROM soley_niveaux n
         LEFT JOIN soley_niveaux_joues j ON j.niveau_id = n.id AND j.eleve_id = ?
         WHERE n.etat = 'site' OR (n.etat = 'classe' AND n.prof_id = ?)
         ORDER BY n.decide_le DESC, n.id DESC LIMIT 700"
    );
    $requete->execute([$eleveId ?? 0, $profId]);
    $niveaux = [];
    foreach ($requete->fetchAll() as $ligne) {
        $niveau = soley_niveau_a_envoyer($ligne);
        if ($niveau === null) continue;
        // Sous un code : l'a-t-il réussi, est-ce le sien ? Jamais de qui il est.
        if ($eleveId !== null) $niveau += ['fait' => (int)($ligne['reussi'] ?? 0) === 1, 'mien' => (int)($ligne['eleve_id'] ?? 0) === $eleveId];
        $niveaux[] = $niveau;
    }
    return $niveaux;
}

// Un élève ouvre, ou gagne, le niveau d'un autre. Compté une seule fois par élève,
// jamais pour l'auteur ; les deux totaux vivent sur le niveau, et y restent quand
// l'élève part. Faux si ce niveau n'est pas à sa portée.
function soley_noter_joue(PDO $pdo, int $eleveId, int $id, bool $reussi, string $code): bool
{
    return soley_sous_verrou($pdo, 'SELECT id FROM eleves WHERE id = ?', [$eleveId], function () use ($pdo, $eleveId, $id, $reussi, $code): bool {
        if (!soley_code_encore_bon($pdo, $eleveId, $code)) return false;
        $requete = $pdo->prepare('SELECT etat, eleve_id, prof_id FROM soley_niveaux WHERE id = ?' . pour_mise_a_jour($pdo));
        $requete->execute([$id]);
        $niveau = $requete->fetch();
        $requete->closeCursor();
        if ($niveau === false) return false;
        if ($niveau['etat'] !== 'site') {
            $requete = $pdo->prepare('SELECT c.prof_id FROM eleves e JOIN classes c ON c.id = e.classe_id WHERE e.id = ?');
            $requete->execute([$eleveId]);
            $profId = (int)$requete->fetchColumn();
            $requete->closeCursor();
            if ($niveau['etat'] !== 'classe' || (int)$niveau['prof_id'] !== $profId) return false;
        }
        if ((int)($niveau['eleve_id'] ?? 0) === $eleveId) return true;
        $requete = $pdo->prepare('SELECT reussi FROM soley_niveaux_joues WHERE niveau_id = ? AND eleve_id = ?');
        $requete->execute([$id, $eleveId]);
        $avant = $requete->fetchColumn();
        $requete->closeCursor();
        $gagne = $reussi && (int)$avant !== 1;
        if ($avant === false) {
            $pdo->prepare('INSERT INTO soley_niveaux_joues (niveau_id, eleve_id, reussi) VALUES (?, ?, ?)')->execute([$id, $eleveId, $reussi ? 1 : 0]);
        } elseif ($gagne) {
            $pdo->prepare('UPDATE soley_niveaux_joues SET reussi = 1 WHERE niveau_id = ? AND eleve_id = ?')->execute([$id, $eleveId]);
        }
        if ($avant === false || $gagne) {
            $pdo->prepare('UPDATE soley_niveaux SET essais = essais + ?, reussites = reussites + ? WHERE id = ?')
                ->execute([$avant === false ? 1 : 0, $gagne ? 1 : 0, $id]);
        }
        return true;
    }) ?? false;
}

// Les propositions d'UN élève, pour lui seul.
function soley_niveaux_de_l_eleve(PDO $pdo, int $eleveId): array
{
    $requete = $pdo->prepare("SELECT id, etat, donnees, titre, pseudo, essais, reussites FROM soley_niveaux WHERE eleve_id = ? ORDER BY etat = 'refuse', id DESC LIMIT 30");
    $requete->execute([$eleveId]);
    $niveaux = [];
    foreach ($requete->fetchAll() as $ligne) {
        $niveau = soley_niveau_a_envoyer($ligne);
        if ($niveau !== null) $niveaux[] = $niveau + ['etat' => $ligne['etat'] === 'site' ? 'classe' : (string)$ligne['etat'],
            'essais' => (int)$ligne['essais'], 'reussites' => (int)$ligne['reussites']];
    }
    return $niveaux;
}

// Un refus enlevé de sa liste laisse son empreinte jusqu'à la purge : le même
// plateau ne revient pas aussitôt devant le professeur.
function soley_enlever_mon_niveau(PDO $pdo, int $eleveId, int $id, string $code): bool
{
    return soley_sous_verrou($pdo, 'SELECT id FROM eleves WHERE id = ?', [$eleveId], function () use ($pdo, $eleveId, $id, $code): bool {
        if (!soley_code_encore_bon($pdo, $eleveId, $code)) return false;
        $requete = $pdo->prepare("UPDATE soley_niveaux SET donnees = '{}', titre = NULL, pseudo = NULL WHERE id = ? AND eleve_id = ? AND etat = 'refuse' AND donnees <> '{}'");
        $requete->execute([$id, $eleveId]);
        if ($requete->rowCount() === 1) return true;
        $requete = $pdo->prepare("DELETE FROM soley_niveaux WHERE id = ? AND eleve_id = ? AND etat <> 'refuse'");
        $requete->execute([$id, $eleveId]);
        return $requete->rowCount() === 1;
    }) ?? false;
}

// ----------------------------------------------------------------- le professeur

// Les élèves dont ce professeur juge les niveaux : ses classes, et celles qu'un
// collègue lui a prêtées en écriture.
const SOLEY_SES_ELEVES = "(c.prof_id = ? OR c.id IN (SELECT g.classe_id FROM partages g WHERE g.prof_id = ? AND g.droit = 'ecriture'))";

// (Relecture GPT du 23/12, constat 3 : l'administrateur juge ce qui est sur le
// site, mais n'en connaît l'auteur que s'il a encore droit à sa classe.)
function soley_niveaux_du_prof(PDO $pdo, int $profId, bool $admin): array
{
    $rendu = ['classes' => [], 'internet' => [], 'acceptes' => []];
    // Ce qui attend d'abord, à part : jamais caché derrière les acceptés.
    foreach (["n.etat = 'attente'", "n.etat IN ('classe', 'site')"] as $etats) {
        $requete = $pdo->prepare(
            'SELECT n.id, n.etat, n.eleve_id, n.donnees, n.titre, n.pseudo, e.prenom, c.libelle, CASE WHEN ' . SOLEY_SES_ELEVES . " THEN 1 ELSE 0 END AS sien
             FROM soley_niveaux n LEFT JOIN eleves e ON e.id = n.eleve_id LEFT JOIN classes c ON c.id = e.classe_id
             WHERE $etats AND (" . SOLEY_SES_ELEVES . " OR (n.etat = 'classe' AND n.prof_id = ?)"
                . ($admin ? " OR (n.eleve_id IS NULL AND n.etat = 'attente') OR n.etat = 'site'" : '') . ')
             ORDER BY n.id' . ($etats === "n.etat = 'attente'" ? '' : ' DESC') . ' LIMIT 1000'
        );
        $requete->execute([$profId, $profId, $profId, $profId, $profId]);
        foreach ($requete->fetchAll() as $ligne) {
            $sien = (int)$ligne['sien'] === 1;
            $niveau = soley_niveau_a_envoyer($ligne);
            if ($niveau === null) continue;
            // Le vrai élève, à côté du pseudo : pour son professeur seul.
            $niveau += ['eleve' => $sien ? (string)$ligne['prenom'] : '', 'classe' => $sien ? (string)$ligne['libelle'] : '', 'etat' => (string)$ligne['etat']];
            $rendu[$ligne['etat'] !== 'attente' ? 'acceptes' : ($ligne['eleve_id'] === null ? 'internet' : 'classes')][] = $niveau;
        }
        $requete->closeCursor();
    }
    return $rendu;
}

// Les mesures des niveaux (23/12/2026, « des mouchards internes »), en TOTAUX :
// ni prénom, ni parcours d'un élève, ni date ; rien ne relie deux niveaux. Les
// essais et le temps (l'élève du milieu) ne partent qu'à partir de trois élèves
// mesurés. Le moteur (mesuresDesNiveaux) y joint les noms et donne les avis.
// « apres » : la suite de la réussite, par nombre de fruits (le moteur sait
// combien le niveau en porte) : ceux qui n'y ont pas rejoué (directs), ceux qui y
// sont revenus, et ce que ce retour a coûté.
const SOLEY_MESURES_MIN = 3;
const SOLEY_LAISSE_JOURS = 7;
function soley_milieu(array $nombres): int|float|null
{
    sort($nombres);
    $n = count($nombres);
    if ($n < SOLEY_MESURES_MIN) return null;
    return $n % 2 === 1 ? $nombres[intdiv($n, 2)] : ($nombres[$n / 2 - 1] + $nombres[$n / 2]) / 2;
}
function soley_mesures_du_prof(PDO $pdo, int $profId, string $jour): array
{
    $requete = $pdo->prepare(
        "SELECT p.donnees FROM progressions p JOIN eleves e ON e.id = p.eleve_id JOIN classes c ON c.id = e.classe_id
         WHERE p.appli = 'soley' AND " . SOLEY_SES_ELEVES
    );
    $requete->execute([$profId, $profId]);
    $ancien = date('Y-m-d', strtotime("$jour 12:00:00 -" . SOLEY_LAISSE_JOURS . ' days'));
    $eleves = 0;
    $brut = [];
    while (($ligne = $requete->fetchColumn()) !== false) {
        $n = json_decode((string)$ligne, true)['n'] ?? null;
        if (!is_array($n) || $n === []) continue;
        $eleves++;
        foreach ($n as $id => $v) {
            if (!is_array($v)) continue;
            $brut[$id] ??= ['eleves' => 0, 'reussis' => 0, 'aide' => 0, 'laisses' => 0, 'fruits' => [], 'pieces' => [], 'e' => [], 't' => [], 'suite' => []];
            $l = &$brut[$id];
            $l['eleves']++;
            if (($v['i'] ?? false) === true) $l['aide']++;
            if (isset($v['r'])) {
                $l['reussis']++;
                $l['fruits'][] = (int)($v['f'] ?? 0);
                $l['pieces'][] = (int)($v['p'] ?? 99);
                if (is_int($v['t'] ?? null)) {
                    $l['t'][] = $v['t'];
                    $l['e'][] = (int)($v['e'] ?? 0);
                }
                if (is_int($v['s'] ?? null)) $l['suite'][(int)($v['f'] ?? 0)][] = [(int)($v['g'] ?? 0), $v['s']];
            } elseif (is_string($v['d'] ?? null) && $v['d'] < $ancien) {
                $l['laisses']++;
            }
            unset($l);
        }
    }
    $niveaux = [];
    foreach ($brut as $id => $l) {
        sort($l['fruits']);
        sort($l['pieces']);
        $apres = [];
        foreach ($l['suite'] as $fruits => $suite) {
            $revenus = array_values(array_filter($suite, fn(array $x): bool => $x !== [0, 0]));
            $apres[$fruits] = ['directs' => count($suite) - count($revenus), 'revenus' => count($revenus),
                'poses' => soley_milieu(array_column($revenus, 0)), 'secondes' => soley_milieu(array_column($revenus, 1))];
        }
        $niveaux[$id] = ['apres' => (object)$apres, 'mesures' => count($l['t']), 'poses' => soley_milieu($l['e']), 'secondes' => soley_milieu($l['t'])]
            + array_diff_key($l, ['e' => 1, 't' => 1, 'suite' => 1]);
    }
    return ['eleves' => $eleves, 'niveaux' => (object)$niveaux];
}

// Accepter ou refuser (refuser un niveau accepté le retire). Rend faux si ce
// niveau n'existe plus ou n'est pas à lui ; « plein » si le site a son compte.
// « change » : l'état n'est plus celui que le professeur avait sous les yeux.
// L'administrateur publie sous un verrou COMMUN (la ligne du premier compte,
// comme les envois d'internet) : deux publications ne dépassent pas le total.
function soley_decider_niveau(PDO $pdo, int $profId, bool $admin, int $id, bool $accepter, string $vu): bool|string
{
    $verrou = $admin && $accepter ? ['SELECT id FROM profs ORDER BY id LIMIT 1', []] : ['SELECT id FROM soley_niveaux WHERE id = ?', [$id]];
    return soley_sous_verrou($pdo, $verrou[0], $verrou[1], function () use ($pdo, $profId, $admin, $id, $accepter, $vu): bool|string {
        $requete = $pdo->prepare('SELECT etat, eleve_id, prof_id FROM soley_niveaux WHERE id = ?' . pour_mise_a_jour($pdo));
        $requete->execute([$id]);
        $niveau = $requete->fetch();
        $requete->closeCursor();
        if ($niveau === false || $niveau['etat'] === 'refuse') return false;
        $etat = (string)$niveau['etat'];
        $duProf = null;   // à qui est la classe : un niveau accepté y reste après l'élève
        if ($etat === 'classe' && $niveau['eleve_id'] === null) {
            if ((int)$niveau['prof_id'] !== $profId) return false;
            $duProf = $profId;
        } elseif (!($admin && ($niveau['eleve_id'] === null || $etat === 'site'))) {
            // Le droit, relu et tenu : un partage retiré au même instant attend la fin.
            $requete = $pdo->prepare('SELECT c.id, c.prof_id FROM eleves e JOIN classes c ON c.id = e.classe_id WHERE e.id = ?');
            $requete->execute([(int)$niveau['eleve_id']]);
            $classe = $requete->fetch();
            $requete->closeCursor();
            if ($classe === false) return false;
            $duProf = (int)$classe['prof_id'];
            if ((int)$classe['prof_id'] !== $profId) {
                $requete = $pdo->prepare("SELECT classe_id FROM partages WHERE classe_id = ? AND prof_id = ? AND droit = 'ecriture'" . pour_mise_a_jour($pdo));
                $requete->execute([(int)$classe['id'], $profId]);
                $permis = $requete->fetchColumn() !== false;
                $requete->closeCursor();
                if (!$permis) return false;
            }
        }
        // Ce qui est sur le site ne dépend plus que de l'administrateur.
        if ($etat === 'site' && !$admin) return false;
        if ($vu !== $etat) return 'change';
        if ($accepter && $admin && $etat !== 'site' && soley_compter_niveaux($pdo, "etat = 'site'") >= SOLEY_NIVEAUX_SITE) return 'plein';
        if ($accepter && !$admin && $etat !== 'classe' && soley_compter_niveaux($pdo, "etat = 'classe' AND prof_id = ?", [$duProf]) >= SOLEY_NIVEAUX_PAR_PROF) return 'plein';
        $pdo->prepare('UPDATE soley_niveaux SET etat = ?, decide_le = ?, prof_id = ? WHERE id = ?')
            ->execute([$accepter ? ($admin ? 'site' : 'classe') : 'refuse', soley_aujourd_hui(), $duProf, $id]);
        return true;
    }) ?? false;
}

// --------------------------------------------------------------------- effacer

// L'élève part (ou sa classe, au ménage d'août) : ce qui attendait ou a été refusé
// part avec lui. Un niveau ACCEPTÉ reste d'une année à l'autre (Gwenael, 23/12),
// sans aucun lien avec lui : seuls son titre et son pseudo le signent encore.
function oublier_niveaux_soley_de_l_eleve(PDO $pdo, int $eleveId): void
{
    if (!soley_niveaux_disponibles($pdo)) return;
    $pdo->prepare("DELETE FROM soley_niveaux WHERE eleve_id = ? AND etat IN ('attente', 'refuse')")->execute([$eleveId]);
    $pdo->prepare('UPDATE soley_niveaux SET eleve_id = NULL WHERE eleve_id = ?')->execute([$eleveId]);
    $pdo->prepare('DELETE FROM soley_niveaux_joues WHERE eleve_id = ?')->execute([$eleveId]);
}

// La nuit : les refus de plus de trois mois, et ce qu'un élève disparu aurait laissé.
function purger_niveaux_soley(PDO $pdo): int
{
    if (!soley_niveaux_disponibles($pdo)) return 0;
    $requete = $pdo->prepare("DELETE FROM soley_niveaux WHERE (etat = 'refuse' AND decide_le < ?)
        OR (etat = 'attente' AND eleve_id IS NOT NULL AND eleve_id NOT IN (SELECT id FROM eleves))
        OR (etat = 'classe' AND prof_id NOT IN (SELECT id FROM profs))");
    $requete->execute([time() - SOLEY_REFUS_GARDES_JOURS * 86400]);
    $pdo->exec('UPDATE soley_niveaux SET eleve_id = NULL WHERE eleve_id IS NOT NULL AND eleve_id NOT IN (SELECT id FROM eleves)');
    $pdo->exec("DELETE FROM soley_niveaux_joues WHERE eleve_id NOT IN (SELECT id FROM eleves)
        OR niveau_id NOT IN (SELECT id FROM soley_niveaux WHERE etat IN ('classe', 'site'))");
    return $requete->rowCount();
}
