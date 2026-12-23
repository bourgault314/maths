<?php
// Sauvegarde de la base — À DÉPOSER LE TEMPS DE LA FAIRE, PUIS À SUPPRIMER.
//
// Elle produit un fichier SQL complet (structure et contenu de toutes les
// tables du suivi), CHIFFRÉ avant de quitter le serveur avec une phrase que
// toi seul connais. Le format est celui d'openssl, pas un format à moi : le
// fichier se déchiffre dans dix ans avec une ligne de commande ordinaire,
// même si ce projet n'existe plus.
//
//   openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -md sha256 \
//     -in suivi-AAAA-MM-JJ.sql.enc -out suivi-AAAA-MM-JJ.sql
//
// (Repli sans openssl : php _serveur/outils/dechiffrer.php <fichier>.)
//
// Audit Codex du 07/12/2026 :
//  - constat 1 : SANS CHIFFREMENT, PAS DE SAUVEGARDE. L'ancien repli rendait
//    le SQL en clair quand l'extension openssl manquait (prénoms, codes,
//    progressions, hachages des mots de passe, lisibles sur le poste et
//    partout où le fichier est copié). La page refuse maintenant de fabriquer
//    l'export, et vérifie que le fichier chiffré se relit avant de l'envoyer ;
//  - constat 2 : le mot de passe d'installation n'est plus recopié dans un
//    champ caché de la page. La première étape donne un JETON D'OPÉRATION :
//    tiré au hasard, rangé haché (table « billets », type « sauvegarde »),
//    valable DUREE_JETON_SAUVEGARDE secondes, à usage unique, et qui ne sert
//    qu'à télécharger CETTE sauvegarde.
//
// verifier.php devient ROUGE tant que ce fichier reste en ligne.
// Mode d'emploi complet, rythme et rangement : _serveur/EXPLOITATION.md.

declare(strict_types=1);

require __DIR__ . '/lib/bd.php';
require __DIR__ . '/lib/limite.php';
require_once __DIR__ . '/lib/entetes.php';

// Sur toutes les réponses, y compris le fichier téléchargé.
entetes_securite();

// « versions » (historique de sept jours) et « journal » (actions des
// professeurs, douze mois) sont arrivés le 06/09/2026 : une sauvegarde doit
// rendre un serveur ENTIER, pas seulement les progressions du jour.
// Lot E1 (15/10/2026) : « modeles_evaluation », les modèles d'évaluation des
// tables de chaque professeur — des réglages, pas une donnée d'élève.
const TABLES_SAUVEGARDEES = ['profs', 'classes', 'eleves', 'progressions', 'partages', 'versions', 'journal', 'records', 'modeles_evaluation', 'series_calcul', 'cours_ouvertures',
    // Étape 6 de Solèy (23/12/2026) : les niveaux inventés par des élèves.
    'soley_niveaux', 'soley_niveaux_joues',
    // Lot 2 de l'évaluation personnalisée de Défi calcul (18/12/2026) : les
    // listes, les scores et les erreurs sont gardés, donc sauvegardés.
    'evaluations_calcul', 'evaluations_calcul_eleves', 'evaluations_calcul_passages', 'evaluations_calcul_reponses'];
// sessions_prof, compteurs et billets : leur STRUCTURE part dans la
// sauvegarde, leur CONTENU non. Ils ne tiennent que des jetons à durée de vie
// courte (sessions ouvertes, compteurs de cinq minutes, liens d'entrée de deux
// minutes) : les restaurer serait remettre en service des jetons périmés.
//
// Mais les OUBLIER complètement était une erreur, trouvée le 05/09/2026 en
// faisant vraiment la restauration : sur une base neuve, les trois tables
// n'existaient pas, et la première connexion d'un professeur répondait 500
// (l'écriture de sa session n'avait nulle part où aller). Une sauvegarde doit
// rendre un serveur qui MARCHE, pas seulement des données.
// Séance en direct (07/10/2026) : ses trois tables suivent la même règle, pour
// une raison de plus — les réponses d'une séance ne doivent survivre nulle
// part, et surtout pas dans un fichier de sauvegarde gardé des mois.
const TABLES_STRUCTURE_SEULE = ['sessions_prof', 'compteurs', 'billets',
    'directs', 'directs_questions', 'directs_reponses'];
