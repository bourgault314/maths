<?php
// Comptes prof : mot de passe haché, session par jeton à durée limitée.

declare(strict_types=1);

// Pour oublier_compteurs_du_code() à la suppression d'un compte.
require_once __DIR__ . '/limite.php';
require_once __DIR__ . '/billets.php';
// Pour oublier_versions_de_l_eleve() : l'historique part avec l'élève.
require_once __DIR__ . '/versions.php';
// Pour oublier_direct_de_la_classe() : une séance en direct part avec sa classe.
require_once __DIR__ . '/direct.php';
// Pour oublier_modeles_du_prof() : les modèles d'évaluation partent avec le compte.
require_once __DIR__ . '/evaluation.php';
// Pour oublier_series_calcul_du_prof() : les séries gardées aussi.
require_once __DIR__ . '/series_calcul.php';
// Pour effacer_classe_dans_la_transaction() : les classes d'un compte supprimé
// partent par LE chemin de suppression d'une classe (lot « correctifs de
// l'audit Codex », 29/10/2026).
require_once __DIR__ . '/archives.php';

// Lot 7 : quatre heures, pas douze. Douze couvraient une journée entière de
// collège ; quatre couvrent une demi-journée, et la page se déconnecte d'elle-même
// au bout de 30 minutes sans activité (prof/index.php). Une session oubliée sur
// un poste de salle des profs ne traverse plus la pause de midi.
const DUREE_SESSION_HEURES = 4;
// Audit Codex du 07/12/2026, constat 7 : les trente minutes sans geste sont
// tenues par le SERVEUR, plus seulement par la page. Avant, le verrou de la
// page fermait l'onglet, mais la session restait valable côté serveur jusqu'à
// ses quatre heures : un onglet fermé sans réseau, ou un jeton copié,
// continuait d'ouvrir les classes. Chaque session porte « actif_le »,
// l'instant du dernier appel qui vient d'un GESTE du professeur ; au-delà de
// INACTIVITE_SESSION_SECONDES, elle est effacée au premier appel suivant.
// Les interrogations automatiques de la page (le tableau de la séance en
// direct, l'état d'une évaluation ouverte) ne repoussent PAS l'échéance :
// sinon un onglet oublié sur une évaluation tiendrait la session ouverte
// quatre heures (api/prof.php, ACTIONS_AUTOMATIQUES).
const INACTIVITE_SESSION_SECONDES = 1800;
// L'instant n'est réécrit qu'une fois par minute au plus : une page qui
// enchaîne dix appels n'écrit pas dix fois la même ligne.
const ACTIVITE_SESSION_PAS = 60;
// Les comptes sont hachés en bcrypt à coût fixe : le coût par défaut de PHP
// change d'une version à l'autre (10 en 8.2, 12 en 8.4) et le hachage de
// remplacement ci-dessous doit coûter exactement le même temps qu'un compte.
const COUT_BCRYPT = 10;
// password_hash() d'une valeur aléatoire jetée, coût 10 : aucun mot de passe
// ne lui correspond, mais password_verify() met le même temps à le dire.
const HASH_DE_REMPLACEMENT = '$2y$10$W34TaICveBz/iuy8Y4cjmui7TjnGnYY.R5iJ2W4MVC58NYV..KEEO';
// Longueur d'un mot de passe, en OCTETS. Le maximum n'est pas un choix de
// confort : c'est la limite de bcrypt (voir motdepasse_refuse()).
const LONGUEUR_MOTDEPASSE_MIN = 12;
const LONGUEUR_MOTDEPASSE_MAX = 72;

