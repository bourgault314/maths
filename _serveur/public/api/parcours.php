<?php
// API élève : lire et enregistrer une progression, à partir du seul code élève.
//
// Le serveur ne comprend PAS le contenu de la progression : il range un texte
// JSON tel qu'il lui arrive. C'est l'appli qui sait le lire, et c'est ce qui
// permettra de réutiliser ce serveur pour Automatismes sans y toucher.

declare(strict_types=1);

require __DIR__ . '/../lib/bd.php';
require __DIR__ . '/../lib/reponse.php';
require __DIR__ . '/../lib/codes.php';
require __DIR__ . '/../lib/limite.php';
require __DIR__ . '/../lib/applis.php';
require __DIR__ . '/../lib/progression.php';
require __DIR__ . '/../lib/versions.php';

// Lot « le prof et le serveur » de Défi calcul (29/11/2026) : la taille
// d'une progression n'est plus une constante d'ici — chaque appli a ses
// plafonds (lib/applis.php, « cles_max », « octets_max » ; 2 000 clés et
// 40 000 octets par défaut, 3 000 et 60 000 pour Défi calcul), et une
// progression qui les dépasse est REFUSÉE EN ENTIER (refuser_trop_gros) :
// avant, ses clés au-delà de 2 000 étaient coupées et le serveur répondait
// « enregistré ». Le corps d'un envoi est lu avant de savoir de quelle appli
// il s'agit : il peut peser le plus grand plafond du catalogue, plus
// l'enveloppe (code, appli, révision).
const ENVELOPPE_MAX_PROGRESSION = 4000; // octets

// Le refus d'une progression trop grosse : une réponse à part (413, et le
// motif « trop_gros »), la même que l'excès vienne du corps, des octets ou
// des clés — rien n'est enregistré, l'état du serveur ne bouge pas. L'appli
// garde son travail dans l'appareil et ne relance pas (le même contenu
// serait refusé de même).
function refuser_trop_gros(): never
{
    repondre(['ok' => false, 'motif' => 'trop_gros',
        'erreur' => "Progression trop volumineuse : rien n'a été enregistré, la progression reste sur l'appareil."], 413);
}
// SPLAT! (lot « splat-suivi-3 », 07/10/2026) : la carte des mondes et ses trois
// outils enregistrent sous « splat » (assets/js/splat-parcours.js). Coffres
// magiques solo (21/10/2026) sous « coffres » (assets/js/coffres-parcours.js).
// Anzan (lot « Qui voit quoi », lot 4a, 23/10/2026) sous « flash-anzan »
// (outils/calcul_mental/flash_anzan_parcours.js). Défi calcul (lot 2b,
// 31/10/2026) sous « defi-calcul » (outils/calcul_mental/defi_calcul_mon_parcours.js).
// Défi conversions (lot 5 de la reprise, 06/12/2026) sous « defi-conversions »
// (outils/conversions/defi_conversions_parcours.js). Solèy (étape 3,
// 18/12/2026) sous « soley » (outils/club_maths/soley/js/parcours.js). Mon
// boulier (25/12/2026) sous « mon-boulier » (outils/bouliers/rekenrek/mon_boulier/parcours.js).
const APPLIS_CONNUES = ['defi-tables', 'coffres', 'flash-anzan', 'anzan-fois', 'defi-calcul', 'automatismes', 'defi-conversions', 'splat', 'soley', 'mon-boulier'];

// Solèy (étape 3, 18/12/2026) : l'écriture n'est permise que si Solèy est
// OUVERT à cet élève maintenant (lib/applis.php, soley_fermeture_de_l_eleve : le
// réglage « ouverture » de sa classe le permet ; un élève qui n'a pas Solèy
// n'a pas de réglage, il écrit comme pour toute appli retirée). Sinon
// 403, « motif » : « ferme », et la phrase de sa tuile — rien n'est écrit,
// l'appli garde son travail dans l'appareil et le renverra quand Solèy sera
// ouvert. La LECTURE reste permise (la tuile de Mon espace montre ce qui est
// déjà gagné, même fermée) : elle ne change rien.
function refuser_si_soley_ferme(PDO $pdo, int $eleveId): void
{
    $phrase = soley_fermeture_de_l_eleve($pdo, $eleveId, jour_local());
    if ($phrase !== null) {
        repondre(['ok' => false, 'motif' => 'ferme', 'erreur' => $phrase], 403);
    }
}