const ITERATIONS_PBKDF2 = 200000;
// La phrase de chiffrement : vingt caractères au moins, comme le mot de passe
// d'installation (audit Codex, 23/12/2026 ; douze avant). Le fichier voyage
// (OneDrive) : qui l'a peut essayer des phrases sans limite. Les sauvegardes
// déjà faites se déchiffrent toujours avec leur phrase d'alors.
const LONGUEUR_PHRASE = 20;
// Le jeton d'opération de la seconde étape : cinq minutes pour saisir la
// phrase deux fois, puis il ne vaut plus rien.
const DUREE_JETON_SAUVEGARDE = 300;

// Le chiffrement est-il possible ICI ? L'extension, et l'algorithme.
function chiffrement_disponible(): bool
{
    return function_exists('openssl_encrypt') && function_exists('openssl_decrypt')
        && function_exists('openssl_get_cipher_methods')
        && in_array('aes-256-cbc', array_map('strtolower', openssl_get_cipher_methods()), true);
}

// Le jeton d'opération : rangé haché dans « billets » (eleve_id 0, type
// « sauvegarde » — jamais échangé par api/eleve.php, qui n'accepte que les
// billets d'entrée et de fiche), rendu en clair une seule fois, dans la page.
// $echeance (relecture Codex de #1401, constat 2) : après des phrases
// refusées, le jeton neuf garde l'ÉCHÉANCE D'ORIGINE — les cinq minutes
// comptent depuis le mot de passe, pas depuis le dernier essai.
function emettre_jeton_sauvegarde(PDO $pdo, ?int $echeance = null): string
{
    $pdo->prepare('DELETE FROM billets WHERE expire_le < ?')->execute([time()]);
    $jeton = bin2hex(random_bytes(16));
    $pdo->prepare('INSERT INTO billets (hash, eleve_id, type, expire_le) VALUES (?, 0, ?, ?)')
        ->execute([hash('sha256', $jeton), 'sauvegarde', $echeance ?? time() + DUREE_JETON_SAUVEGARDE]);
    return $jeton;
}

// Consomme le jeton : son échéance si c'est CET appel qui l'a effacé et
// qu'il n'était pas périmé, sinon null. Un jeton se consomme même quand la
// suite échoue (phrases différentes) : la page en redonne un neuf, à la même
// échéance.
function consommer_jeton_sauvegarde(PDO $pdo, string $jeton): ?int
{
    if (preg_match('/^[0-9a-f]{32}$/', $jeton) !== 1) return null;
    $hash = hash('sha256', $jeton);
    $requete = $pdo->prepare("SELECT expire_le FROM billets WHERE hash = ? AND type = 'sauvegarde'");
    $requete->execute([$hash]);
    $expire = $requete->fetchColumn();
    $requete->closeCursor();
    if ($expire === false) return null;
    $suppression = $pdo->prepare("DELETE FROM billets WHERE hash = ? AND type = 'sauvegarde'");
    $suppression->execute([$hash]);
    return $suppression->rowCount() === 1 && (int)$expire >= time() ? (int)$expire : null;
}

// Le fichier SQL, en clair, tel qu'on le rendrait à phpMyAdmin.
//
// TOUT est lu dans un même INSTANTANÉ (lib/bd.php) depuis le 06/09/2026,
// COMPTES COMPRIS — constat I-06 de l'audit de ChatGPT. Les tables étaient
// lues l'une après l'autre, hors transaction : un élève qui enregistrait
// pendant l'export (une classe de 4e à 10 h, c'est une écriture par calcul)
// pouvait laisser un fichier où sa progression existe mais pas son élève, ou
// un en-tête « eleves : 27 ligne(s) » suivi de 28 INSERT. Une sauvegarde qui
// ne se recolle pas est pire que pas de sauvegarde : on ne s'en aperçoit que
// le jour où on la restaure.
function texte_de_la_sauvegarde(PDO $pdo): string
{
    instantane_ouvrir($pdo);
    try {
        return texte_de_la_sauvegarde_dans_l_instantane($pdo);
    } finally {
        instantane_fermer($pdo);
    }
}

