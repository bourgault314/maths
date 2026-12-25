<?php
// API élève : « à qui appartient ce code, et quelles applis lui sont proposées ? »
// Sert à la page d'accueil des élèves, et — depuis le lot 3 — à l'appli qui
// arrive avec un billet.
//
// Deux entrées, toujours en POST, jamais dans l'adresse :
//  - {code}            → prénom, classe, applis et réglages de l'ÉLÈVE : ceux
//                        de sa classe (lot « splat-suivi-5 ») plus ce qu'on lui
//                        a ouvert en plus (lot « Qui voit quoi », 22/10/2026,
//                        lib/applis.php) ; avec {code, billet: true}, un billet
//                        d'entrée à usage unique en plus (lib/billets.php)
//  - {billet}          → l'échange : un billet d'entrée rend {code, prenom,
//                        classe, reglages} ; un billet de fiche rend la progression en
//                        lecture seule, sans le code. Le billet est consommé.

declare(strict_types=1);

require __DIR__ . '/../lib/bd.php';
require __DIR__ . '/../lib/reponse.php';
require __DIR__ . '/../lib/codes.php';
require __DIR__ . '/../lib/limite.php';
require __DIR__ . '/../lib/applis.php';
require_once __DIR__ . '/../lib/billets.php';
require_once __DIR__ . '/../lib/records.php';

cors();

// Lot « splat-suivi-5 » : la colonne des réglages de la classe (les mondes de
// SPLAT! ouverts) n'existe qu'après migrer.php ; avant, on ne la demande pas,
// et tout se lit « tous les mondes ouverts ». Lot « Qui voit quoi »
// (22/10/2026) : même chose pour eleves.ajouts — avant la mise à niveau, tout
// se lit « rien en plus ».
function colonnes_reglages(PDO $pdo): string
{
    return (reglages_disponibles($pdo) ? ', c.reglages' : '') . (ajouts_disponibles($pdo) ? ', e.ajouts' : '')
        . (reglages_eleve_disponibles($pdo) ? ', e.reglages_eleve' : '');
}

function identite_eleve(PDO $pdo, int $eleveId): array|false
{
    $requete = $pdo->prepare(
        'SELECT e.id, e.code, e.prenom, c.libelle, c.applis' . colonnes_reglages($pdo) . '
         FROM eleves e JOIN classes c ON c.id = e.classe_id
         WHERE e.id = ?'
    );
    $requete->execute([$eleveId]);
    $eleve = $requete->fetch();
    $requete->closeCursor();
    return $eleve;
}

// Ce que CET élève voit : sa classe + ses ajouts (lib/applis.php,
// acces_de_l_eleve — la seule règle). Les applis, affichables, dans l'ordre du
// catalogue ; les réglages, « {} » quand tout est ouvert.
function acces_affichable(array $eleve): array
{
    $acces = acces_de_l_eleve($eleve, isset($eleve['ajouts']) ? (string)$eleve['ajouts'] : null,
        isset($eleve['reglages_eleve']) ? (string)$eleve['reglages_eleve'] : null);
    // Correctif K1b (relecture de Codex du 26/11) : avec l'ancien nom d'un
    // réglage renommé (« palier » de Défi calcul), pour une page d'avant le
    // lot restée ouverte — lib/applis.php, reglages_pour_les_pages_d_avant.
    return [
        'applis' => array_map('appli_affichable', $acces['applis']),
        'reglages' => reglages_json(reglages_pour_les_pages_d_avant($acces['reglages'])),
    ];
}

// Solèy (étape 3, 18/12/2026) : fermé à cet élève maintenant ? null =
// ouvert ; sinon la phrase de sa tuile (lib/applis.php, soley_fermeture — la
// seule règle). Seulement quand Solèy est l'une de ses applis.
function soley_ferme_pour_l_eleve(PDO $pdo, array $eleve): ?string
{
    $acces = acces_de_l_eleve($eleve, isset($eleve['ajouts']) ? (string)$eleve['ajouts'] : null,
        isset($eleve['reglages_eleve']) ? (string)$eleve['reglages_eleve'] : null);
    if (!in_array('soley', $acces['applis'], true)) return null;
    return soley_fermeture($pdo, (int)$eleve['id'], $eleve, $acces, jour_local());
}

