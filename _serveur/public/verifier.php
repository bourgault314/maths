<?php
// Page de diagnostic : dit en français ce qui marche et ce qui ne marche pas.
//
// Elle ne montre rien sans le mot de passe d'installation (jeton_installation
// de config.php) : version de PHP, nombre de comptes ou état de la base sont
// des renseignements utiles à un attaquant, pas au public. Seule exception :
// tant que config.php n'existe pas, elle le dit — il n'y a rien d'autre à
// protéger à ce stade.

declare(strict_types=1);

require_once __DIR__ . '/lib/entetes.php';

header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
// Pas de script dans cette page : le nonce renvoyé ne sert pas.
entetes_page();

// Lot 11 : le frein de cette page (voir plus bas). Depuis le lot
// « correctifs de l'audit Codex » (29/10/2026), c'est le frein PARTAGÉ de
// lib/limite.php (ECHECS_JETON_INSTALLATION, FENETRE_JETON_INSTALLATION) :
// le même compteur que installer.php, migrer.php, secours.php et
// sauvegarde.php, puisque c'est le même mot de passe.

$configOk = is_file(__DIR__ . '/config.php');
$autorise = false;
$message = '';
$lignes = [];

// Les .php réellement posés dans public/, en chemins relatifs — pour les
// comparer au manifeste (lot serveur B, I-05). On ne balaie que les .php :
// c'est le seul type de fichier qui s'exécute, et une image oubliée n'est pas
// un ennui. Un dossier illisible n'arrête rien : la ligne dirait « aucun
// fichier inattendu » alors qu'elle n'a pas pu regarder, et c'est le contrôle
// des empreintes qui reste le juge.
function fichiers_php_en_place(string $racine): array
{
    $trouves = [];
    try {
        $iterateur = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($racine, FilesystemIterator::SKIP_DOTS)
        );
        foreach ($iterateur as $fichier) {
            if (!$fichier->isFile()) continue;
            if (strtolower($fichier->getExtension()) !== 'php') continue;
            $trouves[] = str_replace('\\', '/', substr($fichier->getPathname(), strlen($racine) + 1));
        }
    } catch (Throwable $e) {
        error_log('verifier (parcours des fichiers) : ' . $e->getMessage());
        return [];
    }
    sort($trouves, SORT_STRING);
    return $trouves;
}

function verif(array &$lignes, string $titre, callable $test): void
{
    try {
        $lignes[] = ['ok' => true, 'titre' => $titre, 'detail' => (string)$test()];
    } catch (Throwable $e) {
        // Les exceptions techniques (PDO…) peuvent citer l'hôte ou l'utilisateur
        // de la base : on ne relaie que les messages écrits par nous.
        $detail = ($e instanceof RuntimeException && !($e instanceof PDOException))
            ? $e->getMessage() : "échec (détail dans le journal d'erreurs du serveur).";
        error_log('verifier: ' . $e->getMessage());
        $lignes[] = ['ok' => false, 'titre' => $titre, 'detail' => $detail];
    }
}

if (!$configOk) {
    $lignes[] = ['ok' => false, 'titre' => "Le fichier config.php est en place",
        'detail' => "Fichier config.php absent : recopie config.exemple.php."];
} else {
    require __DIR__ . '/lib/bd.php';
    require __DIR__ . '/lib/reponse.php';
    require __DIR__ . '/lib/limite.php';
    require __DIR__ . '/lib/archives.php';
    require __DIR__ . '/lib/journal.php';
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
        try {
            // Lot 11 (05/09/2026, B-F08) : cette page était la seule porte du
            // serveur sans frein. Le mot de passe d'installation ouvre aussi
            // secours.php (un nouveau mot de passe administrateur) : on ne le
            // laisse pas deviner à la vitesse du réseau. Depuis le 29/10/2026
            // (audit Codex, défaut 3), le frein est celui de lib/limite.php,
            // partagé par les cinq pages qui vérifient ce mot de passe : DIX
            // échecs par adresse et par dix minutes, toutes pages confondues —
            // un humain qui cherche dans ses papiers en fait trois, pas dix.
            //
            // Le frein a besoin d'une mémoire. Deux cas où la base ne peut pas
            // la porter, et où la page doit QUAND MÊME s'ouvrir :
            //  - avant la toute première installation, la table « compteurs »
            //    n'existe pas encore ;
            //  - la base ne répond pas — et c'est PRÉCISÉMENT le jour où cette
            //    page doit s'ouvrir, pour afficher en rouge « Connexion à la
            //    base de données » (trouvé à la relecture du lot 11).
            // Jusqu'au 29/10/2026, le frein s'effaçait alors tout bonnement
            // (relecture Codex, R1 : vingt essais sans frein base en panne).
            // Désormais verdict_jeton_installation() bascule seul sur un petit
            // fichier à côté de config.php, puis sur un ralentissement de
            // 1,5 s si même ce fichier ne s'écrit pas : la page s'ouvre
            // toujours, mais plus jamais sans frein.
            $verdict = verdict_jeton_installation((string)($_POST['jeton'] ?? ''));
            if ($verdict === 'ok') {
                $autorise = true;
            } else {
                $message = message_jeton_installation($verdict);
            }
        } catch (Throwable $e) {
            error_log('verifier: ' . $e->getMessage());
            $message = "Le fichier config.php ne se lit pas : vérifie sa syntaxe.";
        }
    }
}

