<?php
// Les niveaux de Solèy inventés par des élèves (étape 6, 23/12/2026) :
// lib/soley_niveaux.php. Toujours en POST, le code dans le corps.
//
//  - {action: "liste", code?}            → {niveaux} : ce que ce joueur peut voir.
//        Sans code, les niveaux acceptés pour le site.
//  - {action: "envoyer", niveau, code?, titre?, pseudo?} → propose un niveau.
//        Avec un code, au professeur de l'élève, avec le titre et le pseudo que
//        l'élève a écrits ; sans code, c'est « internet », anonyme.
//  - {action: "miens", code}             → {niveaux, places} : ses propositions.
//        Chacune dit combien d'autres élèves l'ont essayée et réussie, jamais qui.
//  - {action: "enlever", id, code}       → enlève une des siennes.
//  - {action: "joue", id, reussi, code}  → ce niveau, il l'ouvre ou il l'a gagné.
//
// Réponses hors 200 : 400 illisible ou niveau refusé par les règles ; 403 Solèy
// fermé ; 404 code inconnu ; 409 plus de place, ou déjà envoyé (« motif ») ;
// 413 trop gros ; 429 trop d'envois ; 503 migrer.php n'a pas été ouvert.

declare(strict_types=1);

require __DIR__ . '/../lib/bd.php';
require __DIR__ . '/../lib/reponse.php';
require __DIR__ . '/../lib/codes.php';
require __DIR__ . '/../lib/limite.php';
require __DIR__ . '/../lib/applis.php';
require_once __DIR__ . '/../lib/soley_niveaux.php';

cors();

const REFUS_NIVEAU_SOLEY = [
    'deja' => "Ce niveau a déjà été envoyé.",
    'attente' => "Ton prof doit d'abord regarder tes deux derniers niveaux.",
    'places' => "Tes 10 places sont prises : enlève un de tes niveaux.",
    'plein' => "La boîte est pleine pour le moment : réessaie dans quelques jours.",
];

try {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') erreur("Méthode non autorisée.", 405);
    $corps = corps_json(SOLEY_NIVEAU_OCTETS + 750);
    $action = $corps['action'] ?? null;
    if (!in_array($action, ['ouvert', 'liste', 'envoyer', 'miens', 'enlever', 'joue'], true)) erreur("Action inconnue.", 400);
    $adresse = adresse_limitee();
    $avecCode = array_key_exists('code', $corps);

    // La forme d'abord : rien n'est compté ni cherché pour un envoi illisible.
    $code = '';
    if ($avecCode) {
        $code = normaliser_code(is_string($corps['code']) ? $corps['code'] : '');
        if (!code_valide($code)) erreur("Code élève invalide.", 400);
        freiner_adresse($adresse);
    } elseif (in_array($action, ['miens', 'enlever', 'joue'], true)) {
        erreur("Code élève invalide.", 400);
    }
    // Avant de rejouer quoi que ce soit : la machine qui insiste s'arrête ici.
    if ($action === 'envoyer' && !$avecCode) {
        limiter('soley-niveau-heure:' . $adresse, 10, 3600);
        limiter('soley-niveau-jour:' . $adresse, 20, 86400);
    }

    $pdo = bd();
    if (!soley_niveaux_disponibles($pdo)) {
        erreur("Le serveur doit être mis à niveau : ouvre migrer.php avec ton mot de passe d'installation.", 503);
    }
    // « Le serveur sait-il recevoir un niveau ? » : rien d'autre à lire.
    if ($action === 'ouvert' && !$avecCode) repondre(['ok' => true, 'format' => SOLEY_NIVEAU_FORMAT]);
    // Large : toute une école peut sortir par la même adresse.
    if (!$avecCode && $action === 'liste') limiter('soley-niveaux-liste:' . $adresse, 600, 300);
    $eleveId = null;
    if ($avecCode) {
        $requete = $pdo->prepare('SELECT id FROM eleves WHERE code = ?');
        $requete->execute([$code]);
        $trouve = $requete->fetchColumn();
        $requete->closeCursor();
        if ($trouve === false) {
            compter_echec_adresse($adresse);
            erreur("Code inconnu.", 404);
        }
        $eleveId = (int)$trouve;
        limiter('soley-niveaux:' . $code, 120, 300);
        // Fermé, il peut toujours voir ses niveaux et en retirer un (infos.php le promet).
        $phrase = in_array($action, ['miens', 'enlever'], true) ? null : soley_refuse_a_l_eleve($pdo, $eleveId, jour_local());
        if ($phrase !== null) repondre(['ok' => false, 'motif' => 'ferme', 'erreur' => $phrase], 403);
    }

    if ($action === 'ouvert') repondre(['ok' => true, 'format' => SOLEY_NIVEAU_FORMAT]);
    if ($action === 'liste') {
        repondre(['ok' => true, 'format' => SOLEY_NIVEAU_FORMAT, 'niveaux' => soley_niveaux_visibles($pdo, $eleveId)]);
    }
    if ($action === 'envoyer') {
        if ($eleveId !== null) limiter('soley-niveau-envoi:' . $code, 20, 3600);
        $propre = soley_niveau_propre($corps['niveau'] ?? null);
        if ($propre === null || strlen(soley_niveau_json($propre)) > SOLEY_NIVEAU_OCTETS || !soley_niveau_digne($propre)) {
            erreur("Ce niveau ne peut pas être envoyé : gagne-le encore une fois, puis réessaie.", 400);
        }
        $titre = $pseudo = null;
        if ($eleveId !== null) {
            $titre = soley_texte_libre($corps['titre'] ?? null, SOLEY_TITRE_MAX);
            $pseudo = soley_texte_libre($corps['pseudo'] ?? null, SOLEY_PSEUDO_MAX);
            if ($titre === null || $pseudo === null) erreur("Écris un pseudo et un titre, avec des lettres et des chiffres.", 400);
        }
        $rendu = soley_proposer_niveau($pdo, $eleveId, $propre, $code, $titre, $pseudo);
        if ($rendu === 'ferme') repondre(['ok' => false, 'motif' => 'ferme', 'erreur' => "Solèy vient de fermer : réessaie plus tard."], 403);
        if ($rendu === 'code') erreur("Code inconnu.", 404);
        if ($rendu !== 'ok') repondre(['ok' => false, 'motif' => $rendu, 'erreur' => REFUS_NIVEAU_SOLEY[$rendu]], 409);
        if ($eleveId === null) repondre(['ok' => true]);
    }
    if ($action === 'joue') {
        if (!soley_noter_joue($pdo, (int)$eleveId, is_int($corps['id'] ?? null) ? $corps['id'] : 0, ($corps['reussi'] ?? null) === true, $code)) {
            erreur("Ce niveau n'est plus là.", 404);
        }
        repondre(['ok' => true]);
    }
    if ($action === 'enlever' && !soley_enlever_mon_niveau($pdo, (int)$eleveId, is_int($corps['id'] ?? null) ? $corps['id'] : 0, $code)) {
        erreur("Ce niveau n'est plus là.", 404);
    }
    $miens = soley_niveaux_de_l_eleve($pdo, (int)$eleveId);
    $prises = soley_compter_niveaux($pdo, "eleve_id = ? AND etat <> 'refuse'", [(int)$eleveId]);
    repondre(['ok' => true, 'niveaux' => $miens, 'places' => max(0, SOLEY_NIVEAUX_PAR_ELEVE - $prises)]);
} catch (Throwable $e) {
    error_log('niveaux: ' . $e->getMessage());
    erreur("Le serveur n'a pas pu répondre.", 500);
}
