<?php
// Page d'installation, à utiliser UNE SEULE FOIS puis à supprimer.
// Crée les tables et le premier compte prof.

declare(strict_types=1);

require __DIR__ . '/lib/bd.php';
require __DIR__ . '/lib/auth.php';
require_once __DIR__ . '/lib/entetes.php';

header('Content-Type: text/html; charset=utf-8');
entetes_page();

$message = '';
$termine = false;

try {
    $pdo = bd();
    // Audit Codex du 07/12/2026, constat 2 : RIEN n'est créé avant le mot de
    // passe d'installation. Avant, installer_tables() tournait dès
    // l'ouverture de la page, pour n'importe qui. Seule exception : la table
    // « compteurs », dont le frein du mot de passe a besoin pour compter dès
    // le premier essai (lib/limite.php, verdict_jeton_installation). Elle ne
    // contient que des clés hachées et des nombres.
    installer_table_compteurs($pdo);
    $dejaInstalle = table_existe($pdo, 'profs')
        && (int)$pdo->query('SELECT COUNT(*) FROM profs')->fetchColumn() > 0;

    if ($dejaInstalle) {
        $termine = true;
        $message = "Le serveur est déjà installé. Tu peux supprimer ce fichier installer.php.";
    } elseif (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
        // Le frein partagé de lib/limite.php (audit Codex du 22/10/2026,
        // défaut 3) : la table « compteurs » existe (ci-dessus), il peut donc
        // compter dès le premier essai.
        $champ = fn(string $nom): string => is_string($_POST[$nom] ?? null) ? $_POST[$nom] : '';
        $verdict = verdict_jeton_installation($champ('jeton'));
        if ($verdict !== 'ok') {
            $message = message_jeton_installation($verdict);
        } else {
            // Le mot de passe est le bon : maintenant seulement, le schéma.
            installer_tables($pdo);
            try {
                // Le tout premier compte est administrateur : lui seul pourra en créer d'autres.
                creer_prof($pdo, $champ('identifiant'), $champ('motdepasse'), true);
                $termine = true;
                $message = "Compte créé. SUPPRIME MAINTENANT le fichier installer.php, puis va sur /prof/.";
            } catch (InvalidArgumentException $e) {
                $message = $e->getMessage();
            }
        }
    }
} catch (Throwable $e) {
    // Lot 11 (05/09/2026) : le message d'origine était recopié tel quel dans la
    // page. Une exception PDO cite l'hôte de la base, le nom de la base et
    // l'utilisateur — installer.php est en ligne quelques minutes, mais n'importe
    // qui peut l'ouvrir pendant ce temps. Le détail va au journal du serveur,
    // que seul l'hébergeur donne.
    error_log('installer: ' . $e->getMessage());
    $message = "Le serveur n'a pas pu répondre : vérifie config.php (hôte, base, "
        . "utilisateur, mot de passe). Le détail est dans le journal d'erreurs de l'hébergement.";
}
?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Installation du suivi maths&go</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; margin: 0; background: #f5f7fa; color: #1c2b3a; }
  main { max-width: 34rem; margin: 3rem auto; background: #fff; padding: 1.5rem; border-radius: 12px;
         box-shadow: 0 2px 12px rgba(0,0,0,.08); }
  h1 { font-size: 1.3rem; margin-top: 0; }
  label { display: block; margin: 1rem 0 .3rem; font-weight: 600; }
  input { width: 100%; box-sizing: border-box; padding: .7rem; font-size: 1rem;
          border: 1px solid #b9c6d4; border-radius: 8px; }
  button { margin-top: 1.4rem; min-height: 44px; padding: 0 1.2rem; font-size: 1rem; font-weight: 600;
           color: #fff; background: #1d6fb8; border: 0; border-radius: 8px; cursor: pointer; }
  .message { margin-top: 1rem; padding: .8rem 1rem; border-radius: 8px; background: #fdf3d8; }
  .fini { background: #e2f4e4; }
</style>
</head>
<body>
<main>
  <h1>Installation du serveur de suivi</h1>
  <?php if ($message !== ''): ?>
    <p class="message <?= $termine ? 'fini' : '' ?>"><?= htmlspecialchars($message, ENT_QUOTES) ?></p>
  <?php endif; ?>
  <?php if (!$termine): ?>
  <form method="post">
    <label for="jeton">Mot de passe d'installation (celui de config.php)</label>
    <input id="jeton" name="jeton" type="password" autocomplete="off" required>
    <label for="identifiant">Ton identifiant de prof</label>
    <input id="identifiant" name="identifiant" type="text" autocomplete="username" required>
    <label for="motdepasse">Ton mot de passe (12 à 72 caractères)</label>
    <input id="motdepasse" name="motdepasse" type="password" autocomplete="new-password" minlength="12" required>
    <button type="submit">Créer mon compte</button>
  </form>
  <?php endif; ?>
</main>
</body>
</html>
