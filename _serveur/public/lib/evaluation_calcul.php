<?php
// L'évaluation personnalisée de Défi calcul — lot 2 « le serveur »
// (18/12/2026), décisions de Gwenaël des 17 et 18/12/2026.
//
// Ce que c'est. Le professeur OUVRE une évaluation pour une classe, quand il
// veut : aucune date à saisir, aucun code de salle, aucune durée d'ouverture.
// Elle passe par trois états, qu'il change lui-même d'un geste :
//   « entrainement »  les élèves s'entraînent autant qu'ils veulent, chacun
//                     sur SA liste d'étoiles ;
//   « officielle »    l'évaluation qui compte : un passage par élève ;
//   « fermee »        plus rien n'entre ; les scores restent.
// Il peut ouvrir directement l'officielle (sans entraînement), rouvrir une
// évaluation fermée (un absent), faire repasser un élève.
//
// La liste est FIGÉE à l'ouverture (18/12/2026 : « il peut se préparer une
// semaine avant »). Deux choix : « commune » — la même liste d'étoiles pour
// toute la classe — ou « chacun » — une liste par élève. C'est la page du
// professeur qui la calcule (règle : defi_calcul_evaluation.js, avec les
// étoiles de chaque élève à cet instant) et l'envoie ; le serveur la range
// telle quelle et ne la recalcule jamais : il ne connaît ni la carte de Défi
// calcul ni la progression (il la garde sans la comprendre).
//
// Ce que le serveur sait, et ne sait pas. Il ne connaît NI les calculs NI la
// correction : il distribue des GRAINES (une par évaluation, une pour
// l'officielle, une par passage) ; l'appli tire les calculs avec le moteur de
// Défi calcul, corrige, et envoie pour chaque calcul l'étoile, le calcul
// posé, ce que l'élève a tapé, ce qui était attendu et « juste ou non ».
//
// CE QUI EST GARDÉ (décision du 18/12/2026, qui remplace pour Défi calcul la
// règle « aucune note en base » du 15/10/2026 — celle-ci reste vraie pour les
// évaluations de Défi tables, lib/evaluation.php) : les SCORES et les ERREURS,
// entraînements compris — « il faut qu'ils voient ce qu'ils savent faire, ce
// qu'ils ne savent pas faire ». Un entraînement a un « score », pas une
// « note ». Tout part avec l'évaluation (le professeur l'efface), avec l'élève,
// avec la classe (bouton, fin d'année, compte supprimé). Bornes : quarante
// passages par élève et par évaluation (le plus ancien entraînement laisse sa
// place), le détail calcul par calcul des dix derniers entraînements et du
// dernier FINI (les autres ne gardent que leur score), vingt évaluations par
// classe.
//
// Quatre tables (lib/bd.php) : evaluations_calcul (l'évaluation, son réglage,
// la liste commune), evaluations_calcul_eleves (la liste d'un élève),
// evaluations_calcul_passages (un entraînement ou l'officielle d'un élève),
// evaluations_calcul_reponses (un calcul d'un passage).

declare(strict_types=1);

require_once __DIR__ . '/bd.php';

// Les mêmes valeurs que la règle (defi_calcul_evaluation.js : SORTES,
// TAILLES, CALCULS) : un test du dépôt les compare.
const SORTES_EVALUATION_CALCUL = ['niveauPlus', 'niveau', 'etoiles'];
const TAILLES_EVALUATION_CALCUL = [20, 30, 40, 50, 60];
const CALCULS_EVALUATION_CALCUL = [10, 20, 30, 40];
const LISTES_EVALUATION_CALCUL = ['commune', 'chacun'];
// Le temps de l'officielle, en minutes, pour tout le passage ; 0 : sans limite.
const MINUTES_EVALUATION_CALCUL = [0, 5, 10, 15, 20, 30, 45, 60];
const ETAGES_EVALUATION_CALCUL = [1, 11];
const ETATS_EVALUATION_CALCUL = ['entrainement', 'officielle', 'fermee'];
const NOM_EVALUATION_CALCUL_MAX = 40;
const NOM_EVALUATION_CALCUL_DEFAUT = 'Évaluation';
// Une étoile s'écrit « A1-3 », « M11-2 », « F15-10 ».
const MOTIF_ETOILE_EVALUATION_CALCUL = '/^[A-Z]{1,3}\d{1,2}-\d{1,2}$/D';
const MAX_EVALUATIONS_CALCUL_PAR_CLASSE = 20;
const MAX_PASSAGES_EVALUATION_CALCUL = 40;
const DETAILS_GARDES_EVALUATION_CALCUL = 10;
// La marge laissée après la fin du temps de l'officielle (le dernier envoi).
const MARGE_EVALUATION_CALCUL = 15;
const TEXTE_EVALUATION_CALCUL_MAX = 200;
const REPONSE_EVALUATION_CALCUL_MAX = 60;
// Ce que Ma classe et l'appli attendent entre deux lectures, en millisecondes.
const RYTHME_EVALUATION_CALCUL_CLASSE = 4000;
const RYTHME_EVALUATION_CALCUL_ELEVE = 20000;

function evaluations_calcul_disponibles(PDO $pdo): bool
{
    static $vu = [];
    $cle = spl_object_id($pdo);
    if (!array_key_exists($cle, $vu) || $vu[$cle] === false) {
        // (Relecture Codex de #1512 : les QUATRE tables — une base à moitié
        // migrée répond 503 « mets à niveau », pas 500.)
        // (Deuxième relecture : et la colonne « actif_le », que chaque
        // écriture tient à jour.)
        $vu[$cle] = table_existe($pdo, 'evaluations_calcul') && table_existe($pdo, 'evaluations_calcul_eleves')
            && table_existe($pdo, 'evaluations_calcul_passages') && table_existe($pdo, 'evaluations_calcul_reponses')
            && colonne_existe($pdo, 'evaluations_calcul', 'actif_le');
    }
    return $vu[$cle];
}

// ----------------------------------------------------------------- le réglage

// Le réglage d'une évaluation, remis au propre ; null s'il ne convient pas.
function reglage_evaluation_calcul(mixed $brut): ?array
{
    if (!is_array($brut)) return null;
    $sorte = $brut['sorte'] ?? null;
    if (!in_array($sorte, SORTES_EVALUATION_CALCUL, true)) return null;
    $de = $brut['de'] ?? null;
    $a = $brut['a'] ?? null;
    [$min, $max] = ETAGES_EVALUATION_CALCUL;
    if (!is_int($de) || !is_int($a) || $de < $min || $a > $max || $de > $a) return null;
    $taille = $brut['taille'] ?? null;
    if (!in_array($taille, TAILLES_EVALUATION_CALCUL, true)) return null;
    $calculs = $brut['calculs'] ?? null;
    if (!in_array($calculs, CALCULS_EVALUATION_CALCUL, true)) return null;
    $liste = $brut['liste'] ?? null;
    if (!in_array($liste, LISTES_EVALUATION_CALCUL, true)) return null;
    $minutes = $brut['minutes'] ?? 20;
    if (!in_array($minutes, MINUTES_EVALUATION_CALCUL, true)) return null;
    // Lot « un seul outil » (19/12/2026, planche U-v1 validée par Gwenaël) :
    // « choix » — le professeur a coché lui-même les étoiles (« Je choisis
    // les étoiles »). Le passage pose alors TOUS les calculs demandés, chaque
    // étoile autant de fois qu'il faut (2 étoiles, 10 calculs : 5 chacune).
    // Absent des réglages d'avant ce lot : faux.
    $choix = array_key_exists('choix', $brut) ? $brut['choix'] : false;
    if (!is_bool($choix)) return null;
    $propre = ['sorte' => $sorte, 'de' => $de, 'a' => $a, 'taille' => $taille, 'calculs' => $calculs,
        'liste' => $liste, 'minutes' => $minutes];
    if ($choix) $propre['choix'] = true;
    return $propre;
}

// Le professeur a-t-il choisi lui-même les étoiles de cette évaluation ?
function evaluation_calcul_au_choix(array $evaluation): bool
{
    return ($evaluation['reglage']['choix'] ?? false) === true;
}

// Ce qu'un passage pose vraiment : une étoile tombe deux fois au plus
// (FOIS_MAX de la règle, defi_calcul_evaluation.js), donc une liste de 3
// étoiles donne 6 calculs, pas 30 ; avec les étoiles choisies par le
// professeur, tous les calculs demandés (même règle : calculsPossibles).
function total_passage_evaluation_calcul(array $evaluation, int $etoiles): int
{
    $calculs = (int)($evaluation['reglage']['calculs'] ?? 0);
    if ($etoiles < 1) return 0;
    return evaluation_calcul_au_choix($evaluation) ? $calculs : min($calculs, 2 * $etoiles);
}