function lire_progression(PDO $pdo, int $eleveId, string $appli): ?array
{
    $requete = $pdo->prepare('SELECT donnees, maj_le, revision FROM progressions WHERE eleve_id = ? AND appli = ?');
    $requete->execute([$eleveId, $appli]);
    $ligne = $requete->fetch();
    $requete->closeCursor();
    if ($ligne === false) return null;
    return [
        // Décodé en objets, pas en tableaux associatifs : « {} » doit ressortir
        // « {} », pas « [] » — l'appli relit exactement ce qu'elle a envoyé.
        'parcours' => json_decode($ligne['donnees'], false),
        'maj_le' => $ligne['maj_le'],
        'revision' => (int)$ligne['revision'],
    ];
}

// Écriture avec numéro de révision.
//  1. Première écriture : elle exige base_revision 0 — l'appli dit qu'elle
//     n'a rien lu, et le serveur n'a rien. Création optimiste, hors
//     transaction : deux premiers envois simultanés se heurtent à la clé
//     unique ; le second continue comme une mise à jour, et y trouve une
//     révision 1 qu'il n'avait pas vue → conflit. (Prendre d'abord un verrou
//     sur une ligne absente ferait s'interbloquer InnoDB : constaté avec vingt
//     créations simultanées.) Avant le lot 6, l'INSERT passait AVANT tout
//     contrôle : une appli qui annonçait la révision 5 créait la ligne en
//     révision 1 sans que personne ne s'en aperçoive.
//  2. Mise à jour dans une transaction qui verrouille LA ligne (SELECT … FOR
//     UPDATE sur MySQL, BEGIN IMMEDIATE sur SQLite) : $base différente de la
//     révision en base → conflit, avec l'état actuel pour que l'appli
//     fusionne ; sinon la version précédente est gardée dans
//     donnees_avant (« Revenir à… » dans Ma classe), et la révision monte d'un
//     cran. La version du JOUR est rangée dans le même mouvement
//     (lib/versions.php) : une ligne par journée, sept journées gardées.
//  3. Un interblocage ou un verrou refusé se réessaie deux fois (lib/bd.php).
//  4. Correctif K1 de Défi calcul (26/11/2026, relecture de Codex) : pour
//     une appli dont la lecture est protégée par version (lib/applis.php,
//     « version_sans_declaration »), la version qui arrive est comparée à
//     celle de la ligne SOUS LE VERROU, avant d'écrire. Avant, elle ne
//     l'était que sur le chemin du 409 : une page de version 12 qui
//     présentait la bonne révision écrivait par-dessus une ligne de version
//     13. $versionEntrante null : l'appli ne protège rien, rien ne change.
function ecrire_progression(PDO $pdo, int $eleveId, string $appli, string $donnees, int $base, ?int $versionEntrante = null): array
{
    return avec_reprise($pdo, fn () => ecrire_progression_une_fois($pdo, $eleveId, $appli, $donnees, $base, $versionEntrante));
}

// La version d'une progression rangée (un entier), ou null.
function version_rangee(string $donneesJson): ?int
{
    $objet = json_decode($donneesJson, false);
    $version = is_object($objet) ? ($objet->version ?? null) : null;
    return is_int($version) ? $version : null;
}

// Ce que l'appli reçoit avec un 409 quand la ligne n'existe pas (ou plus) :
// « le serveur n'a rien, révision 0 ». Elle fusionne avec ce rien, reprend
// la révision 0 et renvoie — c'est exactement le chemin de la première
// écriture, elle se remet d'aplomb seule.
function etat_absent(): array
{
    return ['parcours' => null, 'maj_le' => null, 'revision' => 0];
}

