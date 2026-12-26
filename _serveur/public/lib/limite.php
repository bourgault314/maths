<?php
// Limitation du nombre de requêtes, par code élève ou par adresse IP.
//
// Trois règles, apprises par l'audit du 30/08/2026 :
//  - la table « compteurs » ne contient jamais une adresse IP ni un code en
//    clair : la clé est un HMAC avec un secret du serveur ;
//  - l'incrément tient en une seule instruction SQL (UPSERT) : deux requêtes
//    simultanées ne peuvent plus ni franchir le contrôle ensemble, ni entrer
//    en collision sur un INSERT ;
//  - chaque ligne porte l'instant où sa fenêtre se ferme, et les lignes
//    fermées sont effacées à chaque appel : la table ne grossit pas sans fin
//    et une adresse IP n'y survit pas plus longtemps que sa fenêtre.
//
// Et une quatrième, apprise par l'audit du 01/09/2026 (lot 5) : un collège
// entier sort par UNE adresse IP. Par adresse, on ne compte que les échecs,
// et l'on ne coupe pas net à la première classe maladroite : au-delà de 60
// échecs, chaque requête de l'adresse est RALENTIE (1,5 s) mais répond encore
// juste ; le refus (429) n'arrive qu'à 600 échecs par cinq minutes — une
// attaque, pas trente élèves qui se trompent deux fois en début d'heure.
//
// Une cinquième, apprise par l'audit du 05/09/2026 (constat 3, lot serveur B) :
// la même leçon vaut pour le compte du PROFESSEUR. Le seuil par identifiant
// répondait 429 même au bon mot de passe : n'importe qui, de n'importe où,
// fermait le compte de Gwenaël pour dix minutes en tapant treize bêtises sur
// son identifiant — le mot de passe n'a même pas besoin d'être approché. Ce
// seuil RALENTIT maintenant (1,5 s) au lieu de refuser. Le seuil par ADRESSE,
// lui, garde son refus net : c'est lui qui borne la dépense (une adresse qui
// dépasse 60 échecs est refusée SANS dormir).
//
// Une sixième, apprise par l'audit du 26/12/2026 (point 3) : le ralentissement
// ne ralentit QUE celui qui attend chaque réponse. Des demandes lancées en
// parallèle dorment ensemble ; ce qui borne vraiment les essais de codes, c'est
// le refus, donc 600 par cinq minutes, toute la journée. D'où deux ajouts, qui
// ne comptent toujours que des échecs et ne changent aucun code d'élève :
//  - en IPv6, le réseau /48 a son propre plafond : qui en possède un dispose
//    de 65 536 blocs /64, donc d'autant de compteurs neufs ;
//  - le total des échecs du jour, toutes adresses confondues, est gardé trois
//    jours : le ménage de la nuit et verifier.php le montrent. Il ne freine
//    PERSONNE — un frein commun à tous serait l'outil idéal pour fermer
//    l'espace élèves à tout le monde.
// Abaisser le seuil de 600 a été écarté pour la même raison : derrière l'adresse
// d'un collège, il suffirait d'un élève qui s'amuse pour fermer la porte aux
// autres encore plus facilement.

declare(strict_types=1);

// Échecs par adresse (codes ou billets inconnus) : la fenêtre dure 5 minutes
// à partir du premier échec compté pour cette adresse.
const FENETRE_ECHECS_ADRESSE = 300;
// Au-delà : chaque requête de l'adresse attend RALENTISSEMENT_ADRESSE_US.
const ECHECS_ADRESSE_RALENTIE = 60;
// Au-delà : 429 jusqu'à la fin de la fenêtre. Le seuil coupe net pour ne pas
// laisser des processus PHP dormir sans fin sur un hébergement mutualisé.
const ECHECS_ADRESSE_BLOQUEE = 600;
const RALENTISSEMENT_ADRESSE_US = 1500000;
// Le réseau IPv6 /48, sur la même fenêtre de cinq minutes. Trois fois le seuil
// d'une adresse : un bloc /64 est refusé bien avant de pouvoir, à lui seul,
// fermer ses voisins.
const ECHECS_RESEAU_BLOQUE = 1800;
// La surveillance : échecs du jour (jour de La Réunion), toutes adresses
// confondues. Un nombre par jour, rien d'autre. Au-delà du seuil, le compte
// rendu du ménage dit « ATTENTION ».
const FENETRE_ECHECS_DU_JOUR = 259200;
const ECHECS_DU_JOUR_ALERTE = 2000;

