<?php
// Fin d'année scolaire : durée de conservation, suppression des classes de
// l'année écoulée.
//
// La règle, décidée le 05/09/2026 (lot 12) : les prénoms, les codes et les
// progressions d'une année scolaire sont supprimés au plus tard le 1er août
// qui suit — après la fin des cours (début juillet à La Réunion) et AVANT la
// rentrée suivante (mi-août). C'est ce qui est écrit à la fiche de registre.
//
// Il ne reste RIEN d'une classe passée : pas de ligne de bilan, pas de
// compteur, pas de nom. « À la fin de l'année, tout est effacé » se défend en
// une phrase ; « il ne reste que trois nombres » ouvre une discussion pour un
// gain nul. Ce qui rend cette suppression sereine, c'est la sauvegarde
// mensuelle chiffrée (voir EXPLOITATION.md) : une classe effacée par erreur se
// récupère.

declare(strict_types=1);

require_once __DIR__ . '/records.php';
require_once __DIR__ . '/cours.php';
// Pour oublier_niveaux_soley_de_l_eleve() : les niveaux inventés dans Solèy.
require_once __DIR__ . '/soley_niveaux.php';

require_once __DIR__ . '/bd.php';
require_once __DIR__ . '/limite.php';
require_once __DIR__ . '/billets.php';
require_once __DIR__ . '/versions.php';
require_once __DIR__ . '/direct.php';
// Pour oublier_evaluations_calcul_de_la_classe() : les évaluations de Défi
// calcul partent avec leur classe (18/12/2026).
require_once __DIR__ . '/evaluation_calcul.php';

// Une classe encore utilisée n'est JAMAIS effacée par surprise : la
// suppression automatique attend trois semaines sans un seul enregistrement.
// Entre la fin des cours (début juillet) et le 1er août il y en a quatre : la
// règle ne retarde rien, elle empêche seulement un accident — et c'est le
// garde-fou qui compte le plus, puisque rien n'est réversible.
const JOURS_SANS_ACTIVITE_AVANT_SUPPRESSION = 21;

// L'année scolaire d'une date, sous la forme « 2026-2027 ».
//
// À La Réunion, la rentrée est mi-août et les cours finissent début juillet
// (rentrée 2026 : le 18 août ; fin de l'année 2026-2027 : le 3 juillet 2027).
//
// LE PIVOT EST LE 1er JUILLET (changé le 06/09/2026, constat 2 de l'audit).
// Il était au 1er août, et c'était un piège : une classe préparée pendant les
// vacances — le 25 juillet, ce que fait tout professeur qui s'avance — était
// rangée dans l'année ÉCOULÉE, donc « échue » dès sa création, donc supprimée
// à la première ouverture de « Ma classe » de la rentrée. Reproduit
// localement : classe du 25 juillet, vingt-cinq élèves nommés le 20 août,
// effacée sans un mot le 5 septembre.
//
// Avec le 1er juillet, ce qui est créé pendant les vacances appartient à
// l'année qui vient — c'est bien pour elle qu'on le prépare. La suppression,
// elle, ne bouge pas : les données d'une année partent au plus tard le 1er
// août qui suit (purge_de_l_annee), comme le dit la fiche de registre.
//
// Tout est calculé en temps universel, comme le reste du serveur ; La Réunion
// est à UTC+4, l'écart ne joue que pendant les quatre heures du 30 juin au soir.
function annee_scolaire(string $date): string
{
    $an = (int)substr($date, 0, 4);
    $mois = (int)substr($date, 5, 2);
    $debut = $mois >= 7 ? $an : $an - 1;
    return $debut . '-' . ($debut + 1);
}

function annee_scolaire_courante(): string
{
    return annee_scolaire(gmdate('Y-m-d'));
}

// Le jour où les prénoms, les codes et les progressions de cette année-là
// disparaissent.
function purge_de_l_annee(string $annee): string
{
    return ((int)substr($annee, 5, 4)) . '-08-01';
}

