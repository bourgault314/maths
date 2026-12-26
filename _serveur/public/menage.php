<?php
// Ménage — À LANCER PAR UNE TÂCHE PLANIFIÉE, CHAQUE NUIT, jamais par le web.
//
// Depuis le lot « correctifs de l'audit de décembre » (audit Codex du
// 07/12/2026, constats 8 et 9), il fait deux ménages bien séparés :
//
//  1. LE MÉNAGE DE CHAQUE NUIT — ce qui a une durée courte et ne doit pas
//     attendre qu'un élève ou un professeur passe pour disparaître :
//       - les séances en direct et les évaluations échues (réponses comprises) ;
//       - l'historique de plus de sept jours, pour tous les élèves ;
//       - les sessions professeur périmées ou endormies (30 min sans geste) ;
//       - les billets et tickets périmés, les compteurs dont la fenêtre est close ;
//       - le journal de plus de douze mois ;
//       - les restes sans élève (records, ouvertures de fiches).
//     Avant, ces purges ne passaient qu'au prochain appel venu, et la tâche ne
//     tournait que deux fois par an : pendant les vacances, rien ne partait.
//
//  2. LA SUPPRESSION DE FIN D'ANNÉE — les classes de l'année écoulée, à partir
//     du 1er AOÛT qui suit leur année (jour compté à La Réunion), et seulement
//     après 21 jours sans activité (lib/archives.php). Elle peut donc tourner
//     chaque nuit sans rien prendre en juillet : avant le 1er août, elle ne
//     fait rien. Une classe encore utilisée est nommée dans le compte rendu.
//
// DEPUIS LE 06/09/2026, C'EST LE SEUL ENDROIT QUI SUPPRIME TOUT SEUL. Ouvrir
// « Ma classe » ne supprime plus rien : le professeur y est interrogé.
//
// Chez OVH (Hébergement → Tâches planifiées - Cron), CHAQUE JOUR à 3 h 08 :
//     www/suivi/menage.php   (langage PHP, voir _serveur/EXPLOITATION.md)
//
// Le mode ligne de commande ne dépend d'aucune variable d'Apache : PHP_SAPI,
// puis lib/bd.php (config.php) et la base. Le <Files> du .htaccess ne le gêne
// donc pas — il ne s'applique qu'aux requêtes HTTP.
//
// Refusé net par HTTP : rien à ouvrir dans un navigateur, donc rien à
// attaquer. Deux verrous, indépendants l'un de l'autre :
//  - le .htaccess refuse le fichier (403 d'Apache, PHP n'est même pas appelé) ;
//  - et si le .htaccess venait à ne pas être lu, ces trois lignes-ci coupent.
// Voir _serveur/EXPLOITATION.md.

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    // Lot serveur B (constat 5 / M-04) : ce 404 était la SEULE réponse du
    // serveur qui annonçait encore « X-Powered-By: PHP/8.2.31 ». Le reste du
    // suivi passe par lib/entetes.php, qui le retire ; celle-ci sortait avant
    // tout require. Un attaquant n'avait qu'à demander menage.php pour
    // connaître la version exacte de PHP, et donc savoir si les défauts
    // publiés du mois la concernent.
    header_remove('X-Powered-By');
    http_response_code(404);
    exit;
}

require __DIR__ . '/lib/bd.php';
require __DIR__ . '/lib/archives.php';
require __DIR__ . '/lib/journal.php';
require_once __DIR__ . '/lib/auth.php';
require_once __DIR__ . '/lib/limite.php';

// Chaque purge à part : une qui échoue n'empêche pas les autres, mais la
// tâche finit en échec (code 1), et OVH le signale dans son courriel.
$echecs = 0;
$etape = function (string $nom, callable $faire) use (&$echecs): mixed {
    try {
        return $faire();
    } catch (Throwable $e) {
        $echecs++;
        error_log("menage ($nom) : " . $e->getMessage());
        echo "  ÉCHEC : $nom (détail dans le journal d'erreurs).\n";
        return null;
    }
};

try {
    $pdo = bd();
} catch (Throwable $e) {
    error_log('menage: ' . $e->getMessage());
    fwrite(STDERR, "Le ménage n'a pas pu se faire : la base ne répond pas (détail dans le journal d'erreurs).\n");
    exit(1);
}

echo gmdate('Y-m-d\TH:i:s\Z') . " — ménage de la nuit (jour à La Réunion : " . jour_local() . ")\n";

