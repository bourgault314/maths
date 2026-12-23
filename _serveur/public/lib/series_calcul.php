<?php
// Les séries gardées de Défi calcul — « Mes séries gardées » dans Ma classe
// (lot « séries gardées », planche SG-2 validée par Gwenaël le 23/12/2026).
//
// Une série, c'est ce que le professeur a coché dans « Je choisis les
// étoiles » : les étoiles, le nombre de calculs, et les deux réglages du
// tableau (secondes par calcul, moment de la réponse). Elle a un nom et
// appartient au COMPTE du professeur, pas à une classe : il la retrouve dans
// toutes ses classes et sur tous ses ordinateurs. Aucun autre professeur ne la
// voit. AUCUNE donnée d'élève ici : ni « pour qui », ni score, ni calcul.
//
// Le serveur ne connaît pas la carte de Défi calcul : il vérifie seulement que
// chaque étoile est bien écrite ; la page ignore celles qui n'existent plus.

declare(strict_types=1);

require_once __DIR__ . '/bd.php';
require_once __DIR__ . '/evaluation_calcul.php';

const MAX_SERIES_CALCUL_PAR_PROF = 30;
const NOM_SERIE_CALCUL_MAX = 40;
// Les mêmes valeurs que la page (SECONDES_PROJECTION de prof/index.php) : un
// test du dépôt les compare. 0 : sans minuteur.
const SECONDES_SERIE_CALCUL = [0, 10, 15, 20, 30, 45];
const REPONSES_SERIE_CALCUL = ['chaque', 'fin'];

function series_calcul_disponibles(PDO $pdo): bool
{
    return table_existe($pdo, 'series_calcul');
}

// Le contenu d'une série, remis au propre ; null s'il ne convient pas.
function contenu_serie_calcul(mixed $brut): ?array
{
    if (!is_array($brut)) return null;
    $etoiles = liste_evaluation_calcul($brut['etoiles'] ?? null);
    if ($etoiles === null) return null;
    $calculs = $brut['calculs'] ?? null;
    if (!in_array($calculs, CALCULS_EVALUATION_CALCUL, true)) return null;
    $secondes = $brut['secondes'] ?? null;
    if (!in_array($secondes, SECONDES_SERIE_CALCUL, true)) return null;
    $quand = $brut['quand'] ?? null;
    if (!in_array($quand, REPONSES_SERIE_CALCUL, true)) return null;
    return ['etoiles' => $etoiles, 'calculs' => $calculs, 'secondes' => $secondes, 'quand' => $quand];
}

function nom_serie_calcul(mixed $brut): string
{
    $nom = is_string($brut) ? $brut : '';
    $nom = preg_replace('/[\x00-\x1F\x7F\x{200B}-\x{200F}\x{2028}-\x{202E}\x{2060}-\x{206F}]/u', '', $nom) ?? '';
    $nom = trim(preg_replace('/\s+/u', ' ', $nom) ?? '');
    return trim(mb_substr($nom, 0, NOM_SERIE_CALCUL_MAX));
}

// Les séries d'UN professeur, la dernière gardée d'abord. Jamais celles d'un autre.
function series_calcul_du_prof(PDO $pdo, int $profId): array
{
    $requete = $pdo->prepare('SELECT id, nom, contenu FROM series_calcul WHERE prof_id = ? ORDER BY modifie_le DESC, id DESC');
    $requete->execute([$profId]);
    $series = [];
    foreach ($requete->fetchAll() as $ligne) {
        // (Une ligne illisible — une base remise à la main — ne casse pas la liste.)
        $contenu = contenu_serie_calcul(json_decode((string)$ligne['contenu'], true));
        if ($contenu !== null) $series[] = ['id' => (int)$ligne['id'], 'nom' => (string)$ligne['nom']] + $contenu;
    }
    $requete->closeCursor();
    return $series;
}

// Crée (id null) ou remplace (id du professeur) une série. Rend son id, ou un
// mot : « inconnue » (pas la sienne), « nom » (ce nom est déjà pris par une
// autre de ses séries), « trop » (le quota est atteint). Tout se fait sous le
// verrou de la ligne du professeur (relecture Codex de #1592) : deux
// enregistrements au même instant ne donnent ni deux fois le même nom, ni une
// série de trop.
function garder_serie_calcul(PDO $pdo, int $profId, ?int $id, string $nom, array $contenu): int|string
{
    return sous_verrou_du_prof($pdo, $profId,
        fn(): int|string => garder_serie_calcul_sous_verrou($pdo, $profId, $id, $nom, $contenu)) ?? 'inconnue';
}

// Un geste sous le verrou de la ligne du professeur ; null si son compte vient
// d'être supprimé (sinon une série resterait sans propriétaire).
function sous_verrou_du_prof(PDO $pdo, int $profId, callable $geste): mixed
{
    return avec_reprise($pdo, function () use ($pdo, $profId, $geste): mixed {
        transaction_ouvrir($pdo);
        try {
            $requete = $pdo->prepare('SELECT id FROM profs WHERE id = ?' . pour_mise_a_jour($pdo));
            $requete->execute([$profId]);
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

function garder_serie_calcul_sous_verrou(PDO $pdo, int $profId, ?int $id, string $nom, array $contenu): int|string
{
    $requete = $pdo->prepare('SELECT id, nom, modifie_le FROM series_calcul WHERE prof_id = ?');
    $requete->execute([$profId]);
    $siennes = $requete->fetchAll();
    $requete->closeCursor();
    if ($id !== null && !in_array($id, array_map(fn(array $l): int => (int)$l['id'], $siennes), true)) return 'inconnue';
    foreach ($siennes as $ligne) {
        if ((int)$ligne['id'] !== $id && mb_strtolower((string)$ligne['nom']) === mb_strtolower($nom)) return 'nom';
    }
    $json = json_encode($contenu, JSON_THROW_ON_ERROR);
    // (La dernière gardée est en tête, même deux dans la même seconde.)
    $quand = max([time(), ...array_map(fn(array $l): int => (int)$l['modifie_le'] + 1, $siennes)]);
    if ($id !== null) {
        $pdo->prepare('UPDATE series_calcul SET nom = ?, contenu = ?, modifie_le = ? WHERE id = ? AND prof_id = ?')
            ->execute([$nom, $json, $quand, $id, $profId]);
        return $id;
    }
    if (count($siennes) >= MAX_SERIES_CALCUL_PAR_PROF) return 'trop';
    $pdo->prepare('INSERT INTO series_calcul (prof_id, nom, contenu, cree_le, modifie_le) VALUES (?, ?, ?, ?, ?)')
        ->execute([$profId, $nom, $json, time(), $quand]);
    return (int)$pdo->lastInsertId();
}

function enlever_serie_calcul(PDO $pdo, int $profId, int $id): bool
{
    return (bool)sous_verrou_du_prof($pdo, $profId, function () use ($pdo, $profId, $id): bool {
        $requete = $pdo->prepare('DELETE FROM series_calcul WHERE id = ? AND prof_id = ?');
        $requete->execute([$id, $profId]);
        return $requete->rowCount() === 1;
    });
}

// Le compte supprimé emporte ses séries.
function oublier_series_calcul_du_prof(PDO $pdo, int $profId): void
{
    if (series_calcul_disponibles($pdo)) {
        $pdo->prepare('DELETE FROM series_calcul WHERE prof_id = ?')->execute([$profId]);
    }
}