// Le jour à partir duquel on prévient : la fin de l'année approche, la
// suppression aussi. Deux mois de préavis, affichés dans « Ma classe ».
//
// Le 1er JUIN depuis le 06/09/2026 : avec le pivot du 1er juillet, l'année
// scolaire en cours change de nom ce jour-là. Un préavis calé sur le 1er
// juillet ne se serait donc plus jamais affiché — il aurait parlé de l'année
// SUIVANTE. Juin est de toute façon le bon moment pour dire « fais ta
// sauvegarde » : les cours durent encore, le professeur est là.
function fin_des_cours_de_l_annee(string $annee): string
{
    return ((int)substr($annee, 5, 4)) . '-06-01';
}

// Vrai si l'année scolaire en cours touche à sa fin : les classes de cette
// année partiront à partir du 1er août.
function preavis_de_fin_d_annee(): bool
{
    return gmdate('Y-m-d') >= fin_des_cours_de_l_annee(annee_scolaire_courante());
}

// Le jour de la dernière activité d'une classe.
//
// TROIS dates depuis le 06/09/2026, la plus récente gagne (constat 2 de
// l'audit) : le dernier enregistrement d'un élève, la dernière création
// d'élève, et la création de la classe. Avant, seuls les enregistrements
// comptaient — préparer une classe entière, saisir vingt-cinq prénoms et la
// laisser trois semaines sans qu'un élève s'y connecte, ce n'était pas de
// l'activité. Or c'est exactement ce que fait un professeur en août.
function derniere_activite_de_la_classe(PDO $pdo, int $classeId, string $creeLe, bool $verrou = false): string
{
    // $verrou (relecture Codex de #1401, constat 9) : relue SOUS VERROU juste
    // avant une suppression automatique. Les lignes sont lues une à une et
    // le maximum pris ici : une lecture verrouillante (FOR UPDATE) avec MAX()
    // ou une sous-requête se comporte différemment d'un moteur à l'autre.
    $fin = $verrou ? pour_mise_a_jour($pdo) : '';
    $requete = $pdo->prepare(
        'SELECT p.maj_le FROM progressions p JOIN eleves e ON e.id = p.eleve_id
         WHERE e.classe_id = ?' . $fin
    );
    $requete->execute([$classeId]);
    $maj = array_column($requete->fetchAll(), 'maj_le');
    $requete->closeCursor();

    $requete = $pdo->prepare('SELECT cree_le FROM eleves WHERE classe_id = ?' . $fin);
    $requete->execute([$classeId]);
    $creations = array_column($requete->fetchAll(), 'cree_le');
    $requete->closeCursor();

    // L'évaluation de Défi calcul compte aussi (relecture Codex de #1512,
    // constat 1, le même défaut que le direct avant #1401) : une classe
    // échue qui ne travaille plus que dans l'évaluation — les entraînements
    // n'écrivent pas dans « progressions » — partait au ménage d'août avec
    // ses scores. Comptent : le jour où une évaluation gardée a été ouverte,
    // lancée, fermée, et le jour de chaque passage d'élève (début et fin).
    // Une évaluation laissée ouverte sans que personne n'y travaille ne
    // retient PAS la classe au-delà des trois semaines : seul le travail
    // compte, jamais l'état. Sous le même verrou : les lignes des évaluations
    // verrouillées, aucun passage ne commence ni n'avance pendant la
    // suppression (commencer et répondre verrouillent d'abord l'évaluation).
    $secondes = [];
    if (table_existe($pdo, 'evaluations_calcul') && table_existe($pdo, 'evaluations_calcul_passages')) {
        // « actif_le » (deuxième relecture Codex, PR 1526) : l'instant du
        // dernier travail — une réponse dans un entraînement commencé
        // longtemps avant, une réouverture. Lue seulement si migrer.php l'a
        // ajoutée (sans elle, l'évaluation ne s'ouvre pas : rien à manquer).
        $champs = ['ouvert_le', 'officielle_le', 'fermee_le'];
        if (colonne_existe($pdo, 'evaluations_calcul', 'actif_le')) $champs[] = 'actif_le';
        $requete = $pdo->prepare('SELECT id, ' . implode(', ', $champs) . ' FROM evaluations_calcul WHERE classe_id = ?' . $fin);
        $requete->execute([$classeId]);
        $evaluations = $requete->fetchAll();
        $requete->closeCursor();
        foreach ($evaluations as $evaluation) {
            foreach ($champs as $champ) $secondes[] = $evaluation[$champ];
            $requete = $pdo->prepare('SELECT debut, fin FROM evaluations_calcul_passages WHERE evaluation_id = ?' . $fin);
            $requete->execute([(int)$evaluation['id']]);
            foreach ($requete->fetchAll() as $passage) {
                $secondes[] = $passage['debut'];
                $secondes[] = $passage['fin'];
            }
            $requete->closeCursor();
        }
    }
    // Les niveaux inventés dans Solèy (relecture GPT du 23/12/2026, constat 4) :
    // en proposer un est du travail, qui n'écrit pas dans « progressions ».
    if (table_existe($pdo, 'soley_niveaux')) {
        $requete = $pdo->prepare('SELECT n.cree_le, n.decide_le FROM soley_niveaux n JOIN eleves e ON e.id = n.eleve_id WHERE e.classe_id = ?' . $fin);
        $requete->execute([$classeId]);
        foreach ($requete->fetchAll() as $niveau) array_push($secondes, $niveau['cree_le'], $niveau['decide_le']);
        $requete->closeCursor();
    }
    $jours = [];
    foreach ($secondes as $seconde) {
        if ($seconde !== null && $seconde !== false && (int)$seconde > 0) $jours[] = gmdate('Y-m-d', (int)$seconde);
    }

    $jour = substr($creeLe, 0, 10);
    foreach (array_merge($maj, $creations, $jours) as $candidat) {
        if ($candidat === false || $candidat === null || $candidat === '') continue;
        $candidat = substr((string)$candidat, 0, 10);
        if ($candidat > $jour) $jour = $candidat;
    }
    return $jour;
}