// Connexion prof : seuls les ÉCHECS comptent, par adresse et par identifiant,
// sur dix minutes. Treize professeurs d'un même collège qui se connectent le
// même quart d'heure ne sont pas une attaque ; douze mauvais mots de passe sur
// un même compte, si.
const FENETRE_ECHECS_CONNEXION = 600;
const ECHECS_CONNEXION_PAR_ADRESSE = 60;
const ECHECS_CONNEXION_PAR_IDENTIFIANT = 12;
// Au-delà du seuil PAR IDENTIFIANT, chaque tentative sur ce compte attend
// RALENTISSEMENT_CONNEXION_US — elle n'est pas refusée. Voir freiner_identifiant().
const RALENTISSEMENT_CONNEXION_US = 1500000;

// Secret servant à hacher les clés.
//
// Lot 11 (05/09/2026) : ce secret ne doit PAS être le mot de passe
// d'installation lui-même. Les deux vivent dans le même fichier, mais ils ne
// servent pas à la même chose — l'un ouvre verifier.php et secours.php, l'autre
// ne fait que brouiller des adresses IP dans une table. Employer la même valeur
// pour deux usages, c'est offrir à qui aurait l'un des deux le moyen de
// travailler sur l'autre (recalculer les clés de la table « compteurs » pour
// savoir si telle adresse est passée, par exemple).
//
// Deux cas :
//  - « secret » est renseigné dans config.php : il sert tel quel, et c'est le
//    réglage recommandé (verifier.php le dit) ;
//  - il manque : on ne prend plus le jeton d'installation brut, mais une valeur
//    DÉRIVÉE de lui par HMAC avec une étiquette d'usage. Personne n'a rien à
//    changer chez OVH, et le secret des compteurs n'est plus le mot de passe
//    d'installation — le connaître ne donne pas l'autre, et l'inverse non plus
//    (on ne remonte pas un HMAC).
function secret_compteurs(): string
{
    $c = config();
    $secret = (string)($c['secret'] ?? '');
    if ($secret !== '') return $secret;
    return hash_hmac('sha256', 'compteurs-de-limitation', (string)($c['jeton_installation'] ?? ''));
}

// Vrai si config.php porte un secret à lui : ce que verifier.php affiche.
function secret_compteurs_dedie(): bool
{
    return (string)(config()['secret'] ?? '') !== '';
}

function cle_compteur(string $cle, int $secondes): string
{
    return 'l:' . substr(hash_hmac('sha256', $cle, secret_compteurs()), 0, 40) . ':' . $secondes;
}

// La fenêtre est ouverte par la PREMIÈRE tentative comptée, et court $secondes
// à partir d'elle. Elle n'est plus alignée sur l'horloge.
//
// Pourquoi ce changement (07/09/2026) — l'ancien calcul,
// « (intdiv(time(), $secondes) + 1) * $secondes », découpait le temps en
// tranches communes à tout le monde, et remettait le compteur à 1 au passage
// de chaque tranche. Ces frontières se calculent de l'extérieur : elles ne
// dépendent d'aucun secret. Il suffisait de coller sa rafale à l'une d'elles
// pour en obtenir DEUX — douze essais juste avant, douze juste après, en une
// seconde, sans un seul refus. Le débit réel de tous ces freins valait le
// double de ce qu'ils annonçaient. Mesuré, puis vérifié corrigé, par les deux
// tests « lot limiteur » de tests/lancer.php.
//
// Effet de bord voulu : le compte d'un professeur bloqué se rouvre au plus
// tard dix minutes après sa PREMIÈRE erreur, et non « à la prochaine
// frontière » — ce qui pouvait être dans une seconde comme dans dix minutes.

// Fin (epoch) de la fenêtre ouverte pour cette clé, 0 si aucune n'est ouverte.
function fin_de_fenetre_de(string $cle, int $secondes, ?int $maintenant = null): int
{
    $maintenant = $maintenant ?? time();
    $requete = bd()->prepare('SELECT fenetre FROM compteurs WHERE cle = ? AND fenetre > ?');
    $requete->execute([cle_compteur($cle, $secondes), $maintenant]);
    $fin = $requete->fetchColumn();
    $requete->closeCursor();
    return $fin === false ? 0 : (int)$fin;
}

