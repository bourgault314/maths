<?php
// Compare deux sauvegardes DÉCHIFFRÉES et dit ce qu'il faut refaire après une
// restauration de la production.
//
//   php _serveur/outils/comparer-sauvegardes.php ancienne.sql recente.sql
//
// `ancienne` : la sauvegarde qu'on vient de restaurer. `recente` : celle de
// l'état d'avant la restauration. La base restaurée a « oublié » tout ce qui
// s'est passé entre les deux : un élève effacé y revient, un code changé y
// reprend son ancienne valeur, un compte désactivé s'y rouvre. Voir
// _serveur/EXPLOITATION.md, « En vrai, sur la production », étapes 1 à 3 : ce
// programme fait la lecture à la main qu'elles demandaient.
//
// Il ne fait que LIRE les deux fichiers et ÉCRIRE un rapport à l'écran. Il ne
// se connecte à aucune base, n'exécute rien, et ne se dépose JAMAIS en ligne.
// Le rapport porte des codes d'élèves et des empreintes de mots de passe :
// l'effacer après usage, comme les deux fichiers .sql déchiffrés.

declare(strict_types=1);

// Les seules tables lues, et les colonnes dont le rapport a besoin.
const TABLES_COMPAREES = [
    'classes' => ['id'],
    'eleves' => ['id', 'classe_id', 'code'],
    'profs' => ['id', 'admin', 'actif', 'mdp_hash', 'mdp_temporaire', 'mdp_temporaire_le'],
    'partages' => ['classe_id', 'prof_id', 'droit'],
    'journal' => ['id', 'quand', 'action', 'cible_type', 'cible_id', 'resultat'],
    'evaluations_calcul' => ['id', 'classe_id'],
];
// Arrivée le 18/12/2026 : une sauvegarde d'avant ne l'a pas.
const TABLES_FACULTATIVES = ['evaluations_calcul'];
// Arrivée le même jour : absente d'une sauvegarde plus ancienne, elle vaut NULL.
const COLONNES_FACULTATIVES = ['mdp_temporaire_le'];

function echouer(string $message): never
{
    fwrite(STDERR, $message . "\n");
    exit(1);
}

// Les valeurs d'une ligne « (1, 'texte', NULL); ». Null si la ligne n'est pas
// finie : un texte coupé par un retour à la ligne (les sauvegardes de test,
// SQLite ; MySQL les écrit « \n »). `$antislash` : MySQL échappe avec « \ ».
function lire_valeurs(string $texte, bool $antislash): ?array
{
    $echappes = ['0' => "\0", 'n' => "\n", 'r' => "\r", 't' => "\t", 'b' => "\x08", 'Z' => "\x1a"];
    $valeurs = [];
    $i = 0;
    $fin = strlen($texte);
    while (true) {
        while ($i < $fin && ($texte[$i] === ' ' || $texte[$i] === ',')) $i++;
        if ($i >= $fin) return null;
        if ($texte[$i] === ')') return $valeurs;
        if ($texte[$i] !== "'") {
            $n = strcspn($texte, ',)', $i);
            $brut = trim(substr($texte, $i, $n));
            $valeurs[] = strtoupper($brut) === 'NULL' ? null : $brut;
            $i += $n;
            continue;
        }
        $i++;
        $valeur = '';
        while (true) {
            $n = strcspn($texte, $antislash ? "'\\" : "'", $i);
            $valeur .= substr($texte, $i, $n);
            $i += $n;
            if ($i >= $fin) return null;
            if ($texte[$i] === '\\') {
                if ($i + 1 >= $fin) return null;
                $valeur .= $echappes[$texte[$i + 1]] ?? $texte[$i + 1];
                $i += 2;
            } elseif ($i + 1 < $fin && $texte[$i + 1] === "'") {
                $valeur .= "'";
                $i += 2;
            } else {
                $i++;
                break;
            }
        }
        $valeurs[] = $valeur;
    }
}

