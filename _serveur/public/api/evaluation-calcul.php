<?php
// API élève de l'évaluation personnalisée de Défi calcul — lot 2 « le
// serveur » (18/12/2026), lib/evaluation_calcul.php.
//
// Toujours en POST, le code dans le CORPS (jamais dans l'adresse) :
//  - {code}                          → l'évaluation en cours de SA classe, ou
//                                      null : l'état (entrainement, officielle),
//                                      SA liste d'étoiles, SES passages (scores),
//                                      son passage en cours, ses erreurs récentes ;
//  - {code, commencer: "entrainement"} → un entraînement de plus : le serveur
//                                      tire la graine du passage ;
//  - {code, commencer: "officielle"} → L'officielle (une seule par élève) ;
//  - {code, passage, numero, cle, texte, reponse, attendu, juste, dixiemes}
//                                    → sa réponse au calcul n° numero (le
//                                      suivant, une seule fois) : l'étoile, le
//                                      calcul posé, ce qu'il a tapé, ce qui
//                                      était attendu, juste ou non ;
//  - {code, passage, finir: true}    → « J'arrête » : le passage est clos.
// Avec chaque demande, `outil: 2` : la page connaît « Je choisis les étoiles »
// (lot « un seul outil ») ; sans, une telle évaluation lui reste cachée.
// Chaque réponse rend le même état.
//
// L'élève ne reçoit JAMAIS le score d'un autre, ni la graine de l'officielle
// avant que le professeur l'ait lancée. Une lecture ne fait que LIRE ; seuls
// les gestes sont comptés (240 par code et par cinq minutes), et un code
// inconnu compte comme un échec pour l'adresse, comme partout ailleurs.
//
// Réponses hors 200 :
//  400  demande illisible, réponse mal formée ;
//  403  Défi calcul n'est pas ouvert à cet élève ;
//  404  code inconnu ;
//  409  ce n'est pas le moment (évaluation fermée, pas de liste, calcul qui
//       n'est pas le suivant, étoile hors de sa liste) : « raison » le dit ;
//  503  les tables n'existent pas encore : migrer.php n'a pas été ouvert.

declare(strict_types=1);

require __DIR__ . '/../lib/bd.php';
require __DIR__ . '/../lib/reponse.php';
require __DIR__ . '/../lib/codes.php';
require __DIR__ . '/../lib/limite.php';
require __DIR__ . '/../lib/applis.php';
require_once __DIR__ . '/../lib/evaluation_calcul.php';

cors();

function refus_evaluation_calcul(string $message, string $raison): never
{
    repondre(['ok' => false, 'erreur' => $message, 'raison' => $raison], 409);
}