// La classe tient-elle une séance en direct ou une évaluation encore valable
// (ouverte, ou fermée et gardée pour ses résultats jusqu'à son échéance) ?
// Relecture Codex de #1401 (08/12/2026, constat 9 bloquant) : une classe
// échue, sans progression depuis trois semaines, pouvait être emportée par
// le ménage de la nuit avec l'évaluation qu'elle tenait ouverte — séance,
// questions et réponses. Une séance valable compte désormais comme de
// l'activité. $verrou : lecture verrouillante (sur MySQL, la clé unique de
// « directs » sur la classe bloque aussi l'ouverture d'une séance pendant
// la suppression).
function classe_tient_une_seance(PDO $pdo, int $classeId, bool $verrou = false): bool
{
    if (!table_existe($pdo, 'directs')) return false;
    $requete = $pdo->prepare('SELECT expire_le FROM directs WHERE classe_id = ?' . ($verrou ? pour_mise_a_jour($pdo) : ''));
    $requete->execute([$classeId]);
    $echeances = array_map('intval', array_column($requete->fetchAll(), 'expire_le'));
    $requete->closeCursor();
    $maintenant = time();
    foreach ($echeances as $echeance) {
        if ($echeance >= $maintenant) return true;
    }
    return false;
}

function jour_limite_sans_activite(): string
{
    return gmdate('Y-m-d', time() - JOURS_SANS_ACTIVITE_AVANT_SUPPRESSION * 86400);
}