function purger_compteurs(PDO $pdo, int $maintenant): void
{
    $pdo->prepare('DELETE FROM compteurs WHERE fenetre < ?')->execute([$maintenant]);
}

// Refus 429. L'en-tête Retry-After dit dans combien de secondes la fenêtre
// se rouvre : l'appli peut le lire (cors() l'expose) et attendre juste ce
// qu'il faut au lieu de réessayer à l'aveugle. Il se lit sur la LIGNE du
// compteur : depuis que la fenêtre part de la première tentative, elle ne se
// déduit plus de l'horloge.
function refuser_trop_de_demandes(string $cle, int $secondes): never
{
    $maintenant = time();
    $fin = fin_de_fenetre_de($cle, $secondes, $maintenant);
    erreur("Trop de demandes, réessaie dans un instant.", 429,
        ['Retry-After' => (string)max(1, $fin - $maintenant)]);
}

// Compte cet appel, sans rien lire ni purger.
//
// Une ligne dont la fin est encore dans le futur est incrémentée ; une ligne
// expirée est remplacée par un compte de 1 et une fenêtre neuve. Les deux
// moteurs disent la même chose, et l'instant courant leur est passé plutôt que
// relu : deux appels à time() encadrant une seconde ne donneraient pas le même
// verdict aux deux endroits.
function inscrire_au_compteur(string $cle, int $secondes): void
{
    $pdo = bd();
    $maintenant = time();
    $fin = $maintenant + $secondes;
    $cle = cle_compteur($cle, $secondes);

    if (pilote($pdo) === 'mysql') {
        // L'ordre des deux affectations compte : « nombre » lit encore
        // l'ancienne fenêtre, puis « fenetre » est remplacée.
        $pdo->prepare(
            'INSERT INTO compteurs (cle, fenetre, nombre) VALUES (?, ?, 1)
             ON DUPLICATE KEY UPDATE nombre = IF(fenetre > ?, nombre + 1, 1),
                                     fenetre = IF(fenetre > ?, fenetre, ?)'
        )->execute([$cle, $fin, $maintenant, $maintenant, $fin]);
    } else {
        $pdo->prepare(
            'INSERT INTO compteurs (cle, fenetre, nombre) VALUES (?, ?, 1)
             ON CONFLICT(cle) DO UPDATE SET
               nombre  = CASE WHEN fenetre > ? THEN nombre + 1 ELSE 1 END,
               fenetre = CASE WHEN fenetre > ? THEN fenetre ELSE ? END'
        )->execute([$cle, $fin, $maintenant, $maintenant, $fin]);
    }
}

// Compte cet appel et rend le total de la fenêtre courante.
function compter(string $cle, int $secondes): int
{
    $pdo = bd();
    purger_compteurs($pdo, time());
    inscrire_au_compteur($cle, $secondes);
    $requete = $pdo->prepare('SELECT nombre FROM compteurs WHERE cle = ?');
    $requete->execute([cle_compteur($cle, $secondes)]);
    $nombre = (int)$requete->fetchColumn();
    $requete->closeCursor();
    return $nombre;
}

// Compte cet appel, et refuse (429) si la fenêtre est dépassée.
function limiter(string $cle, int $maximum, int $secondes): void
{
    if (compter($cle, $secondes) > $maximum) {
        refuser_trop_de_demandes($cle, $secondes);
    }
}

// Total de la fenêtre courante, sans compter cet appel (0 si rien n'est compté).
function compte_courant(string $cle, int $secondes): int
{
    $requete = bd()->prepare('SELECT nombre FROM compteurs WHERE cle = ? AND fenetre > ?');
    $requete->execute([cle_compteur($cle, $secondes), time()]);
    $nombre = $requete->fetchColumn();
    $requete->closeCursor();
    return $nombre === false ? 0 : (int)$nombre;
}

// Refuse (429) si la fenêtre est déjà dépassée, sans compter cet appel.
// Sert à couper court AVANT de toucher à quoi que ce soit d'autre.
function limiter_deja_atteint(string $cle, int $maximum, int $secondes): void
{
    if (compte_courant($cle, $secondes) > $maximum) {
        refuser_trop_de_demandes($cle, $secondes);
    }
}