// Ce qu'on demande à un mot de passe : la LONGUEUR, pas des majuscules ou des
// symboles imposés — c'est la recommandation actuelle (ANSSI, NIST) : une
// phrase longue vaut mieux qu'un « P@ssw0rd! » ; et le serveur ralentit les
// essais sur un même compte, ce qui rend la devinette en ligne impossible.
// Deux refus de bon sens en plus : rien que des chiffres (une date, un
// téléphone) et l'identifiant dedans. Renvoie le reproche, ou null.
function motdepasse_refuse(string $motdepasse, string $identifiant): ?string
{
    // Compté en OCTETS, jamais en caractères (M-03, audit du 05/09/2026).
    //
    // bcrypt ne lit que les 72 PREMIERS octets de ce qu'on lui donne et jette
    // silencieusement le reste : deux phrases qui commencent pareil sur 72
    // octets ouvrent le même compte. Une phrase de 90 caractères ne protège
    // donc pas mieux qu'une de 72 — elle donne seulement l'impression de le
    // faire, et c'est cela qu'on refuse.
    //
    // Et en octets parce qu'un « é » en compte deux, un émoji quatre : une
    // phrase de quarante caractères accentués peut dépasser 72 octets. Un
    // maxlength dans le formulaire compte des caractères, il ne suffit pas —
    // c'est ici que la règle se tient.
    $octets = strlen($motdepasse);
    if ($octets < LONGUEUR_MOTDEPASSE_MIN) {
        return "Le mot de passe doit faire 12 à 72 caractères : celui-ci est trop court.";
    }
    if ($octets > LONGUEUR_MOTDEPASSE_MAX) {
        return "Le mot de passe doit faire 12 à 72 caractères : celui-ci est trop long "
            . "(les lettres accentuées et les émojis comptent double ou plus).";
    }
    if (ctype_digit($motdepasse)) {
        return "Un mot de passe fait seulement de chiffres (date, téléphone…) est trop facile à deviner.";
    }
    $identifiant = trim($identifiant);
    if ($identifiant !== '' && mb_strlen($identifiant) >= 3 && mb_stripos($motdepasse, $identifiant) !== false) {
        return "Le mot de passe ne doit pas contenir l'identifiant.";
    }
    return null;
}