// Une sauvegarde : sa date, et les lignes des tables comparées. S'arrête si le
// fichier n'est pas une sauvegarde, ou s'il lui manque des lignes (l'en-tête
// en dit le nombre, table par table, comparées ou non) : un fichier coupé
// ferait prendre une perte pour un effacement.
function lire_sauvegarde(string $chemin): array
{
    $nom = basename($chemin);
    $fichier = is_file($chemin) ? fopen($chemin, 'rb') : false;
    if ($fichier === false) echouer("Fichier introuvable : $chemin");
    $premiere = (string)fgets($fichier);
    if (str_starts_with($premiere, 'Salted__')) {
        echouer("$nom est encore chiffré : déchiffre-le d'abord (dechiffrer.php, ou openssl).");
    }
    if (!str_contains($premiere, 'maths&go')) echouer("$nom n'est pas une sauvegarde du suivi.");
    $date = '';
    $annonces = [];
    $mysql = false;
    $tables = array_fill_keys(array_keys(TABLES_COMPAREES), []);
    $trouvees = []; // les lignes de CHAQUE table du fichier
    $absentes = []; // les colonnes facultatives que ce fichier n'a pas
    $derniere = '';
    $entete = true;
    while (($ligne = fgets($fichier)) !== false) {
        if (trim($ligne) !== '') $derniere = trim($ligne);
        if ($entete) {
            if (preg_match('/^-- date : (\S+)/', $ligne, $m) === 1) $date = $m[1];
            elseif (preg_match('/^-- (\w+) : (\d+) ligne\(s\)/', $ligne, $m) === 1) $annonces[$m[1]] = (int)$m[2];
            elseif (str_starts_with($ligne, 'SET NAMES')) $mysql = true;
            elseif (str_starts_with($ligne, 'DROP TABLE')) $entete = false;
            continue;
        }
        if (preg_match('/^INSERT INTO `(\w+)` \(([^)]*)\) VALUES \(/', $ligne, $m) !== 1) continue;
        $table = $m[1];
        $trouvees[$table] = ($trouvees[$table] ?? 0) + 1;
        $colonnes = array_map(fn($c) => trim($c, ' `'), explode(',', $m[2]));
        $reste = substr($ligne, strlen($m[0]));
        while (($valeurs = lire_valeurs($reste, $mysql)) === null) {
            $suite = fgets($fichier);
            if ($suite === false) echouer("$nom est coupé (table $table) : ne compare rien avec ce fichier.");
            $reste .= $suite;
            $derniere = trim($suite);
        }
        if (count($valeurs) !== count($colonnes)) echouer("$nom : une ligne de la table $table est illisible.");
        if (!isset($tables[$table])) continue; // (comptée seulement)
        $lue = array_combine($colonnes, $valeurs);
        foreach (TABLES_COMPAREES[$table] as $colonne) {
            // (Une colonne arrivée après une très vieille sauvegarde.)
            if (in_array($colonne, COLONNES_FACULTATIVES, true) && !array_key_exists($colonne, $lue)) {
                $lue[$colonne] = null;
                $absentes[$colonne] = true;
            }
            if (!array_key_exists($colonne, $lue)) echouer("$nom : la table $table n'a pas la colonne « $colonne » (sauvegarde trop ancienne pour cet outil).");
        }
        $tables[$table][] = array_intersect_key($lue, array_flip(TABLES_COMPAREES[$table]));
    }
    fclose($fichier);
    if (preg_match('/^\d{4}-\d{2}-\d{2}T/', $date) !== 1) echouer("$nom ne dit pas sa date.");
    foreach (array_keys($tables) as $table) {
        if (!isset($annonces[$table]) && !in_array($table, TABLES_FACULTATIVES, true)) echouer("$nom ne contient pas la table $table.");
    }
    foreach ($annonces as $table => $nombre) {
        $lues = $trouvees[$table] ?? 0;
        if ($nombre !== $lues) echouer("$nom est incomplet : la table $table annonce $nombre ligne(s), $lues trouvée(s). Ne compare rien avec ce fichier.");
    }
    // La dernière ligne d'une sauvegarde entière (sauvegarde.php, sur MySQL).
    if ($mysql && $derniere !== 'SET FOREIGN_KEY_CHECKS = 1;') echouer("$nom est coupé : il lui manque la fin. Ne compare rien avec ce fichier.");
    return ['nom' => $nom, 'date' => $date, 'tables' => $tables, 'absentes' => $absentes];
}

function par_numero(array $lignes): array
{
    return array_column($lignes, null, 'id');
}

function par_partage(array $lignes): array
{
    $rendu = [];
    foreach ($lignes as $l) $rendu["{$l['classe_id']}-{$l['prof_id']}"] = $l;
    return $rendu;
}