// ------------------------------------------------------------ par adresse IP
//
// Appelé en tête de chaque requête élève, avant de regarder le code ou le
// billet. Les échecs déjà comptés pour l'adresse décident :
//  - au-delà de ECHECS_ADRESSE_BLOQUEE : 429 tout de suite, sans attendre
//    (des processus PHP qui dorment coûtent cher sur un hébergement partagé) ;
//  - au-delà de ECHECS_ADRESSE_RALENTIE : la requête attend 1,5 s, puis
//    répond comme d'habitude — 200 pour un bon code, 404 sinon.
// Une classe qui se trompe n'empêche donc pas le reste du collège d'entrer.
// Le ralentissement seul ne ferme pas l'énumération (des demandes parallèles
// dorment ensemble) : c'est le refus qui la borne. Une adresse essaie au plus
// 600 codes par cinq minutes, soit 172 800 par jour sur un milliard possibles :
// c'est long pour tomber sur un élève, et l'alerte du ménage arrive le
// lendemain matin (compter_echec_du_jour()).
function freiner_adresse(string $adresse): void
{
    $echecs = compte_courant('echec-ip:' . $adresse, FENETRE_ECHECS_ADRESSE);
    if ($echecs > ECHECS_ADRESSE_BLOQUEE) {
        refuser_trop_de_demandes('echec-ip:' . $adresse, FENETRE_ECHECS_ADRESSE);
    }
    $reseau = reseau_limite($adresse);
    if ($reseau !== null) {
        limiter_deja_atteint('echec-reseau:' . $reseau, ECHECS_RESEAU_BLOQUE, FENETRE_ECHECS_ADRESSE);
    }
    if ($echecs > ECHECS_ADRESSE_RALENTIE) {
        usleep(RALENTISSEMENT_ADRESSE_US);
    }
}

// Connexion d'un professeur : le compte visé a déjà trop d'échecs récents.
//
// Constat 3 de l'audit du 05/09/2026, reproduit : treize mauvais mots de passe
// sur « gwenael », depuis n'importe quelle machine, et le vrai mot de passe
// répondait 429 pendant dix minutes. Le seuil censé protéger le compte servait
// à le fermer, pour le prix de treize requêtes.
//
// On ralentit donc au lieu de refuser : 1,5 s par tentative, le bon mot de
// passe passe. À 1,5 s l'essai, une devinette en ligne contre un mot de passe
// de douze caractères au minimum n'aboutit pas — et le professeur, lui, entre.
//
// Ce que cela coûte au serveur est borné par l'autre seuil : une adresse qui
// dépasse 60 échecs par dix minutes est refusée d'emblée, sans dormir. Une
// adresse ne peut donc pas faire dormir plus d'une minute et demie de processus
// PHP pendant les dix minutes qui suivent son premier échec.
function freiner_identifiant(string $identifiant): void
{
    if (compte_courant('connexion-id:' . $identifiant, FENETRE_ECHECS_CONNEXION) > ECHECS_CONNEXION_PAR_IDENTIFIANT) {
        usleep(RALENTISSEMENT_CONNEXION_US);
    }
}

// Un code ou un billet inconnu : un échec de plus pour l'adresse. Le 601e
// échec de la fenêtre répond déjà 429.
function compter_echec_adresse(string $adresse): void
{
    compter_echec_du_jour();
    $reseau = reseau_limite($adresse);
    if ($reseau !== null) inscrire_au_compteur('echec-reseau:' . $reseau, FENETRE_ECHECS_ADRESSE);
    limiter('echec-ip:' . $adresse, ECHECS_ADRESSE_BLOQUEE, FENETRE_ECHECS_ADRESSE);
}

// La surveillance ne doit jamais changer une réponse : si ce compte échoue,
// l'élève reçoit quand même son « Code inconnu ».
function compter_echec_du_jour(): void
{
    try {
        inscrire_au_compteur('echecs-du-jour:' . jour_local(), FENETRE_ECHECS_DU_JOUR);
    } catch (Throwable $e) {
        error_log('compter_echec_du_jour: ' . $e->getMessage());
    }
}

// Les échecs d'un jour (« 2026-12-26 »), gardés trois jours.
function echecs_du_jour(string $jour): int
{
    return compte_courant('echecs-du-jour:' . $jour, FENETRE_ECHECS_DU_JOUR);
}