// Les classes dont l'année scolaire est passée. NE MODIFIE RIEN : c'est ce que
// verifier.php affiche, pour qu'on voie AVANT tout dépôt ce qui serait effacé,
// jamais après.
//
// $profId = null : toutes les classes (verifier.php, menage.php).
// Chaque ligne porte « mure » : vrai si la suppression automatique la prendra
// (assez de jours sans activité), faux si elle attend encore.
function classes_echues(PDO $pdo, ?int $profId = null): array
{
    if (!table_existe($pdo, 'classes')) return [];
    $courante = annee_scolaire_courante();
    $sql = 'SELECT id, libelle, cree_le, prof_id FROM classes';
    $parametres = [];
    if ($profId !== null) {
        $sql .= ' WHERE prof_id = ?';
        $parametres[] = $profId;
    }
    $sql .= ' ORDER BY libelle';
    $requete = $pdo->prepare($sql);
    $requete->execute($parametres);

    $limite = jour_limite_sans_activite();
    $echues = [];
    foreach ($requete->fetchAll() as $ligne) {
        $annee = annee_scolaire((string)$ligne['cree_le']);
        if ($annee >= $courante) continue;
        $activite = derniere_activite_de_la_classe($pdo, (int)$ligne['id'], (string)$ligne['cree_le']);
        $combien = $pdo->prepare('SELECT COUNT(*) FROM eleves WHERE classe_id = ?');
        $combien->execute([(int)$ligne['id']]);
        $eleves = (int)$combien->fetchColumn();
        $combien->closeCursor();
        $enSeance = classe_tient_une_seance($pdo, (int)$ligne['id']);
        $echues[] = [
            'id' => (int)$ligne['id'],
            'libelle' => (string)$ligne['libelle'],
            'prof_id' => (int)$ligne['prof_id'],
            'annee' => $annee,
            // Le jour à partir duquel la suppression AUTOMATIQUE peut la
            // prendre : le 1er août qui suit son année (audit Codex du
            // 07/12/2026, constat 8).
            'echeance' => purge_de_l_annee($annee),
            'derniere_activite' => $activite,
            'eleves' => $eleves,
            // Une séance ou une évaluation encore valable : la classe sert
            // (relecture Codex de #1401, constat 9).
            'en_seance' => $enSeance,
            'mure' => $activite < $limite && !$enSeance,
        ];
    }
    return $echues;
}

// Supprime une classe : ses élèves, leurs codes, leurs progressions, leurs
// billets, leurs compteurs, ses partages, et la classe elle-même. Tout ou
// rien : une panne au milieu ne laisse ni élève sans classe ni progression
// orpheline.
//
// UN SEUL chemin de suppression pour tout le serveur : le bouton « Supprimer
// la classe » de « Ma classe », la suppression automatique du 1er août ET la
// suppression d'un compte professeur avec ses classes (lib/auth.php,
// supprimer_prof) passent par ici. Deux codes qui effacent les mêmes tables,
// c'est deux occasions d'en oublier une — et c'est arrivé : jusqu'au
// 29/10/2026, supprimer_prof() avait sa propre boucle, qui oubliait les
// records (audit Codex du 22/10, défaut 4) ; ses records restaient en base,
// orphelins, et partaient dans les sauvegardes.
function supprimer_classe(PDO $pdo, int $classeId): void
{
    avec_reprise($pdo, function () use ($pdo, $classeId): void {
        transaction_ouvrir($pdo);
        try {
            effacer_classe_dans_la_transaction($pdo, $classeId);
            transaction_valider($pdo);
        } catch (Throwable $e) {
            transaction_annuler($pdo);
            throw $e;
        }
    });
}

