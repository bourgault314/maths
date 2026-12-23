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
// un niveau qui ne se gagne pas. Aucun texte libre : le titre est composé avec
// deux listes, et le prénom vient de la fiche de l'élève, JAMAIS de l'envoi.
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
const SOLEY_NIVEAUX_SITE = 200;
const SOLEY_NIVEAU_OCTETS = 2250;      // 3 000 caractères une fois dans un lien
const SOLEY_REFUS_GARDES_JOURS = 90;

const SOLEY_NIVEAU_MONDES = ['lagon', 'canne', 'pitons', 'foret', 'volcan', 'soleils', 'marche', 'tunnels', 'mafate'];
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
    return soley_entier($n, 1, 36) && soley_entier($d, 1, 12) && $n <= 3 * $d;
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

// Le niveau reçu, REFAIT à neuf (seulement les clés connues, dans un ordre fixe),
// ou null s'il n'est pas valable. L'auteur est toujours effacé.
function soley_niveau_propre(mixed $o): ?array
{
    if (!is_array($o) || array_diff(array_keys($o), ['v', 't', 'a', 'd', 'e', 'w', 'c', 'r', 's', 'm', 'k', 'f', 'g', 'b', 'p', 'i']) !== []) return null;
    if (($o['v'] ?? null) !== 1 || !soley_titre_valide($o['t'] ?? null)) return null;
    if (!soley_entier($o['d'] ?? null, 0, 3) || !soley_entier($o['e'] ?? null, 0, 3)) return null;
    if (!in_array($o['w'] ?? null, SOLEY_NIVEAU_MONDES, true)) return null;
    if (!soley_entier($o['c'] ?? null, 5, 9) || !soley_entier($o['r'] ?? null, 4, 8)) return null;
    $dessin = $o['i'] ?? 0;
    if (!soley_entier($dessin, 0, 11)) return null;
    [$c, $r] = [$o['c'], $o['r']];
    $k = $o['k'] ?? [];
    $f = $o['f'] ?? [];
    $g = $o['g'] ?? [];
    [$s, $m, $b, $p] = [$o['s'] ?? null, $o['m'] ?? null, $o['b'] ?? null, $o['p'] ?? null];
    if (!soley_liste($s, 1, 2) || !soley_liste($m, 1, 6) || !soley_liste($k, 0, $c * $r) || !soley_liste($f, 0, 6)
        || !soley_liste($g, 0, 6) || !soley_liste($b, 1, 8) || !soley_liste($p, 1, 8) || count($p) > count($b)) return null;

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

function soley_compter_niveaux(PDO $pdo, string $ou, array $valeurs = []): int
{
    $requete = $pdo->prepare('SELECT COUNT(*) FROM soley_niveaux WHERE ' . $ou);
    $requete->execute($valeurs);
    $nombre = (int)$requete->fetchColumn();
    $requete->closeCursor();
    return $nombre;
}

// Range une proposition. Rend « ok », ou pourquoi non : « deja » (ce plateau est
// déjà là), « places », « attente » (deux attendent déjà), « plein » (internet).
function soley_proposer_niveau(PDO $pdo, ?int $eleveId, array $propre): string
{
    $geste = function () use ($pdo, $eleveId, $propre): string {
        $empreinte = soley_niveau_empreinte($propre);
        if ($eleveId !== null) {
            // Le même plateau refusé puis renvoyé tel quel reste refusé.
            if (soley_compter_niveaux($pdo, 'empreinte = ?', [$empreinte]) > 0) return 'deja';
            if (soley_compter_niveaux($pdo, "eleve_id = ? AND etat = 'attente'", [$eleveId]) >= SOLEY_ATTENTE_PAR_ELEVE) return 'attente';
            if (soley_compter_niveaux($pdo, "eleve_id = ? AND etat <> 'refuse'", [$eleveId]) >= SOLEY_NIVEAUX_PAR_ELEVE) return 'places';
        } else {
            if (soley_compter_niveaux($pdo, "eleve_id IS NULL AND etat = 'attente'") >= SOLEY_ATTENTE_INTERNET) return 'plein';
            if (soley_compter_niveaux($pdo, 'empreinte = ?', [$empreinte]) > 0) return 'deja';
        }
        $pdo->prepare('INSERT INTO soley_niveaux (eleve_id, etat, empreinte, donnees, cree_le) VALUES (?, ?, ?, ?, ?)')
            ->execute([$eleveId, 'attente', $empreinte, soley_niveau_json($propre), time()]);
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
// la carte affiche. Le prénom n'y est que si l'appelant l'a demandé.
function soley_niveau_a_envoyer(array $ligne, string $prenom = ''): ?array
{
    $o = json_decode((string)$ligne['donnees'], true);
    if (!is_array($o) || !isset($o['t'], $o['d'], $o['b'])) return null;
    $o['a'] = preg_match('/^[A-Za-zÀ-ÖØ-öø-ÿŒœ]{1,20}(?:-[A-Za-zÀ-ÖØ-öø-ÿŒœ]+)?$/Du', $prenom) && mb_strlen($prenom) <= 20 ? $prenom : '';
    return [
        'id' => (int)$ligne['id'],
        'titre' => $o['t'],
        'dessin' => $o['i'] ?? 0,
        'difficulte' => $o['d'],
        'pieces' => count($o['b']),
        'auteur' => $prenom,
        'code' => rtrim(strtr(base64_encode(soley_niveau_json($o)), '+/', '-_'), '='),
    ];
}

// Ce que voit un joueur : les niveaux du site, plus ceux des classes de son
// professeur s'il a un code. Le prénom : seulement entre élèves du même professeur.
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
        "SELECT n.id, n.donnees, e.prenom, c.prof_id FROM soley_niveaux n
         LEFT JOIN eleves e ON e.id = n.eleve_id LEFT JOIN classes c ON c.id = e.classe_id
         WHERE n.etat = 'site' OR (n.etat = 'classe' AND c.prof_id = ?)
         ORDER BY n.decide_le DESC, n.id DESC LIMIT 400"
    );
    $requete->execute([$profId]);
    $niveaux = [];
    foreach ($requete->fetchAll() as $ligne) {
        $duMemeProf = $profId > 0 && (int)($ligne['prof_id'] ?? 0) === $profId;
        $niveaux[] = soley_niveau_a_envoyer($ligne, $duMemeProf ? (string)$ligne['prenom'] : '');
    }
    return array_values(array_filter($niveaux));
}

// Les propositions d'UN élève, pour lui seul.
function soley_niveaux_de_l_eleve(PDO $pdo, int $eleveId): array
{
    $requete = $pdo->prepare('SELECT id, etat, donnees FROM soley_niveaux WHERE eleve_id = ? ORDER BY id DESC LIMIT 30');
    $requete->execute([$eleveId]);
    $niveaux = [];
    foreach ($requete->fetchAll() as $ligne) {
        $niveau = soley_niveau_a_envoyer($ligne);
        if ($niveau !== null) $niveaux[] = $niveau + ['etat' => $ligne['etat'] === 'site' ? 'classe' : (string)$ligne['etat']];
    }
    return $niveaux;
}

function soley_enlever_mon_niveau(PDO $pdo, int $eleveId, int $id): bool
{
    $requete = $pdo->prepare('DELETE FROM soley_niveaux WHERE id = ? AND eleve_id = ?');
    $requete->execute([$id, $eleveId]);
    return $requete->rowCount() === 1;
}

// ----------------------------------------------------------------- le professeur

// Les élèves dont ce professeur juge les niveaux : ses classes, et celles qu'un
// collègue lui a prêtées en écriture.
const SOLEY_SES_ELEVES = "(c.prof_id = ? OR c.id IN (SELECT g.classe_id FROM partages g WHERE g.prof_id = ? AND g.droit = 'ecriture'))";

function soley_niveaux_du_prof(PDO $pdo, int $profId, bool $admin): array
{
    $requete = $pdo->prepare(
        "SELECT n.id, n.etat, n.eleve_id, n.donnees, e.prenom, c.libelle FROM soley_niveaux n
         LEFT JOIN eleves e ON e.id = n.eleve_id LEFT JOIN classes c ON c.id = e.classe_id
         WHERE n.etat <> 'refuse' AND (" . SOLEY_SES_ELEVES . ($admin ? " OR n.eleve_id IS NULL OR n.etat = 'site'" : '') . ')
         ORDER BY n.id LIMIT 1000'
    );
    $requete->execute([$profId, $profId]);
    $rendu = ['classes' => [], 'internet' => [], 'acceptes' => []];
    foreach ($requete->fetchAll() as $ligne) {
        $niveau = soley_niveau_a_envoyer($ligne, (string)($ligne['prenom'] ?? ''));
        if ($niveau === null) continue;
        $niveau += ['classe' => (string)($ligne['libelle'] ?? ''), 'etat' => (string)$ligne['etat']];
        $rendu[$ligne['etat'] !== 'attente' ? 'acceptes' : ($ligne['eleve_id'] === null ? 'internet' : 'classes')][] = $niveau;
    }
    return $rendu;
}

// Les mesures des niveaux (23/12/2026, « des mouchards internes ») : ce que
// chaque élève de ce professeur a vécu sur chaque niveau — SANS prénom, sans
// identifiant, sans classe, dans un ordre qui ne dit rien. Le moteur
// (prof/soley-parcours.js, mesuresDesNiveaux) en fait les totaux.
function soley_mesures_du_prof(PDO $pdo, int $profId): array
{
    $requete = $pdo->prepare(
        "SELECT p.donnees FROM progressions p JOIN eleves e ON e.id = p.eleve_id JOIN classes c ON c.id = e.classe_id
         WHERE p.appli = 'soley' AND " . SOLEY_SES_ELEVES
    );
    $requete->execute([$profId, $profId]);
    $rendu = [];
    while (($brut = $requete->fetchColumn()) !== false) {
        $donnees = json_decode((string)$brut, true);
        if (!is_array($donnees) || !is_array($donnees['n'] ?? null)) continue;
        $niveaux = [];
        foreach ($donnees['n'] as $cle => $niveau) {
            if (is_array($niveau)) $niveaux[(string)$cle] = array_intersect_key($niveau, ['r' => 1, 'f' => 1, 'p' => 1, 'd' => 1, 'i' => 1, 'e' => 1, 't' => 1]);
        }
        if ($niveaux !== []) $rendu[] = $niveaux;
    }
    shuffle($rendu);
    return $rendu;
}

// Accepter ou refuser (refuser un niveau accepté le retire). Rend faux si ce
// niveau n'existe plus ou n'est pas à lui ; « plein » si le site a son compte.
function soley_decider_niveau(PDO $pdo, int $profId, bool $admin, int $id, bool $accepter): bool|string
{
    return soley_sous_verrou($pdo, 'SELECT id FROM soley_niveaux WHERE id = ?', [$id], function () use ($pdo, $profId, $admin, $id, $accepter): bool|string {
        $requete = $pdo->prepare(
            'SELECT n.etat FROM soley_niveaux n LEFT JOIN eleves e ON e.id = n.eleve_id LEFT JOIN classes c ON c.id = e.classe_id
             WHERE n.id = ? AND (' . SOLEY_SES_ELEVES . ($admin ? " OR n.eleve_id IS NULL OR n.etat = 'site'" : '') . ')'
        );
        $requete->execute([$id, $profId, $profId]);
        $etat = $requete->fetchColumn();
        $requete->closeCursor();
        if ($etat === false || $etat === 'refuse') return false;
        // Ce qui est sur le site ne dépend plus que de l'administrateur.
        if ($etat === 'site' && !$admin) return false;
        if ($accepter && $admin && $etat !== 'site' && soley_compter_niveaux($pdo, "etat = 'site'") >= SOLEY_NIVEAUX_SITE) return 'plein';
        $pdo->prepare('UPDATE soley_niveaux SET etat = ?, decide_le = ? WHERE id = ?')
            ->execute([$accepter ? ($admin ? 'site' : 'classe') : 'refuse', time(), $id]);
        return true;
    }) ?? false;
}

// --------------------------------------------------------------------- effacer

// L'élève part : ses niveaux partent. Un plateau déjà sur le site y reste, sans
// aucun lien avec lui (il n'a jamais porté son prénom pour les visiteurs).
function oublier_niveaux_soley_de_l_eleve(PDO $pdo, int $eleveId): void
{
    if (!soley_niveaux_disponibles($pdo)) return;
    $pdo->prepare("DELETE FROM soley_niveaux WHERE eleve_id = ? AND etat <> 'site'")->execute([$eleveId]);
    $pdo->prepare('UPDATE soley_niveaux SET eleve_id = NULL WHERE eleve_id = ?')->execute([$eleveId]);
}

// La nuit : les refus de plus de trois mois, et ce qu'un élève disparu aurait laissé.
function purger_niveaux_soley(PDO $pdo): int
{
    if (!soley_niveaux_disponibles($pdo)) return 0;
    $requete = $pdo->prepare("DELETE FROM soley_niveaux WHERE (etat = 'refuse' AND decide_le < ?)
        OR (etat <> 'site' AND eleve_id IS NOT NULL AND eleve_id NOT IN (SELECT id FROM eleves))");
    $requete->execute([time() - SOLEY_REFUS_GARDES_JOURS * 86400]);
    $pdo->exec('UPDATE soley_niveaux SET eleve_id = NULL WHERE eleve_id IS NOT NULL AND eleve_id NOT IN (SELECT id FROM eleves)');
    return $requete->rowCount();
}