// ------------------------------------------- le mot de passe d'installation
//
// Lot « correctifs de l'audit Codex » (29/10/2026, défaut 3 du 22/10) : CINQ
// pages vérifient le même secret — installer.php, migrer.php, verifier.php,
// secours.php, sauvegarde.php — et chacune avait son propre frein, ou pas de
// frein du tout (migrer.php, installer.php). Un même secret avec des freins
// séparés, c'est autant d'essais que de pages ; sans frein, c'est à la vitesse
// du réseau (reproduit : 100 essais sur migrer.php en deux secondes).
//
// Un SEUL compteur, partagé par les cinq pages, par bloc d'adresse
// (adresse_limitee()), sur dix minutes. Seuls les ÉCHECS comptent : le jour
// d'un dépôt, on ouvre migrer.php, verifier.php et sauvegarde.php à la suite
// avec le bon mot de passe, et aucune porte ne doit se fermer pour ça. Au
// dixième échec, les cinq pages répondent « Trop d'essais » jusqu'à la fin
// de la fenêtre, sans même comparer le mot de passe.
const ECHECS_JETON_INSTALLATION = 10;
const FENETRE_JETON_INSTALLATION = 600;

// Audit Codex du serveur (18/12/2026, point 4) : ce mot de passe ouvre
// verifier.php (journal, état des comptes) et, quand ils sont déposés,
// sauvegarde.php (toute la base) et secours.php (un mot de passe
// administrateur). Le frein (10 essais par adresse et par 10 minutes) ne suffit
// pas contre un secret court essayé depuis beaucoup d'adresses : on exige une
// longueur. Vingt caractères, c'est une phrase de quatre ou cinq mots.
// Compté en caractères (mb_strlen), pas en octets : « é » compte pour un.
const LONGUEUR_MIN_JETON_INSTALLATION = 20;

function cle_jeton_installation(): string
{
    return 'jeton-installation:' . adresse_limitee();
}

// Dans combien de minutes la fenêtre se rouvre (au moins 1).
function attente_jeton_installation(): int
{
    try {
        $fin = fin_de_fenetre_de(cle_jeton_installation(), FENETRE_JETON_INSTALLATION);
    } catch (Throwable $e) {
        $fin = 0; // base en panne : la fenêtre est dans le fichier de repli
    }
    if ($fin === 0) $fin = frein_fichier_fin();
    return max(1, (int)ceil(max(0, $fin - time()) / 60));
}

// LE contrôle, le même pour les cinq pages. Rend un mot :
//  - 'ok'        : le mot de passe est le bon ;
//  - 'trop'      : l'adresse a épuisé ses essais, rien n'a été comparé ;
//  - 'absent'    : config.php n'a pas encore de mot de passe d'installation ;
//  - 'court'     : il en a un, mais de moins de LONGUEUR_MIN_JETON_INSTALLATION
//                  caractères : aucune page ne s'ouvre tant qu'il n'est pas
//                  allongé (audit Codex du serveur, 18/12/2026, point 4) ;
//  - 'incorrect' : mauvais mot de passe, et l'échec est compté.
//
// Relecture Codex du 29/10/2026, R2 : l'ancienne forme « lire le compteur,
// comparer, puis compter l'échec » laissait un trou entre la lecture et
// l'écriture — douze essais lancés ENSEMBLE au neuvième échec passaient tous
// la lecture avant qu'aucun n'écrive, et tous étaient comparés. Désormais
// l'essai est RÉSERVÉ d'abord, en une seule instruction (compter(), un
// UPSERT) ; seul l'essai dont la réservation tient dans le plafond est
// comparé ; et si le mot de passe est le bon, la réservation est RENDUE
// (nombre - 1) : les réussites ne comptent toujours pas, mais plus rien ne se
// glisse entre deux instructions. Un essai refusé reste compté : c'est lui
// qui tient la porte fermée jusqu'à la fin de la fenêtre.
//
// R1 : quand la base ne répond pas (ou n'a pas encore de table « compteurs »),
// le compteur bascule sur un petit fichier à côté de config.php — même clé,
// même plafond, même fenêtre — pour que verifier.php, qui DOIT s'ouvrir le
// jour où la base tombe, ne devienne pas ce jour-là une porte sans frein.
// Si ce fichier ne peut pas s'écrire non plus, l'essai attend 1,5 s avant
// d'être comparé : sans aucune mémoire, on ralentit au lieu de laisser passer.
function verdict_jeton_installation(string $saisi): string
{
    $attendu = (string)(config()['jeton_installation'] ?? '');
    $cle = cle_jeton_installation();
    $reservation = null;
    try {
        $reservation = reserver_essai_base($cle);
    } catch (Throwable $e) {
        error_log('jeton d\'installation (frein en base indisponible, repli fichier) : ' . $e->getMessage());
        $reservation = reserver_essai_fichier($cle);
    }
    if ($reservation === 'trop') return 'trop';
    if ($reservation === null) usleep(RALENTISSEMENT_CONNEXION_US);
    if ($attendu === '' || $attendu === 'à-remplacer') {
        rendre_essai($cle, $reservation);
        return 'absent';
    }
    // Même le bon mot de passe est refusé : la page dit seulement que celui de
    // config.php est trop court, quel que soit ce qu'on a tapé. Rien n'est
    // comparé, rien n'est compté.
    if (mb_strlen($attendu, 'UTF-8') < LONGUEUR_MIN_JETON_INSTALLATION) {
        rendre_essai($cle, $reservation);
        return 'court';
    }
    if (!hash_equals($attendu, $saisi)) return 'incorrect';
    rendre_essai($cle, $reservation);
    return 'ok';
}