// Une valeur, écrite pour phpMyAdmin (MySQL).
function pour_sql(?string $valeur): string
{
    return $valeur === null ? 'NULL' : "'" . strtr($valeur, ['\\' => '\\\\', "'" => "\\'"]) . "'";
}

function comparer(array $ancienne, array $recente): array
{
    $jour = substr($ancienne['date'], 0, 10);
    $avant = $ancienne['tables'];
    $apres = $recente['tables'];
    $classes = [par_numero($avant['classes']), par_numero($apres['classes'])];
    $eleves = [par_numero($avant['eleves']), par_numero($apres['eleves'])];
    $profs = [par_numero($avant['profs']), par_numero($apres['profs'])];
    $evaluations = [par_numero($avant['evaluations_calcul']), par_numero($apres['evaluations_calcul'])];
    $partages = [par_partage($avant['partages']), par_partage($apres['partages'])];

    // Le journal de la récente, depuis la JOURNÉE de l'ancienne, dans l'ordre
    // des numéros ; seulement ce qui a réussi. Un refus n'a rien changé, et
    // sa cible peut être le numéro d'autre chose (evalcalcul.effacer refusé :
    // celui d'une classe) : le type de la cible est toujours contrôlé.
    $journal = array_values(array_filter($apres['journal'], fn($l) => $l['resultat'] === 'ok' && substr((string)$l['quand'], 0, 10) >= $jour));
    usort($journal, fn($a, $b) => (int)$a['id'] <=> (int)$b['id']);
    $vus = []; // « action cible_type numéro » → l'instant de la dernière ligne
    foreach ($journal as $l) $vus["{$l['action']} {$l['cible_type']} {$l['cible_id']}"] = (string)$l['quand'];
    $trace = function (array $actions, string $type, int|string $numero) use ($vus): ?string {
        $instants = array_filter(array_map(fn($a) => $vus["$a $type $numero"] ?? null, $actions));
        return $instants === [] ? null : max($instants);
    };

    $refaire = [];   // dit par le journal : à refaire
    $verifier = [];  // sans trace au journal : à vérifier avant
    $sql = [];
    $ranger = function (?string $instant, string $texte, ?string $requete = null) use (&$refaire, &$verifier, &$sql): void {
        if ($instant === null) {
            $verifier[] = $texte . ($requete === null ? '' : "\n      si c'est bien le cas : $requete");
            return;
        }
        $refaire[] = "$texte (journal, $instant)";
        if ($requete !== null) $sql[] = $requete;
    };

    $classeSupprimee = fn(int|string $n) => $trace(['classes.supprimer', 'classes.supprimer_echues', 'classes.menage'], 'classe', $n);
    // Ce qui dépendait d'une classe absente de la récente est parti avec elle :
    // rien à dire de plus. SAUF si le journal ne dit pas que cette classe a été
    // supprimée (elle a pu être perdue, et sera peut-être gardée) alors qu'il
    // dit l'effacement de l'élève, de l'évaluation ou du partage : celui-là
    // reste à refaire (relecture Codex du 23/12/2026).
    $partiAvecSaClasse = fn(int|string $classe, ?string $efface) => !isset($classes[1][$classe]) && ($efface === null || $classeSupprimee($classe) !== null);
    foreach (array_diff_key($classes[0], $classes[1]) as $n => $_) {
        $ranger($classeSupprimee($n),
            "La classe n° $n a été supprimée : la supprimer dans Ma classe (ses élèves partent avec elle)");
    }
    foreach (array_diff_key($eleves[0], $eleves[1]) as $n => $eleve) {
        $efface = $trace(['eleves.supprimer'], 'eleve', $n);
        if ($partiAvecSaClasse($eleve['classe_id'], $efface)) continue;
        $ranger($efface, "L'élève n° $n (classe n° {$eleve['classe_id']}) a été supprimé : le supprimer dans Ma classe");
    }
    foreach (array_diff_key($evaluations[0], $evaluations[1]) as $n => $evaluation) {
        $efface = $trace(['evalcalcul.effacer'], 'evaluation', $n);
        if ($partiAvecSaClasse($evaluation['classe_id'], $efface)) continue;
        $ranger($efface,
            "L'évaluation de Défi calcul n° $n (classe n° {$evaluation['classe_id']}) a été effacée : l'effacer (menage.php emporte ensuite ses listes, ses passages et ses réponses)",
            "DELETE FROM evaluations_calcul WHERE id = $n;");
    }
    foreach (array_diff_key($profs[0], $profs[1]) as $n => $_) {
        $ranger($trace(['profs.supprimer'], 'compte', $n), "Le compte n° $n a été supprimé : le supprimer dans Mon compte, Professeurs");
    }

    // Les codes : celui de la RÉCENTE est sur les papiers distribués.
    $occupes = array_column($eleves[0], 'id', 'code');
    foreach (array_intersect_key($eleves[0], $eleves[1]) as $n => $eleve) {
        $code = (string)$eleves[1][$n]['code'];
        if ($code === $eleve['code']) continue;
        $gene = isset($occupes[$code]) && (string)$occupes[$code] !== (string)$n
            ? " — ATTENTION, dans la base restaurée ce code est encore celui de l'élève n° {$occupes[$code]} : traiter d'abord cet élève-là" : '';
        $ranger($trace(['eleves.regenerer'], 'eleve', $n), "L'élève n° $n a changé de code : remettre son code d'aujourd'hui$gene",
            "UPDATE eleves SET code = " . pour_sql($code) . " WHERE id = $n;");
    }

    // Un retrait écrit deux lignes au même instant : le collègue, et la classe.
    // Le journal ne dit donc sûrement QUELLE classe a perdu QUEL collègue que si
    // cet instant n'a qu'un retrait. Deux retraits à la même seconde, ou le
    // collègue seul (avant le 18/12/2026) : le partage reste « à vérifier », et
    // son effacement n'est pas dans le SQL à coller (relecture Codex du
    // 23/12/2026 : un partage perdu dans une panne y passait).
    // De même si la classe a été repartagée depuis (au même instant ou après) :
    // le partage redonné a pu être perdu, pas retiré.
    $retraits = [];
    $repartagee = []; // classe → l'instant de son dernier partage donné
    foreach ($journal as $l) {
        if ($l['action'] === 'partages.supprimer') $retraits[(string)$l['quand']][$l['cible_type']][] = (string)$l['cible_id'];
        if ($l['action'] === 'partages.ajouter' && $l['cible_type'] === 'classe') $repartagee[(string)$l['cible_id']] = (string)$l['quand'];
    }
    $retraitDe = function (string $classe, string $prof) use ($retraits, $repartagee): ?string {
        foreach (array_reverse($retraits, true) as $quand => $cibles) {
            if (($cibles['partage'] ?? []) === [$prof] && ($cibles['classe'] ?? []) === [$classe]) {
                return ($repartagee[$classe] ?? '') >= (string)$quand ? null : (string)$quand;
            }
        }
        return null;
    };

    // Les partages : retirés, ou d'un autre droit.
    foreach ($partages[0] as $cle => $partage) {
        ['classe_id' => $c, 'prof_id' => $p] = $partage;
        $retire = $retraitDe($c, $p);
        if ($partiAvecSaClasse($c, $retire)) continue;
        // (Parti avec le compte, de la même façon.)
        if (!isset($profs[1][$p]) && ($retire === null || $trace(['profs.supprimer'], 'compte', $p) !== null)) continue;
        if (!isset($partages[1][$cle])) {
            $ranger($retire, "Le partage de la classe n° $c avec le compte n° $p a été retiré",
                "DELETE FROM partages WHERE classe_id = $c AND prof_id = $p;");
        } elseif ($partages[1][$cle]['droit'] !== $partage['droit']) {
            $droit = (string)$partages[1][$cle]['droit'];
            $ranger($trace(['partages.ajouter', 'partages.supprimer'], 'partage', $p),
                "Le partage de la classe n° $c avec le compte n° $p a changé de droit : « $droit » aujourd'hui",
                "UPDATE partages SET droit = " . pour_sql($droit) . " WHERE classe_id = $c AND prof_id = $p;");
        }
    }

    // Les comptes : l'état d'aujourd'hui, jamais celui d'avant.
    foreach (array_intersect_key($profs[0], $profs[1]) as $n => $prof) {
        $neuf = $profs[1][$n];
        if ($neuf['actif'] !== $prof['actif']) {
            $ranger($trace(['profs.desactiver', 'profs.reactiver'], 'compte', $n),
                "Le compte n° $n est " . ((int)$neuf['actif'] === 1 ? 'actif' : 'DÉSACTIVÉ') . " aujourd'hui",
                "UPDATE profs SET actif = " . (int)$neuf['actif'] . " WHERE id = $n;");
        }
        // (La date d'un mot de passe temporaire ne se compare que si l'ancienne la connaît.)
        $dates = isset($ancienne['absentes']['mdp_temporaire_le']) ? [null, null] : [$neuf['mdp_temporaire_le'], $prof['mdp_temporaire_le']];
        if ([$neuf['mdp_hash'], $neuf['mdp_temporaire'], $dates[0]] !== [$prof['mdp_hash'], $prof['mdp_temporaire'], $dates[1]]) {
            $ranger($trace(['motdepasse', 'profs.reinitialiser'], 'compte', $n),
                "Le compte n° $n a changé de mot de passe : remettre celui d'aujourd'hui",
                "UPDATE profs SET mdp_hash = " . pour_sql($neuf['mdp_hash']) . ", mdp_temporaire = " . (int)$neuf['mdp_temporaire']
                . ", mdp_temporaire_le = " . pour_sql($neuf['mdp_temporaire_le']) . " WHERE id = $n;");
        }
        if ($neuf['admin'] !== $prof['admin']) {
            $verifier[] = "Le compte n° $n est " . ((int)$neuf['admin'] === 1 ? 'administrateur' : 'simple professeur') . " aujourd'hui, pas dans la base restaurée";
        }
    }

    return ['refaire' => $refaire, 'verifier' => $verifier, 'sql' => $sql, 'journal' => count($journal),
        'perdus' => [
            'classe(s)' => count(array_diff_key($classes[1], $classes[0])),
            'élève(s)' => count(array_diff_key($eleves[1], $eleves[0])),
            'compte(s) de professeur' => count(array_diff_key($profs[1], $profs[0])),
            'partage(s)' => count(array_diff_key($partages[1], $partages[0])),
            'évaluation(s) de Défi calcul' => count(array_diff_key($evaluations[1], $evaluations[0])),
        ]];
}