function nom_evaluation_calcul(mixed $brut): string
{
    $nom = is_string($brut) ? $brut : '';
    $nom = preg_replace('/[\x00-\x1F\x7F\x{200B}-\x{200F}\x{2060}-\x{206F}]/u', '', $nom) ?? '';
    $nom = trim(preg_replace('/\s+/u', ' ', $nom) ?? '');
    $nom = mb_substr($nom, 0, NOM_EVALUATION_CALCUL_MAX);
    return $nom === '' ? NOM_EVALUATION_CALCUL_DEFAUT : $nom;
}

// Une liste d'étoiles, remise au propre : des clés bien formées, chacune une
// fois, de une à soixante ; null sinon.
function liste_evaluation_calcul(mixed $brut): ?array
{
    if (!is_array($brut) || !array_is_list($brut)) return null;
    $max = max(TAILLES_EVALUATION_CALCUL);
    if ($brut === [] || count($brut) > $max) return null;
    $cles = [];
    foreach ($brut as $cle) {
        if (!is_string($cle) || preg_match(MOTIF_ETOILE_EVALUATION_CALCUL, $cle) !== 1) return null;
        if (in_array($cle, $cles, true)) return null;
        $cles[] = $cle;
    }
    return $cles;
}

function lire_liste_evaluation_calcul(?string $json): ?array
{
    if ($json === null || $json === '') return null;
    $liste = json_decode($json, true);
    return is_array($liste) && $liste !== [] ? array_values(array_map('strval', $liste)) : null;
}

// ------------------------------------------------------------- l'évaluation

function lire_evaluation_calcul(array $ligne): array
{
    $reglage = json_decode((string)$ligne['reglage'], true);
    return [
        'id' => (int)$ligne['id'],
        'classe_id' => (int)$ligne['classe_id'],
        'prof_id' => (int)$ligne['prof_id'],
        'etat' => (string)$ligne['etat'],
        'revision' => (int)$ligne['revision'],
        'nom' => (string)$ligne['nom'],
        'reglage' => is_array($reglage) ? $reglage : [],
        'commune' => lire_liste_evaluation_calcul($ligne['commune'] === null ? null : (string)$ligne['commune']),
        'graine' => (int)$ligne['graine'],
        'graine_officielle' => $ligne['graine_officielle'] === null ? null : (int)$ligne['graine_officielle'],
        'ouvert_le' => (int)$ligne['ouvert_le'],
        'officielle_le' => $ligne['officielle_le'] === null ? null : (int)$ligne['officielle_le'],
        'fermee_le' => $ligne['fermee_le'] === null ? null : (int)$ligne['fermee_le'],
    ];
}

// L'évaluation EN COURS de la classe (entraînement ou officielle), ou null.
function evaluation_calcul_en_cours(PDO $pdo, int $classeId, bool $verrou = false): ?array
{
    $requete = $pdo->prepare("SELECT * FROM evaluations_calcul WHERE classe_id = ? AND etat <> 'fermee' ORDER BY id DESC LIMIT 1"
        . ($verrou ? pour_mise_a_jour($pdo) : ''));
    $requete->execute([$classeId]);
    $ligne = $requete->fetch();
    $requete->closeCursor();
    return $ligne === false ? null : lire_evaluation_calcul($ligne);
}

// L'évaluation RELUE SOUS VERROU, dans une transaction déjà ouverte
// (relecture Codex de #1512, constat 3). Tout ce qui écrit pour une
// évaluation — commencer, répondre, changer une liste, faire repasser,
// effacer — commence par là : l'état lu avant la transaction peut avoir
// changé (« Fermer » cliqué au même instant), celui-ci ne peut plus bouger
// jusqu'à la fin de la transaction. Et « Lancer », « Fermer », « Rouvrir »
// (des UPDATE de cette même ligne) attendent la fin de l'écriture en cours :
// après « Fermer », plus aucune réponse ne compte. Ordre des verrous,
// partout le même : la classe, puis l'évaluation, puis l'élève, puis le
// passage.
function evaluation_calcul_sous_verrou(PDO $pdo, int $id): ?array
{
    $requete = $pdo->prepare('SELECT * FROM evaluations_calcul WHERE id = ?' . pour_mise_a_jour($pdo));
    $requete->execute([$id]);
    $ligne = $requete->fetch();
    $requete->closeCursor();
    return $ligne === false ? null : lire_evaluation_calcul($ligne);
}

// Note l'instant du dernier travail dans une évaluation (deuxième relecture
// Codex, PR 1526) : chaque réponse d'un élève, chaque passage commencé,
// chaque geste du professeur. C'est ce que lit le ménage de fin d'année
// (lib/archives.php) — les réponses n'ont pas de date, et un entraînement
// repris trois semaines après son début ne se voyait pas. Toujours appelée
// dans une transaction qui tient déjà le verrou de l'évaluation.
function marquer_evaluation_calcul_active(PDO $pdo, int $evaluationId): void
{
    $pdo->prepare('UPDATE evaluations_calcul SET actif_le = ? WHERE id = ?')->execute([time(), $evaluationId]);
}

// Une évaluation de CETTE classe par son numéro, ou null.
function evaluation_calcul_de_la_classe(PDO $pdo, int $classeId, int $id): ?array
{
    $requete = $pdo->prepare('SELECT * FROM evaluations_calcul WHERE id = ? AND classe_id = ?');
    $requete->execute([$id, $classeId]);
    $ligne = $requete->fetch();
    $requete->closeCursor();
    return $ligne === false ? null : lire_evaluation_calcul($ligne);
}

// Celle que Ma classe montre : celle en cours, sinon la dernière fermée.
function evaluation_calcul_a_montrer(PDO $pdo, int $classeId): ?array
{
    $enCours = evaluation_calcul_en_cours($pdo, $classeId);
    if ($enCours !== null) return $enCours;
    $requete = $pdo->prepare('SELECT * FROM evaluations_calcul WHERE classe_id = ? ORDER BY id DESC LIMIT 1');
    $requete->execute([$classeId]);
    $ligne = $requete->fetch();
    $requete->closeCursor();
    return $ligne === false ? null : lire_evaluation_calcul($ligne);
}

// Toutes les évaluations de la classe, la plus récente d'abord : de quoi
// faire la liste « les évaluations passées » (aucune donnée d'élève).
function evaluations_calcul_de_la_classe(PDO $pdo, int $classeId): array
{
    $requete = $pdo->prepare('SELECT * FROM evaluations_calcul WHERE classe_id = ? ORDER BY id DESC');
    $requete->execute([$classeId]);
    $liste = [];
    foreach ($requete->fetchAll() as $ligne) {
        $e = lire_evaluation_calcul($ligne);
        $liste[] = ['id' => $e['id'], 'nom' => $e['nom'], 'etat' => $e['etat'], 'reglage' => $e['reglage'],
            'ouvert_le' => $e['ouvert_le'], 'officielle_le' => $e['officielle_le'], 'fermee_le' => $e['fermee_le']];
    }
    $requete->closeCursor();
    return $liste;
}

function graine_evaluation_calcul(): int
{
    // Trente et un bits : la graine tient dans une colonne entière sur les
    // deux moteurs, et dans un nombre exact côté page.
    return random_int(1, 2147483647);
}

// Les élèves de la classe, par identifiant.
function eleves_de_la_classe_evaluation_calcul(PDO $pdo, int $classeId): array
{
    $requete = $pdo->prepare("SELECT id, prenom, initiale FROM eleves WHERE classe_id = ? ORDER BY prenom = '', prenom, code");
    $requete->execute([$classeId]);
    $eleves = [];
    foreach ($requete->fetchAll() as $ligne) $eleves[(int)$ligne['id']] = $ligne;
    $requete->closeCursor();
    return $eleves;
}

function ecrire_liste_eleve_evaluation_calcul(PDO $pdo, int $evaluationId, int $eleveId, array $liste): void
{
    $json = json_encode($liste);
    if (pilote($pdo) === 'mysql') {
        $sql = 'INSERT INTO evaluations_calcul_eleves (evaluation_id, eleve_id, liste) VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE liste = VALUES(liste)';
    } else {
        $sql = 'INSERT INTO evaluations_calcul_eleves (evaluation_id, eleve_id, liste) VALUES (?, ?, ?)
                ON CONFLICT(evaluation_id, eleve_id) DO UPDATE SET liste = excluded.liste';
    }
    $pdo->prepare($sql)->execute([$evaluationId, $eleveId, $json]);
}