function texte_de_la_sauvegarde_dans_l_instantane(PDO $pdo): string
{
    $comptes = comptes_des_tables($pdo);
    $mysql = pilote($pdo) === 'mysql';
    $sql = "-- Sauvegarde du serveur de suivi maths&go (suivi.mathsgo.re)\n";
    $sql .= "-- date : " . maintenant() . "\n";
    foreach ($comptes as $table => $nombre) {
        $sql .= "-- $table : $nombre ligne(s)\n";
    }
    $sql .= "-- " . implode(', ', TABLES_STRUCTURE_SEULE) . " : structure seule (jetons de courte durée)\n";
    $sql .= "-- Restauration : voir _serveur/EXPLOITATION.md\n";
    $sql .= $mysql ? "SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\n" : "";
    $sql .= "\n";

    foreach (array_merge(tables_sauvegardees($pdo), TABLES_STRUCTURE_SEULE) as $table) {
        $avecContenu = in_array($table, TABLES_SAUVEGARDEES, true);
        $sql .= "-- ------------------------------------------------------------ $table\n";
        if (!$avecContenu) {
            $sql .= "-- structure seule : cette table ne contient que des jetons de courte durée\n";
        }
        $sql .= "DROP TABLE IF EXISTS `$table`;\n";
        if ($mysql) {
            $creation = $pdo->query("SHOW CREATE TABLE `$table`")->fetch(PDO::FETCH_NUM);
            $sql .= $creation[1] . ";\n";
        } else {
            // Sur SQLite (les tests), le schéma du dépôt fait foi.
            foreach (schema('mysql') as $instruction) {
                if (str_contains($instruction, "EXISTS $table (")) $sql .= $instruction . ";\n";
            }
        }
        if (!$avecContenu) { $sql .= "\n"; continue; }
        $lignes = $pdo->query("SELECT * FROM `$table`");
        foreach ($lignes as $ligne) {
            $colonnes = array_map(fn($nom) => "`$nom`", array_keys($ligne));
            $valeurs = array_map(function ($valeur) use ($pdo) {
                if ($valeur === null) return 'NULL';
                if (is_int($valeur)) return (string)$valeur;
                return $pdo->quote((string)$valeur);
            }, array_values($ligne));
            $sql .= "INSERT INTO `$table` (" . implode(', ', $colonnes) . ") VALUES ("
                . implode(', ', $valeurs) . ");\n";
        }
        $sql .= "\n";
    }
    if ($mysql) $sql .= "SET FOREIGN_KEY_CHECKS = 1;\n";
    return $sql;
}

// Le format « Salted__ » d'openssl : 8 octets de marque, 8 octets de sel, puis
// AES-256-CBC. Clé et vecteur tirés de la phrase par PBKDF2-SHA256.
function chiffrer_comme_openssl(string $clair, string $phrase): string
{
    $sel = random_bytes(8);
    $matiere = hash_pbkdf2('sha256', $phrase, $sel, ITERATIONS_PBKDF2, 48, true);
    $cle = substr($matiere, 0, 32);
    $iv = substr($matiere, 32, 16);
    $chiffre = openssl_encrypt($clair, 'aes-256-cbc', $cle, OPENSSL_RAW_DATA, $iv);
    if (!is_string($chiffre) || $chiffre === '') throw new RuntimeException("Le chiffrement a échoué.");
    // Relu avant de partir (constat 1) : un fichier qui ne se déchiffre pas
    // en redonnant exactement le SQL n'est pas une sauvegarde.
    $relu = openssl_decrypt($chiffre, 'aes-256-cbc', $cle, OPENSSL_RAW_DATA, $iv);
    if (!is_string($relu) || !hash_equals(hash('sha256', $clair), hash('sha256', $relu))) {
        throw new RuntimeException("Le fichier chiffré ne se relit pas : rien n'est envoyé.");
    }
    return "Salted__" . $sel . $chiffre;
}