// Le corps de la suppression d'une classe, SANS transaction : l'appelant en
// ouvre une (supprimer_classe pour une classe seule, supprimer_prof pour
// toutes les classes d'un compte, dans une seule transaction avec le compte).
// Toute table qui garde une ligne d'élève ou de classe s'efface ICI et
// nulle part ailleurs.
function effacer_classe_dans_la_transaction(PDO $pdo, int $classeId): void
{
    $requete = $pdo->prepare('SELECT id, code FROM eleves WHERE classe_id = ?');
    $requete->execute([$classeId]);
    $eleves = $requete->fetchAll();
    foreach ($eleves as $eleve) {
        $pdo->prepare('DELETE FROM progressions WHERE eleve_id = ?')->execute([(int)$eleve['id']]);
        // L'historique des sept jours part avec le reste : une classe
        // supprimée ne doit rien laisser derrière elle (06/09/2026).
        oublier_versions_de_l_eleve($pdo, (int)$eleve['id']);
        oublier_record_de_l_eleve($pdo, (int)$eleve['id']);
        oublier_compteurs_du_code($pdo, (string)$eleve['code']);
        oublier_billets_de_l_eleve($pdo, (int)$eleve['id']);
    }
    // La séance en direct de la classe, s'il y en a une d'ouverte :
    // questions et réponses partent avec elle (07/10/2026).
    oublier_direct_de_la_classe($pdo, $classeId);
    $pdo->prepare('DELETE FROM eleves WHERE classe_id = ?')->execute([$classeId]);
    // Le jour d'ouverture de chaque fiche de « Mes cours » (10/11/2026),
    // APRÈS les élèves : une ouverture en cours d'écriture ne peut plus en
    // recréer une (relecture Codex du 11/11, voir lib/cours.php).
    foreach ($eleves as $eleve) {
        oublier_cours_de_l_eleve($pdo, (int)$eleve['id']);
        oublier_niveaux_soley_de_l_eleve($pdo, (int)$eleve['id']);
    }
    // Les évaluations de Défi calcul de la classe (18/12/2026) : listes,
    // passages, scores et erreurs partent avec elle — APRÈS les élèves, pour
    // la même raison (lib/evaluation_calcul.php, commencer_evaluation_calcul).
    oublier_evaluations_calcul_de_la_classe($pdo, $classeId);
    foreach ($eleves as $eleve) {
        oublier_evaluations_calcul_de_l_eleve($pdo, (int)$eleve['id']);
    }
    $pdo->prepare('DELETE FROM partages WHERE classe_id = ?')->execute([$classeId]);
    $pdo->prepare('DELETE FROM classes WHERE id = ?')->execute([$classeId]);
}

// Les lignes de « records » dont l'élève n'existe plus : celles laissées par
// l'ancienne suppression de compte (voir supprimer_classe). Rend le nombre
// effacé. Appelé par migrer.php (une fois, pour le passé) et par menage.php
// (pour le principe : plus rien ne devrait en laisser).
function purger_records_orphelins(PDO $pdo): int
{
    if (!table_existe($pdo, 'records')) return 0;
    $requete = $pdo->prepare('DELETE FROM records WHERE eleve_id NOT IN (SELECT id FROM eleves)');
    $requete->execute();
    return $requete->rowCount();
}

// La suppression automatique de fin d'année.
//
// CHANGÉ LE 06/09/2026 : elle n'est plus jouée à l'ouverture de « Ma classe ».
// Elle ne l'est plus que par menage.php, la tâche planifiée d'OVH (2 août et
// 2 septembre à 3 h 08) — c'est LUI qui tient la promesse « supprimées à
// partir du 1er août » du registre. Dans « Ma classe », le professeur est
// désormais INTERROGÉ : la liste des classes échues lui est montrée, il
// décide. Une suppression définitive ne doit jamais être le prix d'un clic sur
// « Mes classes ».
//
// Renvoie [['id' => …, 'libelle' => …], …] : menage.php en tire son résumé et
// une ligne de journal par classe.
//
// Audit Codex du 07/12/2026 (constats 8 et 9) : menage.php tourne désormais
// CHAQUE NUIT. La suppression annuelle ne doit pas partir pour autant dès
// que l'année scolaire change de nom (le 1er juillet) : une classe n'est
// prise qu'à partir de SON échéance, le 1er août qui suit son année, jour
// compté à La Réunion. Avant cette date, elle peut être proposée au
// professeur dans « Ma classe » (classes_a_proposer, inchangé), jamais
// effacée toute seule. Le garde-fou des 21 jours reste : une classe encore
// utilisée attend, et menage.php la nomme chaque nuit dans son compte rendu.
// $aujourdhui : pour les tests ; sinon le jour à La Réunion.
function supprimer_classes_echues(PDO $pdo, ?int $profId = null, ?string $aujourdhui = null): array
{
    $aujourdhui = $aujourdhui ?? jour_local();
    $supprimees = [];
    foreach (classes_echues($pdo, $profId) as $classe) {
        if (!$classe['mure']) continue;
        if ($aujourdhui < $classe['echeance']) continue;
        if (!supprimer_classe_si_toujours_inutilisee($pdo, $classe['id'])) continue;
        $supprimees[] = ['id' => $classe['id'], 'libelle' => $classe['libelle']];
    }
    return $supprimees;
}