// Ouvre une évaluation pour la classe. $listes : identifiant d'élève => liste
// d'étoiles (déjà vérifiées, élèves de la classe). Rend l'évaluation avec
// « creee » ; ou 'deja' si une évaluation est déjà en cours pour la classe
// (deux clics, deux collègues : une seule), ou 'trop' au-delà de vingt.
// Tout se fait sous le verrou de la ligne de la classe.
function ouvrir_evaluation_calcul(PDO $pdo, int $classeId, int $profId, string $nom, array $reglage,
    bool $entrainement, ?array $commune, array $listes): array|string
{
    return avec_reprise($pdo, function () use ($pdo, $classeId, $profId, $nom, $reglage, $entrainement, $commune, $listes): array|string {
        transaction_ouvrir($pdo);
        try {
            $requete = $pdo->prepare('SELECT id FROM classes WHERE id = ?' . pour_mise_a_jour($pdo));
            $requete->execute([$classeId]);
            $existe = $requete->fetchColumn() !== false;
            $requete->closeCursor();
            if (!$existe) throw new RuntimeException("la classe n'existe plus");
            if (evaluation_calcul_en_cours($pdo, $classeId) !== null) {
                transaction_valider($pdo);
                return 'deja';
            }
            $requete = $pdo->prepare('SELECT COUNT(*) FROM evaluations_calcul WHERE classe_id = ?');
            $requete->execute([$classeId]);
            $combien = (int)$requete->fetchColumn();
            $requete->closeCursor();
            if ($combien >= MAX_EVALUATIONS_CALCUL_PAR_CLASSE) {
                transaction_valider($pdo);
                return 'trop';
            }
            $maintenant = time();
            $pdo->prepare('INSERT INTO evaluations_calcul (classe_id, prof_id, etat, revision, nom, reglage, commune, graine,
                    graine_officielle, ouvert_le, officielle_le, fermee_le, actif_le) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, NULL, ?)')
                ->execute([$classeId, $profId, $entrainement ? 'entrainement' : 'officielle', $nom, json_encode($reglage),
                    $commune === null ? null : json_encode($commune), graine_evaluation_calcul(),
                    $entrainement ? null : graine_evaluation_calcul(), $maintenant, $entrainement ? null : $maintenant, $maintenant]);
            $id = (int)$pdo->lastInsertId();
            foreach ($listes as $eleveId => $liste) {
                ecrire_liste_eleve_evaluation_calcul($pdo, $id, (int)$eleveId, $liste);
            }
            transaction_valider($pdo);
            $evaluation = evaluation_calcul_de_la_classe($pdo, $classeId, $id);
            if ($evaluation === null) throw new RuntimeException("l'évaluation n'a pas pu être ouverte");
            return $evaluation + ['creee' => true];
        } catch (Throwable $e) {
            transaction_annuler($pdo);
            throw $e;
        }
    });
}