try {
    // Le code n'arrive QUE dans le corps d'un POST : une adresse s'inscrit en
    // clair dans les journaux de l'hébergeur, un corps non.
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
        erreur("Méthode non autorisée.", 405);
    }
    $corps = corps_json(4000);

    // Par adresse, on ne compte que les ÉCHECS : un collège entier sort par
    // une seule adresse IP, et trente élèves qui entrent en même temps ne
    // doivent pas être pris pour une attaque. Un curieux qui essaie des codes
    // (ou des billets) en série, lui, produit un échec par essai : au-delà de
    // 60, chaque requête de l'adresse est ralentie (elle répond encore juste),
    // au-delà de 600 elle est refusée (lib/limite.php).
    // adresse_limitee() : en IPv6, c'est le bloc /64 qui compte, pas l'adresse
    // exacte — sinon un curieux change d'adresse à chaque essai et le compteur
    // ne monte jamais (lot 11, lib/limite.php).
    $adresse = adresse_limitee();
    freiner_adresse($adresse);

    // ------------------------------------------------------- échange d'un billet

    if (array_key_exists('billet', $corps) && !is_bool($corps['billet'])) {
        $billet = is_string($corps['billet']) ? strtolower(trim($corps['billet'])) : '';
        if (!billet_valide($billet)) {
            erreur("Billet invalide.", 400);
        }
        // L'appli visée (pour un billet de fiche) est vérifiée AVANT
        // l'échange : une demande mal formée ne consomme pas le billet.
        $appli = is_string($corps['appli'] ?? null) ? $corps['appli'] : 'defi-tables';
        if (!appli_connue($appli)) {
            erreur("Application inconnue.", 400);
        }
        $pdo = bd();
        // L'élève est lu DANS l'échange, sous le verrou de sa ligne (relecture
        // Codex de #1401, constat 4) : jamais le code d'après une régénération.
        $echange = echanger_billet($pdo, $billet, 'identite_eleve');
        $eleve = $echange === null ? false : $echange['eleve'];
        if ($eleve === false) {
            // Inconnu, périmé, déjà utilisé, ou élève supprimé : même réponse.
            compter_echec_adresse($adresse);
            erreur("Ce lien a expiré.", 404);
        }

        if ($echange['type'] === 'fiche') {
            // La fiche : la progression telle que le serveur la garde, et rien
            // qui permette d'écrire. Le code ne sort pas d'ici.
            $requete = $pdo->prepare('SELECT donnees, maj_le, revision FROM progressions WHERE eleve_id = ? AND appli = ?');
            $requete->execute([(int)$eleve['id'], $appli]);
            $ligne = $requete->fetch();
            $requete->closeCursor();
            repondre([
                'ok' => true,
                'type' => 'fiche',
                'prenom' => $eleve['prenom'],
                'classe' => $eleve['libelle'],
                'existe' => $ligne !== false,
                // Décodé en objets, comme parcours.php : « {} » reste « {} ».
                'parcours' => $ligne === false ? null : soley_sans_mesures($appli, json_decode($ligne['donnees'], false)),
                'maj_le' => $ligne === false ? null : $ligne['maj_le'],
                'revision' => $ligne === false ? 0 : (int)$ligne['revision'],
                // Lot « Les records » : le record de la Légende, pour la
                // ligne d'en-tête de sa fiche (null : aucun, ou pas Défi tables).
                'record' => $appli === 'defi-tables' && records_disponibles($pdo) ? record_affichable(record_de($pdo, (int)$eleve['id'])) : null,
            ]);
        }

        // Solèy fermé à cet élève (étape 3) : le billet ne l'ouvre pas. Il
        // est consommé (un billet ne sert qu'une fois) ; l'appli dit la
        // phrase et renvoie vers Mon espace, qui en tirera un autre.
        if ($appli === 'soley') {
            $phrase = soley_ferme_pour_l_eleve($pdo, $eleve);
            if ($phrase !== null) repondre(['ok' => false, 'motif' => 'ferme', 'erreur' => $phrase], 403);
        }

        repondre([
            'ok' => true,
            'type' => 'entree',
            'code' => $eleve['code'],
            'prenom' => $eleve['prenom'],
            'classe' => $eleve['libelle'],
            // Les réglages de CET élève pour ses activités (les mondes de
            // SPLAT! ouverts par sa classe, plus les siens) — « {} » quand
            // rien n'est fermé.
            'reglages' => acces_affichable($eleve)['reglages'],
        ]);
    }

    // ------------------------------------------------------------- par le code

    $code = normaliser_code(is_string($corps['code'] ?? null) ? $corps['code'] : '');
    if (!code_valide($code)) {
        erreur("Code élève invalide.", 400);
    }
    $pdo = bd();
    $requete = $pdo->prepare(
        'SELECT e.id, e.prenom, c.libelle, c.applis' . colonnes_reglages($pdo) . '
         FROM eleves e JOIN classes c ON c.id = e.classe_id
         WHERE e.code = ?'
    );
    $requete->execute([$code]);
    $eleve = $requete->fetch();
    $requete->closeCursor();
    if ($eleve === false) {
        compter_echec_adresse($adresse);
        erreur("Code inconnu.", 404);
    }
    // La limite par code, seulement pour un code qui existe (audit Codex du
    // 07/12/2026, constat 16 ; l'ordre d'api/cours.php) : un code inventé
    // compte un échec pour l'adresse, il ne crée plus de compteur en base.
    limiter('eleve:' . $code, 60, 300);

    // Lot « Qui voit quoi » (22/10/2026) : « applis » et « reglages » sont ce
    // que voit CET élève — sa classe plus ses ajouts —, sous les mêmes noms et
    // la même forme qu'avant : la page n'a rien à savoir d'où ça vient. La
    // tuile de l'espace et la carte des mondes grisent les mondes qui ne lui
    // sont pas ouverts (lot « splat-suivi-5 »).
    $reponse = [
        'ok' => true,
        'prenom' => $eleve['prenom'],
        'classe' => $eleve['libelle'],
    ] + acces_affichable($eleve);
    $acces = acces_de_l_eleve($eleve, isset($eleve['ajouts']) ? (string)$eleve['ajouts'] : null,
        isset($eleve['reglages_eleve']) ? (string)$eleve['reglages_eleve'] : null);
    // « Le travail du jour » (24/12/2026) : les séances cochées par le
    // professeur pour la classe, réduites aux applis de CET élève (« jour » ;
    // « Aucun », ["@aucun"], passe tel quel). « aFaire » : ces séances, et dans
    // « cles » celles qui ne sont pas encore finies aujourd'hui (avec le jour :
    // la copie d'hier gardée par l'appareil ne dit rien ce matin).
    $aujourdhui = jour_local();
    $reponse['jour'] = jour_de_l_eleve($eleve, $acces);
    $seances = seances_du_jour_de_l_eleve($eleve, $acces);
    $reponse['aFaire'] = ['jour' => $aujourdhui, 'seances' => $seances,
        'cles' => seances_qui_restent($pdo, (int)$eleve['id'], $seances, $aujourdhui, $acces['reglages'])];
    // Solèy (étape 3, 18/12/2026) : fermé à cet élève maintenant (le réglage
    // « ouverture » de sa classe), sa tuile le dit — « ferme », la phrase
    // que l'élève lit (« Solèy s'ouvre après ta séance de Défi calcul. ») —
    // et Mon espace la dessine sans lien. Pas de billet pour lui (plus bas),
    // pas d'écriture (api/parcours.php).
    $soleyFerme = in_array('soley', $acces['applis'], true) ? soley_fermeture($pdo, (int)$eleve['id'], $eleve, $acces, $aujourdhui) : null;
    if ($soleyFerme !== null) {
        foreach ($reponse['applis'] as $i => $appli) {
            if (($appli['cle'] ?? '') === 'soley') $reponse['applis'][$i]['ferme'] = $soleyFerme;
        }
    }
    // Lot « cours-appli » (08/11/2026) : l'appli Cours — les chapitres et les
    // fiches ouverts par le professeur, avec leurs adresses (lib/cours.php).
    // Ce que l'élève y ouvre est noté par api/cours.php (le jour seulement,
    // lot « cours-ouvertures », 10/11/2026), pas ici.
    if (in_array('cours', $acces['applis'], true)) {
        $reponse['cours'] = cours_de_l_eleve($acces['reglages']['cours'] ?? []);
        // « Mon prochain contrôle » (24/12/2026) : la date et SES chapitres à
        // revoir ; rien quand il n'y en a pas (lib/applis.php).
        $controle = controle_de_l_eleve($eleve, $reponse['cours'], jour_local());
        if ($controle !== null) $reponse['controle'] = $controle;
    }
    // Le billet n'est tiré que si on le demande : l'appli relit l'identité à
    // chaque ouverture sans en avoir besoin, et un billet que personne
    // n'attend est une clé de plus qui traîne, même deux minutes.
    // (Solèy fermé : pas de billet quand la page le demande POUR Solèy,
    // « appli » : « soley » — étape 3.)
    $pourSoleyFerme = ($corps['appli'] ?? null) === 'soley' && $soleyFerme !== null;
    if (($corps['billet'] ?? false) === true && !$pourSoleyFerme) {
        $billet = emettre_billet_sous_le_code($pdo, (int)$eleve['id'], $code);
        if ($billet === null) {
            // Le code a été régénéré (ou l'élève supprimé) entre la lecture
            // ci-dessus et l'émission : l'ancien code ne vaut plus rien.
            compter_echec_adresse($adresse);
            erreur("Code inconnu.", 404);
        }
        $reponse['billet'] = $billet;
    }
    repondre($reponse);
} catch (Throwable $e) {
    error_log('eleve: ' . $e->getMessage());
    erreur("Le serveur n'a pas pu répondre.", 500);
}