// La suppression AUTOMATIQUE d'une classe : la décision est REPRISE sous
// verrou, dans la transaction qui efface (relecture Codex de #1401, constat
// 9). classes_echues() a lu sans verrou ; entre sa lecture et l'effacement,
// un élève peut avoir enregistré, un professeur ouvert une évaluation. Ici :
// la classe, ses élèves, leurs progressions et sa séance sont relus en
// lecture verrouillante (sur SQLite, BEGIN IMMEDIATE réserve toute la
// base) ; si la classe a servi dans les trois semaines ou tient une séance
// valable, rien n'est effacé. Vrai si la classe a été supprimée.
function supprimer_classe_si_toujours_inutilisee(PDO $pdo, int $classeId): bool
{
    return avec_reprise($pdo, function () use ($pdo, $classeId): bool {
        transaction_ouvrir($pdo);
        try {
            $requete = $pdo->prepare('SELECT cree_le FROM classes WHERE id = ?' . pour_mise_a_jour($pdo));
            $requete->execute([$classeId]);
            $creeLe = $requete->fetchColumn();
            $requete->closeCursor();
            $inutilisee = $creeLe !== false
                && !classe_tient_une_seance($pdo, $classeId, true)
                && derniere_activite_de_la_classe($pdo, $classeId, (string)$creeLe, true) < jour_limite_sans_activite();
            if (!$inutilisee) {
                transaction_valider($pdo);
                return false;
            }
            effacer_classe_dans_la_transaction($pdo, $classeId);
            transaction_valider($pdo);
            return true;
        } catch (Throwable $e) {
            transaction_annuler($pdo);
            throw $e;
        }
    });
}

// Les classes échues D'UN professeur, mûres seulement : celles que « Ma
// classe » lui propose de supprimer. Une classe échue mais utilisée il y a
// moins de trois semaines n'y figure pas — on ne dérange pas pour rien.
function classes_a_proposer(PDO $pdo, int $profId): array
{
    $sortie = [];
    foreach (classes_echues($pdo, $profId) as $classe) {
        if (!$classe['mure']) continue;
        $sortie[] = [
            'id' => $classe['id'],
            'libelle' => $classe['libelle'],
            'annee' => $classe['annee'],
            'derniere_activite' => $classe['derniere_activite'],
            'eleves' => $classe['eleves'],
        ];
    }
    return $sortie;
}

// Vrai si CETTE classe est échue ET mûre pour ce professeur : le contrôle que
// « classes.supprimer_echues » refait côté serveur sur chaque identifiant
// reçu. Le navigateur peut envoyer ce qu'il veut, il ne fera jamais supprimer
// une classe de l'année en cours.
function classe_echue_et_mure(PDO $pdo, int $profId, int $classeId): bool
{
    foreach (classes_echues($pdo, $profId) as $classe) {
        if ($classe['id'] === $classeId) return (bool)$classe['mure'];
    }
    return false;
}