try {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
        erreur("Méthode non autorisée.", 405);
    }
    $corps = corps_json(2000);

    $adresse = adresse_limitee();
    freiner_adresse($adresse);

    $code = normaliser_code(is_string($corps['code'] ?? null) ? $corps['code'] : '');
    if (!code_valide($code)) {
        erreur("Code élève invalide.", 400);
    }

    // La forme du geste se contrôle AVANT toute écriture (compteur compris).
    $geste = null;
    $reponse = null;
    if (array_key_exists('commencer', $corps)) {
        if (!in_array($corps['commencer'], ['entrainement', 'officielle'], true)) erreur("Demande illisible.", 400);
        $geste = 'commencer';
    } elseif (array_key_exists('numero', $corps)) {
        $reponse = reponse_evaluation_calcul($corps);
        if ($reponse === null || !is_int($corps['passage'] ?? null)) erreur("Réponse illisible.", 400);
        $geste = 'reponse';
    } elseif (array_key_exists('finir', $corps)) {
        if ($corps['finir'] !== true || !is_int($corps['passage'] ?? null)) erreur("Demande illisible.", 400);
        $geste = 'finir';
    }

    $pdo = bd();
    $avecReglages = reglages_disponibles($pdo);
    $avecAjouts = ajouts_disponibles($pdo);
    $requete = $pdo->prepare(
        'SELECT e.id, e.classe_id, c.applis' . ($avecReglages ? ', c.reglages' : '') . ($avecAjouts ? ', e.ajouts' : '') . '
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
    if ($geste !== null) limiter('evalcalcul:' . $code, 240, 300);
    if (!evaluations_calcul_disponibles($pdo)) {
        erreur("Le serveur doit être mis à niveau : ouvre migrer.php avec ton mot de passe d'installation.", 503);
    }
    $acces = acces_de_l_eleve($eleve, isset($eleve['ajouts']) ? (string)$eleve['ajouts'] : null);
    if (!in_array('defi-calcul', $acces['applis'], true)) {
        erreur("Défi calcul n'est pas ouvert à ta classe.", 403);
    }
    $eleveId = (int)$eleve['id'];

    // (Lot « un seul outil » : la page dit `outil: 2` quand elle connaît « Je
    // choisis les étoiles ». Sans cela, ou pour un élève pas concerné, une
    // telle évaluation n'existe pas pour lui : rien à lire, aucun geste.)
    $evaluation = evaluation_calcul_pour_cet_eleve($pdo, evaluation_calcul_en_cours($pdo, (int)$eleve['classe_id']), $eleveId, ($corps['outil'] ?? null) === 2);
    if ($evaluation === null) {
        if ($geste !== null) refus_evaluation_calcul("Il n'y a pas d'évaluation en ce moment.", 'ferme');
        // (Pas d'évaluation en cours : le corrigé de la dernière, fermée, s'il l'a passée.)
        repondre(['ok' => true, 'evaluation' => null,
            'corrige' => corrige_evaluation_calcul_pour_l_eleve($pdo, (int)$eleve['classe_id'], $eleveId),
            'rythme' => RYTHME_EVALUATION_CALCUL_ELEVE]);
    }

    $enregistree = null;
    if ($geste === 'commencer') {
        $passage = commencer_evaluation_calcul($pdo, $evaluation, $eleveId, (string)$corps['commencer']);
        if ($passage === 'liste') refus_evaluation_calcul("Ton professeur ne t'a pas encore donné de liste.", 'liste');
        if (!is_array($passage)) {
            refus_evaluation_calcul($corps['commencer'] === 'officielle'
                ? "L'évaluation n'est pas ouverte." : "L'entraînement est fermé.", 'ferme');
        }
    } elseif ($geste !== null) {
        $passage = passage_evaluation_calcul($pdo, $evaluation['id'], $eleveId, $corps['passage']);
        if ($passage === null) refus_evaluation_calcul("Ce passage n'existe plus.", 'ferme');
        if ($geste === 'finir') {
            finir_evaluation_calcul($pdo, $passage);
        } else {
            $liste = liste_de_l_eleve_evaluation_calcul($pdo, $evaluation, $eleveId) ?? [];
            $enregistree = repondre_evaluation_calcul($pdo, $evaluation, $passage, $liste, $reponse);
            if ($enregistree === 'etoile') refus_evaluation_calcul("Cette étoile n'est pas dans ta liste.", 'etoile');
            if ($enregistree === 'ordre') refus_evaluation_calcul("Ce n'est pas le calcul suivant.", 'ordre');
            if ($enregistree === 'ferme') refus_evaluation_calcul("C'est terminé : cette réponse n'a pas été prise.", 'ferme');
        }
    }

    // L'état relu APRÈS le geste (le professeur a pu changer d'état entre-temps).
    $evaluation = evaluation_calcul_de_la_classe($pdo, (int)$eleve['classe_id'], $evaluation['id']) ?? $evaluation;
    repondre([
        'ok' => true,
        'evaluation' => etat_evaluation_calcul_pour_l_eleve($pdo, $evaluation, $eleveId),
        'enregistree' => $enregistree,
        'rythme' => RYTHME_EVALUATION_CALCUL_ELEVE,
    ]);
} catch (Throwable $e) {
    error_log('evaluation-calcul: ' . $e->getMessage());
    erreur("Le serveur n'a pas pu répondre.", 500);
}