if ($autorise) {
    verif($lignes, "PHP fonctionne", fn() => "version " . PHP_VERSION);
    verif($lignes, "Connexion à la base de données", function () {
        try {
            $pdo = bd();
            $pdo->query('SELECT 1');
            // La version compte : le limiteur emploie une instruction propre à
            // chaque moteur (MySQL/MariaDB ou SQLite), jouée à la ligne suivante.
            $version = pilote($pdo) === 'sqlite'
                ? 'SQLite ' . (string)$pdo->query('SELECT sqlite_version()')->fetchColumn()
                : (string)$pdo->query('SELECT VERSION()')->fetchColumn();
        } catch (PDOException $e) {
            error_log('verifier: ' . $e->getMessage());
            throw new RuntimeException("la base ne répond pas : vérifie hôte, base, utilisateur et mot de passe dans config.php.");
        }
        return "réussie — " . $version;
    });
    verif($lignes, "Tables du suivi", function () {
        $pdo = bd();
        $manquantes = [];
        foreach (['classes', 'eleves', 'progressions', 'profs', 'partages', 'sessions_prof', 'compteurs', 'billets', 'versions', 'journal',
                  'directs', 'directs_questions', 'directs_reponses', 'modeles_evaluation', 'series_calcul', 'soley_niveaux', 'soley_niveaux_joues'] as $table) {
            try { $pdo->query("SELECT 1 FROM $table LIMIT 1"); }
            catch (Throwable $e) { $manquantes[] = $table; }
        }
        if ($manquantes !== []) {
            throw new RuntimeException("manquantes : " . implode(', ', $manquantes) . " — ouvre installer.php (première installation) ou migrer.php (mise à niveau).");
        }
        return "toutes présentes";
    });
    // Séance en direct (lot 2, 15/10/2026) : la promesse « rien ne reste après
    // la séance », constatée d'un coup d'œil. Une séance oubliée est d'abord
    // emportée (comme le fait n'importe quel appel) ; une réponse qui
    // survivrait à sa séance est une panne, et la ligne passe au rouge.
    verif($lignes, "Séances en direct", function () {
        $pdo = bd();
        if (!table_existe($pdo, 'directs')) {
            throw new RuntimeException("tables absentes — ouvre migrer.php avec ton mot de passe d'installation.");
        }
        purger_directs($pdo);
        $seances = (int)$pdo->query('SELECT COUNT(*) FROM directs')->fetchColumn();
        $reponses = (int)$pdo->query('SELECT COUNT(*) FROM directs_reponses WHERE numero >= 1')->fetchColumn();
        $orphelines = (int)$pdo->query('SELECT COUNT(*) FROM directs_reponses WHERE direct_id NOT IN (SELECT id FROM directs)')->fetchColumn()
            + (int)$pdo->query('SELECT COUNT(*) FROM directs_questions WHERE direct_id NOT IN (SELECT id FROM directs)')->fetchColumn();
        if ($orphelines > 0) {
            throw new RuntimeException("$orphelines ligne(s) restent sans leur séance — signale-le.");
        }
        if ($seances === 0) return "aucune en cours, 0 réponse en base";
        return ($seances === 1 ? "1 en cours" : "$seances en cours") . ", $reponses réponse" . ($reponses > 1 ? "s" : "")
            . " en base (effacées à la fin de la séance)";
    });
    // Lot E1 « les évaluations en classe » (15/10/2026) : une évaluation est
    // une séance en direct au mode « evaluation » (comptée ci-dessus aussi) ;
    // cette ligne dit ce qu'il en reste, et que la colonne « reglage » et la
    // table des modèles sont bien là — sans elles, « Ouvrir » répond 503.
    verif($lignes, "Évaluations (Défi tables)", function () {
        $pdo = bd();
        if (!table_existe($pdo, 'modeles_evaluation') || !colonne_existe($pdo, 'directs', 'reglage')) {
            throw new RuntimeException("manque la table « modeles_evaluation » ou la colonne « reglage » des séances — ouvre migrer.php avec ton mot de passe d'installation.");
        }
        $ouvertes = (int)$pdo->query("SELECT COUNT(*) FROM directs WHERE mode = 'evaluation'")->fetchColumn();
        $reponses = (int)$pdo->query("SELECT COUNT(*) FROM directs_reponses WHERE numero >= 1 AND direct_id IN (SELECT id FROM directs WHERE mode = 'evaluation')")->fetchColumn();
        $modeles = (int)$pdo->query('SELECT COUNT(*) FROM modeles_evaluation')->fetchColumn();
        $detail = $modeles . " modèle" . ($modeles > 1 ? "s" : "");
        if ($ouvertes === 0) return "aucune en cours, 0 réponse en base, $detail";
        return ($ouvertes === 1 ? "1 en cours ou en attente du fichier" : "$ouvertes en cours ou en attente du fichier") . ", $reponses réponse" . ($reponses > 1 ? "s" : "")
            . " en base (effacées à « Terminer », au plus tard vingt heures après la fermeture), $detail";
    });
    // Ce que la mise à niveau du 30/08/2026 devait ajouter. Une table présente
    // ne suffit pas : il faut aussi les colonnes, sinon l'API tombe en panne.
    verif($lignes, "Cloisonnement des classes", function () {
        $pdo = bd();
        $manquants = [];
        if (!table_existe($pdo, 'partages')) $manquants[] = "la table « partages »";
        if (!colonne_existe($pdo, 'classes', 'prof_id')) $manquants[] = "la colonne « classes.prof_id »";
        if (!colonne_existe($pdo, 'profs', 'admin')) $manquants[] = "la colonne « profs.admin »";
        if ($manquants !== []) {
            throw new RuntimeException(
                "manque " . implode(', ', $manquants) . " — relance migrer.php avec ton mot de passe d'installation.");
        }
        $administrateurs = (int)$pdo->query('SELECT COUNT(*) FROM profs WHERE admin = 1')->fetchColumn();
        if ($administrateurs === 0) {
            throw new RuntimeException("aucun compte administrateur — relance migrer.php.");
        }
        return "propriétaire, partages et administrateur en place";
    });
    // Mise à niveau du lot A2 (30/08/2026) : révision et version précédente des
    // progressions, et les colonnes réservées au lot S2.
    verif($lignes, "Synchronisation (révisions)", function () {
        $pdo = bd();
        $manquants = [];
        foreach ([['progressions', 'revision'], ['progressions', 'donnees_avant'], ['profs', 'actif'], ['profs', 'mdp_temporaire'], ['profs', 'mdp_temporaire_le']] as [$table, $colonne]) {
            if (!colonne_existe($pdo, $table, $colonne)) $manquants[] = "$table.$colonne";
        }
        if ($manquants !== []) {
            throw new RuntimeException("manque " . implode(', ', $manquants) . " — relance migrer.php avec ton mot de passe d'installation.");
        }
        return "révision et version précédente en place";
    });
    // Lot serveur A (06/09/2026) : l'historique des sept jours et le journal
    // des actions. Une table présente ne suffit pas — il faut ses colonnes,
    // sinon un enregistrement d'élève tombe en panne.
    verif($lignes, "Historique et journal", function () {
        $pdo = bd();
        $manquants = [];
        foreach ([['versions', 'jour'], ['versions', 'calculs'], ['versions', 'revision'],
                  ['journal', 'quand'], ['journal', 'action'], ['journal', 'resultat']] as [$table, $colonne]) {
            if (!colonne_existe($pdo, $table, $colonne)) $manquants[] = "$table.$colonne";
        }
        if ($manquants !== []) {
            throw new RuntimeException("manque " . implode(', ', $manquants) . " — relance migrer.php avec ton mot de passe d'installation.");
        }
        $versions = (int)$pdo->query('SELECT COUNT(*) FROM versions')->fetchColumn();
        $journees = (int)$pdo->query('SELECT COUNT(DISTINCT jour) FROM versions')->fetchColumn();
        $actions = (int)$pdo->query('SELECT COUNT(*) FROM journal')->fetchColumn();
        return "$versions version(s) sur $journees journée(s) gardée(s) (sept au plus), "
            . "$actions ligne(s) de journal (douze mois, effacées par la tâche planifiée)";
    });
    // Lot « splat-suivi-5 » (08/10/2026) : les mondes de SPLAT! ouverts à
    // chaque classe vivent dans classes.reglages, ajoutée par migrer.php. Sans
    // elle, rien ne tombe en panne (tout se lit « tous les mondes ouverts »),
    // mais le choix des mondes dans « Ma classe » répond « mise à niveau ».
    verif($lignes, "Mondes ouverts par classe", function () {
        $pdo = bd();
        if (!colonne_existe($pdo, 'classes', 'reglages')) {
            throw new RuntimeException("manque la colonne « classes.reglages » — ouvre migrer.php avec ton mot de passe d'installation.");
        }
        $reglees = (int)$pdo->query("SELECT COUNT(*) FROM classes WHERE reglages IS NOT NULL AND reglages <> ''")->fetchColumn();
        // Depuis le lot « Coffres magiques sur le suivi » (21/10/2026), la même
        // colonne porte aussi les niveaux et les opérations de Coffres ouverts.
        return $reglees === 0
            ? "en place (toutes les classes ont tout ouvert : mondes de SPLAT!, niveaux et opérations de Coffres)"
            : "en place ($reglees classe(s) avec un réglage — mondes de SPLAT!, niveaux ou opérations de Coffres)";
    });
    // Lot « cours-appli » (08/11/2026) : le catalogue du livret de cours
    // (lib/cours.json, fabriqué par le moteur du livret) est déposé et lisible.
    // Sans lui, rien ne tombe en panne : la tuile « Mes cours » ne s'affiche
    // pas et l'onglet Cours n'a aucun chapitre à proposer.
    verif($lignes, "Livret de cours (appli Cours)", function () {
        require_once __DIR__ . '/lib/cours.php';
        $chapitres = cours_catalogue();
        if ($chapitres === []) {
            throw new RuntimeException("catalogue absent ou illisible — dépose lib/cours.json.");
        }
        $fiches = array_sum(array_map(fn ($c) => count($c['fiches']), $chapitres));
        return count($chapitres) . " chapitre(s), $fiches fiche(s) au catalogue";
    });
    // Lot « cours-ouvertures » (10/11/2026) : le jour où chaque élève a
    // ouvert chaque fiche de « Mes cours » pour la dernière fois, dans une
    // table ajoutée par migrer.php. Sans elle, rien ne tombe en panne : rien
    // n'est noté, et l'onglet Cours de « Ma classe » n'a pas de dates.
    verif($lignes, "Ouvertures des fiches (Mes cours)", function () {
        $pdo = bd();
        if (!table_existe($pdo, 'cours_ouvertures')) {
            throw new RuntimeException("manque la table « cours_ouvertures » — ouvre migrer.php avec ton mot de passe d'installation.");
        }
        $lignesCours = (int)$pdo->query('SELECT COUNT(*) FROM cours_ouvertures')->fetchColumn();
        return $lignesCours === 0
            ? "en place (aucune fiche ouverte pour le moment)"
            : "en place ($lignesCours ligne(s) : une par élève et par fiche ouverte, le jour seulement)";
    });
    // Lot 2 de l'évaluation personnalisée de Défi calcul (18/12/2026) : ses
    // quatre tables, ajoutées par migrer.php. Sans elles, rien d'autre ne
    // tombe en panne : l'évaluation de Défi calcul ne s'ouvre pas.
    verif($lignes, "Évaluations de Défi calcul", function () {
        $pdo = bd();
        foreach (['evaluations_calcul', 'evaluations_calcul_eleves', 'evaluations_calcul_passages', 'evaluations_calcul_reponses'] as $table) {
            if (!table_existe($pdo, $table)) {
                throw new RuntimeException("manque la table « $table » — ouvre migrer.php avec ton mot de passe d'installation.");
            }
        }
        // (Deuxième relecture Codex, PR 1526 : l'instant du dernier travail.)
        if (!colonne_existe($pdo, 'evaluations_calcul', 'actif_le')) {
            throw new RuntimeException("manque la colonne « actif_le » de « evaluations_calcul » — ouvre migrer.php avec ton mot de passe d'installation.");
        }
        $ouvertes = (int)$pdo->query("SELECT COUNT(*) FROM evaluations_calcul WHERE etat <> 'fermee'")->fetchColumn();
        $gardees = (int)$pdo->query('SELECT COUNT(*) FROM evaluations_calcul')->fetchColumn();
        $passages = (int)$pdo->query('SELECT COUNT(*) FROM evaluations_calcul_passages')->fetchColumn();
        return $gardees === 0
            ? "en place (aucune évaluation pour le moment)"
            : "en place ($gardees évaluation(s) gardée(s), dont $ouvertes en cours ; $passages passage(s) avec leur score)";
    });
    // Lot « Qui voit quoi » (22/10/2026) : ce qu'un professeur ouvre à un
    // élève en plus de sa classe vit dans eleves.ajouts, ajoutée par
    // migrer.php. Sans elle, rien ne tombe en panne (chacun voit ce que voit
    // sa classe), mais « Ce que voit Léa » dans « Ma classe » répond
    // « mise à niveau ».
    verif($lignes, "Ajouts par élève", function () {
        $pdo = bd();
        if (!colonne_existe($pdo, 'eleves', 'ajouts')) {
            throw new RuntimeException("manque la colonne « eleves.ajouts » — ouvre migrer.php avec ton mot de passe d'installation.");
        }
        $avecAjouts = (int)$pdo->query("SELECT COUNT(*) FROM eleves WHERE ajouts IS NOT NULL AND ajouts <> ''")->fetchColumn();
        return $avecAjouts === 0
            ? "en place (aucun élève n’a quelque chose en plus de sa classe)"
            : "en place ($avecAjouts élève(s) avec quelque chose en plus de sa classe)";
    });
    // Lot « Les records » (09/10/2026) : la table des meilleurs temps des
    // Légendes des tables, ajoutée par migrer.php. Sans elle, l'appli dit
    // « mise à niveau » à chaque course et n'enregistre rien.
    verif($lignes, "Les records (Défi tables)", function () {
        $pdo = bd();
        if (!table_existe($pdo, 'records')) {
            throw new RuntimeException("manque la table « records » — ouvre migrer.php avec ton mot de passe d'installation.");
        }
        // Lot « records-depart » (11/10/2026) : les anciens temps sont gardés
        // en base sans compter (remise à zéro du 10/10). La ligne les compte
        // à part, sinon on croit que la remise à zéro n'a pas marché.
        $temps = compter_temps_par_saison($pdo);
        if ($temps['saison'] === 0 && $temps['anciens'] === 0) return "en place (aucun temps enregistré pour le moment)";
        $depuis = instant_local_lisible(records_depuis());
        $detail = "en place — depuis le $depuis (heure de La Réunion) : {$temps['saison']} Légende(s) avec un temps";
        if ($temps['anciens'] > 0) $detail .= " ; {$temps['anciens']} temps plus ancien(s), gardé(s) en base, ne compte(nt) plus";
        return $detail;
    });
    // Le limiteur d'essais s'écrit avec une instruction propre à chaque moteur
    // (MySQL chez OVH, SQLite dans les tests) : on la joue ici, sur la vraie
    // base, pour voir qu'elle passe. Deux passages doivent compter 2.
    verif($lignes, "Limiteur d'essais", function () {
        $pdo = bd();
        $cle = 'verification:' . bin2hex(random_bytes(4));
        limiter($cle, 1000, 60);
        limiter($cle, 1000, 60);
        $requete = $pdo->prepare('SELECT nombre FROM compteurs WHERE cle = ?');
        $requete->execute([cle_compteur($cle, 60)]);
        $nombre = (int)$requete->fetchColumn();
        $pdo->prepare('DELETE FROM compteurs WHERE cle = ?')->execute([cle_compteur($cle, 60)]);
        if ($nombre !== 2) {
            throw new RuntimeException("le compteur vaut $nombre au lieu de 2 : l'instruction UPSERT ne passe pas sur cette base.");
        }
        $lignesCompteurs = (int)$pdo->query('SELECT COUNT(*) FROM compteurs')->fetchColumn();
        return "en place ($lignesCompteurs compteur(s) en cours, purgés à chaque appel)";
    });
    // Audit du 26/12/2026 (point 3) : les échecs de tout le monde, par jour.
    verif($lignes, "Essais refusés (codes élèves ou liens inconnus)", function () {
        $hier = echecs_du_jour(jour_local(time() - 86400));
        $aujourdhui = echecs_du_jour(jour_local());
        $detail = "hier : $hier ; aujourd'hui : $aujourdhui";
        return max($hier, $aujourdhui) > ECHECS_DU_JOUR_ALERTE
            ? $detail . " — ATTENTION, beaucoup plus que des fautes de frappe : quelqu'un essaie peut-être des codes en masse (EXPLOITATION.md)"
            : $detail . " (des fautes de frappe, en général ; alerte au-delà de " . ECHECS_DU_JOUR_ALERTE . ")";
    });
    // Lot 5 (03/09/2026) : le limiteur compte les échecs PAR ADRESSE. Si le
    // serveur voyait l'adresse d'un équipement placé devant lui (équilibreur,
    // mandataire) au lieu de celle du visiteur, toute la planète partagerait
    // un seul compteur. La ligne montre ce que le serveur voit : à comparer
    // avec l'adresse que donne « mon ip » dans un moteur de recherche.
    verif($lignes, "Adresse vue par le serveur", function () {
        $adresse = adresse_appelante();
        $detail = $adresse;
        $privee = filter_var($adresse, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false;
        if ($privee) {
            $detail .= " — adresse locale ou privée : c'est celle d'un équipement devant le serveur (ou un serveur de test), pas celle du visiteur ; en production, tous les visiteurs partageraient alors le même compteur";
        } else {
            $detail .= " — doit être TON adresse (celle que donne « mon ip » dans un moteur de recherche), pas une adresse de l'hébergeur";
        }
        // Un équipement devant le serveur transmet en général l'adresse
        // d'origine dans cet en-tête ; on le montre sans s'y fier (il se forge).
        $transmise = (string)($_SERVER['HTTP_X_FORWARDED_FOR'] ?? '');
        if ($transmise !== '') {
            $detail .= " ; en-tête X-Forwarded-For reçu : " . substr($transmise, 0, 80);
        }
        // Lot 11 : en IPv6, le compteur regroupe le bloc /64 (un abonné reçoit
        // le bloc entier et en change à volonté). La ligne le montre.
        $comptee = adresse_limitee();
        if ($comptee !== $adresse) {
            $detail .= " ; comptée dans le limiteur comme " . $comptee . " (bloc IPv6 de l'abonné)";
        }
        return $detail;
    });
    // Lot 12 : la fin d'année. Cette ligne NE TOUCHE À RIEN — elle montre ce
    // que la suppression automatique prendra, pour qu'on le voie AVANT, jamais
    // après. Les prénoms, les codes et les progressions d'une année scolaire
    // sont supprimés au plus tard le 1er août qui suit (fiche de registre).
    if (!defined('JOURS_PREVISION_MENAGE')) define('JOURS_PREVISION_MENAGE', JOURS_SANS_ACTIVITE_AVANT_SUPPRESSION);
    // Cinquième et sixième relectures Codex du lot sécurité (18/12/2026) :
    // la procédure de restauration réactive la tâche du ménage d'après cette
    // liste. Elle doit donc dire ce que le ménage supprimerait PENDANT LES
    // JOURS QUI VIENNENT, pas seulement cette nuit : une classe « gardée » le
    // 31 juillet part le 1er août. Même règle que supprimer_classes_echues()
    // (année passée ce jour-là, échéance atteinte, sans activité depuis
    // 21 jours), jour par jour, en supposant que personne ne s'en sert d'ici
    // là. Toutes nommées, avec leur numéro et le premier jour concerné.
    if (!function_exists('classes_supprimees_d_ici')) {
        function classes_supprimees_d_ici(PDO $pdo, int $jours): array
        {
            if (!table_existe($pdo, 'classes')) return [];
            $sortie = [];
            foreach ($pdo->query('SELECT id, libelle, cree_le FROM classes ORDER BY libelle')->fetchAll() as $ligne) {
                $annee = annee_scolaire((string)$ligne['cree_le']);
                $activite = derniere_activite_de_la_classe($pdo, (int)$ligne['id'], (string)$ligne['cree_le']);
                for ($j = 0; $j <= $jours; $j++) {
                    $instant = time() + $j * 86400;
                    $jour = jour_local($instant);
                    $limite = gmdate('Y-m-d', $instant - JOURS_SANS_ACTIVITE_AVANT_SUPPRESSION * 86400);
                    if ($annee < annee_scolaire(gmdate('Y-m-d', $instant)) && $jour >= purge_de_l_annee($annee) && $activite < $limite) {
                        $sortie[] = $ligne['libelle'] . ' (n° ' . (int)$ligne['id'] . ', ' . ($j === 0 ? 'dès cette nuit' : 'à partir du ' . $jour) . ')';
                        break;
                    }
                }
            }
            return $sortie;
        }
    }
    verif($lignes, "Suppression de fin d'année", function () {
        $courante = annee_scolaire_courante();
        $echues = classes_echues(bd());
        $partantes = classes_supprimees_d_ici(bd(), JOURS_PREVISION_MENAGE);
        if ($echues === [] && $partantes === []) {
            $quand = purge_de_l_annee($courante);
            return "rien à supprimer — année scolaire en cours : $courante ; les classes de cette année partiront le " . $quand;
        }
        $noms = [];
        foreach ($echues as $classe) {
            $noms[] = $classe['libelle'] . ' (' . $classe['annee'] . ', dernière activité le ' . $classe['derniere_activite'] . ')';
        }
        throw new RuntimeException(count($echues) . " classe(s) d'une année passée : " . implode(', ', array_slice($noms, 0, 6))
            . (count($noms) > 6 ? ' …' : '')
            . ($partantes === []
                ? " — si personne ne s'en sert, aucune ne sera supprimée par la tâche planifiée (menage.php) d'ici " . JOURS_PREVISION_MENAGE . " jours. "
                : " — si personne ne s'en sert, " . count($partantes) . " sera(ont) SUPPRIMÉE(S) par la tâche planifiée (menage.php) d'ici " . JOURS_PREVISION_MENAGE . " jours : " . implode(', ', $partantes) . ". ")
            . "Ouvrir « Ma classe » ne supprime plus rien : le professeur y est interrogé. "
            . "Vérifie que c'est bien voulu avant de continuer.");
    });
    // Lot 11 (05/09/2026) : le secret qui brouille les clés du limiteur ne doit
    // pas être le mot de passe d'installation lui-même. Sans « secret » dans
    // config.php, il en est maintenant DÉRIVÉ (HMAC) : c'est déjà correct, et
    // la ligne dit comment faire mieux en une ligne de config.
    verif($lignes, "Secret des compteurs", function () {
        if (secret_compteurs_dedie()) {
            return "un secret à lui dans config.php — c'est le mieux";
        }
        return "dérivé du mot de passe d'installation, distinct de lui (correct). "
            . "Pour un secret entièrement séparé : ajoute une ligne « 'secret' => '…' » dans config.php "
            . "(une longue suite de caractères au hasard). Les compteurs en cours repartent de zéro, sans conséquence.";
    });
    verif($lignes, "Comptes prof", function () {
        $nombre = (int)bd()->query('SELECT COUNT(*) FROM profs')->fetchColumn();
        if ($nombre === 0) throw new RuntimeException("aucun compte : ouvre installer.php.");
        $desactives = (int)bd()->query('SELECT COUNT(*) FROM profs WHERE actif = 0')->fetchColumn();
        $temporaires = (int)bd()->query('SELECT COUNT(*) FROM profs WHERE mdp_temporaire = 1')->fetchColumn();
        // Audit Codex du serveur (18/12/2026, point 5) : un temporaire sans
        // date est traité comme expiré ; après migrer.php, il n'y en a aucun.
        if (colonne_existe(bd(), 'profs', 'mdp_temporaire_le')) {
            $sansDate = (int)bd()->query('SELECT COUNT(*) FROM profs WHERE mdp_temporaire = 1 AND mdp_temporaire_le IS NULL')->fetchColumn();
            if ($sansDate > 0) throw new RuntimeException("$sansDate mot(s) de passe temporaire(s) sans date (donc refusés) : relance migrer.php.");
            // Une date illisible est traitée comme expirée elle aussi
            // (troisième relecture Codex) : on la signale.
            $illisibles = 0;
            foreach (bd()->query('SELECT mdp_temporaire_le FROM profs WHERE mdp_temporaire = 1')->fetchAll(PDO::FETCH_COLUMN) as $date) {
                if (strtotime((string)$date) === false) $illisibles++;
            }
            if ($illisibles > 0) throw new RuntimeException("$illisibles mot(s) de passe temporaire(s) à la date illisible (donc refusés) : donne-leur un nouveau mot de passe (Professeurs → ⋯ → Nouveau mot de passe).");
        }
        return "$nombre compte(s), $desactives désactivé(s), $temporaires avec un mot de passe temporaire à changer (valable " . JOURS_MOTDEPASSE_TEMPORAIRE . " jours)";
    });
    // Lot S2 (30/08/2026) : le moteur de Défi tables est servi d'ici, plus
    // depuis mathsgo.re — la politique de contenu de « Ma classe » n'accepte
    // plus de script d'un autre domaine. S'il manque, le tableau reste vide.
    verif($lignes, "Moteur de Défi tables servi localement", function () {
        $chemin = __DIR__ . '/prof/defi_tables_mon_parcours.js';
        if (!is_file($chemin) || filesize($chemin) === 0) {
            throw new RuntimeException("prof/defi_tables_mon_parcours.js absent : à déposer (copie de outils/calcul_mental/defi_tables_mon_parcours.js du dépôt).");
        }
        if (!str_contains((string)file_get_contents($chemin), 'MATHSGO_DEFI_TABLES_MON_PARCOURS')) {
            throw new RuntimeException("prof/defi_tables_mon_parcours.js n'est pas le moteur attendu.");
        }
        return "en place (" . number_format((float)filesize($chemin), 0, ',', ' ') . " octets, empreinte " . substr(md5_file($chemin), 0, 10) . ")";
    });
    // Lot « splat-suivi-3 » (07/10/2026) : le moteur de SPLAT!, servi d'ici
    // pour la même raison. S'il manque, la tuile SPLAT! de l'espace élève
    // reste sans pastilles (rien ne casse), et « Ma classe » ne saura pas lire
    // les parcours SPLAT!.
    verif($lignes, "Moteur SPLAT! servi localement", function () {
        $chemin = __DIR__ . '/prof/splat-parcours.js';
        if (!is_file($chemin) || filesize($chemin) === 0) {
            throw new RuntimeException("prof/splat-parcours.js absent : à déposer (copie de assets/js/splat-parcours.js du dépôt).");
        }
        if (!str_contains((string)file_get_contents($chemin), 'MathsGoSplatParcours')) {
            throw new RuntimeException("prof/splat-parcours.js n'est pas le moteur attendu.");
        }
        return "en place (" . number_format((float)filesize($chemin), 0, ',', ' ') . " octets, empreinte " . substr(md5_file($chemin), 0, 10) . ")";
    });
    // Lot « Coffres magiques sur le suivi » (21/10/2026) : le moteur de Coffres
    // magiques, servi d'ici pour la même raison. S'il manque, la tuile Coffres
    // de l'espace élève reste sans ses lignes de niveaux (rien ne casse), et
    // « Ma classe » ne saura pas lire les parcours Coffres.
    verif($lignes, "Moteur Coffres magiques servi localement", function () {
        $chemin = __DIR__ . '/prof/coffres-parcours.js';
        if (!is_file($chemin) || filesize($chemin) === 0) {
            throw new RuntimeException("prof/coffres-parcours.js absent : à déposer (copie de assets/js/coffres-parcours.js du dépôt).");
        }
        if (!str_contains((string)file_get_contents($chemin), 'MathsGoCoffresParcours')) {
            throw new RuntimeException("prof/coffres-parcours.js n'est pas le moteur attendu.");
        }
        return "en place (" . number_format((float)filesize($chemin), 0, ',', ' ') . " octets, empreinte " . substr(md5_file($chemin), 0, 10) . ")";
    });
    // Lot « Qui voit quoi », lot 4a (23/10/2026) : le moteur d'Anzan, servi
    // d'ici pour la même raison. S'il manque, la tuile Anzan de l'espace élève
    // reste sans sa ligne « N calculs · M jours » (rien ne casse), et « Ma
    // classe » ne saura pas lire les séances.
    verif($lignes, "Moteur Anzan servi localement", function () {
        $chemin = __DIR__ . '/prof/flash_anzan_parcours.js';
        if (!is_file($chemin) || filesize($chemin) === 0) {
            throw new RuntimeException("prof/flash_anzan_parcours.js absent : à déposer (copie de outils/calcul_mental/flash_anzan_parcours.js du dépôt).");
        }
        if (!str_contains((string)file_get_contents($chemin), 'MathsGoFlashAnzanParcours')) {
            throw new RuntimeException("prof/flash_anzan_parcours.js n'est pas le moteur attendu.");
        }
        return "en place (" . number_format((float)filesize($chemin), 0, ',', ' ') . " octets, empreinte " . substr(md5_file($chemin), 0, 10) . ")";
    });
    // Défi calcul (lot 2b, 31/10/2026) : ses deux moteurs, servis d'ici pour la
    // même raison — le noyau (la carte, les noms, les erreurs) et la
    // progression. S'il en manque un, la tuile Défi calcul de l'espace élève
    // reste sans jauge et « Ma classe » ne saura pas lire les boîtes.
    verif($lignes, "Moteurs Défi calcul servis localement", function () {
        $attendus = ['prof/defi_calcul_enonces.js' => 'MATHSGO_DEFI_CALCUL_ENONCES', 'prof/defi_calcul_problemes.js' => 'MATHSGO_DEFI_CALCUL_PROBLEMES', 'prof/defi_calcul_core.js' => 'MATHSGO_DEFI_CALCUL_CORE', 'prof/defi_calcul_mon_parcours.js' => 'MATHSGO_DEFI_CALCUL_MON_PARCOURS'];
        $morceaux = [];
        foreach ($attendus as $fichier => $marque) {
            $chemin = __DIR__ . '/' . $fichier;
            if (!is_file($chemin) || filesize($chemin) === 0) {
                throw new RuntimeException("$fichier absent : à déposer (copie de outils/calcul_mental/" . basename($fichier) . " du dépôt).");
            }
            if (!str_contains((string)file_get_contents($chemin), $marque)) {
                throw new RuntimeException("$fichier n'est pas le moteur attendu.");
            }
            $morceaux[] = basename($fichier) . " " . substr(md5_file($chemin), 0, 10);
        }
        return "en place (" . implode(', ', $morceaux) . ")";
    });
    // Défi conversions (lot 5, 06/12/2026) : la carte et le moteur de la
    // progression, servis d'ici pour la même raison. S'il en manque un, la
    // tuile Défi conversions de l'espace élève reste sans sa ligne et « Ma
    // classe » ne saura pas lire les étoiles.
    verif($lignes, "Moteurs Défi conversions servis localement", function () {
        $attendus = ['prof/conversions_carte.js' => 'MATHSGO_CONVERSIONS_CARTE', 'prof/defi_conversions_parcours.js' => 'MATHSGO_DEFI_CONVERSIONS_PARCOURS'];
        $morceaux = [];
        foreach ($attendus as $fichier => $marque) {
            $chemin = __DIR__ . '/' . $fichier;
            if (!is_file($chemin) || filesize($chemin) === 0) {
                throw new RuntimeException("$fichier absent : à déposer (copie de outils/conversions/" . basename($fichier) . " du dépôt).");
            }
            if (!str_contains((string)file_get_contents($chemin), $marque)) {
                throw new RuntimeException("$fichier n'est pas le moteur attendu.");
            }
            $morceaux[] = basename($fichier) . " " . substr(md5_file($chemin), 0, 10);
        }
        return "en place (" . implode(', ', $morceaux) . ")";
    });
    // Solèy (étape 3, 18/12/2026) : le moteur du jeu, servi d'ici pour la
    // même raison. S'il manque, la tuile Solèy de l'espace élève reste sans
    // sa ligne (rien ne casse : l'ouverture est décidée par le serveur), et
    // « Ma classe » ne saura pas lire les niveaux.
    verif($lignes, "Moteur Solèy servi localement", function () {
        $chemin = __DIR__ . '/prof/soley-parcours.js';
        if (!is_file($chemin) || filesize($chemin) === 0) {
            throw new RuntimeException("prof/soley-parcours.js absent : à déposer (copie de outils/club_maths/soley/js/parcours.js du dépôt).");
        }
        if (!str_contains((string)file_get_contents($chemin), 'MathsGoSoleyParcours')) {
            throw new RuntimeException("prof/soley-parcours.js n'est pas le moteur attendu.");
        }
        return "en place (" . number_format((float)filesize($chemin), 0, ',', ' ') . " octets, empreinte " . substr(md5_file($chemin), 0, 10) . ")";
    });
    // Mon boulier (25/12/2026) : les moteurs de l'appli et la page d'un élève, servis d'ici pour la même raison.
    verif($lignes, "Moteurs Mon boulier servis localement", function () {
        $attendus = ['prof/mon_boulier_core.js' => 'MonBoulier', 'prof/mon_boulier_evaluations.js' => 'MonBoulierEvaluations',
            'prof/mon_boulier_bilan.js' => 'MonBoulierBilan', 'prof/mon_boulier_parcours.js' => 'MonBoulierParcours'];
        $morceaux = [];
        foreach ($attendus as $fichier => $marque) {
            $chemin = __DIR__ . '/' . $fichier;
            if (!is_file($chemin) || filesize($chemin) === 0) {
                throw new RuntimeException("$fichier absent : à déposer avec le dossier prof/.");
            }
            if (!str_contains((string)file_get_contents($chemin), $marque)) {
                throw new RuntimeException("$fichier n'est pas le moteur attendu.");
            }
            $morceaux[] = basename($fichier) . " " . substr(md5_file($chemin), 0, 10);
        }
        return "en place (" . implode(', ', $morceaux) . ")";
    });
    // Anzan × ÷ (26/12/2026) : son moteur et ses deux dessins de porte.
    verif($lignes, "Anzan × ÷ servi localement", function () {
        $chemin = __DIR__ . '/prof/anzan_fois_parcours.js';
        if (!is_file($chemin) || !str_contains((string)file_get_contents($chemin), 'MathsGoAnzanFoisParcours')) {
            throw new RuntimeException("prof/anzan_fois_parcours.js absent ou d'une autre appli : à déposer (copie de outils/calcul_mental/anzan_fois_parcours.js du dépôt).");
        }
        foreach (['boulier-plus.webp', 'boulier-fois.webp'] as $image) {
            if (!is_file(__DIR__ . '/images/menu/' . $image)) throw new RuntimeException("images/menu/$image absent : à déposer.");
        }
        return "en place (empreinte " . substr(md5_file($chemin), 0, 10) . ")";
    });
    // Lot 7 (03/09/2026) : le logo et les icônes sont servis d'ici, la
    // politique de contenu n'accepte plus d'image d'un autre domaine. S'ils
    // manquent, les deux pages s'affichent sans logo et sans favicon.
    verif($lignes, "Logo et icônes servis localement", function () {
        $manquants = [];
        $total = 0;
        foreach (['mathsgo-logo.png', 'mathsgo-logo-print.png', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png'] as $fichier) {
            $chemin = __DIR__ . '/' . $fichier;
            if (!is_file($chemin) || filesize($chemin) === 0) { $manquants[] = $fichier; continue; }
            $total += (int)filesize($chemin);
        }
        if ($manquants !== []) {
            throw new RuntimeException(implode(', ', $manquants) . " absent(s) : à déposer à la racine du suivi (copies du dépôt).");
        }
        return "5 fichiers en place (" . number_format((float)$total, 0, ',', ' ') . " octets)";
    });
    // Lot 12 (05/09/2026) — B-F09 : la publication du serveur est manuelle
    // (WinSCP), et rien ne prouvait que ce qui tourne est ce qui a été testé.
    // Chaque lot dépose un fichier VERSION : la liste des fichiers avec leur
    // empreinte SHA-256. On la refait ici, sur les fichiers réellement en
    // place. Un fichier oublié pendant le dépôt se nomme tout seul.
    verif($lignes, "Fichiers du serveur conformes au dépôt", function () {
        $manifeste = __DIR__ . '/VERSION';
        if (!is_file($manifeste)) {
            throw new RuntimeException("fichier VERSION absent : il se dépose avec le lot, à la racine du suivi.");
        }
        $texte = (string)file_get_contents($manifeste);
        preg_match('/^lot (.+)$/m', $texte, $m);
        $lot = isset($m[1]) ? trim($m[1]) : 'inconnu';
        preg_match('/^manifeste ([0-9a-f]{64})$/m', $texte, $m);
        $empreinte = $m[1] ?? '';
        // Lot serveur B (06/09/2026) — I-05. L'en-tête annonce COMBIEN de
        // lignes le manifeste doit contenir. Sans ce nombre, un manifeste
        // tronqué (transfert coupé, fichier écrasé à moitié) laissait la page
        // toute verte : les fichiers qu'il ne nommait plus n'étaient tout
        // simplement plus comparés. Un contrôle qui rétrécit en silence est
        // pire que pas de contrôle — on croit que c'est vérifié.
        preg_match('/^fichiers (\d+)$/m', $texte, $m);
        $annonces = isset($m[1]) ? (int)$m[1] : -1;

        $manquants = [];
        $differents = [];
        $finsDeLigne = [];
        $decrits = [];
        $comptes = 0;
        foreach (explode("\n", $texte) as $ligne) {
            if (!preg_match('/^([0-9a-f]{64})  (.+)$/', $ligne, $m)) continue;
            [$tout, $attendu, $relatif] = $m;
            $comptes++;
            $decrits[$relatif] = true;
            // Aucun chemin fantaisiste : le manifeste ne décrit que ce dossier.
            if (str_contains($relatif, '..')) { $differents[] = $relatif; continue; }
            $chemin = __DIR__ . '/' . $relatif;
            if (!is_file($chemin)) { $manquants[] = $relatif; continue; }
            $contenu = (string)file_get_contents($chemin);
            if (hash('sha256', $contenu) === $attendu) continue;
            // Un client FTP en mode « texte » remplace les fins de ligne : le
            // fichier est le bon, transporté de travers. On le dit, sinon la
            // page devient rouge partout sans expliquer pourquoi.
            if (hash('sha256', str_replace("\r\n", "\n", $contenu)) === $attendu) $finsDeLigne[] = $relatif;
            else $differents[] = $relatif;
        }
        if ($comptes === 0) {
            throw new RuntimeException("le fichier VERSION ne contient aucune empreinte : il a été abîmé pendant le transfert.");
        }
        // Dans l'autre sens : un .php POSÉ ICI et absent du manifeste. Le
        // manifeste dit ce qui doit être là ; il ne disait rien de ce qui est
        // là EN TROP — un fichier d'un lot précédent devenu inutile, une copie
        // de travail (« prof.php.bak »), un fichier déposé par erreur. Chacun
        // est du code que le serveur exécuterait si on lui demandait.
        $inattendus = [];
        foreach (fichiers_php_en_place(__DIR__) as $relatif) {
            if (isset($decrits[$relatif])) continue;
            // Les six qui n'ont JAMAIS à figurer au manifeste : config.php
            // n'existe que chez OVH, config.exemple.php est un modèle refusé
            // par .htaccess, et les quatre pages d'opération ont déjà leur
            // propre ligne (« Fichiers d'installation supprimés »).
            if (in_array($relatif, ['config.php', 'config.exemple.php',
                'installer.php', 'migrer.php', 'secours.php', 'sauvegarde.php'], true)) continue;
            $inattendus[] = $relatif;
        }
        $ennuis = [];
        if ($annonces >= 0 && $comptes !== $annonces) {
            $ennuis[] = "Manifeste tronqué : son en-tête annonce $annonces fichier(s), il n'en décrit que $comptes "
                . "— redépose VERSION en mode binaire (les autres lignes n'ont donc pas toutes été vérifiées)";
        }
        if ($inattendus !== []) {
            $ennuis[] = count($inattendus) . " fichier(s) inattendu(s), présents ici et absents du manifeste : "
                . implode(', ', array_slice($inattendus, 0, 6)) . " — à supprimer du serveur";
        }
        if ($manquants !== []) $ennuis[] = count($manquants) . " absent(s) : " . implode(', ', array_slice($manquants, 0, 6));
        if ($differents !== []) $ennuis[] = count($differents) . " différent(s) du dépôt : " . implode(', ', array_slice($differents, 0, 6));
        if ($finsDeLigne !== []) {
            $ennuis[] = count($finsDeLigne) . " transféré(s) en mode texte (seules les fins de ligne diffèrent) : "
                . "passe ton client FTP en mode binaire et redépose — " . implode(', ', array_slice($finsDeLigne, 0, 4));
        }
        if ($ennuis !== []) {
            throw new RuntimeException(implode(' ; ', $ennuis) . " — redépose ces fichiers.");
        }
        return "$comptes fichiers, tous identiques au dépôt (lot « $lot », manifeste " . substr($empreinte, 0, 10) . ")";
    });
    // Lot 12 : la sauvegarde de la base est chiffrée avant de quitter le
    // serveur. On vérifie ici que l'hébergeur sait le faire, le jour calme,
    // et pas le jour où on en a besoin.
    verif($lignes, "Chiffrement des sauvegardes disponible", function () {
        if (!function_exists('openssl_encrypt') || !in_array('aes-256-cbc', openssl_get_cipher_methods(), true)) {
            throw new RuntimeException("l'extension openssl de PHP manque : sauvegarde.php ne pourra produire qu'un fichier EN CLAIR, à chiffrer toi-même sur ton ordinateur.");
        }
        return "oui (AES-256-CBC, format openssl)";
    });
    verif($lignes, "Fichiers d'installation supprimés", function () {
        $restants = [];
        // secours.php et sauvegarde.php sont du même genre : on les dépose le
        // temps d'une opération, jamais plus. Laissés en ligne, ils offrent à
        // qui connaît le mot de passe d'installation un nouveau mot de passe
        // administrateur, ou toute la base.
        foreach (['installer.php', 'migrer.php', 'secours.php', 'sauvegarde.php'] as $fichier) {
            if (is_file(__DIR__ . '/' . $fichier)) $restants[] = $fichier;
        }
        if ($restants !== []) {
            throw new RuntimeException(implode(' et ', $restants) . " encore là : à supprimer une fois l'opération faite.");
        }
        return "oui";
    });
}

// Le journal des actions du professeur (lot serveur A), lu SEULEMENT après le
// mot de passe d'installation. Il ne porte ni prénom, ni code, ni adresse :
// des numéros de lignes et des mots d'une liste fermée. Il n'est pas dans
// « Ma classe » — un professeur n'a pas à surveiller son collègue depuis
// l'application ; c'est un registre, il se lit ici.
$journal = [];
if ($autorise) {
    try {
        $journal = dernieres_lignes_du_journal(bd(), 200);
    } catch (Throwable $e) {
        error_log('verifier (journal) : ' . $e->getMessage());
    }
}

$tout = $lignes !== [] && array_reduce($lignes, fn($acc, $l) => $acc && $l['ok'], true);
?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Vérification du serveur de suivi</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; margin: 0; background: #f5f7fa; color: #1c2b3a; }
  main { max-width: 36rem; margin: 3rem auto; background: #fff; padding: 1.5rem; border-radius: 12px;
         box-shadow: 0 2px 12px rgba(0,0,0,.08); }
  h1 { font-size: 1.3rem; margin-top: 0; }
  ul { list-style: none; padding: 0; }
  li { padding: .6rem 0; border-top: 1px solid #e6ecf2; }
  .etat { font-weight: 700; }
  .oui { color: #1a7f37; } .non { color: #b42318; }
  .detail { color: #5b6b7c; }
  label { display: block; margin: 1rem 0 .3rem; font-weight: 600; }
  input { width: 100%; box-sizing: border-box; padding: .7rem; font-size: 1rem;
          border: 1px solid #b9c6d4; border-radius: 8px; }
  button { margin-top: 1.4rem; min-height: 44px; padding: 0 1.2rem; font-size: 1rem; font-weight: 600;
           color: #fff; background: #1d6fb8; border: 0; border-radius: 8px; cursor: pointer; }
  .message { margin-top: 1rem; padding: .8rem 1rem; border-radius: 8px; background: #fdf3d8; }
  h2 { font-size: 1.05rem; margin: 1.6rem 0 .3rem; }
  .journal { width: 100%; border-collapse: collapse; font-size: .85rem; }
  .journal th, .journal td { text-align: left; padding: .3rem .5rem; border-top: 1px solid #e6ecf2;
                             white-space: nowrap; }
  .journal th { color: #5b6b7c; font-weight: 600; }
  .journal .refus { color: #b42318; font-weight: 700; }
  .cadre { max-height: 22rem; overflow: auto; border: 1px solid #e6ecf2; border-radius: 8px; }
</style>
</head>
<body>
<main>
  <?php if ($autorise || !$configOk): ?>
    <h1><?= $tout ? 'Tout est en ordre' : 'Il reste quelque chose à régler' ?></h1>
    <ul>
      <?php foreach ($lignes as $l): ?>
        <li>
          <span class="etat <?= $l['ok'] ? 'oui' : 'non' ?>"><?= $l['ok'] ? '✓' : '✗' ?></span>
          <?= htmlspecialchars($l['titre'], ENT_QUOTES) ?>
          <div class="detail"><?= htmlspecialchars($l['detail'], ENT_QUOTES) ?></div>
        </li>
      <?php endforeach; ?>
    </ul>
    <?php if ($journal !== []): ?>
      <h2>Dernières actions des professeurs</h2>
      <p class="detail" style="margin:0 0 .5rem">Les <?= count($journal) ?> dernières, heure de La Réunion.
      Douze mois sont gardés. Aucun prénom, aucun code, aucune adresse : seulement qui a fait quoi,
      sur quelle ligne, et si c'est passé.</p>
      <div class="cadre">
        <table class="journal">
          <thead><tr><th>Quand</th><th>Qui</th><th>Action</th><th>Sur</th><th>Résultat</th></tr></thead>
          <tbody>
            <?php foreach ($journal as $l): ?>
              <tr>
                <td><?= htmlspecialchars($l['quand'], ENT_QUOTES) ?></td>
                <td><?= htmlspecialchars($l['qui'], ENT_QUOTES) ?></td>
                <td><?= htmlspecialchars($l['action'], ENT_QUOTES) ?></td>
                <td><?= htmlspecialchars($l['cible'], ENT_QUOTES) ?></td>
                <td class="<?= $l['resultat'] === 'refus' ? 'refus' : '' ?>"><?= htmlspecialchars($l['resultat'], ENT_QUOTES) ?></td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    <?php endif; ?>
  <?php else: ?>
    <h1>Vérification du serveur de suivi</h1>
    <form method="post" autocomplete="off">
      <label for="jeton">Mot de passe d'installation</label>
      <input id="jeton" name="jeton" type="password" required autofocus>
      <button type="submit">Vérifier</button>
    </form>
    <?php if ($message !== ''): ?>
      <div class="message"><?= htmlspecialchars($message, ENT_QUOTES) ?></div>
    <?php endif; ?>
  <?php endif; ?>
</main>
</body>
</html>