// Réserve un essai en base : 'base' si l'essai tient dans le plafond, 'trop'
// sinon. Lève si la base ou la table manque.
function reserver_essai_base(string $cle): string
{
    return compter($cle, FENETRE_JETON_INSTALLATION) > ECHECS_JETON_INSTALLATION ? 'trop' : 'base';
}

// Rend un essai réservé (mot de passe juste, ou rien à comparer).
function rendre_essai(string $cle, ?string $reservation): void
{
    try {
        if ($reservation === 'base') {
            $k = cle_compteur($cle, FENETRE_JETON_INSTALLATION);
            bd()->prepare('UPDATE compteurs SET nombre = nombre - 1 WHERE cle = ? AND nombre > 0')->execute([$k]);
            // Plus aucun essai en cours : la ligne s'en va (une adresse n'y
            // survit pas plus longtemps que ses échecs).
            bd()->prepare('DELETE FROM compteurs WHERE cle = ? AND nombre <= 0')->execute([$k]);
        } elseif ($reservation === 'fichier') {
            frein_fichier_modifier($cle, -1);
        }
    } catch (Throwable $e) {
        error_log('jeton d\'installation (essai non rendu) : ' . $e->getMessage());
    }
}

// ------------------------------------------ le repli fichier (base en panne)
//
// Un petit JSON à côté de config.php — donc derrière le même <FilesMatch
// "^config"> du .htaccess, jamais servi — qui tient, par clé HMAC (comme la
// table), le nombre d'essais et la fin de la fenêtre. Verrouillé (flock)
// pendant la lecture-écriture : la réservation y est aussi indivisible.
function frein_fichier_chemin(): string
{
    return dirname(__DIR__) . '/config-frein.json';
}

// Réserve un essai dans le fichier : 'fichier' ou 'trop' ; null si le fichier
// ne peut pas s'écrire (le dossier n'est pas accessible en écriture).
function reserver_essai_fichier(string $cle): ?string
{
    $nombre = frein_fichier_modifier($cle, +1);
    if ($nombre === null) return null;
    return $nombre > ECHECS_JETON_INSTALLATION ? 'trop' : 'fichier';
}

// Fin de la fenêtre ouverte dans le fichier pour cette adresse (0 si aucune).
function frein_fichier_fin(): int
{
    $contenu = @file_get_contents(frein_fichier_chemin());
    if (!is_string($contenu)) return 0;
    $tout = json_decode($contenu, true);
    $ligne = is_array($tout) ? ($tout[cle_compteur(cle_jeton_installation(), FENETRE_JETON_INSTALLATION)] ?? null) : null;
    return is_array($ligne) && (int)($ligne['fenetre'] ?? 0) > time() ? (int)$ligne['fenetre'] : 0;
}

// Ajoute $delta à l'essai de cette clé (fenêtre ouverte par le premier essai,
// lignes expirées effacées au passage) et rend le nombre courant ; null si le
// fichier ne s'ouvre pas en écriture.
function frein_fichier_modifier(string $cle, int $delta): ?int
{
    $chemin = frein_fichier_chemin();
    $fichier = @fopen($chemin, 'c+');
    if ($fichier === false) return null;
    try {
        if (!flock($fichier, LOCK_EX)) return null;
        $contenu = stream_get_contents($fichier);
        $tout = is_string($contenu) && $contenu !== '' ? json_decode($contenu, true) : [];
        if (!is_array($tout)) $tout = [];
        $maintenant = time();
        foreach ($tout as $k => $ligne) {
            if (!is_array($ligne) || (int)($ligne['fenetre'] ?? 0) <= $maintenant) unset($tout[$k]);
        }
        $k = cle_compteur($cle, FENETRE_JETON_INSTALLATION);
        $ligne = $tout[$k] ?? ['fenetre' => $maintenant + FENETRE_JETON_INSTALLATION, 'nombre' => 0];
        $ligne['nombre'] = max(0, (int)$ligne['nombre'] + $delta);
        $tout[$k] = $ligne;
        rewind($fichier);
        ftruncate($fichier, 0);
        fwrite($fichier, json_encode($tout));
        fflush($fichier);
        flock($fichier, LOCK_UN);
        return (int)$ligne['nombre'];
    } finally {
        fclose($fichier);
    }
}