// Les tables à sauvegarder qui EXISTENT : « records » (lot « Les records »)
// n'arrive qu'avec migrer.php — une sauvegarde faite avant ne doit pas
// tomber en panne dessus.
function tables_sauvegardees(PDO $pdo): array
{
    return array_values(array_filter(TABLES_SAUVEGARDEES, fn(string $table): bool => table_existe($pdo, $table)));
}

function comptes_des_tables(PDO $pdo): array
{
    $comptes = [];
    foreach (tables_sauvegardees($pdo) as $table) {
        $comptes[$table] = (int)$pdo->query("SELECT COUNT(*) FROM `$table`")->fetchColumn();
    }
    return $comptes;
}

$message = '';
$autorise = false;
$comptes = [];
$jetonOperation = '';
$chiffrementPossible = chiffrement_disponible();
// Les champs du formulaire : des chaînes, rien d'autre (constat 15).
$champ = fn(string $nom): string => is_string($_POST[$nom] ?? null) ? $_POST[$nom] : '';

try {
    $pdo = bd();
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
        if (!$chiffrementPossible) {
            // Constat 1 : on ne fabrique rien, on ne compare même pas le mot
            // de passe. Rien ne sort en clair.
            $message = "Le chiffrement (extension openssl, AES-256) manque sur cet hébergement : "
                . "aucune sauvegarde ne sort d'ici en clair. Demande à OVH d'activer openssl, ou change de version de PHP dans le manager.";
        } elseif ($champ('etape') === 'telecharger') {
            // Seconde étape : le jeton d'opération, pas le mot de passe.
            $echeanceOperation = consommer_jeton_sauvegarde($pdo, $champ('operation'));
            if ($echeanceOperation === null) {
                $message = "Le délai de cinq minutes est passé (ou la page a déjà servi) : redonne le mot de passe d'installation.";
            } else {
                $autorise = true;
                $phrase = $champ('phrase');
                $repete = $champ('repete');
                if ($phrase !== $repete) {
                    $message = "Les deux phrases saisies ne sont pas les mêmes.";
                } elseif (!mb_check_encoding($phrase, 'UTF-8') || mb_strlen($phrase, 'UTF-8') < LONGUEUR_PHRASE) {
                    $message = "La phrase de chiffrement doit faire au moins " . LONGUEUR_PHRASE . " caractères (quatre ou cinq mots au hasard) : c'est elle qui protège tout le fichier.";
                } else {
                    $corps = chiffrer_comme_openssl(texte_de_la_sauvegarde($pdo), $phrase);
                    $nom = "suivi-" . gmdate('Y-m-d') . ".sql.enc";
                    header('Content-Type: application/octet-stream');
                    header('Content-Disposition: attachment; filename="' . $nom . '"');
                    header('Content-Length: ' . strlen($corps));
                    header('Cache-Control: no-store');
                    echo $corps;
                    exit;
                }
                // Phrases refusées : un jeton neuf pour réessayer, sans
                // redemander le mot de passe — à la MÊME échéance.
                $comptes = comptes_des_tables($pdo);
                $jetonOperation = emettre_jeton_sauvegarde($pdo, $echeanceOperation);
            }
        } else {
            // Première étape : le frein partagé de lib/limite.php
            // (verdict_jeton_installation), le même que secours.php,
            // migrer.php, installer.php et verifier.php depuis le lot
            // « correctifs de l'audit Codex » (29/10/2026) : dix échecs par
            // bloc d'adresse et par dix minutes, toutes pages confondues ; les
            // réussites ne comptent pas. On compte soi-même : limiter()
            // répondrait en JSON sur une page HTML.
            $verdict = verdict_jeton_installation($champ('jeton'));
            if ($verdict !== 'ok') {
                $message = message_jeton_installation($verdict);
            } else {
                $autorise = true;
                $comptes = comptes_des_tables($pdo);
                $jetonOperation = emettre_jeton_sauvegarde($pdo);
            }
        }
    }
} catch (Throwable $e) {
    error_log('sauvegarde: ' . $e->getMessage());
    $message = "La sauvegarde n'a pas pu se faire (détail dans le journal d'erreurs du serveur).";
    $autorise = false;
}