// ------------------------------------------------------ 1. chaque nuit
$directs = $etape('séances en direct', fn() => table_existe($pdo, 'directs') ? purger_directs($pdo) : 0);
if ($directs !== null) echo "  séances en direct et évaluations échues effacées : $directs\n";
$versions = $etape('historique', fn() => table_existe($pdo, 'versions') ? purger_versions_anciennes($pdo) : 0);
if ($versions !== null) echo "  historique : $versions version(s) de plus de sept jours effacée(s).\n";
$sessions = $etape('sessions', fn() => purger_sessions_prof($pdo));
if ($sessions !== null) echo "  sessions professeur périmées ou endormies effacées : $sessions\n";
$billets = $etape('billets', function () use ($pdo): int {
    $requete = $pdo->prepare('DELETE FROM billets WHERE expire_le < ?');
    $requete->execute([time()]);
    return $requete->rowCount();
});
if ($billets !== null) echo "  billets et tickets périmés effacés : $billets\n";
$compteurs = $etape('compteurs', function () use ($pdo): int {
    $requete = $pdo->prepare('DELETE FROM compteurs WHERE fenetre < ?');
    $requete->execute([time()]);
    return $requete->rowCount();
});
if ($compteurs !== null) echo "  compteurs clos effacés : $compteurs\n";
// Audit du 26/12/2026, point 3 : le seul endroit où des essais de codes en
// masse, venus de beaucoup d'adresses, se voient sans qu'on les cherche.
$essais = $etape('essais de codes', fn() => echecs_du_jour(jour_local(time() - 86400)));
if ($essais !== null) {
    echo "  essais refusés hier (codes élèves ou liens inconnus) : $essais\n";
    if ($essais > ECHECS_DU_JOUR_ALERTE) {
        echo "  ATTENTION : beaucoup plus que des fautes de frappe. Quelqu'un essaie peut-être des codes en masse"
            . " (voir « Si on essaie des codes en masse » dans EXPLOITATION.md).\n";
    }
}
$lignesJournal = $etape('journal', fn() => purger_journal($pdo));
if ($lignesJournal !== null) echo "  journal : $lignesJournal ligne(s) de plus de douze mois effacée(s).\n";
$orphelins = $etape('records sans élève', fn() => purger_records_orphelins($pdo));
if ($orphelins) echo "  records : $orphelins record(s) sans élève effacé(s).\n";
$coursOrphelins = $etape('ouvertures de fiches sans élève', fn() => purger_cours_orphelins($pdo));
if ($coursOrphelins) echo "  cours : $coursOrphelins ouverture(s) de fiche sans élève effacée(s).\n";
$niveauxSoley = $etape('niveaux de Solèy refusés ou sans élève', fn() => purger_niveaux_soley($pdo));
if ($niveauxSoley) echo "  niveaux de Solèy : $niveauxSoley refusé(s) depuis plus de trois mois ou sans élève effacé(s).\n";
$evaluationsOrphelines = $etape('évaluations de Défi calcul sans élève ou sans classe', fn() => purger_evaluations_calcul_orphelines($pdo));
if ($evaluationsOrphelines) echo "  évaluations de Défi calcul : $evaluationsOrphelines ligne(s) sans élève ou sans classe effacée(s).\n";

// ------------------------------------- 2. la suppression de fin d'année
echo "  année scolaire en cours : " . annee_scolaire_courante() . "\n";
$etape('fin d\'année', function () use ($pdo): void {
    $aujourdhui = jour_local();
    $supprimees = supprimer_classes_echues($pdo, null, $aujourdhui);
    // Une ligne de journal par classe emportée, au nom du « ménage
    // automatique » (prof_id = 0) : c'est ce qui distingue, un an plus tard,
    // une classe partie toute seule d'une classe supprimée par quelqu'un.
    foreach ($supprimees as $classe) {
        journaliser($pdo, 0, 'classes.menage', 'classe', (int)$classe['id']);
    }
    $noms = array_map(fn(array $classe): string => (string)$classe['libelle'], $supprimees);
    echo $supprimees === []
        ? "  fin d'année : aucune classe supprimée.\n"
        : "  fin d'année : " . count($supprimees) . " classe(s) supprimée(s) : " . implode(', ', $noms) . "\n";
    $parties = array_column($supprimees, 'id');
    foreach (classes_echues($pdo) as $classe) {
        if (in_array($classe['id'], $parties, true)) continue;
        if ($aujourdhui < $classe['echeance']) {
            echo "  fin d'année : « {$classe['libelle']} » ({$classe['annee']}) partira à partir du {$classe['echeance']}.\n";
        } elseif (!empty($classe['en_seance'])) {
            echo "  fin d'année : « {$classe['libelle']} » ({$classe['annee']}) tient une séance ou une évaluation : "
                . "reportée à une nuit suivante.\n";
        } else {
            echo "  fin d'année : « {$classe['libelle']} » ({$classe['annee']}) encore utilisée le {$classe['derniere_activite']} : "
                . "reportée (21 jours sans activité). À supprimer depuis Ma classe si elle ne sert plus.\n";
        }
    }
});

if ($echecs > 0) {
    fwrite(STDERR, "Le ménage a échoué sur $echecs étape(s) (détail dans le journal d'erreurs).\n");
    exit(1);
}
exit(0);