function ecrire_progression_une_fois(PDO $pdo, int $eleveId, string $appli, string $donnees, int $base, ?int $versionEntrante = null): array
{
    $maj = aujourdhui();

    if ($base === 0) {
        // Première écriture : le serveur n'a rien, l'époque part de 0
        // (lib/progression.php, epoque_bornee : au plus 100 d'un coup).
        $premiere = epoque_bornee($donnees, 0);
        try {
            $pdo->prepare('INSERT INTO progressions (eleve_id, appli, donnees, maj_le, revision, donnees_avant) VALUES (?, ?, ?, ?, 1, NULL)')
                ->execute([$eleveId, $appli, $premiere, $maj]);
            // La version du jour (lot serveur A). Cette première écriture se
            // fait exprès HORS transaction (voir ci-dessus) : l'historique est
            // un confort, la progression est la donnée. S'il ne peut pas
            // s'écrire, l'élève garde quand même son travail et l'ennui part
            // au journal d'erreurs.
            try {
                enregistrer_version($pdo, $eleveId, $appli, $premiere, 1);
            } catch (Throwable $e) {
                error_log('parcours (version du jour) : ' . $e->getMessage());
            }
            return ['revision' => 1, 'maj_le' => $maj];
        } catch (PDOException $e) {
            if (!doublon($e)) throw $e;
            // La ligne existe (peut-être depuis une milliseconde) : mise à jour.
        }
    }

    transaction_ouvrir($pdo);
    $requete = $pdo->prepare('SELECT id, revision, donnees, maj_le FROM progressions WHERE eleve_id = ? AND appli = ?' . pour_mise_a_jour($pdo));
    $requete->execute([$eleveId, $appli]);
    $ligne = $requete->fetch();
    $requete->closeCursor();
    if ($ligne === false) {
        transaction_annuler($pdo);
        if ($base === 0) {
            // Créée puis supprimée entre-temps : on laisse la boucle réessayer la création.
            throw new PDOException('database is locked (ligne disparue)', 0);
        }
        // L'appli croit avoir lu une révision que le serveur n'a pas (élève
        // recréé, progression effacée) : conflit, avec l'état vide.
        return ['conflit' => true, 'actuel' => etat_absent()];
    }
    $revision = (int)$ligne['revision'];
    // La ligne est d'une version PLUS HAUTE que la page qui écrit : refusé,
    // que la révision présentée soit la bonne ou non (elle ne saurait ni la
    // lire ni la fusionner).
    if ($versionEntrante !== null) {
        $enBase = version_rangee((string)$ligne['donnees']);
        if ($enBase !== null && $enBase > $versionEntrante) {
            transaction_annuler($pdo);
            return ['ancienne' => true];
        }
    }
    if ($base !== $revision) {
        transaction_annuler($pdo);
        return ['conflit' => true, 'actuel' => [
            'parcours' => json_decode($ligne['donnees'], false),
            'maj_le' => $ligne['maj_le'],
            'revision' => $revision,
        ]];
    }
    // L'époque reçue ne dépasse pas d'un cran (passé 100) celle qu'on vient
    // de lire SOUS LE VERROU (lot « petits correctifs de sécurité », F03).
    $donnees = epoque_bornee($donnees, epoque_de((string)$ligne['donnees']));
    if ($appli === 'soley') $donnees = soley_garder_mesures($donnees, (string)$ligne['donnees']);
    if ($appli === 'mon-boulier') $donnees = boulier_garder_cartes($donnees, (string)$ligne['donnees']);
    $requete = $pdo->prepare('UPDATE progressions SET donnees_avant = ?, donnees = ?, revision = ?, maj_le = ? WHERE id = ? AND revision = ?');
    $requete->execute([$ligne['donnees'], $donnees, $revision + 1, $maj, (int)$ligne['id'], $revision]);
    if ($requete->rowCount() !== 1) {
        transaction_annuler($pdo);
        $actuel = lire_progression($pdo, $eleveId, $appli);
        return ['conflit' => true, 'actuel' => $actuel ?? etat_absent()];
    }
    // La version du jour, DANS le verrou : la ligne « fin de journée » et la
    // progression avancent ensemble, ou aucune des deux. Elle porte l'état
    // APRÈS écriture — c'est bien « ce qu'il y avait à la fin de ce jour-là ».
    enregistrer_version($pdo, $eleveId, $appli, $donnees, $revision + 1);
    transaction_valider($pdo);
    return ['revision' => $revision + 1, 'maj_le' => $maj];
}