if (count($argv) !== 3) echouer("Usage : php comparer-sauvegardes.php <ancienne.sql> <recente.sql>");
$ancienne = lire_sauvegarde($argv[1]);
$recente = lire_sauvegarde($argv[2]);
if (strcmp($ancienne['date'], $recente['date']) > 0) {
    echouer("L'ancienne ({$ancienne['date']}) est plus récente que la récente ({$recente['date']}) : les deux fichiers sont à l'envers.");
}
$r = comparer($ancienne, $recente);

$ecrire = fn(string $texte = '') => fwrite(STDOUT, $texte . "\n");
$liste = function (array $lignes) use ($ecrire): void {
    foreach ($lignes as $ligne) $ecrire("  - $ligne");
};
$ecrire("Base restaurée : {$ancienne['nom']} ({$ancienne['date']})");
$ecrire("État d'avant la restauration : {$recente['nom']} ({$recente['date']})");
$ecrire("{$r['journal']} geste(s) réussi(s) au journal depuis ce jour-là.");
$ecrire();
$ecrire("1. À REFAIRE dans la base restaurée : " . count($r['refaire']));
$liste($r['refaire']);
$ecrire();
$ecrire("2. À VÉRIFIER d'abord, le journal ne le dit pas sûrement : " . count($r['verifier']));
$liste($r['verifier']);
if ($r['verifier'] !== []) {
    $ecrire("  Si la base d'avant la restauration était abîmée, ce qui y manque a pu être PERDU et non");
    $ecrire("  effacé : demande au professeur de la classe avant de supprimer quoi que ce soit.");
}
$ecrire();
$ecrire("3. À coller dans phpMyAdmin, onglet SQL, après relecture (seulement ce que dit le journal) :");
$ecrire($r['sql'] === [] ? "  (rien)" : implode("\n", $r['sql']));
$ecrire();
$perdus = array_filter($r['perdus']);
$ecrire("4. Créé depuis, donc absent de la base restaurée : "
    . ($perdus === [] ? 'rien.' : implode(', ', array_map(fn($quoi, $n) => "$n $quoi", array_keys($perdus), $perdus)) . '.'));
$ecrire();
$ecrire("Rien n'a été modifié. Ce rapport porte des codes et des empreintes : efface-le après usage.");