// Change l'état : « officielle » (lancer : la graine de l'officielle est tirée
// à cet instant, personne ne peut la connaître pendant l'entraînement),
// « fermee » (fermer). Rend vrai si la ligne a changé (un seul appel
// journalise, même à dix clics).
function lancer_evaluation_calcul(PDO $pdo, array $evaluation): bool
{
    $requete = $pdo->prepare("UPDATE evaluations_calcul SET etat = 'officielle', revision = revision + 1,
        graine_officielle = ?, officielle_le = ?, actif_le = ? WHERE id = ? AND etat = 'entrainement'");
    $requete->execute([graine_evaluation_calcul(), time(), time(), $evaluation['id']]);
    return $requete->rowCount() === 1;
}

// (Deuxième relecture Codex du lot 3 : avec `$etatVu`, l'état que le
// professeur a confirmé, la fermeture ne se fait que si c'est encore celui-là
// AU MOMENT de l'écriture — un « Lancer » arrivé au même instant n'est pas
// fermé sans avoir été vu.)
function fermer_evaluation_calcul(PDO $pdo, array $evaluation, ?string $etatVu = null): bool
{
    $requete = $pdo->prepare("UPDATE evaluations_calcul SET etat = 'fermee', revision = revision + 1, fermee_le = ?, actif_le = ?
        WHERE id = ? AND etat <> 'fermee'" . ($etatVu === null ? '' : ' AND etat = ?'));
    $requete->execute($etatVu === null ? [time(), time(), $evaluation['id']] : [time(), time(), $evaluation['id'], $etatVu]);
    return $requete->rowCount() === 1;
}

// Rouvre une évaluation fermée, dans l'état où elle a été fermée (officielle
// si elle avait été lancée, entraînement sinon) : un absent, une erreur de
// clic. Refusé ('deja') si une autre évaluation est en cours pour la classe.
function rouvrir_evaluation_calcul(PDO $pdo, array $evaluation): bool|string
{
    return avec_reprise($pdo, function () use ($pdo, $evaluation): bool|string {
        transaction_ouvrir($pdo);
        try {
            $requete = $pdo->prepare('SELECT id FROM classes WHERE id = ?' . pour_mise_a_jour($pdo));
            $requete->execute([$evaluation['classe_id']]);
            $requete->fetchColumn();
            $requete->closeCursor();
            if (evaluation_calcul_en_cours($pdo, $evaluation['classe_id']) !== null) {
                transaction_valider($pdo);
                return 'deja';
            }
            // (Deuxième relecture : la réouverture efface la date de
            // fermeture — son instant à elle est noté dans « actif_le ».)
            $frais = evaluation_calcul_sous_verrou($pdo, $evaluation['id']);
            $fermeeLe = $frais === null ? null : $frais['fermee_le'];
            $requete = $pdo->prepare("UPDATE evaluations_calcul SET etat = ?, revision = revision + 1, fermee_le = NULL, actif_le = ?
                WHERE id = ? AND etat = 'fermee'");
            $requete->execute([$evaluation['graine_officielle'] === null ? 'entrainement' : 'officielle', time(), $evaluation['id']]);
            $change = $requete->rowCount() === 1;
            // (Troisième relecture Codex : fermée depuis deux minutes,
            // l'évaluation a pu donner son corrigé aux élèves. Un passage
            // resté inachevé ne se reprend alors pas à la réouverture — mêmes
            // calculs, déjà corrigés : il est clos là, et « Faire repasser »
            // en donne un neuf. Rouverte plus tôt (une fermeture par erreur),
            // personne n'a eu de corrigé : chacun reprend où il en était.
            // `$frais` : la date de fermeture relue dans cette transaction.)
            $corrigeDonne = $fermeeLe !== null
                && $fermeeLe <= time() - DELAI_CORRIGE_EVALUATION_CALCUL + MARGE_CORRIGE_EVALUATION_CALCUL;
            if ($change && $corrigeDonne && $evaluation['graine_officielle'] !== null) {
                $pdo->prepare('UPDATE evaluations_calcul_passages SET fin = ? WHERE evaluation_id = ? AND rang = 0 AND fin IS NULL')
                    ->execute([time(), $evaluation['id']]);
            }
            transaction_valider($pdo);
            return $change;
        } catch (Throwable $e) {
            transaction_annuler($pdo);
            throw $e;
        }
    });
}

// Efface une évaluation et tout ce qu'elle garde.
function effacer_evaluation_calcul(PDO $pdo, int $evaluationId): void
{
    $pdo->prepare('DELETE FROM evaluations_calcul_reponses WHERE passage_id IN (SELECT id FROM evaluations_calcul_passages WHERE evaluation_id = ?)')
        ->execute([$evaluationId]);
    $pdo->prepare('DELETE FROM evaluations_calcul_passages WHERE evaluation_id = ?')->execute([$evaluationId]);
    $pdo->prepare('DELETE FROM evaluations_calcul_eleves WHERE evaluation_id = ?')->execute([$evaluationId]);
    $pdo->prepare('DELETE FROM evaluations_calcul WHERE id = ?')->execute([$evaluationId]);
}

// « Effacer » du professeur : seulement une évaluation FERMÉE, et l'état
// est relu sous verrou dans la transaction qui efface (relecture Codex de
// #1512, constat 3 : un collègue qui la rouvrait au même instant voyait son
// évaluation rouverte effacée). La classe d'abord, comme « Rouvrir ». Rend
// vrai (effacée), 'ouverte' (elle n'est pas fermée : rien n'est effacé) ou
// faux (elle n'existe déjà plus).
function effacer_evaluation_calcul_fermee(PDO $pdo, int $classeId, int $evaluationId): bool|string
{
    return avec_reprise($pdo, function () use ($pdo, $classeId, $evaluationId): bool|string {
        transaction_ouvrir($pdo);
        try {
            $requete = $pdo->prepare('SELECT id FROM classes WHERE id = ?' . pour_mise_a_jour($pdo));
            $requete->execute([$classeId]);
            $requete->fetchColumn();
            $requete->closeCursor();
            $frais = evaluation_calcul_sous_verrou($pdo, $evaluationId);
            if ($frais === null || $frais['classe_id'] !== $classeId) {
                transaction_valider($pdo);
                return false;
            }
            if ($frais['etat'] !== 'fermee') {
                transaction_valider($pdo);
                return 'ouverte';
            }
            effacer_evaluation_calcul($pdo, $evaluationId);
            transaction_valider($pdo);
            return true;
        } catch (Throwable $e) {
            transaction_annuler($pdo);
            throw $e;
        }
    });
}

// La classe disparaît (bouton, fin d'année, compte supprimé) : ses évaluations aussi.
function oublier_evaluations_calcul_de_la_classe(PDO $pdo, int $classeId): void
{
    if (!evaluations_calcul_disponibles($pdo)) return;
    $requete = $pdo->prepare('SELECT id FROM evaluations_calcul WHERE classe_id = ?');
    $requete->execute([$classeId]);
    $ids = array_map('intval', array_column($requete->fetchAll(), 'id'));
    $requete->closeCursor();
    foreach ($ids as $id) effacer_evaluation_calcul($pdo, $id);
}

// L'élève disparaît : sa liste, ses passages, ses réponses aussi.
function oublier_evaluations_calcul_de_l_eleve(PDO $pdo, int $eleveId): void
{
    if (!evaluations_calcul_disponibles($pdo)) return;
    $pdo->prepare('DELETE FROM evaluations_calcul_reponses WHERE passage_id IN (SELECT id FROM evaluations_calcul_passages WHERE eleve_id = ?)')
        ->execute([$eleveId]);
    $pdo->prepare('DELETE FROM evaluations_calcul_passages WHERE eleve_id = ?')->execute([$eleveId]);
    $pdo->prepare('DELETE FROM evaluations_calcul_eleves WHERE eleve_id = ?')->execute([$eleveId]);
}

// Ce qui n'a plus d'élève, de classe ou d'évaluation (menage.php, par
// principe : plus rien ne devrait en laisser). Rend le nombre de lignes effacées.
function purger_evaluations_calcul_orphelines(PDO $pdo): int
{
    if (!evaluations_calcul_disponibles($pdo)) return 0;
    $efface = 0;
    foreach ([
        'DELETE FROM evaluations_calcul WHERE classe_id NOT IN (SELECT id FROM classes)',
        'DELETE FROM evaluations_calcul_eleves WHERE eleve_id NOT IN (SELECT id FROM eleves) OR evaluation_id NOT IN (SELECT id FROM evaluations_calcul)',
        'DELETE FROM evaluations_calcul_passages WHERE eleve_id NOT IN (SELECT id FROM eleves) OR evaluation_id NOT IN (SELECT id FROM evaluations_calcul)',
        'DELETE FROM evaluations_calcul_reponses WHERE passage_id NOT IN (SELECT id FROM evaluations_calcul_passages)',
    ] as $sql) {
        $requete = $pdo->prepare($sql);
        $requete->execute();
        $efface += $requete->rowCount();
    }
    return $efface;
}

// --------------------------------------------------------------- les listes

// La liste d'UN élève : la sienne s'il en a une, sinon la commune ; null si
// l'évaluation est « chacun » et qu'il n'en a pas (arrivé après l'ouverture :
// le professeur lui en donne une, evalcalcul.liste).
function liste_de_l_eleve_evaluation_calcul(PDO $pdo, array $evaluation, int $eleveId): ?array
{
    $requete = $pdo->prepare('SELECT liste FROM evaluations_calcul_eleves WHERE evaluation_id = ? AND eleve_id = ?');
    $requete->execute([$evaluation['id'], $eleveId]);
    $json = $requete->fetchColumn();
    $requete->closeCursor();
    $propre = $json === false ? null : lire_liste_evaluation_calcul((string)$json);
    return $propre ?? $evaluation['commune'];
}

// Donne (ou remplace) la liste d'un élève, tant que l'évaluation n'est pas
// fermée. $liste null : il reprend la liste commune.
//
// Relecture Codex de #1512 (constat 2) : tout se décide SOUS VERROU, et la
// liste d'un élève ne change plus sous ses pieds —
//   - il a commencé son officielle : refusé ('commence'). Sa liste est celle
//     avec laquelle ses calculs ont été tirés ; pour lui en donner une autre,
//     « Faire repasser » d'abord ;
//   - il a un entraînement en route : cet entraînement est clos en l'état
//     (son score reste), le suivant se fera avec la nouvelle liste. Avant, le
//     calcul affiché était refusé (« pas dans ta liste »).
// Rend vrai, ou la raison : 'fermee', 'commune' (pas de liste commune à
// reprendre), 'commence'.
function donner_liste_evaluation_calcul(PDO $pdo, array $evaluation, int $eleveId, ?array $liste): bool|string
{
    return avec_reprise($pdo, function () use ($pdo, $evaluation, $eleveId, $liste): bool|string {
        transaction_ouvrir($pdo);
        try {
            $frais = evaluation_calcul_sous_verrou($pdo, $evaluation['id']);
            $raison = null;
            if ($frais === null || $frais['etat'] === 'fermee') $raison = 'fermee';
            elseif ($liste === null && $frais['commune'] === null) $raison = 'commune';
            else {
                $requete = $pdo->prepare('SELECT id, rang, fin FROM evaluations_calcul_passages WHERE evaluation_id = ? AND eleve_id = ?'
                    . pour_mise_a_jour($pdo));
                $requete->execute([$frais['id'], $eleveId]);
                $passages = $requete->fetchAll();
                $requete->closeCursor();
                foreach ($passages as $p) if ((int)$p['rang'] === 0) $raison = 'commence';
            }
            // La MÊME liste renvoyée (deuxième relecture Codex : un réseau
            // qui répond mal, le professeur recommence) : rien ne change,
            // l'entraînement en route de l'élève continue.
            if ($frais !== null && $frais['etat'] !== 'fermee' && ($liste !== null || $frais['commune'] !== null)) {
                $requete = $pdo->prepare('SELECT liste FROM evaluations_calcul_eleves WHERE evaluation_id = ? AND eleve_id = ?');
                $requete->execute([$frais['id'], $eleveId]);
                $json = $requete->fetchColumn();
                $requete->closeCursor();
                $propre = $json === false ? null : lire_liste_evaluation_calcul((string)$json);
                if ($liste === $propre) {
                    transaction_valider($pdo);
                    return true;
                }
            }
            if ($raison !== null) {
                transaction_valider($pdo);
                return $raison;
            }
            foreach ($passages as $p) {
                if ($p['fin'] === null) {
                    $pdo->prepare('UPDATE evaluations_calcul_passages SET fin = ? WHERE id = ? AND fin IS NULL')->execute([time(), (int)$p['id']]);
                }
            }
            if ($liste === null) {
                $pdo->prepare('DELETE FROM evaluations_calcul_eleves WHERE evaluation_id = ? AND eleve_id = ?')
                    ->execute([$frais['id'], $eleveId]);
            } else {
                ecrire_liste_eleve_evaluation_calcul($pdo, $frais['id'], $eleveId, $liste);
            }
            $pdo->prepare('UPDATE evaluations_calcul SET revision = revision + 1, actif_le = ? WHERE id = ?')->execute([time(), $frais['id']]);
            transaction_valider($pdo);
            return true;
        } catch (Throwable $e) {
            transaction_annuler($pdo);
            throw $e;
        }
    });
}

// -------------------------------------------------------------- les passages

function lire_passage_evaluation_calcul(array $ligne): array
{
    return [
        'id' => (int)$ligne['id'],
        'evaluation_id' => (int)$ligne['evaluation_id'],
        'eleve_id' => (int)$ligne['eleve_id'],
        'rang' => (int)$ligne['rang'],
        'sorte' => (int)$ligne['rang'] === 0 ? 'officielle' : 'entrainement',
        'graine' => (int)$ligne['graine'],
        'debut' => (int)$ligne['debut'],
        'fin' => $ligne['fin'] === null ? null : (int)$ligne['fin'],
        'repondues' => (int)$ligne['repondues'],
        'justes' => (int)$ligne['justes'],
        'total' => (int)$ligne['total'],
    ];
}

// Les passages d'un élève à une évaluation, du plus ancien au plus récent
// (l'officielle, rang 0, vient en tête).
function passages_evaluation_calcul_de_l_eleve(PDO $pdo, int $evaluationId, int $eleveId): array
{
    $requete = $pdo->prepare('SELECT * FROM evaluations_calcul_passages WHERE evaluation_id = ? AND eleve_id = ? ORDER BY rang');
    $requete->execute([$evaluationId, $eleveId]);
    $passages = array_map('lire_passage_evaluation_calcul', $requete->fetchAll());
    $requete->closeCursor();
    return $passages;
}

// Le temps de l'officielle est-il passé pour ce passage ?
function temps_evaluation_calcul_ecoule(array $evaluation, array $passage, ?int $maintenant = null): bool
{
    $minutes = (int)($evaluation['reglage']['minutes'] ?? 0);
    if ($passage['sorte'] !== 'officielle' || $minutes === 0) return false;
    return ($maintenant ?? time()) > $passage['debut'] + $minutes * 60 + MARGE_EVALUATION_CALCUL;
}

// Un passage peut-il encore recevoir une réponse ?
function passage_evaluation_calcul_ouvert(array $evaluation, array $passage): bool
{
    if ($passage['fin'] !== null || $passage['repondues'] >= $passage['total']) return false;
    if ($passage['sorte'] === 'officielle') {
        return $evaluation['etat'] === 'officielle' && !temps_evaluation_calcul_ecoule($evaluation, $passage);
    }
    return $evaluation['etat'] === 'entrainement';
}

// Le dernier entraînement FINI (tous ses calculs répondus) d'une liste de
// passages rangée du plus ancien au plus récent ; null s'il n'y en a pas.
// (Relecture Codex du lot « un seul outil », 19/12/2026 : « la dernière fois »
// se perdait après cinq entraînements arrêtés en route.)
function dernier_entrainement_fini_evaluation_calcul(array $passages): ?array
{
    foreach (array_reverse($passages) as $p) {
        if ($p['rang'] > 0 && $p['fin'] !== null && $p['repondues'] >= $p['total']) return $p;
    }
    return null;
}

// Le ménage d'un élève avant un nouvel entraînement : les entraînements
// laissés vides s'en vont ; au-delà de quarante passages le plus ancien
// entraînement laisse sa place ; le détail des entraînements au-delà des dix
// derniers s'efface (leur score reste). Le dernier entraînement FINI garde sa
// place et son détail : l'élève y lit ses étoiles de « la dernière fois ».
function ranger_passages_evaluation_calcul(PDO $pdo, int $evaluationId, int $eleveId): void
{
    $passages = passages_evaluation_calcul_de_l_eleve($pdo, $evaluationId, $eleveId);
    $entrainements = array_values(array_filter($passages, fn($p) => $p['sorte'] === 'entrainement'));
    $effacer = [];
    $gardes = [];
    foreach ($entrainements as $p) {
        if ($p['repondues'] === 0) $effacer[] = $p['id']; else $gardes[] = $p;
    }
    // La place du nouveau ET celle de l'officielle (relecture Codex de
    // #1512, constat 5 : quarante entraînements puis l'officielle faisaient
    // quarante et une lignes) : trente-huit entraînements gardés au plus.
    $fini = dernier_entrainement_fini_evaluation_calcul($gardes);
    while (count($gardes) > MAX_PASSAGES_EVALUATION_CALCUL - 2) {
        $rang = $fini !== null && $gardes[0]['id'] === $fini['id'] ? 1 : 0;
        $effacer[] = array_splice($gardes, $rang, 1)[0]['id'];
    }
    foreach ($effacer as $id) {
        $pdo->prepare('DELETE FROM evaluations_calcul_reponses WHERE passage_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM evaluations_calcul_passages WHERE id = ?')->execute([$id]);
    }
    // Le nouveau sera le dixième détail gardé.
    $sansDetail = array_slice($gardes, 0, max(0, count($gardes) - (DETAILS_GARDES_EVALUATION_CALCUL - 1)));
    foreach ($sansDetail as $p) {
        if ($fini !== null && $p['id'] === $fini['id']) continue;
        $pdo->prepare('DELETE FROM evaluations_calcul_reponses WHERE passage_id = ?')->execute([$p['id']]);
    }
}

// « Je commence » : un entraînement de plus, ou L'officielle (une seule). La
// graine du passage est tirée par le SERVEUR. Rend le passage ; ou une
// raison : 'ferme' (ce n'est pas le moment), 'liste' (l'élève n'a pas de
// liste), 'parti' (l'élève n'existe plus). Un second « Je commence »
// l'officielle rend la même ; un entraînement resté sans réponse est repris
// tel quel (double clic, autre appareil), un entraînement entamé est clos et
// un nouveau commence. La clé unique (évaluation, élève, rang) départage deux
// appels simultanés.
function commencer_evaluation_calcul(PDO $pdo, array $evaluation, int $eleveId, string $sorte): array|string
{
    if ($sorte === 'officielle' ? $evaluation['etat'] !== 'officielle' : $evaluation['etat'] !== 'entrainement') return 'ferme';
    return avec_reprise($pdo, function () use ($pdo, $evaluation, $eleveId, $sorte): array|string {
        transaction_ouvrir($pdo);
        try {
            // L'évaluation relue sous verrou (relecture Codex de #1512,
            // constat 3) : fermée, lancée ou effacée entre-temps, rien ne
            // commence.
            $evaluation = evaluation_calcul_sous_verrou($pdo, $evaluation['id']);
            if ($evaluation === null
                || ($sorte === 'officielle' ? $evaluation['etat'] !== 'officielle' : $evaluation['etat'] !== 'entrainement')) {
                transaction_valider($pdo);
                return 'ferme';
            }
            $liste = liste_de_l_eleve_evaluation_calcul($pdo, $evaluation, $eleveId);
            if ($liste === null) {
                transaction_valider($pdo);
                return 'liste';
            }
            // Ce que le passage posera VRAIMENT (relecture Codex du lot 3) :
            // une étoile tombe deux fois au plus (FOIS_MAX de la règle,
            // defi_calcul_evaluation.js), donc une liste de 3 étoiles donne
            // 6 calculs, pas 30 — et le score se lit « 6 sur 6 ».
            $total = total_passage_evaluation_calcul($evaluation, count($liste));
            // L'élève sous verrou : supprimé entre-temps, rien n'est écrit
            // (même règle que lib/cours.php).
            $requete = $pdo->prepare('SELECT id FROM eleves WHERE id = ?' . pour_mise_a_jour($pdo));
            $requete->execute([$eleveId]);
            $existe = $requete->fetchColumn() !== false;
            $requete->closeCursor();
            if (!$existe) {
                transaction_valider($pdo);
                return 'parti';
            }
            $passages = passages_evaluation_calcul_de_l_eleve($pdo, $evaluation['id'], $eleveId);
            $rang = 0;
            if ($sorte === 'officielle') {
                foreach ($passages as $p) {
                    if ($p['rang'] === 0) {
                        transaction_valider($pdo);
                        return $p;
                    }
                }
            } else {
                $dernier = null;
                foreach ($passages as $p) if ($p['rang'] > 0) $dernier = $p;
                if ($dernier !== null && $dernier['fin'] === null && $dernier['repondues'] === 0) {
                    transaction_valider($pdo);
                    return $dernier;
                }
                if ($dernier !== null && $dernier['fin'] === null) {
                    $pdo->prepare('UPDATE evaluations_calcul_passages SET fin = ? WHERE id = ?')->execute([time(), $dernier['id']]);
                }
                $rang = $dernier === null ? 1 : $dernier['rang'] + 1;
                ranger_passages_evaluation_calcul($pdo, $evaluation['id'], $eleveId);
            }
            $pdo->prepare('INSERT INTO evaluations_calcul_passages (evaluation_id, eleve_id, rang, graine, debut, fin, repondues, justes, total)
                    VALUES (?, ?, ?, ?, ?, NULL, 0, 0, ?)')
                ->execute([$evaluation['id'], $eleveId, $rang, graine_evaluation_calcul(), time(), $total]);
            $id = (int)$pdo->lastInsertId();
            marquer_evaluation_calcul_active($pdo, $evaluation['id']);
            transaction_valider($pdo);
            $requete = $pdo->prepare('SELECT * FROM evaluations_calcul_passages WHERE id = ?');
            $requete->execute([$id]);
            $ligne = $requete->fetch();
            $requete->closeCursor();
            if ($ligne === false) throw new RuntimeException("le passage n'a pas pu être créé");
            return lire_passage_evaluation_calcul($ligne);
        } catch (PDOException $e) {
            transaction_annuler($pdo);
            if (!doublon($e)) throw $e;
            // Deux « Je commence » au même instant : le premier a écrit, on rend le sien.
            $passages = passages_evaluation_calcul_de_l_eleve($pdo, $evaluation['id'], $eleveId);
            if ($sorte === 'officielle') {
                foreach ($passages as $p) if ($p['rang'] === 0) return $p;
            } elseif ($passages !== []) {
                $dernier = end($passages);
                if ($dernier['rang'] > 0) return $dernier;
            }
            throw $e;
        } catch (Throwable $e) {
            transaction_annuler($pdo);
            throw $e;
        }
    });
}

// Le passage d'un élève par son numéro (jamais celui d'un autre), ou null.
function passage_evaluation_calcul(PDO $pdo, int $evaluationId, int $eleveId, int $passageId): ?array
{
    $requete = $pdo->prepare('SELECT * FROM evaluations_calcul_passages WHERE id = ? AND evaluation_id = ? AND eleve_id = ?');
    $requete->execute([$passageId, $evaluationId, $eleveId]);
    $ligne = $requete->fetch();
    $requete->closeCursor();
    return $ligne === false ? null : lire_passage_evaluation_calcul($ligne);
}

function texte_court_evaluation_calcul(mixed $brut, int $max): ?string
{
    if (!is_string($brut)) return null;
    $texte = preg_replace('/[\x00-\x1F\x7F\x{200B}-\x{200F}\x{2060}-\x{206F}]/u', '', $brut);
    if ($texte === null) return null;
    return mb_substr(trim($texte), 0, $max);
}

// Une réponse reçue, remise au propre ; null si elle est mal formée.
// {numero, cle, texte, reponse, attendu, juste, dixiemes}
function reponse_evaluation_calcul(array $corps): ?array
{
    $numero = $corps['numero'] ?? null;
    if (!is_int($numero) || $numero < 1 || $numero > max(CALCULS_EVALUATION_CALCUL)) return null;
    $cle = $corps['cle'] ?? null;
    if (!is_string($cle) || preg_match(MOTIF_ETOILE_EVALUATION_CALCUL, $cle) !== 1) return null;
    $texte = texte_court_evaluation_calcul($corps['texte'] ?? null, TEXTE_EVALUATION_CALCUL_MAX);
    $reponse = texte_court_evaluation_calcul($corps['reponse'] ?? null, REPONSE_EVALUATION_CALCUL_MAX);
    $attendu = texte_court_evaluation_calcul($corps['attendu'] ?? null, REPONSE_EVALUATION_CALCUL_MAX);
    if ($texte === null || $texte === '' || $reponse === null || $attendu === null) return null;
    if (!is_bool($corps['juste'] ?? null)) return null;
    $dixiemes = $corps['dixiemes'] ?? 0;
    if (!is_int($dixiemes)) return null;
    return ['numero' => $numero, 'cle' => $cle, 'texte' => $texte, 'reponse' => $reponse, 'attendu' => $attendu,
        'juste' => $corps['juste'], 'dixiemes' => max(0, min(999999, $dixiemes))];
}

// Range la réponse au calcul n° numero d'un passage — SEULEMENT le suivant,
// une seule fois (clé unique passage × numéro : la première arrivée reste, un
// double envoi ne change rien et ne compte pas deux fois). L'étoile doit être
// dans la liste de l'élève. Le dernier calcul clôt le passage. Rend 'ok',
// 'deja' (double envoi : rien ne change), 'ordre' (ce n'est pas le suivant),
// 'etoile' (pas dans sa liste) ou 'ferme'.
function repondre_evaluation_calcul(PDO $pdo, array $evaluation, array $passage, array $liste, array $reponse): string
{
    return avec_reprise($pdo, function () use ($pdo, $evaluation, $passage, $liste, $reponse): string {
        transaction_ouvrir($pdo);
        try {
            // L'évaluation relue sous verrou (relecture Codex de #1512,
            // constat 3) : « Fermer » ou « Lancer » cliqué au même instant
            // attend la fin de cette écriture, ou passe avant elle — et alors
            // cette réponse ne compte pas.
            $evaluation = evaluation_calcul_sous_verrou($pdo, $evaluation['id']);
            if ($evaluation === null) {
                transaction_valider($pdo);
                return 'ferme';
            }
            $requete = $pdo->prepare('SELECT * FROM evaluations_calcul_passages WHERE id = ?' . pour_mise_a_jour($pdo));
            $requete->execute([$passage['id']]);
            $ligne = $requete->fetch();
            $requete->closeCursor();
            if ($ligne === false) {
                transaction_valider($pdo);
                return 'ferme';
            }
            $frais = lire_passage_evaluation_calcul($ligne);
            if ($reponse['numero'] <= $frais['repondues']) {
                transaction_valider($pdo);
                return 'deja';
            }
            if (!passage_evaluation_calcul_ouvert($evaluation, $frais)) {
                transaction_valider($pdo);
                return 'ferme';
            }
            if ($reponse['numero'] !== $frais['repondues'] + 1) {
                transaction_valider($pdo);
                return 'ordre';
            }
            // L'étoile se vérifie APRÈS l'état du passage (relecture Codex de
            // #1512, constat 2) : un passage clos répond « terminé », jamais
            // « pas dans ta liste » pour un calcul que l'élève a sous les yeux.
            if (!in_array($reponse['cle'], $liste, true)) {
                transaction_valider($pdo);
                return 'etoile';
            }
            $pdo->prepare('INSERT INTO evaluations_calcul_reponses (passage_id, numero, cle, texte, reponse, attendu, juste, dixiemes)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([$frais['id'], $reponse['numero'], $reponse['cle'], $reponse['texte'], $reponse['reponse'],
                    $reponse['attendu'], $reponse['juste'] ? 1 : 0, $reponse['dixiemes']]);
            $dernier = $reponse['numero'] >= $frais['total'];
            $pdo->prepare('UPDATE evaluations_calcul_passages SET repondues = repondues + 1, justes = justes + ?, fin = ? WHERE id = ?')
                ->execute([$reponse['juste'] ? 1 : 0, $dernier ? time() : null, $frais['id']]);
            marquer_evaluation_calcul_active($pdo, $evaluation['id']);
            transaction_valider($pdo);
            return 'ok';
        } catch (PDOException $e) {
            transaction_annuler($pdo);
            if (doublon($e)) return 'deja';
            throw $e;
        } catch (Throwable $e) {
            transaction_annuler($pdo);
            throw $e;
        }
    });
}

// « J'arrête » / « J'ai fini » : le passage est clos en l'état.
function finir_evaluation_calcul(PDO $pdo, array $passage): void
{
    $pdo->prepare('UPDATE evaluations_calcul_passages SET fin = ? WHERE id = ? AND fin IS NULL')->execute([time(), $passage['id']]);
}

// « Faire repasser » : l'officielle d'un élève est effacée, il recommence
// avec une autre graine. Seulement pendant l'officielle. Rend vrai si un
// passage a été effacé.
// (Deuxième relecture Codex du lot 3 : avec `$passageId`, le passage que le
// professeur a vu en confirmant, rien n'est effacé si l'élève en a déjà un
// autre — il a déjà recommencé, depuis un autre onglet du professeur.)
function faire_repasser_evaluation_calcul(PDO $pdo, array $evaluation, int $eleveId, ?int $passageId = null): bool
{
    // Une seule transaction, l'état relu sous verrou (relecture Codex de
    // #1512, constat 3) : une réponse qui arrive au même instant passe avant
    // (elle part avec le passage) ou après (son passage n'existe plus, elle
    // est refusée) ; plus de réponse orpheline.
    return avec_reprise($pdo, function () use ($pdo, $evaluation, $eleveId, $passageId): bool {
        transaction_ouvrir($pdo);
        try {
            $frais = evaluation_calcul_sous_verrou($pdo, $evaluation['id']);
            if ($frais === null || $frais['etat'] !== 'officielle') {
                transaction_valider($pdo);
                return false;
            }
            $requete = $pdo->prepare('SELECT id FROM evaluations_calcul_passages WHERE evaluation_id = ? AND eleve_id = ? AND rang = 0'
                . pour_mise_a_jour($pdo));
            $requete->execute([$frais['id'], $eleveId]);
            $id = $requete->fetchColumn();
            $requete->closeCursor();
            if ($id === false || ($passageId !== null && (int)$id !== $passageId)) {
                transaction_valider($pdo);
                return false;
            }
            $pdo->prepare('DELETE FROM evaluations_calcul_reponses WHERE passage_id = ?')->execute([(int)$id]);
            $pdo->prepare('DELETE FROM evaluations_calcul_passages WHERE id = ?')->execute([(int)$id]);
            $pdo->prepare('UPDATE evaluations_calcul SET revision = revision + 1, actif_le = ? WHERE id = ?')->execute([time(), $frais['id']]);
            transaction_valider($pdo);
            return true;
        } catch (Throwable $e) {
            transaction_annuler($pdo);
            throw $e;
        }
    });
}

// Les réponses de passages, groupées par passage.
function reponses_evaluation_calcul(PDO $pdo, array $passageIds): array
{
    $parPassage = [];
    foreach (array_chunk(array_values(array_unique($passageIds)), 400) as $paquet) {
        $marques = implode(',', array_fill(0, count($paquet), '?'));
        $requete = $pdo->prepare("SELECT passage_id, numero, cle, texte, reponse, attendu, juste, dixiemes
            FROM evaluations_calcul_reponses WHERE passage_id IN ($marques) ORDER BY passage_id, numero");
        $requete->execute($paquet);
        foreach ($requete->fetchAll() as $ligne) {
            $parPassage[(int)$ligne['passage_id']][] = [
                'numero' => (int)$ligne['numero'], 'cle' => (string)$ligne['cle'], 'texte' => (string)$ligne['texte'],
                'reponse' => (string)$ligne['reponse'], 'attendu' => (string)$ligne['attendu'],
                'juste' => (int)$ligne['juste'] === 1, 'dixiemes' => (int)$ligne['dixiemes'],
            ];
        }
        $requete->closeCursor();
    }
    return $parPassage;
}

// Où en est un passage, en un mot.
function etat_passage_evaluation_calcul(array $evaluation, array $passage): string
{
    if ($passage['repondues'] >= $passage['total']) return 'fini';
    if (passage_evaluation_calcul_ouvert($evaluation, $passage)) return 'en-cours';
    // Clos avant le dernier calcul : arrêté par l'élève, temps écoulé, ou
    // évaluation passée à l'état suivant.
    return 'close';
}

function resume_passage_evaluation_calcul(array $evaluation, array $passage): array
{
    return ['id' => $passage['id'], 'sorte' => $passage['sorte'], 'debut' => $passage['debut'], 'fin' => $passage['fin'],
        'etat' => etat_passage_evaluation_calcul($evaluation, $passage),
        'repondues' => $passage['repondues'], 'justes' => $passage['justes'], 'total' => $passage['total']];
}

// ------------------------------------------------------ ce que chacun reçoit

// (Lot « un seul outil », relecture Codex.) L'évaluation que CET élève peut
// voir, ou null. Une évaluation « Je choisis les étoiles » est cachée :
//  - à une page d'élève qui ne dit pas connaître ce lot ($saitChoix faux :
//    un onglet resté sur l'ancienne page poserait 2 calculs par étoile au
//    plus et clorait une évaluation de 10 calculs au bout de 4) ;
//  - à un élève qui n'est pas concerné (« Quelques élèves » : pas de liste
//    pour lui) — ni le nom de l'évaluation ni son état ne lui sont donnés.
// Les autres évaluations ne changent pas.
function evaluation_calcul_pour_cet_eleve(PDO $pdo, ?array $evaluation, int $eleveId, bool $saitChoix): ?array
{
    if ($evaluation === null || !evaluation_calcul_au_choix($evaluation)) return $evaluation;
    if (!$saitChoix) return null;
    $liste = liste_de_l_eleve_evaluation_calcul($pdo, $evaluation, $eleveId);
    return $liste === null || $liste === [] ? null : $evaluation;
}

// Ce que l'ÉLÈVE reçoit : l'état, SA liste, SES passages (scores), le détail
// de son passage en cours (pour reprendre) et ses erreurs récentes. Jamais
// le score d'un autre, jamais la graine de l'officielle avant qu'elle soit lancée.
function etat_evaluation_calcul_pour_l_eleve(PDO $pdo, array $evaluation, int $eleveId): array
{
    $liste = liste_de_l_eleve_evaluation_calcul($pdo, $evaluation, $eleveId);
    $passages = passages_evaluation_calcul_de_l_eleve($pdo, $evaluation['id'], $eleveId);
    $enCours = null;
    foreach ($passages as $p) {
        if (passage_evaluation_calcul_ouvert($evaluation, $p)) $enCours = $p;
    }
    // Le détail : le passage en cours, et les cinq derniers passages clos
    // (ce qu'il a raté, pour le retravailler).
    $clos = array_values(array_filter($passages, fn($p) => $enCours === null || $p['id'] !== $enCours['id']));
    usort($clos, fn($a, $b) => $a['debut'] <=> $b['debut'] ?: $a['id'] <=> $b['id']);
    $recents = array_slice($clos, -5);
    $ids = array_map(fn($p) => $p['id'], $recents);
    if ($enCours !== null) $ids[] = $enCours['id'];
    $fini = dernier_entrainement_fini_evaluation_calcul($clos);
    if ($fini !== null && !in_array($fini['id'], $ids, true)) $ids[] = $fini['id'];
    $reponses = $ids === [] ? [] : reponses_evaluation_calcul($pdo, $ids);
    // (Décision de Gwenaël du 18/12 : le corrigé de l'OFFICIELLE n'est donné
    // qu'après la fermeture par le professeur — corrige_evaluation_calcul_pour_l_eleve.
    // Tant qu'elle est en cours pour la classe, l'élève n'a que son score :
    // personne ne peut souffler une bonne réponse.)
    $erreurs = [];
    foreach ($recents as $p) {
        if ($p['rang'] === 0) continue;
        foreach ($reponses[$p['id']] ?? [] as $r) {
            if (!$r['juste']) {
                $erreurs[] = ['passage' => $p['id'], 'cle' => $r['cle'], 'texte' => $r['texte'], 'reponse' => $r['reponse'], 'attendu' => $r['attendu']];
            }
        }
    }
    // (Lot « un seul outil » : son dernier entraînement fini, étoile par
    // étoile — « Soustraire : 4 justes sur 5 la dernière fois ».)
    $parEtoile = [];
    foreach ($fini === null ? [] : ($reponses[$fini['id']] ?? []) as $x) {
        $cle = (string)$x['cle'];
        $parEtoile[$cle] ??= ['cle' => $cle, 'justes' => 0, 'posees' => 0];
        $parEtoile[$cle]['posees'] += 1;
        if ($x['juste']) $parEtoile[$cle]['justes'] += 1;
    }
    $r = $evaluation['reglage'];
    return [
        'id' => $evaluation['id'],
        'etat' => $evaluation['etat'],
        'revision' => $evaluation['revision'],
        'nom' => $evaluation['nom'],
        'choix' => evaluation_calcul_au_choix($evaluation),
        'dernier' => array_values($parEtoile),
        'calculs' => (int)($r['calculs'] ?? 0),
        'minutes' => (int)($r['minutes'] ?? 0),
        'commune' => ($r['liste'] ?? '') === 'commune',
        'liste' => $liste,
        'graine_officielle' => $evaluation['etat'] === 'officielle' ? $evaluation['graine_officielle'] : null,
        'passages' => array_map(fn($p) => resume_passage_evaluation_calcul($evaluation, $p), $passages),
        'en_cours' => $enCours === null ? null : [
            'id' => $enCours['id'], 'sorte' => $enCours['sorte'], 'graine' => $enCours['graine'],
            'ecoule' => max(0, time() - $enCours['debut']),
            'reponses' => array_map(fn($x) => ['numero' => $x['numero'], 'cle' => $x['cle'], 'juste' => $x['juste']], $reponses[$enCours['id']] ?? []),
        ],
        'erreurs' => $erreurs,
    ];
}

// Le CORRIGÉ de l'évaluation, pour l'élève, une fois que le professeur l'a
// fermée (décision de Gwenaël du 18/12) : son score, et ses erreurs (le
// calcul posé, sa réponse, la bonne) pour les retravailler. La dernière
// évaluation lancée puis fermée de sa classe, s'il l'a passée, pendant
// JOURS_CORRIGE_EVALUATION_CALCUL jours ; null sinon, et null dès qu'une
// autre évaluation est en cours (c'est elle que la page montre). Jamais rien
// d'un autre élève.
const JOURS_CORRIGE_EVALUATION_CALCUL = 15;
// Le corrigé n'est donné que deux minutes après la fermeture : une fermeture
// par erreur, rouverte tout de suite, ne l'a montré à personne, et les
// élèves reprennent leur passage. Passé ce délai (dix secondes de marge),
// « Rouvrir » clôt les passages inachevés (rouvrir_evaluation_calcul).
const DELAI_CORRIGE_EVALUATION_CALCUL = 120;
const MARGE_CORRIGE_EVALUATION_CALCUL = 10;

function corrige_evaluation_calcul_pour_l_eleve(PDO $pdo, int $classeId, int $eleveId, ?int $maintenant = null): ?array
{
    // (Troisième relecture Codex : la dernière FERMÉE, pas le plus grand
    // numéro — une ancienne évaluation rouverte puis refermée est la dernière.)
    $requete = $pdo->prepare("SELECT * FROM evaluations_calcul WHERE classe_id = ? AND etat = 'fermee'
        AND officielle_le IS NOT NULL AND fermee_le IS NOT NULL ORDER BY fermee_le DESC, id DESC LIMIT 1");
    $requete->execute([$classeId]);
    $ligne = $requete->fetch();
    $requete->closeCursor();
    if ($ligne === false) return null;
    $evaluation = lire_evaluation_calcul($ligne);
    $limite = ($maintenant ?? time()) - JOURS_CORRIGE_EVALUATION_CALCUL * 86400;
    if ($evaluation['fermee_le'] === null || $evaluation['fermee_le'] < $limite) return null;
    if ($evaluation['fermee_le'] > ($maintenant ?? time()) - DELAI_CORRIGE_EVALUATION_CALCUL) return null;
    $officielle = null;
    foreach (passages_evaluation_calcul_de_l_eleve($pdo, $evaluation['id'], $eleveId) as $p) {
        if ($p['rang'] === 0) $officielle = $p;
    }
    if ($officielle === null) return null;
    $erreurs = [];
    foreach (reponses_evaluation_calcul($pdo, [$officielle['id']])[$officielle['id']] ?? [] as $r) {
        if (!$r['juste']) {
            $erreurs[] = ['cle' => $r['cle'], 'texte' => $r['texte'], 'reponse' => $r['reponse'], 'attendu' => $r['attendu']];
        }
    }
    return ['id' => $evaluation['id'], 'nom' => $evaluation['nom'], 'justes' => $officielle['justes'],
        'total' => $officielle['total'], 'erreurs' => $erreurs];
}

// Ce que MA CLASSE reçoit en boucle : l'évaluation, et pour chaque élève s'il
// a une liste, ses entraînements (combien, le dernier score, le meilleur) et
// son officielle (où il en est, son score). Pour l'officielle, les étoiles
// les plus ratées de la classe. Les prénoms vont au professeur en écriture ;
// jamais un code, jamais une graine.
function etat_evaluation_calcul_pour_la_classe(PDO $pdo, array $evaluation): array
{
    $eleves = eleves_de_la_classe_evaluation_calcul($pdo, $evaluation['classe_id']);
    $requete = $pdo->prepare('SELECT eleve_id, liste FROM evaluations_calcul_eleves WHERE evaluation_id = ?');
    $requete->execute([$evaluation['id']]);
    $propres = [];
    foreach ($requete->fetchAll() as $ligne) {
        $liste = lire_liste_evaluation_calcul((string)$ligne['liste']);
        if ($liste !== null) $propres[(int)$ligne['eleve_id']] = count($liste);
    }
    $requete->closeCursor();
    $requete = $pdo->prepare('SELECT * FROM evaluations_calcul_passages WHERE evaluation_id = ? ORDER BY eleve_id, rang');
    $requete->execute([$evaluation['id']]);
    $parEleve = [];
    $officielles = [];
    foreach ($requete->fetchAll() as $ligne) {
        $p = lire_passage_evaluation_calcul($ligne);
        $parEleve[$p['eleve_id']][] = $p;
        if ($p['rang'] === 0) $officielles[] = $p['id'];
    }
    $requete->closeCursor();
    $communeTaille = $evaluation['commune'] === null ? null : count($evaluation['commune']);
    $lignes = [];
    $compte = ['entraines' => 0, 'commences' => 0, 'finis' => 0];
    foreach ($eleves as $id => $eleve) {
        $entrainements = array_values(array_filter($parEleve[$id] ?? [], fn($p) => $p['rang'] > 0 && $p['repondues'] > 0));
        $officielle = null;
        foreach ($parEleve[$id] ?? [] as $p) if ($p['rang'] === 0) $officielle = $p;
        $dernier = $entrainements === [] ? null : end($entrainements);
        $meilleur = null;
        foreach ($entrainements as $p) {
            if ($p['repondues'] >= $p['total'] && ($meilleur === null || $p['justes'] > $meilleur['justes'])) $meilleur = $p;
        }
        if ($entrainements !== []) $compte['entraines'] += 1;
        if ($officielle !== null) $compte['commences'] += 1;
        if ($officielle !== null && etat_passage_evaluation_calcul($evaluation, $officielle) !== 'en-cours') $compte['finis'] += 1;
        $lignes[] = [
            'id' => $id,
            'prenom' => (string)$eleve['prenom'],
            'initiale' => (string)$eleve['initiale'],
            // Le nombre d'étoiles de SA liste ; « propre » : une liste à lui.
            'liste' => $propres[$id] ?? $communeTaille,
            'propre' => isset($propres[$id]),
            'entrainements' => count($entrainements),
            'dernier' => $dernier === null ? null : resume_passage_evaluation_calcul($evaluation, $dernier),
            'meilleur' => $meilleur === null ? null : ['justes' => $meilleur['justes'], 'total' => $meilleur['total']],
            'officielle' => $officielle === null ? null : resume_passage_evaluation_calcul($evaluation, $officielle),
        ];
    }
    // Les étoiles de l'officielle : combien de fois posée, combien de fois ratée.
    $etoiles = [];
    foreach (array_chunk($officielles, 400) as $paquet) {
        $marques = implode(',', array_fill(0, count($paquet), '?'));
        $requete = $pdo->prepare("SELECT cle, COUNT(*) AS posees, SUM(1 - juste) AS ratees FROM evaluations_calcul_reponses
            WHERE passage_id IN ($marques) GROUP BY cle");
        $requete->execute($paquet);
        foreach ($requete->fetchAll() as $ligne) {
            $cle = (string)$ligne['cle'];
            $etoiles[$cle] = ['cle' => $cle, 'posees' => ($etoiles[$cle]['posees'] ?? 0) + (int)$ligne['posees'],
                'ratees' => ($etoiles[$cle]['ratees'] ?? 0) + (int)$ligne['ratees']];
        }
        $requete->closeCursor();
    }
    $etoiles = array_values($etoiles);
    usort($etoiles, fn($a, $b) => $b['ratees'] <=> $a['ratees'] ?: strcmp($a['cle'], $b['cle']));
    return [
        'id' => $evaluation['id'],
        'etat' => $evaluation['etat'],
        'revision' => $evaluation['revision'],
        'nom' => $evaluation['nom'],
        'reglage' => $evaluation['reglage'],
        'commune' => $evaluation['commune'],
        'ouvert_le' => $evaluation['ouvert_le'],
        'officielle_le' => $evaluation['officielle_le'],
        'fermee_le' => $evaluation['fermee_le'],
        // (Lot « un seul outil » : des étoiles choisies pour QUELQUES élèves —
        // seuls ceux qui ont une liste sont concernés.)
        'inscrits' => evaluation_calcul_au_choix($evaluation) && $evaluation['commune'] === null
            ? count(array_intersect_key($propres, $eleves)) : count($eleves),
        'entraines' => $compte['entraines'],
        'commences' => $compte['commences'],
        'finis' => $compte['finis'],
        'eleves' => $lignes,
        'etoiles' => $etoiles,
    ];
}

// Tout ce qu'une évaluation garde, pour le fichier et les statistiques : par
// élève sa liste, ses passages et — tant qu'il est gardé — le détail calcul
// par calcul. Le seul endroit où un prénom voyage à côté de réponses, vers
// le professeur qui a la classe en écriture. Des étoiles choisies pour QUELQUES
// élèves : seulement ceux qui ont une liste (ou déjà un passage) — les autres
// n'étaient pas concernés, « 2 élèves sur 30 » laissait croire à 28 absents.
function contenu_evaluation_calcul(PDO $pdo, array $evaluation): array
{
    $eleves = eleves_de_la_classe_evaluation_calcul($pdo, $evaluation['classe_id']);
    $requete = $pdo->prepare('SELECT eleve_id, liste FROM evaluations_calcul_eleves WHERE evaluation_id = ?');
    $requete->execute([$evaluation['id']]);
    $propres = [];
    foreach ($requete->fetchAll() as $ligne) $propres[(int)$ligne['eleve_id']] = lire_liste_evaluation_calcul((string)$ligne['liste']);
    $requete->closeCursor();
    $requete = $pdo->prepare('SELECT * FROM evaluations_calcul_passages WHERE evaluation_id = ? ORDER BY eleve_id, rang');
    $requete->execute([$evaluation['id']]);
    $parEleve = [];
    $ids = [];
    foreach ($requete->fetchAll() as $ligne) {
        $p = lire_passage_evaluation_calcul($ligne);
        $parEleve[$p['eleve_id']][] = $p;
        $ids[] = $p['id'];
    }
    $requete->closeCursor();
    $reponses = $ids === [] ? [] : reponses_evaluation_calcul($pdo, $ids);
    $quelquesUns = evaluation_calcul_au_choix($evaluation) && $evaluation['commune'] === null;
    $lignes = [];
    foreach ($eleves as $id => $eleve) {
        if ($quelquesUns && !isset($propres[$id]) && !isset($parEleve[$id])) continue;
        $passages = [];
        foreach ($parEleve[$id] ?? [] as $p) {
            if ($p['rang'] > 0 && $p['repondues'] === 0) continue;
            $passages[] = resume_passage_evaluation_calcul($evaluation, $p) + ['reponses' => $reponses[$p['id']] ?? []];
        }
        $lignes[] = [
            // (Lot « un seul outil » : son numéro, pour « Faire travailler ce
            // groupe » — le professeur l'a déjà par « evalcalcul.etat ».)
            'id' => $id,
            'prenom' => (string)$eleve['prenom'],
            'initiale' => (string)$eleve['initiale'],
            'liste' => $propres[$id] ?? $evaluation['commune'],
            'passages' => $passages,
        ];
    }
    return [
        'id' => $evaluation['id'],
        'etat' => $evaluation['etat'],
        'nom' => $evaluation['nom'],
        'reglage' => $evaluation['reglage'],
        'commune' => $evaluation['commune'],
        'ouvert_le' => $evaluation['ouvert_le'],
        'officielle_le' => $evaluation['officielle_le'],
        'fermee_le' => $evaluation['fermee_le'],
        'eleves' => $lignes,
    ];
}