cors();

try {
    // Le code n'arrive QUE dans le corps d'un POST : une adresse s'inscrit en
    // clair dans les journaux de l'hébergeur, un corps non. L'ancien
    // « GET ?code=… » de dépannage a disparu pour cette raison.
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
        erreur("Méthode non autorisée.", 405);
    }
    // Le corps est lu UNE fois, au plus jusqu'au plafond du catalogue + 1
    // octet, et décodé UNE fois (lib/reponse.php ; audit Codex du 07/12/2026,
    // constat 10) : le contrôle de taille, les champs et la progression
    // « objets gardés objets » viennent tous de cette seule lecture.
    $brut = lire_corps(octets_max_du_catalogue() + ENVELOPPE_MAX_PROGRESSION);
    if ($brut === null) {
        refuser_trop_gros();
    }
    $corps = corps_json(octets_max_du_catalogue() + ENVELOPPE_MAX_PROGRESSION);

    $code = normaliser_code(is_string($corps['code'] ?? null) ? $corps['code'] : '');
    if (!code_valide($code)) {
        erreur("Code élève invalide.", 400);
    }
    // is_string : un client qui envoie un tableau obtenait déjà un 400 propre,
    // mais laissait « Array to string conversion » dans le journal du serveur
    // (lot 11, A-annexe 9).
    $appli = is_string($corps['appli'] ?? null) ? $corps['appli'] : 'defi-tables';
    if (!in_array($appli, APPLIS_CONNUES, true)) {
        erreur("Application inconnue.", 400);
    }
    // Le corps, rapporté au plafond de SON appli (le contrôle d'avant, à
    // 44 000 octets pour toutes, reste vrai pour celles qui gardent 40 000).
    if (strlen($brut) > limites_progression($appli)['octets'] + ENVELOPPE_MAX_PROGRESSION) {
        refuser_trop_gros();
    }

    // Par adresse, seuls les échecs comptent, et ils ralentissent avant de
    // refuser (voir eleve.php et lib/limite.php) ; par code, la limite est
    // large parce que l'appli envoie après chaque réponse.
    $adresse = adresse_limitee();
    freiner_adresse($adresse);

    $pdo = bd();
    $requete = $pdo->prepare('SELECT id FROM eleves WHERE code = ?');
    $requete->execute([$code]);
    $eleve = $requete->fetch();
    // Le curseur est refermé tout de suite : sur SQLite, un SELECT laissé ouvert
    // garde un verrou de lecture, et la transaction d'écriture qui suit peut
    // alors se voir refuser d'un coup (« database is locked ») dès qu'un autre
    // envoi attend pour écrire — constaté avec vingt envois simultanés.
    $requete->closeCursor();
    if ($eleve === false) {
        // On ne dit pas si le code a existé : réponse identique dans tous les cas.
        compter_echec_adresse($adresse);
        erreur("Code inconnu.", 404);
    }
    $eleveId = (int)$eleve['id'];
    // La limite par code, seulement pour un code qui existe (audit Codex du
    // 07/12/2026, constat 16 ; le même ordre qu'api/cours.php) : des codes
    // inventés ne créent plus chacun un compteur en base, ils comptent un
    // échec pour l'adresse, et c'est tout.
    limiter('code:' . $code, 300, 300);

    // Lecture : POST {"code":…,"lire":true}. Renvoie aussi la révision : l'appli
    // la rendra avec son prochain envoi, et le serveur saura si elle écrit
    // par-dessus un état qu'elle n'a pas vu.
    if (!empty($corps['lire'])) {
        // Correctif K1b de Défi calcul (relecture de Codex du 26/11) : une
        // page d'une version que le serveur n'accepte plus à l'écriture
        // (« version_min ») n'est plus servie non plus, quelle que soit la
        // progression enregistrée — et qu'il y en ait une ou non : même
        // réponse, rien de plus n'est révélé. Avant, une page de version 12
        // lisait encore une ligne de version 12, jouait, enregistrait dans
        // l'appareil, et n'apprenait qu'à son premier envoi qu'elle était
        // trop ancienne. Elle le sait maintenant dès sa lecture : elle passe
        // en lecture seule (« Page ancienne : recharge la page. ») et garde
        // son travail dans l'appareil ; rechargée, elle le renverra, repris.
        // Ne vaut que pour une appli dont la lecture est protégée
        // (« version_sans_declaration ») : les autres ne changent pas.
        // La version du lecteur se lit UNE fois, ici, pour les deux contrôles
        // (celui-ci et celui du lot K1, plus bas) : un entier, sinon « rien dit ».
        $sansDeclaration = CATALOGUE_APPLIS[$appli]['version_sans_declaration'] ?? null;
        $versionMinLue = CATALOGUE_APPLIS[$appli]['version_min'] ?? null;
        $lecteur = null;
        if (is_int($sansDeclaration)) {
            $lecteur = is_int($corps['version'] ?? null) ? $corps['version'] : $sansDeclaration;
            if (is_int($versionMinLue) && $lecteur < $versionMinLue) {
                erreur("Page ancienne : recharge la page.", 400);
            }
        }
        $ligne = lire_progression($pdo, $eleveId, $appli);
        // Les marches du Flash (relecture Codex du 29/11/2026) : une appli à
        // lecture protégée reçoit, dans la réponse, la version la plus basse
        // que le serveur accepte. Anzan ne renvoie rien tant qu'il ne l'a pas
        // lue : un serveur d'avant son FTP accepterait une ligne de version 2
        // puis la servirait à une page de version 1. Rien d'autre n'est dit.
        $annonce = ($lecteur !== null && is_int($versionMinLue)) ? ['version_min' => $versionMinLue] : [];
        if ($ligne === null) {
            repondre(['ok' => true, 'existe' => false, 'parcours' => null, 'maj_le' => null, 'revision' => 0] + $annonce);
        }
        // Lot K1 de Défi calcul (relecture de Codex du 22/11, B1) : le
        // serveur ne sert pas une progression à une page qui ne saurait pas
        // la lire. La page dit sa version (« version », un entier) ; sans
        // elle, c'est une page d'avant ce lot (lib/applis.php,
        // « version_sans_declaration »). Si la progression enregistrée est
        // d'une version plus haute : 400, le même message que pour une
        // écriture trop ancienne — rien de plus n'est révélé. La page garde
        // son travail dans l'appareil (pour elle, c'est une panne du
        // réseau) ; rechargée, elle lira. Les applis qui ne déclarent rien
        // ne changent pas.
        if ($lecteur !== null) {
            $enregistree = is_object($ligne['parcours']) ? ($ligne['parcours']->version ?? null) : null;
            if (is_int($enregistree) && $enregistree > $lecteur) {
                erreur("Page ancienne : recharge la page.", 400);
            }
        }
        repondre(['ok' => true, 'existe' => true] + $ligne + $annonce);
    }

    // Écriture. Les données sont relues SANS le mode associatif pour que « {} »
    // reste « {} » (voir lib/progression.php), puis filtrées : le serveur ne
    // garde que ce que l'appli déclare, jamais un prénom ni un texte libre.
    $objets = corps_objets(octets_max_du_catalogue() + ENVELOPPE_MAX_PROGRESSION);
    $parcoursBrut = $objets->parcours ?? null;
    if (!is_object($parcoursBrut)) {
        erreur("Progression absente.", 400);
    }
    $propre = filtrer_progression($appli, $parcoursBrut);
    $donnees = json_encode($propre, JSON_UNESCAPED_UNICODE);
    if ($donnees === false) {
        erreur("Progression illisible.", 400);
    }
    // Trop de clés ou trop d'octets pour son appli : refusée en entier, AVANT
    // toute écriture (ni la progression, ni donnees_avant, ni la version du
    // jour ne bougent).
    if (limites_depassees($appli, $propre, $donnees) !== null) {
        refuser_trop_gros();
    }
    // base_revision : la révision que l'appli avait lue, OBLIGATOIRE depuis le
    // lot S2 (l'appli du lot A2 l'envoie toujours). Sans elle, un client
    // écrirait par-dessus sans savoir ce qu'il écrase : refusé.
    if (!array_key_exists('base_revision', $corps) || $corps['base_revision'] === null) {
        erreur("Révision manquante.", 400);
    }
    if (!is_int($corps['base_revision']) || $corps['base_revision'] < 0) {
        erreur("Révision invalide.", 400);
    }
    $base = $corps['base_revision'];
    // La version la plus basse acceptée à l'écriture, quand l'appli en déclare
    // une (Défi calcul depuis le lot F1, lib/applis.php « version_min ») : une
    // page restée sur une version d'avant ne réécrit pas par-dessus.
    $versionMin = CATALOGUE_APPLIS[$appli]['version_min'] ?? null;
    if (is_int($versionMin)) {
        $version = $parcoursBrut->version ?? null;
        if (!is_int($version) || $version < $versionMin) {
            erreur("Page ancienne : recharge la page.", 400);
        }
    }
    // Correctif F4 de Défi calcul (21/11/2026) : la version la plus haute,
    // quand l'appli en déclare une (« version_max ») — au-delà, refusé.
    $versionMax = CATALOGUE_APPLIS[$appli]['version_max'] ?? null;
    if (is_int($versionMax)) {
        $version = $parcoursBrut->version ?? null;
        if (!is_int($version) || $version > $versionMax) {
            erreur("Progression invalide.", 400);
        }
    }

    // Solèy fermé à cet élève (étape 3) : rien n'est écrit.
    if ($appli === 'soley') refuser_si_soley_ferme($pdo, $eleveId);

    // La version qui arrive, pour une appli dont la lecture est protégée :
    // comparée sous le verrou à celle de la ligne (voir ecrire_progression).
    $versionEntrante = is_int(CATALOGUE_APPLIS[$appli]['version_sans_declaration'] ?? null) && is_int($parcoursBrut->version ?? null)
        ? $parcoursBrut->version : null;
    $resultat = ecrire_progression($pdo, $eleveId, $appli, $donnees, $base, $versionEntrante);
    if (isset($resultat['ancienne'])) {
        erreur("Page ancienne : recharge la page.", 400);
    }
    if (isset($resultat['conflit'])) {
        // Lot K1 de Défi calcul (B1) : l'état rendu avec le conflit est une
        // LECTURE, lui aussi — pas servi à une page d'une version plus
        // basse que lui (sa version est celle de ce qu'elle vient d'envoyer).
        if (is_int(CATALOGUE_APPLIS[$appli]['version_sans_declaration'] ?? null)) {
            $actuel = $resultat['actuel']['parcours'] ?? null;
            $enregistree = is_object($actuel) ? ($actuel->version ?? null) : null;
            $ecrite = $parcoursBrut->version ?? null;
            if (is_int($enregistree) && is_int($ecrite) && $enregistree > $ecrite) {
                erreur("Page ancienne : recharge la page.", 400);
            }
        }
        // L'appli fusionne avec cet état, puis renvoie avec la bonne révision.
        repondre(['ok' => false, 'conflit' => true, 'erreur' => "La progression a changé entre-temps."] + $resultat['actuel'], 409);
    }
    // Les sept jours d'historique, pour TOUS les élèves (audit Codex du
    // 22/10/2026, défaut 5) : chaque enregistrement réussi emporte ce qui a
    // plus de sept jours, pas seulement les vieilles lignes de cet élève.
    // Hors transaction et après coup : la progression est déjà écrite, un
    // ménage qui échoue ne la reprend pas.
    try {
        purger_versions_anciennes($pdo);
    } catch (Throwable $e) {
        error_log('parcours (purge de l\'historique) : ' . $e->getMessage());
    }
    repondre(['ok' => true, 'maj_le' => $resultat['maj_le'], 'revision' => $resultat['revision']]);
} catch (Throwable $e) {
    error_log('parcours: ' . $e->getMessage());
    erreur("Le serveur n'a pas pu répondre.", 500);
}