function creer_prof(PDO $pdo, string $identifiant, string $motdepasse, bool $admin = false, bool $temporaire = false): int
{
    $identifiant = trim($identifiant);
    if ($identifiant === '' || mb_strlen($identifiant) > 40) {
        throw new InvalidArgumentException("Identifiant invalide.");
    }
    if (($reproche = motdepasse_refuse($motdepasse, $identifiant)) !== null) {
        throw new InvalidArgumentException($reproche);
    }
    $existe = $pdo->prepare('SELECT id FROM profs WHERE identifiant = ?');
    $existe->execute([$identifiant]);
    if ($existe->fetchColumn() !== false) {
        throw new InvalidArgumentException("Cet identifiant est déjà pris.");
    }
    // Une seule écriture (relecture Codex du lot) : jamais un compte créé sans
    // la date de son temporaire.
    if (temporaires_dates($pdo)) {
        $pdo->prepare('INSERT INTO profs (identifiant, mdp_hash, admin, mdp_temporaire, mdp_temporaire_le, cree_le) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([$identifiant, hacher_motdepasse($motdepasse), $admin ? 1 : 0, $temporaire ? 1 : 0, $temporaire ? maintenant() : null, maintenant()]);
    } else {
        $pdo->prepare('INSERT INTO profs (identifiant, mdp_hash, admin, mdp_temporaire, cree_le) VALUES (?, ?, ?, ?, ?)')
            ->execute([$identifiant, hacher_motdepasse($motdepasse), $admin ? 1 : 0, $temporaire ? 1 : 0, maintenant()]);
    }
    return (int)$pdo->lastInsertId();
}

// Audit Codex du serveur (18/12/2026, point 5) : un mot de passe temporaire
// oublié dans un courriel ou sur un papier restait valable des mois, et celui
// qui le trouvait choisissait le mot de passe définitif. Il expire désormais
// JOURS_MOTDEPASSE_TEMPORAIRE jours après avoir été donné (lib/bd.php) ; la
// connexion répond alors exactement comme à un mauvais mot de passe, et la
// liste des professeurs de l'administrateur dit « expiré ».
//
// Avant migrer.php, la colonne n'existe pas : rien n'expire, comme avant.
function temporaires_dates(PDO $pdo): bool
{
    static $connu = null;
    if ($connu === null) $connu = colonne_existe($pdo, 'profs', 'mdp_temporaire_le');
    return $connu;
}

// Vrai pour un mot de passe temporaire trop vieux. Une date absente alors que
// la colonne existe (ne devrait pas arriver : migrer.php date les anciens)
// compte comme expirée : dans le doute, on ferme.
function motdepasse_temporaire_expire(PDO $pdo, array $prof): bool
{
    if ((int)($prof['mdp_temporaire'] ?? 0) !== 1 || !temporaires_dates($pdo)) return false;
    $donne = strtotime((string)($prof['mdp_temporaire_le'] ?? ''));
    if ($donne === false) return true;
    return time() - $donne >= JOURS_MOTDEPASSE_TEMPORAIRE * 86400;
}

// Un compte pour un collègue : l'administrateur ne choisit pas son mot de
// passe — le serveur en tire un temporaire, rendu une seule fois, que le
// collègue remplace à sa première connexion. L'administrateur ne connaît donc
// jamais le vrai mot de passe de personne.
function creer_prof_temporaire(PDO $pdo, string $identifiant): array
{
    // Retiré si, par hasard, il contenait l'identifiant.
    do {
        $temporaire = motdepasse_temporaire();
    } while (motdepasse_refuse($temporaire, $identifiant) !== null);
    $id = creer_prof($pdo, $identifiant, $temporaire, false, true);
    return ['id' => $id, 'motdepasse' => $temporaire];
}

function hacher_motdepasse(string $motdepasse): string
{
    return password_hash($motdepasse, PASSWORD_BCRYPT, ['cost' => COUT_BCRYPT]);
}

// Un mot de passe temporaire lisible à voix haute : douze caractères en trois
// groupes, sans les lettres qu'on confond avec des chiffres (l, o, i, 0, 1).
// Trente et un signes possibles à chaque place : plus de 2^59 combinaisons.
function motdepasse_temporaire(): string
{
    $alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
    $groupes = [];
    for ($g = 0; $g < 3; $g++) {
        $groupe = '';
        for ($i = 0; $i < 4; $i++) $groupe .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        $groupes[] = $groupe;
    }
    return implode('-', $groupes);
}

function ouvrir_session(PDO $pdo, string $identifiant, string $motdepasse): ?array
{
    $requete = $pdo->prepare('SELECT id, mdp_hash, actif, mdp_temporaire' . (temporaires_dates($pdo) ? ', mdp_temporaire_le' : '') . ' FROM profs WHERE identifiant = ?');
    $requete->execute([trim($identifiant)]);
    $prof = $requete->fetch();
    // Vérification à temps constant même si l'identifiant n'existe pas : le
    // hachage de remplacement est un VRAI bcrypt (même algorithme, même coût
    // que les comptes), pour que password_verify() prenne le même temps.
    // L'ancien faux hachage était mal formé : refusé sans calcul, il révélait
    // en 60 ms qu'un identifiant n'existait pas, contre 227 ms sinon.
    $hash = $prof['mdp_hash'] ?? HASH_DE_REMPLACEMENT;
    $bon = password_verify($motdepasse, $hash);
    // Un compte désactivé est refusé APRÈS le hachage, avec le même « non »
    // qu'un mauvais mot de passe : rien ne dit de dehors qu'il existe encore.
    // Un mot de passe temporaire expiré aussi (point 5 de l'audit du
    // 18/12/2026) : même « non », l'administrateur en redonne un.
    if (!$bon || $prof === false || (int)$prof['actif'] !== 1 || motdepasse_temporaire_expire($pdo, $prof)) {
        return null;
    }
    $jeton = bin2hex(random_bytes(32));
    $expire = gmdate('Y-m-d\TH:i:s\Z', time() + DUREE_SESSION_HEURES * 3600);
    if (sessions_avec_activite($pdo)) {
        $pdo->prepare('INSERT INTO sessions_prof (jeton_hash, prof_id, expire_le, actif_le) VALUES (?, ?, ?, ?)')
            ->execute([hash('sha256', $jeton), (int)$prof['id'], $expire, maintenant()]);
    } else {
        $pdo->prepare('INSERT INTO sessions_prof (jeton_hash, prof_id, expire_le) VALUES (?, ?, ?)')
            ->execute([hash('sha256', $jeton), (int)$prof['id'], $expire]);
    }
    $pdo->prepare('DELETE FROM sessions_prof WHERE expire_le < ?')->execute([maintenant()]);
    return ['jeton' => $jeton, 'expire_le' => $expire, 'mdp_temporaire' => (int)$prof['mdp_temporaire'] === 1];
}

// Le professeur change son propre mot de passe : l'ancien doit être le bon, le
// nouveau fait 12 à 72 octets et n'est pas l'ancien. Les AUTRES
// sessions du compte sont fermées (un jeton volé ne survit pas au changement) ;
// celle qui fait le changement reste ouverte. Un mot de passe temporaire cesse
// de l'être.
function changer_motdepasse(PDO $pdo, int $profId, string $jetonCourant, string $ancien, string $nouveau): void
{
    $requete = $pdo->prepare('SELECT mdp_hash, identifiant FROM profs WHERE id = ?');
    $requete->execute([$profId]);
    $prof = $requete->fetch();
    if ($prof === false || !password_verify($ancien, (string)$prof['mdp_hash'])) {
        throw new InvalidArgumentException("L'ancien mot de passe est incorrect.");
    }
    if (($reproche = motdepasse_refuse($nouveau, (string)$prof['identifiant'])) !== null) {
        throw new InvalidArgumentException($reproche);
    }
    if ($nouveau === $ancien) {
        throw new InvalidArgumentException("Le nouveau mot de passe doit être différent de l'ancien.");
    }
    $pdo->prepare('UPDATE profs SET mdp_hash = ?, mdp_temporaire = 0' . (temporaires_dates($pdo) ? ', mdp_temporaire_le = NULL' : '') . ' WHERE id = ?')
        ->execute([hacher_motdepasse($nouveau), $profId]);
    $pdo->prepare('DELETE FROM sessions_prof WHERE prof_id = ? AND jeton_hash <> ?')
        ->execute([$profId, hash('sha256', $jetonCourant)]);
}

// L'administrateur donne un mot de passe temporaire à un collègue qui a perdu
// le sien : toutes ses sessions sont fermées, et il devra en choisir un
// nouveau avant de faire quoi que ce soit d'autre (mdp_temporaire = 1, tenu
// par api/prof.php), dans les JOURS_MOTDEPASSE_TEMPORAIRE jours. Renvoie le
// mot de passe en clair, une seule fois.
function reinitialiser_motdepasse(PDO $pdo, int $profId): string
{
    $temporaire = motdepasse_temporaire();
    if (temporaires_dates($pdo)) {
        $pdo->prepare('UPDATE profs SET mdp_hash = ?, mdp_temporaire = 1, mdp_temporaire_le = ? WHERE id = ?')
            ->execute([hacher_motdepasse($temporaire), maintenant(), $profId]);
    } else {
        $pdo->prepare('UPDATE profs SET mdp_hash = ?, mdp_temporaire = 1 WHERE id = ?')
            ->execute([hacher_motdepasse($temporaire), $profId]);
    }
    fermer_sessions_du_prof($pdo, $profId);
    return $temporaire;
}

function fermer_sessions_du_prof(PDO $pdo, int $profId): void
{
    $pdo->prepare('DELETE FROM sessions_prof WHERE prof_id = ?')->execute([$profId]);
}

// Ce qu'un compte possède : ses classes et les élèves qu'elles contiennent.
function possessions_du_prof(PDO $pdo, int $profId): array
{
    $classes = $pdo->prepare('SELECT COUNT(*) FROM classes WHERE prof_id = ?');
    $classes->execute([$profId]);
    $eleves = $pdo->prepare('SELECT COUNT(*) FROM eleves WHERE classe_id IN (SELECT id FROM classes WHERE prof_id = ?)');
    $eleves->execute([$profId]);
    return ['classes' => (int)$classes->fetchColumn(), 'eleves' => (int)$eleves->fetchColumn()];
}

// Supprimer un compte, tout ou rien : ses sessions, les partages qu'il a reçus,
// et — s'il en possède — ses classes avec leurs élèves, leurs progressions,
// leurs historiques, leurs records, leurs partages et leurs compteurs. Rien
// d'orphelin ne reste.
//
// Audit Codex du 22/10/2026 (défaut 4) : cette fonction avait SA boucle de
// suppression des classes, recopiée de lib/archives.php, et elle oubliait
// les records — un faux record survivait à la suppression de son
// professeur, orphelin en base et dans les sauvegardes. Depuis le 29/10, les
// classes partent par effacer_classe_dans_la_transaction(), le corps unique
// de supprimer_classe() : une table de plus à effacer un jour se mettra à un
// seul endroit. La transaction reste celle du compte entier.
function supprimer_prof(PDO $pdo, int $profId): void
{
    avec_reprise($pdo, function () use ($pdo, $profId): void {
        transaction_ouvrir($pdo);
        try {
            // (Son verrou d'abord : une série qu'il garde au même instant passe
            // avant, et part avec lui, ou après, et n'est pas rangée.)
            $requete = $pdo->prepare('SELECT id FROM profs WHERE id = ?' . pour_mise_a_jour($pdo));
            $requete->execute([$profId]);
            $requete->closeCursor();
            $requete = $pdo->prepare('SELECT id FROM classes WHERE prof_id = ?');
            $requete->execute([$profId]);
            foreach ($requete->fetchAll() as $classe) {
                effacer_classe_dans_la_transaction($pdo, (int)$classe['id']);
            }
            // Ses billets de fiche en cours tombent avec ses partages (F06).
            oublier_billets_de_fiche_du_prof($pdo, $profId);
            $pdo->prepare('DELETE FROM partages WHERE prof_id = ?')->execute([$profId]);
            $pdo->prepare('DELETE FROM sessions_prof WHERE prof_id = ?')->execute([$profId]);
            oublier_modeles_du_prof($pdo, $profId);
            oublier_series_calcul_du_prof($pdo, $profId);
            $pdo->prepare('DELETE FROM profs WHERE id = ?')->execute([$profId]);
            transaction_valider($pdo);
        } catch (Throwable $e) {
            transaction_annuler($pdo);
            throw $e;
        }
    });
}

// La colonne « actif_le » n'existe qu'après migrer.php : avant, les sessions
// se comportent comme avant ce lot (quatre heures, rien de plus).
function sessions_avec_activite(PDO $pdo): bool
{
    static $connu = null;
    if ($connu === null) $connu = colonne_existe($pdo, 'sessions_prof', 'actif_le');
    return $connu;
}

// $geste : faux pour une interrogation automatique de la page, qui lit la
// session sans repousser son échéance d'inactivité (constat 7).
function prof_de_session(PDO $pdo, string $jeton, bool $geste = true): ?int
{
    if ($jeton === '') return null;
    $hash = hash('sha256', $jeton);
    $avecActivite = sessions_avec_activite($pdo);
    $requete = $pdo->prepare('SELECT prof_id, expire_le' . ($avecActivite ? ', actif_le' : '') . ' FROM sessions_prof WHERE jeton_hash = ?');
    $requete->execute([$hash]);
    $session = $requete->fetch();
    $requete->closeCursor();
    if ($session === false) return null;
    $maintenant = time();
    $instant = gmdate('Y-m-d\TH:i:s\Z', $maintenant);
    $actif = $avecActivite && $session['actif_le'] !== null ? (string)$session['actif_le'] : null;
    $endormie = $actif !== null && $actif < gmdate('Y-m-d\TH:i:s\Z', $maintenant - INACTIVITE_SESSION_SECONDES);
    if ($session['expire_le'] < $instant || $endormie) {
        $pdo->prepare('DELETE FROM sessions_prof WHERE jeton_hash = ?')->execute([$hash]);
        return null;
    }
    // Une session d'avant migrer.php (actif_le NULL) est datée au premier
    // appel venu, geste ou non : elle entre alors dans la règle commune.
    if ($avecActivite && ($actif === null
        || ($geste && $actif < gmdate('Y-m-d\TH:i:s\Z', $maintenant - ACTIVITE_SESSION_PAS)))) {
        $pdo->prepare('UPDATE sessions_prof SET actif_le = ? WHERE jeton_hash = ?')->execute([$instant, $hash]);
    }
    return (int)$session['prof_id'];
}

// Les sessions périmées (quatre heures) ou endormies (trente minutes sans
// geste) : effacées par menage.php chaque nuit, pour qu'aucune ne traîne en
// base pendant les vacances. Rend le nombre effacé.
function purger_sessions_prof(PDO $pdo): int
{
    $maintenant = time();
    $requete = $pdo->prepare('DELETE FROM sessions_prof WHERE expire_le < ?');
    $requete->execute([gmdate('Y-m-d\TH:i:s\Z', $maintenant)]);
    $nombre = $requete->rowCount();
    if (sessions_avec_activite($pdo)) {
        $requete = $pdo->prepare('DELETE FROM sessions_prof WHERE actif_le IS NOT NULL AND actif_le < ?');
        $requete->execute([gmdate('Y-m-d\TH:i:s\Z', $maintenant - INACTIVITE_SESSION_SECONDES)]);
        $nombre += $requete->rowCount();
    }
    return $nombre;
}

function fermer_session(PDO $pdo, string $jeton): void
{
    $pdo->prepare('DELETE FROM sessions_prof WHERE jeton_hash = ?')->execute([hash('sha256', $jeton)]);
}

// Le jeton voyage dans l'en-tête Authorization ou dans le corps, jamais dans
// l'adresse : une adresse s'inscrit dans les journaux de l'hébergeur.
function jeton_recu(array $corps): string
{
    $entete = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (str_starts_with($entete, 'Bearer ')) return substr($entete, 7);
    // is_string : un « jeton » envoyé sous forme de tableau donnait la bonne
    // réponse (401) mais salissait le journal du serveur (lot 11, A-annexe 9).
    return is_string($corps['jeton'] ?? null) ? $corps['jeton'] : '';
}