// La phrase que la page affiche pour chaque verdict (sauf 'ok').
function message_jeton_installation(string $verdict): string
{
    return match ($verdict) {
        'trop' => "Trop d'essais depuis cette adresse : attends " . attente_jeton_installation() . " minute(s).",
        'absent' => "Renseigne d'abord « jeton_installation » dans config.php.",
        'court' => "Le mot de passe d'installation (« jeton_installation » dans config.php) est trop court : il faut "
            . LONGUEUR_MIN_JETON_INSTALLATION . " caractères au moins, par exemple une phrase de quatre ou cinq mots. "
            . "Allonge-le dans config.php par FTP, puis recommence.",
        default => "Mot de passe d'installation incorrect.",
    };
}

// Efface les compteurs liés à un code (élève supprimé, code régénéré).
function oublier_compteurs_du_code(PDO $pdo, string $code): void
{
    foreach ([['eleve:' . $code, 300], ['code:' . $code, 300], ['soley-niveaux:' . $code, 300], ['soley-niveau-envoi:' . $code, 3600]] as [$cle, $secondes]) {
        $pdo->prepare('DELETE FROM compteurs WHERE cle = ?')->execute([cle_compteur($cle, $secondes)]);
    }
}

function adresse_appelante(): string
{
    return (string)($_SERVER['REMOTE_ADDR'] ?? 'inconnue');
}

// L'adresse telle qu'elle COMPTE dans le limiteur.
//
// Lot 11 (05/09/2026) : en IPv4, une adresse est une adresse. En IPv6, non —
// le moindre abonné reçoit un bloc entier (/64, soit 18 milliards de milliards
// d'adresses) et en change à volonté. Compter l'adresse complète, c'est offrir
// à qui essaie des codes autant de compteurs neufs qu'il en veut : les 600
// échecs qui ferment la porte ne se déclencheraient jamais.
//
// On compte donc le BLOC /64, c'est-à-dire les 64 premiers bits : le préfixe
// que l'abonné ne choisit pas. C'est la granularité retenue partout ailleurs
// pour la limitation en IPv6, et elle ne regroupe pas deux abonnés différents.
//
// Le résultat n'est jamais rangé tel quel : il passe par le HMAC de
// cle_compteur(), comme le reste (aucune adresse en clair dans la base).
function adresse_limitee(): string
{
    $adresse = adresse_appelante();
    $binaire = @inet_pton($adresse);
    if ($binaire === false || strlen($binaire) !== 16) {
        return $adresse; // IPv4, ou quelque chose qui n'est pas une adresse.
    }
    // IPv4 déguisée en IPv6 (::ffff:203.0.113.4) : c'est une vraie IPv4, on la
    // compte entière, sinon tout l'espace ::ffff:0:0/64 serait un seul compteur.
    if (str_starts_with($binaire, "\0\0\0\0\0\0\0\0\0\0\xff\xff")) {
        return $adresse;
    }
    return inet_ntop(substr($binaire, 0, 8) . str_repeat("\0", 8)) . '/64';
}

// Le réseau /48 d'un bloc rendu par adresse_limitee() (« 2001:db8:1:2::/64 »
// donne « 2001:db8:1::/48 »), ou null en IPv4. Un particulier reçoit en général
// un /56 ou un /60, un établissement ou un loueur de serveurs un /48 entier.
function reseau_limite(string $adresse): ?string
{
    if (!str_ends_with($adresse, '/64')) return null;
    $binaire = @inet_pton(substr($adresse, 0, -3));
    if ($binaire === false || strlen($binaire) !== 16) return null;
    return inet_ntop(substr($binaire, 0, 6) . str_repeat("\0", 10)) . '/48';
}