header('Content-Type: text/html; charset=utf-8');
entetes_page();
header('X-Robots-Tag: noindex, nofollow');
?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Sauvegarde — serveur de suivi maths&go</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; margin: 0; background: #f5f7fa; color: #1c2b3a; }
  main { max-width: 34rem; margin: 3rem auto; background: #fff; padding: 1.5rem; border-radius: 12px;
         box-shadow: 0 2px 12px rgba(0,0,0,.08); }
  h1 { font-size: 1.3rem; margin-top: 0; }
  p.intro { color: #4a5b6e; }
  label { display: block; margin: 1rem 0 .3rem; font-weight: 600; }
  input { width: 100%; box-sizing: border-box; padding: .7rem; font-size: 1rem;
          border: 1px solid #b9c6d4; border-radius: 8px; }
  button { margin-top: 1.4rem; min-height: 44px; padding: 0 1.2rem; font-size: 1rem; font-weight: 600;
           color: #fff; background: #1d6fb8; border: 0; border-radius: 8px; cursor: pointer; }
  .message { margin-top: 1rem; padding: .8rem 1rem; border-radius: 8px; background: #fdf3d8; }
  .apres { margin-top: 1.2rem; padding: .8rem 1rem; border-radius: 8px; background: #fdecec;
           font-weight: 600; color: #b42318; }
  ul { margin: .6rem 0 0; padding-left: 1.2rem; color: #4a5b6e; }
</style>
</head>
<body>
<main>
  <h1>Sauvegarde de la base du suivi</h1>
  <p class="intro">Le fichier produit contient toutes les classes, tous les élèves
  et toutes les progressions. Il est chiffré avant de quitter le serveur : sans
  la phrase, il est illisible. Note bien cette phrase — sans elle, la sauvegarde
  ne sert à rien.</p>
  <?php if (!$chiffrementPossible): ?>
    <p class="apres">Le chiffrement (openssl) manque sur cet hébergement : la page ne fabrique
    AUCUNE sauvegarde tant qu'il n'est pas là. Rien ne sort en clair.</p>
  <?php endif; ?>
  <?php if ($message !== ''): ?>
    <p class="message"><?= htmlspecialchars($message, ENT_QUOTES) ?></p>
  <?php endif; ?>
  <form method="post" autocomplete="off">
    <input type="hidden" name="etape" value="<?= $autorise ? 'telecharger' : 'compter' ?>">
    <?php if ($autorise): ?>
      <!-- Pas le mot de passe d'installation (audit Codex du 07/12/2026,
           constat 2) : un jeton d'opération, valable cinq minutes, une fois,
           pour cette seule sauvegarde. -->
      <input type="hidden" name="operation" value="<?= htmlspecialchars($jetonOperation, ENT_QUOTES) ?>">
    <?php else: ?>
      <label for="jeton">Mot de passe d'installation (celui de config.php)</label>
      <input id="jeton" name="jeton" type="password" required autofocus>
    <?php endif; ?>
    <?php if ($autorise): ?>
      <p class="intro">Ce que contient la base en ce moment :</p>
      <ul>
        <?php foreach ($comptes as $table => $nombre): ?>
          <li><?= htmlspecialchars($table, ENT_QUOTES) ?> : <?= (int)$nombre ?> ligne(s)</li>
        <?php endforeach; ?>
      </ul>
      <p class="intro">Recopie ces nombres dans le journal des sauvegardes
      (<code>_serveur/EXPLOITATION.md</code>) : c'est ce qu'on recompte après une restauration.</p>
      <label for="phrase">Phrase de chiffrement (<?= LONGUEUR_PHRASE ?> caractères au moins)</label>
      <input id="phrase" name="phrase" type="password" required autofocus>
      <label for="repete">La même, pour être sûr</label>
      <input id="repete" name="repete" type="password" required>
      <button type="submit">Télécharger la sauvegarde chiffrée</button>
    <?php else: ?>
      <button type="submit">Continuer</button>
    <?php endif; ?>
  </form>
  <p class="apres">SUPPRIME le fichier sauvegarde.php du serveur dès que le
  téléchargement est fini.</p>
</main>
</body>
</html>
