<?php
// Catalogue des applis proposables aux classes.
// Une seule copie de chaque appli : on ouvre celle de mathsgo.re en lui
// passant un billet d'entrée dans l'adresse (#b=…, lib/billets.php) — jamais
// le code lui-même, qui entrerait dans l'historique du navigateur.

declare(strict_types=1);

require_once __DIR__ . '/cours.php';

// Mon boulier, une question d'évaluation : la façon de jouer et l'attendu, le nombre
// tiré, la réponse fausse, les nombres de la question (voir « mon-boulier », plus bas).
const QUESTION_MON_BOULIER = [[0, 99999], [0, 100100], [0, 1000], [0, 10403], [0, 10403]];

const CATALOGUE_APPLIS = [
    'defi-tables' => [
        'nom' => 'Défi tables',
        'seance_du_jour' => true,
        'description' => 'Apprendre et valider ses tables de multiplication.',
        'url' => 'https://mathsgo.re/outils/calcul_mental/defi_tables.html',
        'ancre' => 'parcours',
        'disponible' => true,
        // Ce que le serveur accepte d'enregistrer (lib/progression.php) : les
        // clés connues de defi_tables_mon_parcours.js, à toute profondeur, les
        // mots d'une liste fermée, et les clés de table « 7 » et de calcul
        // « 3-7 ». Tout le reste — un prénom, un texte — est retiré. Si l'appli
        // gagne un champ, il faut l'ajouter ici : tests/parcours-reference.json
        // (généré par l'appli) casse un test tant que ce n'est pas fait.
        // Lot 3 de Défi tables v2 (08/09/2026) : « etoiles », « couronne »
        // (l'escalier), « rang », « jours » (une liste de dates). « niveau » et
        // « champion » restent acceptés : un appareil resté sur l'ancienne
        // appli les envoie encore, et c'est l'appli qui les migre.
        // Lot 4b (10/09/2026) : « beads », la cinquième activité de J'apprends
        // (« je pousse les perles ») ; « avis » et « avisVu » (l'avis unique de
        // migration du lot 3, retiré) ne sont plus déclarés — un vieil appareil
        // qui les envoie encore les voit simplement filtrés.
        // Lot mémoire (12/09/2026) : « boite » (1 à 5) et « echeance » (le jour
        // où le calcul revient, « AAAA-MM-JJ ») par calcul ; « cases » reste
        // accepté — l'appli l'écrit encore en miroir pour les appareils restés
        // sur l'appli d'avant, et c'est elle qui migre.
        // Lot « dosage + validation » (19/09/2026) : « fois », par table, le
        // nombre de fois où chaque activité de J'apprends et chaque
        // entraînement ont été faits (ses sous-clés sont les noms déjà
        // déclarés : beads … random, desordre, trous, mixte).
        // Lot « Ma séance du jour » (lot 1, 02/10/2026) : par table, « bouts »
        // (les multiplicateurs hors grille déjà réussis : une liste d'entiers),
        // « seance » (« depart », la marche où commence la prochaine séance, et
        // « n », le nombre de séances qui l'ont déplacée) et « sansFaute » (ses
        // sous-clés « desordre » et « trous » sont déjà déclarées) ; au niveau
        // du parcours, « seances » (une liste de dates : le jour de chaque
        // séance finie).
        // Lot M1 de l'optimisation (03/10/2026) : au niveau du parcours,
        // « enCours », la séance du jour commencée et pas finie, pour qu'elle
        // se reprenne sur un autre appareil. Rien que des nombres, des
        // booléens et une date : « jour », « table », « echelle », « file » et
        // « faites » (des listes d'entiers : un code par étape), « erreurs »
        // (les calculs ratés, 407 pour 4 × 7), « rate », « remplacee »,
        // « reparee », « prete » ; « depart », « rang » et « sansFaute » sont
        // déjà déclarées.
        // Lot « retouches après Mon parcours » (04/10/2026) : au niveau du
        // parcours, « retenir », la liste « À retenir » du jour (les calculs
        // ratés de mémoire dans les séances d'aujourd'hui) — « jour » et
        // « erreurs » (407 pour 4 × 7) sont déjà déclarées.
        // Lot « un seul système, les boîtes » (05/10/2026) : au niveau du
        // parcours, « calculsDuJour » (le jour où Mes calculs du jour a été
        // joué : une date) ; dans « melange », « reussi » (le nombre de tables
        // du plus grand mélange réussi : un entier) — « score » et « dernier »
        // sont déjà déclarées.
        'cles' => ['version', 'epoque', 'tables', 'apprends', 'beads', 'construct', 'gaps', 'ordered', 'random',
            'entraine', 'desordre', 'trous', 'mixte', 'dernier', 'entrainement', 'score', 'total', 'fois',
            'bouts', 'seance', 'depart', 'n', 'sansFaute', 'seances',
            'enCours', 'jour', 'table', 'echelle', 'file', 'faites', 'erreurs', 'rate', 'remplacee', 'reparee', 'prete',
            'retenir', 'calculsDuJour', 'reussi',
            'acquise', 'melange', 'aJour', 'aRefaireAvec', 'expert', 'niveau', 'champion',
            'etoiles', 'couronne', 'rang', 'jours',
            'calculs', 'boite', 'cases', 'vu', 'erreur', 'gagne', 'echeance',
            'journal', 'etapes', 'justes', 'test', 'numero',
            'horsSeance', 'fait'],
        'mots' => ['desordre', 'trous', 'mixte'],
        'motifs' => ['/^(?:[2-9]|10)$/', '/^\d{1,2}-\d{1,2}$/'],
        // Lot serveur A (06/09/2026) : la SEULE chose que le serveur compte
        // dans une progression. Il ne la comprend toujours pas — il compte les
        // entrées d'une clé DÉCLARÉE ici, et range le nombre à côté de la
        // version du jour (lib/versions.php) pour que « Revenir à… » puisse
        // écrire « fin de journée du mardi 8 septembre — 11 calculs » sans
        // renvoyer sept progressions entières par élève. Une appli qui ne
        // déclare rien n'est pas comptée.
        'compteur' => 'calculs',
        // Lot « Les records » (09/10/2026) : ce qu'un professeur règle pour
        // SA classe — « records » (booléen) : les Légendes des tables de la
        // classe voient le concours de temps et y apparaissent. Par défaut
        // oui : rien n'est écrit ; seul « false » est rangé
        // ({"defi-tables": {"records": false}}). Voir reglages_recus().
        'reglages' => ['records' => true],
        // Lot S1 « les journaux » (07/11/2026, chantier « Suivre ses
        // élèves ») : le journal des séances — `journal`, six listes
        // d'entiers alignées sur `seances` (`table`, `etapes`, `calculs`,
        // `justes`, `test`, et `numero`, le numéro de la séance qui la fait
        // reconnaître d'un appareil à l'autre ; -1 = pas connu ; pas de temps
        // passé, décision de Gwenaël du 07/11/2026). Version 4 du
        // moteur : la version la plus basse qu'on accepte À L'ÉCRITURE
        // (api/parcours.php), comme pour Défi calcul. Une page de version 3
        // restée ouverte ne connaît pas le journal : relue puis renvoyée, sa
        // progression l'effacerait. Son envoi est refusé (400), elle garde son
        // travail dans l'appareil, et la page rechargée le renverra, fusionné.
        // La lecture n'est pas touchée. SI UN JOUR ON REVIENT EN ARRIÈRE sur le
        // moteur, il faut aussi revenir en arrière ici. Le pire cas (toutes
        // les tables, les 36 calculs, 60 séances au journal plein, une séance
        // en cours pleine) : sous 2 000 clés et 40 000 octets
        // (tests/suivi-journaux-s1.test.mjs).
        // Lot « le jour vert » (11/11/2026, chantier « Suivre ses élèves ») :
        // le travail fait depuis l'accueil, sans séance — `horsSeance`, trois
        // listes alignées : `jours` (des dates), `table` (0 à 10) et `fait`
        // (des drapeaux, 1 à 63 : Mes calculs du jour, entraînement, test
        // réussi, test pas encore, Mon mélange, J'apprends) ; les 60 plus récentes. Ni
        // heure, ni temps passé, ni calcul. Version 5 du moteur : une page de
        // version 4 l'effacerait en renvoyant la progression, son envoi est
        // refusé (400) ; la page rechargée renvoie tout, fusionné.
        'version_min' => 5,
    ],
    // Coffres magiques, version SOLO (lot « Coffres magiques sur le suivi »,
    // 21/10/2026, pour un professeur des écoles qui la teste avec ses élèves ;
    // le duo reste hors du suivi). Juste après Défi tables : c'est l'ordre des
    // tuiles chez l'élève. Une ligne par élève, écrite par le moteur
    // assets/js/coffres-parcours.js (copie dans prof/) — rien que des nombres,
    // des booléens et des dates :
    //   { version, epoque,
    //     niveaux: { "1": {tresors, parfaits, gloubi, cran}, "2", "3" } — par
    //              niveau, les trésors ouverts et, parmi eux, les PARFAITS (sans
    //              erreur ni solution montrée) ; le motif /^[1-3]$/ accepte ces
    //              clés ; lot « le chemin des coffres et le cadeau Gloubi »
    //              (09/11/2026) : après le coffre d'or (3 trésors), les matchs
    //              contre Gloubi JOUÉS (1 à 3) et le Gloubi du suivant (cran 1
    //              à 4) ;
    //     operations: { sum | difference | product | quotient :
    //              {cles, aides, solutions, erreurs} }       — par opération, les
    //              CLÉS gagnées, les aides ouvertes, les solutions montrées,
    //              les erreurs (jamais les calculs) ;
    //     dernier: le jour du dernier trésor ;
    //     partie:  la partie en cours — niveau, ops (numéros 1 à 4), serie (les
    //              dix opérations), familles (dix booléens), cles (0 à 10),
    //              parfait, jour — pour reprendre à 6 clés sur 10 sur
    //              n'importe quel appareil. }
    // Un test compare ces listes à CLES_SERVEUR et MOTIF_NIVEAUX_PHP du moteur.
    'coffres' => [
        'nom' => 'Coffres magiques',
        'description' => 'Trouve les deux nombres qui ouvrent le coffre.',
        'url' => 'https://mathsgo.re/outils/calcul_mental/coffres_magiques_solo.html',
        'ancre' => null,
        'disponible' => true,
        'cles' => ['version', 'epoque', 'niveaux', 'tresors', 'parfaits', 'operations',
            'sum', 'difference', 'product', 'quotient', 'cles', 'aides', 'solutions', 'erreurs',
            'dernier', 'partie', 'niveau', 'ops', 'serie', 'familles', 'parfait', 'jour', 'jours', 'journal', 'depuis',
            'gloubi', 'cran'],
        'mots' => [],
        'motifs' => ['/^[1-3]$/'],
        // « Revenir à… » nomme une version par ce compte : les niveaux
        // commencés (le serveur ne sait compter que des entrées).
        'compteur' => 'niveaux',
        // Ce qu'un professeur règle pour SA classe (⚙ Réglages) : les niveaux
        // accessibles (1 à 3) et les opérations accessibles (1 à 4, dans
        // l'ordre addition, soustraction, multiplication, division). Comme les
        // mondes de SPLAT! : la liste des numéros OUVERTS ; tout ouvert = rien
        // d'écrit ({"coffres": {"niveaux": [1, 2], "operations": [1, 3]}}).
        'reglages' => ['niveaux' => 3, 'operations' => 4],
        // Lot S1 « les journaux » (07/11/2026) : le journal des jours joués —
        // `jours` (les 60 derniers, des dates), `journal` (quatre listes
        // d'entiers alignées : `tresors`, `parfaits`, `aides`, `solutions` ;
        // -1 = pas connu) et `depuis` (le premier jour du journal). Version 2
        // du moteur, et la même garde que Défi calcul et Défi tables : une
        // page de version 1 effacerait le journal en renvoyant la progression,
        // son envoi est refusé (400). SI UN JOUR ON REVIENT EN ARRIÈRE sur le
        // moteur, il faut aussi revenir en arrière ici.
        // Version 3 (lot « coffres-chemin-gloubi », 11/11/2026) : `gloubi` et
        // `cran` ; une page de version 2 les effacerait en renvoyant le
        // parcours (elle rendrait des matchs déjà joués) : refusée.
        // Version 4 (lot « le jour vert », 11/11/2026) : une cinquième liste
        // au journal, `cles` (les clés gagnées ce jour-là, la clé est déjà
        // déclarée) ; une page de version 3 l'effacerait : refusée.
        'version_min' => 4,
    ],
    // Anzan (lot « Qui voit quoi », lot 4a, 23/10/2026 — l'appli de Flash
    // Anzan / Colonne du soroban, faite pour une élève et donnée élève par
    // élève depuis « Ce que voit… » : fermée par défaut pour toute classe, un
    // professeur peut aussi l'ouvrir à une classe entière). Après Coffres :
    // les applis de calcul mental ensemble, dans l'ordre du catalogue du site.
    // Une ligne par élève, écrite par le moteur
    // outils/calcul_mental/flash_anzan_parcours.js (copie dans prof/) — rien
    // que des nombres, des dates et des mots d'une liste fermée :
    //   { version, epoque,
    //     reglages: { mode, flash: {operations, chiffresMin, chiffresMax,
    //                nombres, temps, calculs, son}, colonne: {…, limite, calculs} }
    //                — les derniers réglages de l'élève, qui le suivent d'un
    //                appareil à l'autre ;
    //     seances:  { "1": [jour, mode, operations, chiffresMin, chiffresMax,
    //                nombres, temps, calculs prévus, calculs faits, score], … }
    //                — une séance = une LISTE de dix scalaires (une seule clé
    //                comptée par séance) ; le motif accepte ses numéros ; une
    //                séance arrêtée en route a moins de calculs faits que
    //                prévus. Les 500 dernières sont gardées par le moteur. }
    // Rien d'autre n'arrive : ni heure, ni calculs posés, ni réponses. Un test
    // compare ces listes à CLES_SERVEUR, MOTS_SERVEUR et MOTIF_SEANCES_PHP du
    // moteur ; tests/parcours-reference-anzan.json ressort identique du filtre.
    'flash-anzan' => [
        'nom' => 'Anzan + −',
        'description' => 'Le calcul mental du soroban, en Flash ou en Colonne.',
        'url' => 'https://mathsgo.re/outils/calcul_mental/flash_anzan.html',
        'ancre' => null,
        'disponible' => true,
        'seance_du_jour' => true,
        'cles' => ['version', 'epoque', 'reglages', 'rang', 'mode', 'flash', 'colonne',
            'operations', 'chiffresMin', 'chiffresMax', 'nombres', 'temps', 'limite', 'calculs', 'son', 'seances', 'etapeFlash', 'etapeColonne'],
        // « grade » et « entrainement » : les séances des grades. Barème
        // révisé (22/11/2026) : « etapeFlash » et « etapeColonne » gardent le
        // rang de la plus haute étape réussie (1 … 79, 1 … 66 — les bornes
        // sont celles du moteur, NB_ETAPES_FLASH et NB_ETAPES_COLONNE ; le
        // serveur borne tout entier à 1 000 000). « gradeReussi » et
        // « gradeColonne » de l'ancienne grille ne sont plus acceptés : une
        // clé inconnue est retirée, jamais rejetée (lib/progression.php).
        'mots' => ['flash', 'colonne', 'plus', 'plusmoins', 'aucun', 'bip', 'grade', 'entrainement'],
        'motifs' => ['/^[1-9]\d{0,3}$/'],
        // « Revenir à… » nomme une version par ce compte : les séances
        // (le serveur ne sait compter que des entrées).
        // 500 séances pleines pèsent jusqu'à 40 238 octets (relecture GPT du 26/12/2026) : de la marge.
        'octets_max' => 60000,
        'compteur' => 'seances',
        // Pas de réglage de classe : ouvert ou non, c'est tout (décision du
        // 22/10/2026 : pas de réglage personnalisé par élève dans une appli).
        // Les marches du Flash (28/11/2026) : version 2. Quatorze étapes ont
        // été glissées AVANT des étapes existantes : les rangs d'étape
        // (« etapeFlash », 1 … 79 désormais) et les numéros d'étape des
        // séances (dans « temps », 101 … 179) ont bougé. Le moteur de la
        // version 2 relit et CONVERTIT une ligne de version 1 sans rien
        // perdre ni rien donner en plus. Une page de version 1 (onglet jamais
        // rechargé) lirait une ligne de version 2 avec les anciens numéros
        // et la renverrait : à l'écriture, refusée (400, « version_min ») ;
        // à la lecture aussi — elle ne dit pas sa version (« version_sans_
        // declaration » : 1) et elle ne lit plus rien du tout, comme pour
        // Défi calcul depuis le correctif K1b. Pour elle c'est une panne : son
        // travail reste dans l'appareil, la page rechargée le reprend,
        // converti. Au-delà de 2 : refusé (« version_max »), le moteur ne
        // saurait pas le lire. SI UN JOUR ON REVIENT EN ARRIÈRE sur le moteur,
        // il faut aussi revenir en arrière ici.
        // Les dan de la Colonne (26/12/2026) : version 3, même recette. Quatre
        // étapes glissées dans les kyu de la Colonne et 36 pour ses dan : le
        // moteur de la version 3 convertit les lignes de version 1 et 2 ; une
        // page de version 2 ne lit plus et n'écrit plus.
        'version_min' => 3,
        'version_sans_declaration' => 1,
        'version_max' => 3,
    ],
    // Anzan × ÷ (26/12/2026) : multiplications et divisions de tête, la petite
    // sœur d'Anzan, donnée à part. Une ligne par élève, écrite par
    // outils/calcul_mental/anzan_fois_parcours.js (copie dans prof/), version 1 :
    //   { version, epoque, fois, divise (la plus haute étape réussie de chaque
    //     opération : son numéro, grade × 100 + 10, 20, 30…),
    //     reglages: { operation, fois: {a, b, calculs, limite}, divise: {…}, rang },
    //     seances: { "1": [jour, mode, opération, a, b, étape ou limite, calculs
    //                prévus, faits, justes, identifiant, ordre], … } — 500 au plus }
    // Ni heure, ni calculs, ni réponses. tests/anzan-fois-suivi.test.mjs compare
    // ces listes à celles du moteur.
    'anzan-fois' => [
        'nom' => 'Anzan × ÷',
        'description' => 'Multiplier et diviser de tête, grade par grade.',
        'url' => 'https://mathsgo.re/outils/calcul_mental/anzan_fois.html',
        'ancre' => null,
        'disponible' => true,
        'seance_du_jour' => true,
        'cles' => ['version', 'epoque', 'reglages', 'rang', 'operation', 'fois', 'divise', 'a', 'b', 'calculs', 'limite', 'seances'],
        'mots' => ['fois', 'divise', 'libre', 'grade', 'entrainement'],
        'motifs' => ['/^[1-9]\d{0,3}$/'],
        // 500 séances pleines pèsent jusqu'à 40 238 octets (relecture GPT du 26/12/2026) : de la marge.
        'octets_max' => 60000,
        'compteur' => 'seances',
        'version_min' => 1,
        'version_sans_declaration' => 1,
        'version_max' => 1,
    ],
    // Les entrées qui suivent, SPLAT! excepté, ne sont PAS ouvertes : l'appli
    // ne sait pas encore parler au serveur (« disponible » à false, « url » à
    // null). Depuis le lot « retours de classe » (06/10/2026), elles ne
    // s'affichent plus du tout dans l'espace élève (plus de pastille « Bientôt »).
    // L'ORDRE DE CE TABLEAU EST L'ORDRE D'AFFICHAGE (choisi par Gwenaël le
    // 07/09/2026) : tables, calcul, automatismes, Splat, Solèy.
    // Le jour où l'une d'elles s'ouvre, elle reçoit son adresse, ses clés
    // acceptées et son compteur, passe à « disponible », et c'est alors la
    // liste de la classe qui décide qui la voit.
    // Défi calcul (lot 2b, 31/10/2026) : le serveur apprend l'appli. Une ligne
    // par élève, version 2 (lot 3) :
    //   { version, epoque, prenom, modules: { A2: { vu, ok, b, e, a, f, x, t,
    //     c: { "2": 1 } } }, seance: { jour, etape, n, p }, seances, jours }
    // — des entiers (boîtes, compteurs, le plan de la séance), des dates et
    // des listes de dates, null. Les clés de « modules » sont les 74 codes de
    // la carte v2 (defi_calcul_mon_parcours.js, NIVEAUX ; un test les compare),
    // les clés de « c » les numéros de cause (1 à 12). Aucun mot : le format n'a
    // pas de texte. Le prénom part vide et le serveur le retire. Aucun calcul
    // en clair, aucune réponse : l'exemple d'une erreur se regénère depuis la
    // fiche du module. Les bornes de chaque champ (x de 0 à 3, b de 0 à 7
    // depuis le lot F1 — 5 avant…) sont celles du moteur, qui renormalise
    // tout ce qu'il relit. Le plan de la séance « p » a 7 nombres depuis le
    // lot F1 (5 avant) : rien à déclarer, c'est une liste d'entiers.
    // Pire cas (74 modules, toutes les compétences entrées, 12 causes) :
    // 1 639 clés, 21 107 octets avant le lot G1 ; 1 795 clés, 28 853 octets
    // depuis (les deux dates de chaque compétence, le journal des 60
    // séances, `j` à six nombres) — bornes du serveur : 2 000 / 40 000
    // (3 000 / 60 000 depuis le 29/11/2026, « cles_max » et « octets_max »).
    // Garde-fou : tests/parcours-reference-defi-calcul.json, généré par
    // scripts/generer-parcours-reference-defi-calcul.mjs --ecrire.
    'defi-calcul' => [
        'nom' => 'Défi calcul',
        'seance_du_jour' => true,
        'description' => 'Tout le calcul mental du collège.',
        'url' => 'https://mathsgo.re/outils/calcul_mental/defi_calcul_modules.html',
        'ancre' => null,
        'disponible' => true,
        // Lot G1 « journal + accueil » (07/11/2026) : `d` et `s` (les deux
        // dates d'une compétence, des listes de dates ou null), `j` (ce que
        // la séance ouverte a fait, une liste d'entiers) et `journal` (six
        // listes d'entiers alignées sur `seances`, -1 = pas connu).
        // Lot 4 « les ceintures » (14/11/2026) : `ceintures` (quatre dates ou
        // null, une par palier : les ceintures gagnées).
        // Lot F4 « personne ne reste bloqué » (18/11/2026) : `ar` (un
        // J'apprends arrêté, une liste d'entiers : 3 × les arrêts + la
        // reprise) et `paliers` (quatre dates ou null : les tests de palier
        // joués). L'échéance `e` d'une compétence pas entrée peut porter le
        // jour où un niveau « à voir en classe » revient (une date, ou null).
        // Lot 1 « la séance » (12/11/2026) : `l` (le « lent » d'une
        // compétence, une liste de 0 et de 1) ; le plan `p` passe à 11 nombres
        // (rien à déclarer : une liste d'entiers).
        // Lot K1 « la carte chez l'élève » (25/11/2026), version 12 : par
        // étoile, `r` (les « Je tente » ratés), `q` (le jour du dernier),
        // `pe` (combien de fois perdue), `g` (son compteur, qui départage
        // deux appareils) ; `ok`, `f`, `t` et `l` ont disparu. La séance :
        // `i` (son identité) et `g` (son compteur). Le journal : `seuls`,
        // `seulsJustes`, `tests`, `testsRates`. `quarts` (le remplissage
        // des ceintures à ne pas faire reculer).
        // Correctif K1 (26/11/2026, relecture de Codex) : `prenom` n'est plus
        // une clé — c'est le prénom d'un visiteur SANS code, qui reste sur
        // son appareil ; la page ne l'envoie pas, et une date glissée là
        // (« 2026-11-26 » passait pour une valeur permise) n'est plus gardée.
        // `parts` : ce que chaque onglet a fait dans la séance ouverte (onze
        // nombres par onglet : sa source, puis ses dix comptes).
        // Lot K1b (26/11/2026), version 13 : aucune clé de plus — les listes
        // par étoile de six modules s'allongent, `ceintures`, `paliers` et
        // `quarts` ont six places (une liste ne compte pas dans les clés : le
        // pire cas reste à 1 954 clés ; 35 972 octets, 670 de plus).
        // Lot P1 « tout ouvert, et une semaine après un « Je tente » réussi »
        // (27/11/2026), version 14 : AUCUNE CLÉ DE PLUS — la sorte du calcul
        // raté à un retour (0 à 60) est rangée dans `x`, × 4 : `x` va de 0 à
        // 243 (une liste `o` par module aurait mis le pire cas à 2 027 clés,
        // au-dessus des 2 000). Pas de classe de l'élève, pas de réglage neuf.
        // Lot « la 6e complète » (27/11/2026), version 15 : aucune clé de plus
        // — D16 (« Où va la virgule ? ») entre dans le motif des modules, F11
        // a une case de plus par liste. Le pire cas passe à 1 980 clés et
        // 36 323 octets (une ligne de module de plus : 26 clés) dans le
        // générateur de la référence ; la relecture de Codex (28/11) a
        // trouvé plus long en remplissant toutes les dates et en saturant
        // tous les compteurs : 1 979 clés et 37 285 octets, au plus 37 514
        // (chaque champ à sa plus grande largeur). Les plafonds tiennent ;
        // c'est ce majorant qu'il faut mesurer avant d'ajouter un champ.
        // Lot « le prof et le serveur » (29/11/2026, rapport C de l'audit du
        // 28/11, rouge) : la 6e complète tenait à 21 clés près sous les
        // 2 000, et le projet du collège (5e, 4e, 3e) passe au-dessus — or
        // le serveur coupait alors la progression en répondant
        // « enregistré ». Deux changements : une progression trop grosse est
        // REFUSÉE EN ENTIER (lib/progression.php, limites_depassees ;
        // api/parcours.php, 413 « trop_gros ») ; et les plafonds de Défi
        // calcul montent à 3 000 clés et 60 000 octets (les autres applis
        // gardent 2 000 et 40 000). La même mesure qu'avant, sur ce que le
        // serveur garde : une liste ne compte pas, seules les clés.
        // Lot « deux appareils » (29/11/2026, correctif du 30/11), version
        // 16 : une liste de plus par module — `w`, le dernier geste qui a
        // réglé chaque étoile (son jour et sa sorte en un nombre, 0 à
        // 39 059). (Les identifiants d'essai `es` du premier jet sont
        // retirés : lot simplifié.) Le pire cas du générateur : 2 055 clés et
        // 36 315 octets (1 980 et 34 491 avant le lot).
        // Lot V3 « les calculs ratés » (30/11/2026), version 18 : une clé de
        // plus, `rates` — les 30 derniers calculs faux de l'élève, en
        // NOMBRES (23 par calcul : l'étoile, le jour, la minute, l'activité, le calcul
        // en « morceaux » d'un alphabet fermé — des chiffres, des signes et
        // une liste de mots de l'appli —, la réponse donnée et la bonne, en
        // chiffres). Aucun texte n'entre : c'est le moteur qui récrit le
        // calcul sur la page du professeur (defi_calcul_mon_parcours.js,
        // ratesDe) et qui écarte une rangée abîmée. La liste a 690 nombres
        // au plus (« longueurs » ; 100 pour les autres listes).
        // (Correctif après Codex : la minute de la journée, G1 ; une rangée
        // dont un nombre est faux devient entière des zéros, G4.)
        // Lot « journal des étoiles » (13/12/2026, lot 1 de la vue prof),
        // version 25 : une clé de plus, `gestes` — le journal des étoiles,
        // ce qui est arrivé à chaque étoile jour par jour (un jour :
        // 900 000 + son numéro ; un geste : l'étoile × 8 + son code ; 2 000
        // nombres au plus, voir defi_calcul_mon_parcours.js, « le journal
        // des étoiles ») ; et on garde plus : 100 calculs ratés (2 300
        // nombres ; 30 avant). Les séances et les jours ne changent pas (60).
        // Le plafond d'octets monte à 100 000 : le majorant passe de 53 663
        // à ≈ 78 000 octets (+ 10 500 pour les calculs ratés, + 14 000 pour
        // le journal des étoiles). Les clés ne
        // bougent presque pas (une liste ne compte pas : une clé de plus).
        // Lot « la première », partie B (16/12/2026) : 4 000 clés (3 000
        // avant) — le pire cas, 2 813 clés, laissait 187 clés de marge pour
        // la fin du lycée (proportionnalité, première, terminale).
        // Lot « les types de J'apprends » (23/12/2026), version 34 : une liste
        // de plus par module, `m` — les types de calculs réussis ou à revoir
        // de chaque étoile, des nombres seulement.
        // Version 35 (24/12/2026), « mots et opérations », les étoiles du
        // programme, « heures et durées » : 120 000 octets (100 000 avant),
        // le majorant arrive à ≈ 99 000, puis à 102 250 en version 36.
        // Version 36, « les petits problèmes » : la liste `v`, sept modules
        // seulement — les problèmes déjà donnés, type par type.
        'cles_max' => 4000,
        'octets_max' => 120000,
        'cles' => ['version', 'epoque', 'modules', 'vu', 'b', 'e', 'a', 'x', 'r', 'q', 'pe', 'd', 's', 'ar', 'g', 'w', 'm', 'v', 'c',
            'seance', 'jour', 'etape', 'n', 'i', 'p', 'j', 'parts', 'seances', 'journal', 'calculs', 'justes', 'nouveautes', 'prouvees',
            'rouges', 'minutes', 'numero', 'seuls', 'seulsJustes', 'tests', 'testsRates', 'jours', 'ceintures', 'paliers', 'quarts', 'rates', 'gestes', 'carnet', 'points'],
        'mots' => [],
        'motifs' => ['/^(?:A1|A10|A11|A2|A3|A4|A5|A6|A7|A8|A9|M4|M1|M2|M3|M5|M6|M13|M7|M8|M9|M10|M11|M12|C1|C3|C4|D1|D2|D3|D4|D5|D6|D7|D8|D9|F2|F1|F3|F4|F5|F6|F8|F9|F11|D10|D11|D12|D13|D14|D15|F7|F10|F12|F13|P1|P2|P3|P4|R1|R2|R3|R4|R5|R6|X1|X2|X3|X4|X5|X6|X7|C2|C5|D16|E1|L1|L2|F15|M14|P5|X8|X9|R7|E2|L3|P6|L4|E3|P8|R8|N1|N2|P7|M15|G1|S1|Q1|V1|V2|T1|W1|P9|O1|O2|E4|L5|H1|O3|O4|O5|O6|O7|O8|O9)\z/', '/^\d{1,2}\z/'],
        // « Revenir à… » nomme une version par ce compte : les séances finies
        // (une liste de dates, 60 au plus).
        'compteur' => 'seances',
        // Lot 1 « la séance » (12/11/2026, décisions de « fonctionnement 3 ») :
        // ce qu'un professeur règle pour SA classe, puis, s'il veut, pour un
        // élève — « minutes », la durée d'une séance (10 ou 15), et
        // « palier », jusqu'où va l'appli (1 les bases, 2 CM1, 3 CM2, 4 vers
        // la 6e : tout). Deux CHOIX fermés (déclarés ['choix' => [...]] : le
        // premier est le défaut, qui ne s'écrit pas) : {"defi-calcul":
        // {"minutes": 15, "palier": 2}}. Voir reglages_recus() et, pour un
        // élève, reglages_eleve_recus(). « nouveautes » (lot F1) n'existe
        // plus : relu dans une vieille ligne, il est ignoré, et disparaît au
        // prochain enregistrement de la classe.
        // Lot K1b « les bases en trois classes » (26/11/2026) : l'appli a SIX
        // étages (1 le CP, 2 le CE1, 3 le CE2, 4 le CM1, 5 le CM2, 6 vers la
        // 6e : tout). Le réglage change de NOM avec la numérotation —
        // « etage » — pour qu'un numéro rangé avant le lot ne soit jamais lu
        // dans la nouvelle : {"defi-calcul": {"minutes": 15, "etage": 2}}.
        // L'ancien « palier » (1 les bases, 2 CM1, 3 CM2), resté dans une
        // ligne de classe ou d'élève, se relit encore, dans SA numérotation
        // (« reglages_anciens » : 1 → 3, 2 → 4, 3 → 5 — un 2 d'avant veut
        // dire CM1 et le dit encore) ; il disparaît au prochain
        // enregistrement de la classe ou de l'élève. Envoyé par une page du
        // professeur restée ouverte, il est refusé (« Réglage inconnu. ») :
        // elle se recharge. Voir reglages_anciens_repris().
        // Correctif K1b (relecture de Codex du 26/11) : « rendu » — ce qu'une
        // page d'AVANT le lot (version 12), encore ouverte, doit recevoir en
        // plus pour garder le plafond du professeur : l'ancien « palier »,
        // dans SA numérotation, à côté d'« etage ». Elle ne connaît pas
        // « etage » et retombait sur « tout ». Par étage : 4 (CM1) → 2, 5
        // (CM2) → 3, 6 (tout, quand il est écrit pour un élève) → 4 ; les
        // étages 1 à 3 (CP, CE1, CE2), qu'elle ne sait pas distinguer → 1
        // (les bases : son plafond le plus bas). Voir
        // reglages_pour_les_pages_d_avant().
        // Lot 5e-A (02/12/2026) : 7, « jusqu'à la 5e » — la 5e se construit
        // cachée ; le défaut reste 6 (la 6e). Une page du professeur d'avant
        // le lot, restée ouverte, lit un 7 comme « tout » (6) et ne l'envoie
        // pas tant qu'on ne touche pas à l'étage (elle n'envoie que ce qui a
        // changé, posé sur ce qui est enregistré) : rien ne s'efface. Une
        // page d'élève de version 12 ne reçoit pas de « palier » pour 7 : elle
        // n'a pas d'étage au-delà de « tout ».
        // Lot « le jour validé » (04/12/2026, choix de Gwenaël) : la 5e est
        // finie, tout le monde la voit — 7 devient le défaut (il ne s'écrit
        // plus) et 6 s'écrit. Une classe réglée sur une ceinture de l'école
        // (1 à 5) garde son réglage ; « rien d'écrit » (le défaut d'avant, la
        // 6e) vaut désormais la 5e. Pour la 4e : 8 en tête.
        // Lot 4e-A1 (04/12/2026) : 8, « jusqu'à la 4e » — la 4e se construit
        // cachée ; le défaut reste 7 (en tête, il ne s'écrit pas). Une page
        // du professeur d'avant le lot (sept ceintures), restée ouverte, ne
        // remplace pas un 8 sans le voir (etage_change_sans_le_voir).
        // Lot « ouvrir la 4e » (06/12/2026, choix de Gwenaël) : la 4e est
        // finie, tout le monde la voit — 8 devient le défaut (il ne s'écrit
        // plus) et 7 s'écrit. Une classe réglée sur une ceinture d'avant (1 à
        // 6) garde son réglage ; « rien d'écrit » (la 5e) vaut désormais la
        // 4e. Aucun élève n'avait encore la 4e.
        // Lot 3e-A (08/12/2026) : 9, « jusqu'à la 3e » — la 3e se construit
        // cachée, comme la 4e l'a été ; le défaut reste 8 (en tête). Une page
        // de version 12 reçoit « 4 » pour 9 aussi, son « tout ». Lot « ajouts
        // de la 3e » (09/12/2026, choix de Gwenaël) : la 3e s'ouvre, 9 en
        // tête — le défaut ; 8, « jusqu'à la 4e », s'écrit.
        // Lot « la seconde » (09-10/12/2026) : 10, « jusqu'à la seconde » —
        // la seconde se construit cachée ; le défaut reste 9 (en tête). Une
        // page de version 12 reçoit « 4 » pour 10 aussi, son « tout ». Lot
        // « un seul ? dans les flèches » (10/12/2026, choix de Gwenaël) : la
        // seconde s'ouvre, 10 en tête — le défaut ; 9, « jusqu'à la 3e »,
        // s'écrit. Lot « ouvrir la première » (23/12/2026, choix de Gwenaël) :
        // 11 en tête — le défaut ; 10, « jusqu'à la seconde », s'écrit.
        // Lot « Je fais le point, sur réglage » (20/12/2026, demande de
        // Gwenaël : ses élèves restent sur leur carte tant qu'il ne l'a pas
        // ouvert) : « point », 0 fermé (le défaut, rien d'écrit) ou 1 ouvert —
        // un réglage de la CLASSE seulement (reglages_de_classe).
        // Lot « ceinture de départ » (24/12/2026, demande de Gwenaël) :
        // « depart », l'étage d'où partent « Commencer » et « Continuer »,
        // de 1 (le CP, le défaut : rien d'écrit) à 11 — pour la classe, et
        // autrement pour un élève. Il ne ferme ni n'ouvre rien.
        'reglages' => ['minutes' => ['choix' => [10, 15]], 'etage' => ['choix' => [11, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]], 'depart' => ['choix' => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]], 'point' => ['choix' => [0, 1]]],
        'reglages_de_classe' => ['point'],
        // (Lot « le jour validé » : l'ancien « 4 », tout, se relit 7 — tout,
        // c'est désormais jusqu'à la 5e ; une page de version 12 reçoit « 4 »
        // pour 7 comme pour 6, son « tout » ; lot 4e-A1 : pour 8 aussi. Lot
        // « ouvrir la 4e » : tout, c'est jusqu'à la 4e — l'ancien « 4 » se
        // relit 8. Lot « ajouts de la 3e » : tout, c'est jusqu'à la 3e — il se
        // relit 9. Lot « un seul ? dans les flèches » : jusqu'à la seconde —
        // il se relit 10. Lot « ouvrir la première » : il se relit 11.)
        'reglages_anciens' => ['palier' => ['vers' => 'etage', 'valeurs' => [1 => 3, 2 => 4, 3 => 5, 4 => 11],
            'rendu' => [1 => 1, 2 => 1, 3 => 1, 4 => 2, 5 => 3, 6 => 4, 7 => 4, 8 => 4, 9 => 4, 10 => 4, 11 => 4]]],
        // Lot F1 « rythme » (07/11/2026, relecture de Codex) : la version la
        // plus basse qu'on accepte À L'ÉCRITURE (api/parcours.php). Une page
        // d'avant F1 (version 3), restée ouverte dans un onglet, lirait une
        // boîte 6 ou 7 comme « pas entrée » et tronquerait le plan de la
        // séance : son envoi est refusé (400), elle garde son travail dans
        // l'appareil, et la page rechargée le renverra, fusionné. La lecture
        // n'est pas touchée. SI UN JOUR ON REVIENT EN ARRIÈRE sur le moteur de
        // Défi calcul, il faut aussi revenir en arrière ici.
        // Lot G1 « journal + accueil » (07/11/2026) : 5. Une page de version 4
        // ne connaît ni le journal ni les dates des compétences : relue puis
        // renvoyée, sa progression les effacerait.
        // Correctif du lot S1 « les journaux » (07/11/2026, relecture de
        // Codex) : 6. Chaque séance du journal a son numéro (`numero`) ; une
        // page de version 5 ne le connaît pas et l'effacerait.
        // Lot 1 « la séance » (12/11/2026) : 7. Une page de version 6 ne
        // connaît ni `l` ni le plan à 11 nombres : elle les effacerait.
        // Lot 4 « les ceintures » (14/11/2026) : 8. Une page de version 7 ne
        // connaît pas `ceintures` (les ceintures gagnées) : elle l'effacerait.
        // Lot 6 « programmes 2 » (19/11/2026) : 9. F6 et F9 ont un niveau de
        // plus, posé à sa place : une page de version 8 lirait leurs listes
        // avec les anciens numéros (et couperait la dernière case).
        // Lot F4 « personne ne reste bloqué » (18/11/2026, recalé le 20/11) :
        // 10. Une page de version 9 ne connaît ni `ar` (où reprend un
        // J'apprends arrêté) ni `paliers` (les tests de palier joués) : elle
        // les effacerait.
        // Lot C2 « doubles et moitiés » (21/11/2026) : 11. M1 a 6 niveaux et
        // D8 5 (les moitiés à part, chacune à sa place) : une page de version
        // 10 lirait leurs listes avec les anciens numéros (et couperait les
        // dernières cases).
        // Lot K1 « la carte chez l'élève » (25/11/2026) : 12. Le format change
        // en entier (des étoiles, leur compteur, plus de `ok`, `f`, `t`, `l`,
        // un plan de séance à 5 nombres) : une page de version 11 ne saurait
        // ni le lire ni l'écrire.
        // Lot K1b « les bases en trois classes » (26/11/2026) : 13. Six
        // étages, neuf étoiles de plus (A10, A11, A2, A3, A5 et M1 ont des
        // niveaux de plus, à la fin) : une page de version 12 couperait les
        // dernières cases de leurs listes et lirait `ceintures`, `paliers` et
        // `quarts` avec les anciens numéros d'étage. (Le moteur de la version
        // 13 relit une ligne de version 12 sans rien perdre : aucune remise à
        // zéro.)
        // Lot P1 « tout ouvert » (27/11/2026) : 14. Une page de version 13
        // couperait `x` à 3 (la sorte d'un calcul raté à un retour y est
        // rangée, × 4) : relue puis renvoyée, sa progression l'effacerait. (Le moteur de la
        // version 14 relit une ligne de version 13 sans rien perdre.)
        // Lot « la 6e complète » (27/11/2026) : 15. « Entier × fraction »
        // (F11) gagne un niveau au bout et « Où va la virgule ? » (D16) est
        // un module neuf : une page de version 14 couperait la ligne de F11 à
        // deux cases et jetterait D16. (Le moteur de la version 15 relit une
        // ligne de version 14 sans rien perdre.)
        // Lot « deux appareils » (29/11/2026) : 16. Une page de version 15 ne
        // connaît pas `w` (le dernier geste réglé d'une étoile) : relue puis
        // renvoyée, sa progression l'effacerait, et deux appareils se
        // départageraient de nouveau mal. (Le moteur de la
        // version 16 relit une ligne de version 15 sans rien perdre.)
        // Lot V2 « les étoiles coupées » (30/11/2026) : 17. Dix étoiles se
        // coupent, dix-huit étoiles neuves au bout de six modules (A1, M1,
        // M4, M5, F1, P1) : une page de version 16 couperait ces six lignes
        // et jetterait les étoiles neuves. (Le moteur de la version 17 relit
        // une ligne de version 16 sans rien perdre ; seule la sorte gardée
        // dans `x` des étoiles coupées s'efface.)
        // Lot V3 « les calculs ratés » (30/11/2026) : 18. Une page de version
        // 17 ne connaît pas `rates` : relue puis renvoyée, sa progression
        // effacerait les calculs ratés. (Le moteur de la version 18 relit une
        // ligne de version 17 sans rien perdre.)
        // Lot 5e-A « l'étage de la 5e » (02/12/2026) : 19. La table des
        // modules de tout le collège (carte v3) : M4 et M11 ont une place de
        // plus au bout (M11-3, une étoile de 6e), les réservés prennent leur
        // taille définitive, cinq modules neufs (E1, L1, L2, F15, M14), et
        // `ceintures`, `paliers` et `quarts` passent à neuf places : une page
        // de version 18 couperait la ligne de M11 (l'étoile neuve partirait)
        // et les ceintures à six. (Le moteur de la version 19 relit une
        // ligne de version 18 sans rien perdre.)
        // Lot « Jusqu'à 20 » (08/12/2026) : 20. A1 a une place de plus au
        // bout (« Passer 10 avec 7 et 6 », une étoile du CP), C2, L2 et F15
        // des places réservées pour la 3e, sept modules neufs (P5, le ratio
        // de la 3e ; X8, X9, R7, E2, L3, P6, la seconde), et `ceintures`,
        // `paliers` et `quarts` passent à dix places : une page de version
        // 19 couperait la ligne d'A1 (l'étoile neuve partirait) et les
        // ceintures à neuf. (Le moteur de la version 20 relit une ligne de
        // version 19 sans rien perdre.)
        // Correctifs de la relecture 3e-B (09/12/2026, relecture Codex de la
        // PR 3e-B) : 21. Rien ne change dans les données ; une page de
        // version 20 restée ouverte jetait les calculs ratés écrits avec les
        // mots neufs du journal, puis renvoyait le parcours sans eux. Elle
        // n'est plus servie et n'écrit plus (« Page ancienne : recharge la
        // page. »). (Le moteur de la version 21 relit une ligne de version 20
        // telle quelle.)
        // Lot « ajouts de la 3e » (09/12/2026, règle 50) : 22. Rien ne change
        // dans les données ; trois mots neufs au journal des calculs ratés
        // (les ratios) qu'une page de version 21 restée ouverte jetterait.
        // (Le moteur de la version 22 relit une ligne de version 21 telle
        // quelle.)
        // Lot « la seconde » (09-10/12/2026, règle 50) : 23. Rien ne change
        // dans les données ; une deuxième table de mots au journal des
        // calculs ratés qu'une page de version 22 restée ouverte jetterait.
        // (Le moteur de la version 23 relit une ligne de version 22 telle
        // quelle.)
        // Lot « les manques du collège » (10/12/2026) : 24 (le lot
        // « retouches » ne change pas la version). Dix étoiles neuves — une
        // place au bout de F11, quatre modules neufs (N1, N2, P7, M15) — et
        // neuf mots neufs au journal des calculs ratés : une page de
        // version 23 couperait F11 à trois places et jetterait ces calculs.
        // (Le moteur de la version 24 relit une ligne de version 23 telle
        // quelle, les places neuves vides.)
        // Lot « journal des étoiles » (13/12/2026, version 25 du moteur) :
        // RESTE 24, exprès (relecture de Codex du 14/12, point 2). Ce
        // serveur est déposé AVANT que la page de version 25 ne soit servie :
        // une page de version 25 ne parle jamais à un serveur qui couperait
        // ses 100 calculs ratés ou son journal. Une page de
        // version 24 encore ouverte continue d'écrire SA ligne de version 24
        // (elle n'a ni journal ni plus de 30 calculs ratés : rien à couper) ;
        // une ligne déjà écrite en version 25, elle ne peut ni la remplacer
        // (api/parcours.php refuse un rédacteur plus ancien que la ligne) ni
        // l'interpréter (son moteur la trouve trop récente : « Page
        // ancienne »). Le moteur de la version 25 relit une ligne de version
        // 24 telle quelle, `gestes` vide.
        // Lot « la seconde complète » (15/12/2026, version 26) : reste 25,
        // comme au lot « journal des étoiles » — le serveur est déposé AVANT
        // la page (relecture de Codex du 14/12, point 2). Une page de version
        // 25 encore ouverte continue d'écrire sa ligne de version 25 ; dès
        // qu'une ligne de version 26 existe, elle ne la remplace pas et ne la
        // lit pas (contrôle de version plus bas). Le moteur de la version 26
        // relit une ligne de version 25 telle quelle, les places neuves vides.
        // Lot « la première » (16/12/2026, version 27) : 26, la même règle —
        // le serveur est déposé AVANT la page ; une page de version 26 encore
        // ouverte écrit sa ligne de version 26, le moteur de la version 27 la
        // relit telle quelle, les modules neufs vides.
        // Lot « la proportionnalité au CM1 et au CM2 » (16/12/2026, version 28) :
        // 27, la même règle (deux places neuves au bout de P7 ; une page de
        // version 27 encore ouverte écrit sa ligne de version 27, le moteur de
        // la version 28 la relit sans rien perdre).
        // Lot « les mots des programmes » (17/12/2026, version 29) : 28, la même
        // règle (sept mots neufs au journal ; une page de version 28 encore
        // ouverte écrit sa ligne de version 28, le moteur de la version 29 la
        // relit telle quelle).
        // Lot « le carnet de l'année » (17/12/2026, version 30) : 29, la même
        // règle (une liste de plus, `carnet` ; une page de version 29 encore
        // ouverte écrit sa ligne de version 29, le moteur de la version 30
        // la relit et en remplit le carnet ; dès qu'une ligne de version 30
        // existe, elle ne la remplace pas).
        // Lot « Décimaux : un peu de tout » (17/12/2026, version 31) : 29,
        // la même règle (D14-3 dans sa place réservée ; une page de version
        // 29 ou 30 encore ouverte écrit sa ligne, le moteur de la version 31
        // la relit telle quelle).
        'version_min' => 29,
        // Correctif du lot « le prof et le serveur » (29/11/2026, relecture
        // Codex, bloquant) : « Revenir à… » ne remet pas une version plus
        // ancienne que celle-ci (api/prof.php, restaurer_progression). Une
        // sauvegarde en version 11, refiltrée au format 15, repartait vide chez
        // l'élève, avec une époque plus haute qui écrasait son travail. Les
        // autres applis n'en déclarent pas : leur moteur relit leurs anciennes
        // versions.
        'version_min_restauration' => 15,
        // Lot K1 (relecture de Codex du 22/11, B1) : la LECTURE aussi est
        // protégée. Une page dit sa version en lisant (« version » dans le
        // corps) ; le serveur ne lui sert pas une progression d'une version
        // plus haute, qu'elle ne saurait pas lire — elle en fabriquait une
        // autre en la relisant, puis la renvoyait. Une page qui ne dit rien
        // (toutes celles d'avant ce lot, déjà distribuées) vaut au plus
        // cette version-ci. Voir api/parcours.php.
        'version_sans_declaration' => 11,
        // Correctif F4 (21/11/2026, relecture de Codex, point 7) : la version
        // la plus haute acceptée (le moteur relit la même borne) — au-delà,
        // l'écriture est refusée (400). Avant, 1500 entrait, et le moteur la
        // relisait comme une version ANCIENNE (F6 et F9 décalés, le plan de
        // la séance refermé).
        // Depuis le 23/12/2026 : EXACTEMENT la version du moteur (VERSION de
        // defi_calcul_mon_parcours.js), comme Flash Anzan et Défi conversions.
        // Avec 999, un envoi trafiqué en version 500 bloquait l'élève : plus
        // aucune page ne savait relire son travail. Un lot qui monte la version
        // du moteur monte ce nombre AUSSI (un test compare les deux), et ce
        // fichier se dépose AVANT la fusion : sinon les élèves de la page
        // neuve ne peuvent plus enregistrer.
        // (Lot « les mots et le choix de l'opération », 23/12/2026 : 35 ; lot
        // « les petits problèmes » : 36.)
        'version_max' => 36,
        // Et la forme des listes, valeur par valeur. Une valeur hors format est
        // REMPLACÉE à sa place (null pour une date, le minimum pour un
        // entier), jamais retirée : retirée, les suivantes glissaient d'une
        // case (une boîte au mauvais niveau, une date au mauvais palier).
        // Voir lib/progression.php, valeur_de_liste().
        // Lot K1 (relecture de Codex du 22/11, G5) : TOUTES les listes où la
        // place compte sont déclarées — par étoile (une case par niveau), le
        // plan de la séance et ce qu'elle a fait, les dates par étage, les
        // séances et leur journal (alignés : une date refusée devient null,
        // et le moteur écarte la séance AVEC sa ligne de journal). Les
        // bornes sont celles du moteur, qui renormalise tout ce qu'il relit.
        'listes' => [
            'b' => ['entier', 0, 7], 'a' => ['entier', 0, 1], 'x' => ['entier', 0, 243], 'r' => ['entier', 0, 2],
            'pe' => ['entier', 0, 3], 'ar' => ['entier', 0, 29], 'g' => ['entier', 0, 9999],
            'w' => ['entier', 0, 39059],
            // Lot « les types de J'apprends » (version 34) : quatre compteurs
            // de 0 à 999 dans un nombre, et au-dessus les pertes de l'étoile
            // (999 au plus).
            'm' => ['entier', 0, 999999999999999],
            // Lot « les petits problèmes » (version 36) : quatre compteurs de
            // 0 à 1 023 dans un nombre, en base 1 024.
            'v' => ['entier', 0, 1099511627775],
            'e' => ['date'], 'q' => ['date'], 'd' => ['date'], 's' => ['date'],
            'p' => ['entier', 0, 99], 'j' => ['entier', 0, 5400], 'parts' => ['entier', 0, 9999],
            'ceintures' => ['date'], 'paliers' => ['date'], 'quarts' => ['entier', 0, 3],
            'seances' => ['date'], 'jours' => ['date'],
            'calculs' => ['entier', -1, 999], 'justes' => ['entier', -1, 999], 'nouveautes' => ['entier', -1, 99],
            'prouvees' => ['entier', -1, 999], 'rouges' => ['entier', -1, 999], 'minutes' => ['entier', -1, 90],
            'numero' => ['entier', -1, 999999], 'seuls' => ['entier', -1, 999], 'seulsJustes' => ['entier', -1, 999],
            'tests' => ['entier', -1, 999], 'testsRates' => ['entier', -1, 999],
            // Lot V3 : les calculs ratés (leurs bornes, place par place, sont
            // dans « emplacements »). (Correctif après Codex, G4 : une valeur
            // fausse devient −1 ici — hors des bornes de toutes ses places —,
            // et sa rangée entière devient des zéros, plus bas.)
            'rates' => ['entier', -1, 999999],
            // Lot « journal des étoiles » : un jour (900 000 à 907 810) ou un
            // geste (8 à 799 999) ; une valeur fausse devient −1, que le
            // moteur écarte seule.
            // (Relecture de Codex, point 7 : un jour illisible passe tel quel,
            // le moteur l’écarte avec ses gestes ; 2e relecture, point 6 : un
            // entier au-dessus de 999 999 devient un jour illisible, 907 811.)
            'gestes' => ['entier', -1, 999999, 907811],
            // Lot « le carnet de l'année » : quatre nombres par jour (leurs
            // bornes, place par place, sont dans « emplacements » ; une valeur
            // fausse devient −2 ici, et sa rangée entière des zéros, plus bas).
            'carnet' => ['entier', -2, 9999],
            // Lot « Je fais le point » (19/12/2026, version 32) : six nombres
            // par point (leurs bornes, place par place, sont dans
            // « emplacements »). Une valeur fausse devient −1 ici (au-dessus
            // de 999 999 aussi), et sa rangée entière des zéros, plus bas —
            // pas 0, qui voudrait dire « toutes ses étoiles » (relecture
            // Codex du 19/12).
            'points' => ['entier', -1, 999999, -1],
        ],
        // Lot V3 : la longueur d'une liste, quand elle dépasse les 100 de
        // toutes les autres (lib/progression.php) — 30 calculs ratés de 23
        // nombres.
        // Lot « journal des étoiles » : 100 calculs ratés (2 300 nombres) et
        // le journal des étoiles (2 000).
        'longueurs' => ['rates' => 2300, 'gestes' => 2000, 'carnet' => 1200, 'points' => 120],
        // Correctif K1 (26/11/2026, relecture de Codex) : la forme PAR
        // EMPLACEMENT. Les règles ci-dessus vont par NOM de clé, à toute
        // profondeur : `i` valait 10 000, un plan commençait par 5, un
        // booléen entrait dans `jours`, une cause comptait −3, et une liste
        // `b` posée sous `seance` passait. Ici, chaque champ est déclaré là
        // où le moteur l'écrit, avec SES bornes ; tout ce qui n'est pas à sa
        // place est retiré (voir lib/progression.php, valeur_a_sa_place) :
        //   ['objet']            ses clés sont celles déclarées dessous ;
        //   ['motif', n]         ses clés suivent le motif n° n de « motifs »
        //                        (0 : un code de module, 1 : un numéro de
        //                        cause), et se déclarent « .* » ;
        //   ['liste', forme]     chaque valeur, à sa place (remplacée, jamais
        //                        retirée) ;
        //   ['places', bornes]   une liste où chaque place a ses bornes,
        //                        coupée à leur nombre ; avec 'cycle', elles
        //                        se répètent (`parts` : onze nombres par onglet) ;
        //                        avec 'entiere' en plus (`rates`), une valeur
        //                        hors de ses bornes fait de TOUTE sa rangée
        //                        des zéros, au lieu d'être remplacée seule ;
        //   ['entier', min, max], ['date']   une valeur seule (hors bornes :
        //                        retirée, le moteur reprend son défaut).
        // Les bornes sont celles du moteur (defi_calcul_mon_parcours.js) ; le
        // garde-fou est le même : la référence doit ressortir identique.
        'emplacements' => [
            '' => ['objet'],
            'version' => ['entier', 1, 999],
            'epoque' => ['entier', 0, 1000000],
            'modules' => ['motif', 0],
            'modules.*' => ['objet'],
            'modules.*.vu' => ['date'],
            'modules.*.b' => ['liste', ['entier', 0, 7]], 'modules.*.a' => ['liste', ['entier', 0, 1]],
            'modules.*.x' => ['liste', ['entier', 0, 243]], 'modules.*.r' => ['liste', ['entier', 0, 2]],
            'modules.*.pe' => ['liste', ['entier', 0, 3]], 'modules.*.ar' => ['liste', ['entier', 0, 29]],
            'modules.*.g' => ['liste', ['entier', 0, 9999]],
            'modules.*.w' => ['liste', ['entier', 0, 39059]],
            'modules.*.m' => ['liste', ['entier', 0, 999999999999999]],
            'modules.*.v' => ['liste', ['entier', 0, 1099511627775]],
            'modules.*.e' => ['liste', ['date']], 'modules.*.q' => ['liste', ['date']],
            'modules.*.d' => ['liste', ['date']], 'modules.*.s' => ['liste', ['date']],
            'modules.*.c' => ['motif', 1],
            'modules.*.c.*' => ['entier', 1, 9999],
            'seance' => ['objet'],
            'seance.jour' => ['date'],
            'seance.etape' => ['entier', 0, 99],
            'seance.n' => ['entier', 0, 9999],
            'seance.i' => ['entier', 0, 9999],
            'seance.g' => ['entier', 0, 9999],
            // Le plan : ouverte (0 ou 1), les minutes (15 au plus), le paquet
            // obligé (0 ou 1), ce qu'il en reste (30 points au plus : le
            // paquet du lot « les retours » — 10 avant ; 2e relecture de
            // Codex du 14/12, point 7 : une reprise depuis le serveur
            // perdait le budget du paquet), les étapes commencées (99 au
            // plus).
            'seance.p' => ['places', [[0, 1], [0, 15], [0, 1], [0, 30], [0, 99]]],
            // Ce que la séance a fait : dix comptes, 999 au plus — sauf les
            // secondes (5 400) et les étoiles gagnées par J'apprends (99).
            'seance.j' => ['places', [[0, 999], [0, 999], [0, 999], [0, 999], [0, 5400], [0, 99], [0, 999], [0, 999], [0, 999], [0, 999]]],
            // La même chose par onglet : sa source (9 999 au plus), puis ses
            // dix comptes ; un groupe incomplet en bout de liste est coupé.
            'seance.parts' => ['places', [[0, 9999], [0, 999], [0, 999], [0, 999], [0, 999], [0, 5400], [0, 99], [0, 999], [0, 999], [0, 999], [0, 999]], 'cycle'],
            'seances' => ['liste', ['date']],
            'journal' => ['objet'],
            'journal.calculs' => ['liste', ['entier', -1, 999]], 'journal.justes' => ['liste', ['entier', -1, 999]],
            'journal.nouveautes' => ['liste', ['entier', -1, 99]], 'journal.prouvees' => ['liste', ['entier', -1, 999]],
            'journal.rouges' => ['liste', ['entier', -1, 999]], 'journal.minutes' => ['liste', ['entier', -1, 90]],
            'journal.numero' => ['liste', ['entier', -1, 999999]], 'journal.seuls' => ['liste', ['entier', -1, 999]],
            'journal.seulsJustes' => ['liste', ['entier', -1, 999]], 'journal.tests' => ['liste', ['entier', -1, 999]],
            'journal.testsRates' => ['liste', ['entier', -1, 999]],
            'jours' => ['liste', ['date']],
            'ceintures' => ['liste', ['date']], 'paliers' => ['liste', ['date']],
            'quarts' => ['liste', ['entier', 0, 3]],
            // Lot V3 : les calculs ratés, 23 nombres par calcul (l'étoile :
            // 100 × le rang du module + le niveau ; le jour, 0 à 7 810 ; la
            // minute de la journée, 0 à 1 439 ; l'activité, 1 à 5 ; treize
            // nombres pour le calcul, trois pour la réponse donnée, trois pour
            // la bonne), 30 calculs au plus ; une rangée coupée en bout de
            // liste est retirée. Correctif après Codex (G4) : une valeur hors
            // forme ou hors bornes fait de TOUTE sa rangée des zéros (le
            // moteur l'écarte : l'étoile 0 n'existe pas) — remplacée seule,
            // elle changeait le sens de la rangée (un jour faux devenait le
            // 1er janvier 2026, une activité fausse « Je tente », une réponse
            // abîmée « Je ne sais pas ») ; les rangées voisines restent.
            'rates' => ['places', [[0, 99999], [0, 7810], [0, 1439], [1, 5],
                [0, 999999], [0, 999999], [0, 999999], [0, 999999], [0, 999999], [0, 999999], [0, 999999], [0, 999999], [0, 999999], [0, 999999],
                [0, 999999], [0, 999999], [0, 999999], [0, 999999], [0, 999999], [0, 999999], [0, 999999], [0, 999999], [0, 999999]], 'cycle', 2300, 'entiere'],
            // Lot « journal des étoiles » : 100 calculs ratés (2 300 nombres ;
            // 30 et 690 avant). Le journal des étoiles : un jour (900 000 +
            // son numéro) ou un geste (l'étoile × 8 + son code), 2 000
            // nombres au plus ; une valeur hors bornes devient 0, que le
            // moteur écarte seule (un 0 n'est ni un jour ni un geste).
            'gestes' => ['liste', ['entier', 0, 999999, 907811], 2000],
            // Lot « le carnet de l'année » (17/12/2026, version 30) : un jour
            // de travail par rangée de quatre nombres — son numéro + 1 (1 le
            // 01/01/2026, 7 811 au plus), ses minutes (-1 : pas connues ; 999
            // au plus), ses calculs du jour faits et justes (9 999 au plus) ;
            // 300 jours, 1 200 nombres. Une rangée abîmée devient des zéros
            // (un jour 0 n'existe pas : le moteur l'écarte seule).
            'carnet' => ['places', [[1, 7811], [-1, 999], [0, 9999], [0, 9999]], 'cycle', 1200, 'entiere'],
            // Lot « Je fais le point » (19/12/2026, version 32) : un point par
            // rangée de six nombres — son identifiant et son ordre (1 à
            // 999 999), le numéro de son jour + 1 (1 à 7 811), sur quoi (0 :
            // toutes ses étoiles ; 1 à 11 : un étage), ses justes et ses
            // calculs (30 au plus) ; 20 points, 120 nombres. Une rangée abîmée
            // devient des zéros (un identifiant 0 n'existe pas : le moteur
            // l'écarte seule).
            'points' => ['places', [[1, 999999], [1, 999999], [1, 7811], [0, 11], [0, 30], [1, 30]], 'cycle', 120, 'entiere'],
        ],
    ],
    'automatismes' => [
        'nom' => 'Automatismes',
        'description' => "S'entraîner aux automatismes, sans calculatrice.",
        'url' => null,
        'ancre' => null,
        'disponible' => false,
        // Pas encore d'appli : rien n'est accepté. À déclarer avec l'appli.
        'cles' => [],
        'mots' => [],
        'motifs' => [],
        'compteur' => null,
    ],
    // Défi conversions (lot 5 de la reprise, 06/12/2026) : le serveur apprend
    // l'appli. Après Automatismes (sans appli, jamais vue), donc juste après
    // Défi calcul chez l'élève : l'ordre des tuiles (le calcul, puis
    // les mesures). Comme toute appli neuve, elle n'est vue d'un élève que si
    // le professeur l'a mise dans la liste de sa classe (ou ajoutée à
    // l'élève) : FERMÉE À TOUS tant que personne ne l'ouvre (l'ouverture est
    // le lot 6). Une ligne par élève, écrite par le moteur
    // outils/conversions/defi_conversions_parcours.js (copie dans prof/,
    // version 4) — des codes d'étoiles, des noms de faits, des entiers, des
    // dates, null :
    //   { version, epoque,
    //     etoiles:   { "R1": [boîte, échéance, gagnée, ratés, perdue, leçon,
    //                arrêts, retours, sorte, attente, dernier geste], … } — les
    //                64 codes de la carte (le motif ci-dessous, gardé d'accord
    //                avec CODES du moteur par un test) ;
    //     faits:     { "R1": { "r:l13": [boîte, échéance, dernier geste], … } }
    //                — une boîte par fait pour les 10 étoiles par cœur (139
    //                faits, 40 au plus par étoile) ; un nom de fait n'est
    //                jamais un texte libre : un repère (« r:l13 », « r:l13:nom »),
    //                une relation entre deux unités (« u:cm-m »), un préfixe
    //                (« p:déci »), une sorte de question (« s:regle ») ;
    //     ceintures: [six dates ou null] — les ceintures gagnées ;
    //     seances:   { "1": [jour, retours posés, justes, « Je tente » joués,
    //                réussis, leçons finies, étoiles gagnées, perdues, secondes,
    //                identifiant, ordre], … } — les 150 dernières ;
    //     rates:     { "1": [identifiant, ordre, étoile, jour, activité,
    //                huit nombres pour la question, quatre pour la réponse
    //                donnée, quatre pour la bonne], … } — lot F de l'audit du
    //                12/12/2026, version 4 : les 100 dernières réponses
    //                fausses, aux places 1 à 100 (le motif des séances). }
    // Aucun prénom, aucun texte : une question et une réponse sont gardées en
    // NOMBRES, des « morceaux » d'un alphabet fermé (des chiffres, des signes,
    // des unités, une liste de mots courts de l'appli) ; c'est le moteur qui
    // les récrit sur la page du professeur (ratesDe) et qui écarte une rangée
    // abîmée. Le pire cas (64 étoiles, 139 faits, 150 séances, 100 réponses
    // fausses, chaque champ à sa plus grande largeur) : 33 590 octets (19 074
    // avant le lot F), sous les plafonds par défaut (2 000 / 40 000 ;
    // _serveur/tests/parcours-pire-defi-conversions.json, mesuré par
    // tests/defi-conversions-lot-5-serveur.test.mjs et relu par
    // _serveur/tests/lancer.php). Version 3 : la plus
    // basse acceptée à l'écriture et à la lecture (« version_min »), la seule
    // (« version_max ») ; une page qui ne dit pas sa version en lisant vaut
    // la version 2, refusée (« version_sans_declaration », comme Anzan) — la
    // page attend de lire « version_min » avant d'envoyer quoi que ce soit :
    // le site publié AVANT le FTP garde le travail sur l'appareil. SI UN JOUR
    // LA VERSION MONTE, les trois bornes montent ensemble.
    // Lot F (12/12/2026) : la version 4 (les réponses fausses). Une page de
    // version 3 ne connaît pas `rates` : relue puis renvoyée, sa progression
    // les effacerait — elle ne lit plus ni n'écrit (« version_min » 4) et
    // garde son travail dans l'appareil ; rechargée, elle le renverra. Une
    // ligne de version 3 déjà en base se lit par une page de version 4 sans
    // rien perdre (le moteur la relit, `rates` vide). ORDRE DE MISE EN LIGNE
    // (correctif après Codex, 13/12/2026) : le site d'abord (la fusion), le
    // FTP tout de suite après. Entre les deux, une page de version 4 devant
    // ce serveur de version 3 garde son travail dans l'appareil et le
    // renvoie au rechargement (vérifié par Codex).
    // 24/12/2026 : la version 5 (le journal des étoiles, `gestes`, le
    // carnet de l'année, `carnet`, et les types de « J'apprends », `types`).
    // La même règle : une page de version 4 les
    // effacerait, elle ne lit plus ni n'écrit ; le même ordre de mise en
    // ligne ; une ligne de version 3 ou 4 en base se relit sans rien perdre.
    'defi-conversions' => [
        'nom' => 'Défi conversions',
        'seance_du_jour' => true,
        'description' => 'Convertir des mesures, ceinture après ceinture.',
        'url' => 'https://mathsgo.re/outils/conversions/defi_conversions.html',
        'ancre' => null,
        'disponible' => true,
        'cles' => ['version', 'epoque', 'etoiles', 'faits', 'ceintures', 'seances', 'rates', 'gestes', 'carnet', 'types'],
        // Version 5 : le pire cas passe 40 000 octets (51 270, mesuré par
        // tests/defi-conversions-journal-des-etoiles.test.mjs).
        'octets_max' => 60000,
        // Version 5, le format de Défi calcul : `gestes`, un jour (900 000 +
        // son numéro) devant ses gestes (étoile × 8 + code) — une valeur
        // trop grande devient un jour illisible (907 811), une valeur abîmée
        // 0 ; `carnet`, quatre nombres par jour — une valeur abîmée devient
        // -2, hors des bornes du moteur, qui écarte la rangée. Chaque valeur
        // garde sa place : rien ne glisse sur le jour voisin. `types`, les
        // types de questions réussis ou à revoir dans « J'apprends » : un
        // nombre par étoile, à la place de son rang (1 à 64) ; quatre
        // compteurs de 0 à 999 et, au-dessus, les pertes de l'étoile (999 au
        // plus) — le `m` de Défi calcul ; une valeur abîmée devient 0.
        'listes' => ['gestes' => ['entier', 0, 999999, 907811], 'carnet' => ['entier', -2, 9999],
            'types' => ['entier', 0, 999999999999999]],
        'longueurs' => ['gestes' => 2000, 'carnet' => 1200, 'types' => 64],
        'mots' => [],
        'motifs' => [
            // Les 64 étoiles (CODES_GARDES du moteur ; Q9f, la 64e, le 24/12/2026).
            '/^(?:R(?:[1-9]|10)|P[1-6]|C[1-9]|A[1-5]|V[1-4]|D[1-7]|G1|Q(?:[1-9]|1[01])|E1|Q2b|C9b|D3b|P6b|Q9[b-f]|Q11b)\z/',
            // Les faits des étoiles par cœur.
            '/^(?:r:[a-z][0-9]{1,2}(?::nom)?|u:[mgLkcdaht]{1,3}-[mgLkcdaht]{1,3}|p:(?:milli|centi|déci|déca|hecto|kilo)|s:(?:regle|ranger|objet))\z/u',
            // Les places des séances (1 à 150) et des réponses fausses (1 à
            // 100, lot F).
            '/^[1-9]\d{0,2}\z/',
        ],
        // « Revenir à… » nomme une version par ce compte : les séances.
        'compteur' => 'seances',
        // Les réglages (25/12/2026, demande de Gwenaël : comme Défi calcul) : la
        // durée d'une séance, jusqu'à quelle ceinture (« etage » : 1 la jaune,
        // CE1-CE2, à 6 la noire, 4e et 3e ; 6, tout, le défaut) et la ceinture
        // de départ (1, le défaut) — pour la classe, et autrement pour un élève.
        'reglages' => ['minutes' => ['choix' => [10, 15]], 'etage' => ['choix' => [6, 1, 2, 3, 4, 5]], 'depart' => ['choix' => [1, 2, 3, 4, 5, 6]]],
        'version_min' => 5,
        'version_sans_declaration' => 2,
        'version_max' => 5,
        // Correctif après Codex du lot F (13/12/2026, bloquant 3) : la forme
        // des réponses fausses (lib/progression.php, rangees_conformes) —
        // places 1 à 100, 21 entiers : identifiant (1 à 999 999), ordre (1 à
        // 1 000 000), étoile (1 à 64), jour (0 à 99 999), activité + 10 ×
        // sorte (1 à 4, puis 0 à 2), seize nombres de morceaux (0 à 999 999).
        // Les bornes sont celles du moteur (RATES, rangeeValide).
        'rangees' => [
            'rates' => [
                'places' => 100,
                'bornes' => [[1, 999999], [1, 1000000], [1, 64], [0, 99999], [1, 24],
                    [0, 999999], [0, 999999], [0, 999999], [0, 999999],
                    [0, 999999], [0, 999999], [0, 999999], [0, 999999],
                    [0, 999999], [0, 999999], [0, 999999], [0, 999999],
                    [0, 999999], [0, 999999], [0, 999999], [0, 999999]],
                'valeurs' => [4 => [1, 2, 3, 4, 11, 12, 13, 14, 21, 22, 23, 24]],
            ],
        ],
    ],
    // L'univers SPLAT! (lot « splat-suivi-3 », 07/10/2026), à la place de
    // « splat-equations », qui n'avait jamais servi : l'élève arrive sur la
    // carte des mondes, qui ouvre les trois outils. Une ligne par élève :
    // { version, epoque, etapes: { <parcours>: { fait, etoiles, cartes, vues,
    // essais, date, idx } } } — rien que des nombres, des booléens et des
    // dates. Les parcours acceptés sont la liste fermée de la carte
    // (assets/js/splat-etapes.js, recopiée dans assets/js/splat-parcours.js) :
    // le motif est celui que rend motifPhp() du moteur, un test le compare.
    // Tant qu'aucune classe n'a « splat » dans sa liste, personne ne le voit.
    // Échauffement du monde 6 (14/10/2026) : ech1, ech2, ech3, avant m4e1.
    'splat' => [
        'nom' => 'SPLAT!',
        'seance_du_jour' => true,
        'description' => 'Six mondes de taches et de jetons, étape par étape.',
        'url' => 'https://mathsgo.re/outils/splat_univers.html',
        'ancre' => null,
        'disponible' => true,
        'cles' => ['version', 'epoque', 'etapes', 'fait', 'etoiles', 'cartes', 'vues', 'essais', 'date', 'idx',
            'jours', 'journal', 'series', 'reussies', 'depuis'],
        'mots' => [],
        'motifs' => ['/^(?:m1e1|m1e2|m1e3|m1e4|m1e5|m1e6|m2e1|m2e4|m2e5|enq10|enq11|enq12|enq13|enq14|enq15|enq16|enq17|enq18|enq19|enq20|enq21|enq22|enq23|enq24|sys25|sys26|sys27|sys28|m3e1|m3e2|m3e4|ech1|ech2|ech3|m4e1|m4e2|m4e3|m4e4|m4e5|m4e6|enq11d|enq12d|enq13d|enq16d|enq17d|enq18d|enq20d|enq22d|enq19d|enq24d|sys25d|sys26d|sys27d|sys28d)$/'],
        // « Revenir à… » nomme une version par ce compte : les étapes
        // commencées, Bonus compris (lib/versions.php).
        'compteur' => 'etapes',
        // Lot « splat-suivi-5 » (08/10/2026) : ce qu'un professeur peut régler
        // pour SA classe — les mondes ouverts (1 à 6, ceux de la carte des
        // mondes ; un test compare ce nombre à la carte du moteur). Par défaut,
        // tous : rien n'est écrit. Voir reglages_recus() plus bas.
        'reglages' => ['mondes' => 6],
        // Lot S1 « les journaux » (07/11/2026) : le journal des jours joués —
        // `jours` (les 60 derniers, des dates), `journal` (trois listes
        // d'entiers alignées : `series`, `reussies`, `vues` ; -1 = pas connu)
        // et `depuis` (le premier jour du journal). Version 2 du moteur, et la
        // même garde que Défi calcul et Défi tables : une page de version 1
        // effacerait le journal en renvoyant la progression, son envoi est
        // refusé (400). SI UN JOUR ON REVIENT EN ARRIÈRE sur le moteur, il
        // faut aussi revenir en arrière ici.
        'version_min' => 2,
    ],
    // L'appli « Cours » (lot « cours-appli », 08/11/2026, lib/cours.php) :
    // le livret de cours de Gwenaël, une fiche par savoir-faire. Pas de
    // progression (api/parcours.php ne la connaît pas), pas de jauge ; depuis
    // le lot « cours-appli-3 » (14/11/2026), des CHAPITRES en plus pour
    // quelques élèves (eleves.ajouts : {"cours": {"chapitres": [...]}}, voir
    // ajouts_lus et acces_de_l_eleve) ; depuis le lot « cours-ouvertures »
    // (10/11/2026), seulement le jour de la dernière ouverture de chaque
    // fiche, dans sa propre table (lib/cours.php, api/cours.php). Ce
    // qui se règle pour la classe : les chapitres ouverts, les fiches
    // fermées, les fiches du nouveau programme ouvertes — des identifiants
    // du catalogue (« cours »). Au départ, RIEN n'est ouvert (choix de
    // Gwenaël du 08/11/2026) : la tuile dit « 0 chapitre » tant qu'il n'a rien
    // coché. L'espace élève la montre à part, en haut (pas une activité).
    'cours' => [
        'nom' => 'Mes cours',
        'description' => '',
        'url' => 'https://mathsgo.re/cours/',
        'ancre' => null,
        'disponible' => true,
        'cles' => [],
        'mots' => [],
        'motifs' => [],
        'compteur' => null,
        'reglages' => ['chapitres' => 'cours', 'sans' => 'cours', 'avec' => 'cours'],
    ],
    // Solèy (étape 3 du branchement au serveur de suivi, 18/12/2026 ; plan :
    // SOLEY.md §7). Le jeu de fractions s'ouvre aux classes, comme Coffres :
    // une ligne par élève, écrite par le moteur
    // outils/club_maths/soley/js/parcours.js (copie octet pour octet dans
    // prof/soley-parcours.js) — rien que des nombres, des booléens et des
    // dates :
    //   { version: 1, epoque,
    //     n: { "lg01": {r, f, p, o, d, j, i}, … } — par niveau (identifiant
    //          figé : deux lettres de monde et un numéro d'arrivée, le
    //          premier motif) : le jour de la première réussite, le meilleur
    //          nombre de fruits (0 à 20), le plus petit nombre de pièces (1 à
    //          99), le jour de la première ouverture, celui du dernier
    //          passage, les jours joués avant la réussite (les 10 premiers),
    //          le Coup de pouce ouvert ;
    //     c: { "c01": jour, … } — les points de cours vus (le second motif),
    //          le jour de la première fois ;
    //     jours: [60 dates], journal: {victoires: [...], nouveaux: [...]} —
    //          les jours joués, et pour chacun les victoires et les niveaux
    //          réussis pour la première fois ;
    //     dernier: 403, ordre: 57, — le dernier niveau ouvert, en nombre ;
    //     v: jour } — le jour de la DERNIÈRE victoire, tous niveaux
    //          (relecture Codex n°4, R3, 19/12/2026 : `r` est la première
    //          réussite d'un niveau et le journal ne garde que 60 jours).
    // Ni la position des pièces, ni les essais un par un, ni l'heure, ni le
    // temps passé, aucun texte. Un niveau ajouté au jeu n'exige aucun dépôt :
    // les motifs sont génériques. Un test compare « cles » et « motifs » à
    // CLES_SERVEUR et motifsPhp() du moteur ; tests/parcours-reference-soley.json
    // ressort identique du filtre, et le pire parcours que le moteur accepte
    // d'envoyer (depasse() nul, _serveur/tests/parcours-pire-soley.json) tient
    // sous les plafonds par défaut (2 000 clés, 40 000 octets) : les mêmes
    // que PLAFONDS du moteur. Le premier parcours refusé par le moteur l'est
    // aussi ici (413).
    // Les listes sont typées (« listes ») : une date abîmée dans `jours` ou
    // `j` devient null à sa place, un compte abîmé du journal 0 — rien ne
    // glisse d'une case (le moteur relit et écarte).
    // L'OUVERTURE (« ouverture », idée de Gwenaël, 18/12/2026) : un choix du
    // professeur pour sa classe, rangé dans classes.reglages comme la durée
    // d'une séance de Défi calcul (aucune migration) — 0 « toujours ouvert »
    // (le défaut, rien d'écrit : comme toute appli ajoutée à une classe), 1
    // « après une séance de Défi calcul » (ce jour-là, seulement quand
    // l'élève a fini au moins une séance de Défi calcul AUJOURD'HUI, jour de
    // La Réunion), 2 « ouverture manuelle, fermé », 3 « ouverture manuelle,
    // ouvert ». Depuis le 23/12/2026 (demande de Gwenaël), le travail peut
    // aussi être Défi tables : 4 « après une séance de Défi tables », 5
    // « après l'une ou l'autre », 6 « après les deux ». Le 24/12/2026, le
    // réglage devient « Le travail du jour » : 7 « quand les séances cochées
    // sont finies » (la liste « jour » de la classe) ; la page n'écrit plus
    // que 0, 2 et 7, mais 1, 3, 4, 5 et 6 déjà rangés gardent leur règle
    // jusqu'au prochain enregistrement. La règle est appliquée par le SERVEUR (soley_fermeture) :
    // tuile fermée dans Mon espace avec une phrase, pas de billet, pas
    // d'écriture tant que c'est fermé.
    'soley' => [
        'nom' => 'Solèy',
        'seance_du_jour' => true,
        'description' => 'Les fractions avec des rayons de soleil.',
        'url' => 'https://mathsgo.re/outils/club_maths/soley.html',
        'ancre' => null,
        'disponible' => true,
        'cles' => ['version', 'epoque', 'n', 'r', 'f', 'p', 'o', 'd', 'j', 'i', 'c',
            'jours', 'journal', 'victoires', 'nouveaux', 'dernier', 'ordre', 'v', 'e', 't', 'g', 's'],
        'mots' => [],
        'motifs' => ['/^(?:lg|cn|pi|fo|vo|so|ma|tu|mf|us)(?:0[1-9]|[1-9][0-9])\z/', '/^c(?:0[1-9]|[1-9][0-9])\z/'],
        // « Revenir à… » nomme une version par ce compte : les niveaux joués
        // (ouverts au moins une fois).
        'compteur' => 'n',
        'reglages' => ['ouverture' => ['choix' => [0, 1, 2, 3, 4, 5, 6, 7]]],
        // Relecture Codex n°2 (B4, 18/12/2026) : « ouverture » est un réglage
        // de la CLASSE seulement — jamais donné à un élève (reglages_eleve_recus
        // le refuse) ; s'il en traîne un en base, il est ignoré
        // (reglages_eleve_lus). La fenêtre « Régler Solèy » ne montre que
        // celui de la classe.
        'reglages_de_classe' => ['ouverture'],
        'version_min' => 1,
        'listes' => [
            'jours' => ['date'], 'j' => ['date'],
            'victoires' => ['entier', 0, 9999], 'nouveaux' => ['entier', 0, 9999],
        ],
        // Relecture Codex n°2 (B5) : les longueurs que le moteur ne dépasse
        // jamais (JOURNAL_JOURS, ESSAIS_JOURS de parcours.js) — au-delà, la
        // liste est coupée. Les bornes des nombres (fruits 0 à 20, pièces 1 à
        // 99) ne se déclarent pas ici : le filtre générique ne borne un
        // nombre seul que par « emplacements », qui ne sait pas dire le
        // booléen `i` (Coup de pouce) ; le moteur relit et écarte (normaliser).
        'longueurs' => ['jours' => 60, 'victoires' => 60, 'nouveaux' => 60, 'j' => 10],
        // Relecture Codex n°3 (A12) : le journal garde ses 60 jours les plus
        // RÉCENTS, comme le moteur (JOURNAL_JOURS : les derniers d'une liste
        // triée), et ses deux colonnes coupées au même rang que les jours ;
        // `j` garde ses 10 PREMIERS jours d'essai, comme le moteur
        // (ESSAIS_JOURS) — la règle générique (listes_par_la_fin).
        // Relecture Codex n°4 (R4, 19/12/2026), CONDITION écrite : le filtre
        // garde les 60 dernières POSITIONS reçues ; le moteur, lui, trie et
        // dédoublonne les jours avant de garder les 60 plus récents. Les deux
        // coïncident pour tout parcours écrit par le moteur (pourServeur :
        // jours triés, distincts) ; ils ne divergent que sur des données
        // désordonnées ou en double, qu'aucun client du jeu n'envoie — et le
        // moteur relit et écarte (normaliser) partout où il lit le parcours.
        'par_la_fin' => ['jours' => ['journal.victoires', 'journal.nouveaux']],
    ],
    // Mon boulier (25/12/2026) : le rekenrek de la grande section au CE1. Une
    // ligne par élève, version 1 (outils/bouliers/rekenrek/mon_boulier/parcours.js) :
    //   { version, epoque, reponses: { "1": [entiers] … "5" }, evaluations: { "1" … "5" }, carnet: { "20813": [questions, justes] },
    //     cartes, boites, vus: { "1": [entiers] … "3" } }
    // `reponses` : les 2 000 dernières questions, six entiers chacune (le jour,
    // la seconde du jour, l'activité et sa classe, le nombre attendu, deux
    // réponses fausses au plus) ; `evaluations` : 230 au plus, 54 entiers chacune
    // (le jour, la seconde, laquelle, le seuil, puis cinq entiers par question) ;
    // `carnet` : le compte de chaque jour, 300 jours.
    // `cartes`, `boites`, `vus` : « Le nombre du jour », une liste par classe : la
    // carte (douze entiers), chaque compétence revue (six), les nombres déjà donnés.
    // Que des entiers : ni texte, ni voix, ni tracé du doigt. Une rangée abîmée
    // devient des zéros, que le moteur écarte. Le pire cas : 156 091 octets
    // (_serveur/tests/parcours-pire-mon-boulier.json).
    'mon-boulier' => [
        'nom' => 'Mon boulier',
        'description' => 'Les nombres et les calculs, avec les billes.',
        'url' => 'https://mathsgo.re/outils/bouliers/rekenrek/mon_boulier.html',
        'ancre' => null,
        'disponible' => true,
        'cles' => ['version', 'epoque', 'reponses', 'evaluations', 'carnet', 'cartes', 'boites', 'vus'],
        'seance_du_jour' => true,
        'octets_max' => 170000,
        'mots' => [],
        'motifs' => ['/^[1-9]\d{0,4}\z/'],
        'listes' => ['1' => ['entier', -1, 999999], '2' => ['entier', -1, 999999], '3' => ['entier', -1, 999999],
            '4' => ['entier', -1, 999999], '5' => ['entier', -1, 999999]],
        'longueurs' => ['1' => 2484, '2' => 2484, '3' => 2484, '4' => 2484, '5' => 2484],
        'emplacements' => [
            '' => ['objet'],
            'version' => ['entier', 1, 1],
            'epoque' => ['entier', 0, 1000000],
            'reponses' => ['motif', 0],
            'reponses.*' => ['places', [[1, 99999], [0, 86399], [0, 999999], [0, 102009], [0, 4003], [0, 2001]], 'cycle', 2400, 'entiere'],
            'evaluations' => ['motif', 0],
            'evaluations.*' => ['places', [[1, 99999], [0, 86399], [0, 9999], [0, 440],
                ...QUESTION_MON_BOULIER, ...QUESTION_MON_BOULIER, ...QUESTION_MON_BOULIER, ...QUESTION_MON_BOULIER, ...QUESTION_MON_BOULIER,
                ...QUESTION_MON_BOULIER, ...QUESTION_MON_BOULIER, ...QUESTION_MON_BOULIER, ...QUESTION_MON_BOULIER, ...QUESTION_MON_BOULIER], 'cycle', 2484, 'entiere'],
            'carnet' => ['motif', 0],
            'carnet.*' => ['places', [[0, 99999], [0, 99999]]],
            'cartes' => ['motif', 0],
            'cartes.*' => ['places', [[1, 99999], [1, 99], [0, 86399], [0, 504], [0, 99], [0, 99], [0, 99], [0, 99], [0, 2], [0, 2], [0, 2], [0, 2]], 'cycle', 12, 'entiere'],
            'boites' => ['motif', 0],
            'boites.*' => ['places', [[0, 999], [1, 99999], [0, 86399], [0, 2], [0, 9], [0, 99999]], 'cycle', 720, 'entiere'],
            'vus' => ['motif', 0],
            'vus.*' => ['places', [[1, 100]], 'cycle', 99, 'entiere'],
        ],
        // « Revenir à… » nomme une version par ses jours de travail.
        'compteur' => 'carnet',
        'version_min' => 1,
        'version_sans_declaration' => 1,
        'version_max' => 1,
    ],
];

// ------------------------------------------- l'ouverture de Solèy (étape 3)
//
// Le réglage « ouverture » de Solèy (voir son entrée au catalogue), lu dans
// ce que voit l'élève (acces_de_l_eleve : les réglages « choix » de sa
// classe, ou les siens). La règle est ici, et seulement ici : api/eleve.php
// (la tuile fermée, pas de billet), api/parcours.php (pas d'écriture).
const SOLEY_TOUJOURS = 0;
const SOLEY_APRES_CALCUL = 1;
const SOLEY_MANUEL_FERME = 2;
const SOLEY_MANUEL_OUVERT = 3;
const SOLEY_APRES_TABLES = 4;
const SOLEY_APRES_UNE = 5;
const SOLEY_APRES_DEUX = 6;
const SOLEY_APRES_JOUR = 7;
// Les choix « après le travail » (la base n'est lue que pour eux).
const SOLEY_APRES_TRAVAIL = [SOLEY_APRES_CALCUL, SOLEY_APRES_TABLES, SOLEY_APRES_UNE, SOLEY_APRES_DEUX, SOLEY_APRES_JOUR];
// Les phrases que lit l'élève (sa tuile, la carte du jeu) : courtes, sans
// reproche, et elles disent ce qui ouvre.
const SOLEY_PHRASE_UNE = "Solèy s’ouvre après une séance de Défi calcul ou de Défi tables.";
const SOLEY_PHRASE_FERME = "Solèy est fermé pour l’instant.";

// Le choix qui vaut pour cet élève (0 quand rien n'est écrit).
function soley_ouverture(array $acces): int
{
    $valeur = $acces['reglages']['soley']['ouverture'] ?? SOLEY_TOUJOURS;
    return in_array($valeur, [SOLEY_MANUEL_FERME, SOLEY_MANUEL_OUVERT, ...SOLEY_APRES_TRAVAIL], true) ? $valeur : SOLEY_TOUJOURS;
}

// Les séances que l'ouverture attend ($duJour : les séances cochées pour la
// classe, celles que CET élève a ; Solèy coché ne s'attend jamais lui-même).
function soley_seances_attendues(int $ouverture, array $duJour): array
{
    return match ($ouverture) {
        SOLEY_APRES_CALCUL => ['defi-calcul'],
        SOLEY_APRES_TABLES => ['defi-tables'],
        SOLEY_APRES_UNE, SOLEY_APRES_DEUX => ['defi-calcul', 'defi-tables'],
        SOLEY_APRES_JOUR => array_values(array_diff($duJour, ['soley'])),
        default => [],
    };
}

// La règle, sans base : null = ouvert ; sinon la phrase pour l'élève.
// $attendues : soley_seances_attendues ; $restent : celles qui ne sont pas
// finies aujourd'hui (seances_qui_restent). Rien à attendre : ouvert.
function soley_fermeture_pour(int $ouverture, array $attendues, array $restent): ?string
{
    if ($ouverture === SOLEY_MANUEL_FERME) return SOLEY_PHRASE_FERME;
    if ($restent === []) return null;
    if ($ouverture === SOLEY_APRES_UNE) return count($restent) < count($attendues) ? null : SOLEY_PHRASE_UNE;
    $noms = array_map(fn($cle) => (in_array($cle, ['flash-anzan', 'anzan-fois'], true) ? 'd’' : 'de ') . CATALOGUE_APPLIS[$cle]['nom'], array_values($restent));
    $dernier = array_pop($noms);
    $seances = $noms === [] ? (in_array($dernier, ['de SPLAT!', 'd’Anzan + −', 'd’Anzan × ÷'], true) ? "ta série $dernier" : "ta séance $dernier") : 'tes séances ' . implode(', ', $noms) . " et $dernier";
    return count($restent) < count($attendues) ? "Encore $seances, et Solèy s’ouvre." : "Solèy s’ouvre après $seances.";
}

// Ce que l'élève lit SOUS l'icône de Solèy fermé (30/12/2026, Gwenaël : le plus
// court possible, l'icône dit déjà « Solèy »). La phrase entière, plus haut,
// reste pour les refus (billet, écriture). $restent : appli => minutes qui
// manquent, null si elle ne se compte pas en minutes
// (seances_et_minutes_qui_restent). À trois applis ou plus, le compte des
// points orange : chacune porte le sien (elles sont cochées pour la journée).
function soley_fermeture_courte(int $ouverture, array $restent): string
{
    if ($ouverture === SOLEY_MANUEL_FERME) return 'Fermé pour l’instant';
    // Un nom d'appli ne se coupe pas en fin de ligne.
    $noms = array_map(fn($cle) => str_replace(' ', "\u{00A0}", CATALOGUE_APPLIS[$cle]['nom']), array_keys($restent));
    if ($ouverture === SOLEY_APRES_UNE) return 'Après ' . implode(' ou ', $noms);
    if (count($restent) > 2) return 'Après les ' . count($restent) . "\u{00A0}points\u{00A0}orange";
    $minutes = reset($restent);
    if (count($restent) === 1 && $minutes !== null) return "Encore $minutes\u{00A0}min de $noms[0]";
    return 'Après ' . implode(' et ', $noms);
}

// ------------------------------------------------- « Le travail du jour »
//
// La séance du jour de cette appli est-elle finie ? (24/12/2026, choix de
// Gwenaël.) UNE règle, pour le point « À faire » de Mon espace, la feuille du
// jour et l'ouverture de Solèy. $parcours : la progression décodée en objets,
// lue seulement ; $jour : aujourd'hui à La Réunion (jour_local).
//  - Défi tables et Défi calcul : `seances`, les jours des séances finies (un
//    élève qui a passé ses 9 tables a encore une séance chaque jour) ;
//  - Défi calcul, en plus : la séance ouverte a duré ses 10 ou 15 minutes,
//    même si l'élève est parti sans toucher « Continuer » (`seance.p` : ouverte,
//    minutes ; `seance.j[4]` : les secondes de travail — PLAN et EN_COURS du
//    moteur) ;
//  - Défi conversions : 10 minutes de travail dans la journée, ou 15 si son
//    professeur l'a réglé ($minutes ; chaque séance est une liste : [0] son
//    jour, [8] ses secondes).
//  - Anzan : une série de la journée menée au bout, quel que soit son score
//    (chaque séance est une liste : [0] son jour, [7] les calculs prévus, [8]
//    les calculs faits — SEANCE_CHAMPS du moteur) ; Anzan × ÷ : la même règle
//    (ses séances ont les calculs prévus en [6], les faits en [7]) ;
//  - SPLAT! : une série finie avec son étoile dans la journée, même sur une
//    étape déjà réussie (`journal.reussies`) ;
//  - Solèy : un niveau gagné dans la journée, même déjà réussi
//    (`journal.victoires`) ;
//  - Mon boulier : « Le nombre du jour » terminé, ou dix réussites du premier
//    coup à l'entraînement dans la journée (26/12/2026) ; tous les enfants n'ont pas
//    encore la carte.
// Seules ces applis se cochent (« seance_du_jour » au catalogue).
function seance_finie(string $appli, mixed $parcours, string $jour, int $minutes = 10): bool
{
    if (!is_object($parcours)) return false;
    $seances = $parcours->seances ?? null;
    if ($appli === 'defi-conversions') {
        $secondes = 0;
        foreach (is_object($seances) || is_array($seances) ? $seances : [] as $seance) {
            if (is_array($seance) && ($seance[0] ?? null) === $jour && is_int($seance[8] ?? null)) $secondes += $seance[8];
        }
        return $secondes >= $minutes * 60;
    }
    if ($appli === 'flash-anzan' || $appli === 'anzan-fois') {
        [$prevus, $faits] = $appli === 'anzan-fois' ? [6, 7] : [7, 8];
        foreach (is_object($seances) || is_array($seances) ? $seances : [] as $seance) {
            if (is_array($seance) && ($seance[0] ?? null) === $jour && is_int($seance[$prevus] ?? null) && is_int($seance[$faits] ?? null)
                // La feuille des dan (30 colonnes, 60 calculs) ne se finit presque jamais : dix de faits comptent, dont cinq
                // justes (« Passer » compte comme fait). Toute autre série (20 au plus) va au bout.
                && $seance[$prevus] > 0 && ($seance[$prevus] > 20
                    ? $seance[$faits] >= 10 && is_int($seance[$faits + 1] ?? null) && $seance[$faits + 1] >= 5
                    : $seance[$faits] >= $seance[$prevus])) return true;
        }
        return false;
    }
    if ($appli === 'splat') return compte_du_jour($parcours, 'reussies', $jour) >= 1;
    if ($appli === 'soley') return compte_du_jour($parcours, 'victoires', $jour) >= 1;
    if ($appli === 'mon-boulier') return boulier_fini($parcours, $jour);
    if (is_array($seances) && in_array($jour, $seances, true)) return true;
    $ouverte = $parcours->seance ?? null;
    if ($appli !== 'defi-calcul' || !is_object($ouverte) || ($ouverte->jour ?? null) !== $jour) return false;
    [$plan, $fait] = [$ouverte->p ?? null, $ouverte->j ?? null];
    return is_array($plan) && is_array($fait) && ($plan[0] ?? null) === 1
        && is_int($fait[4] ?? null) && $fait[4] >= (($plan[1] ?? null) === 15 ? 15 : 10) * 60;
}

// Les minutes de travail qui manquent aujourd'hui pour finir la séance d'une
// appli qui se compte en minutes (Défi calcul, Défi conversions) ; null pour
// les autres. Les mêmes nombres que seance_finie, arrondis à la minute du
// dessus. Une séance ouverte garde la durée qu'elle avait à son ouverture.
function minutes_qui_restent(string $appli, mixed $parcours, string $jour, int $minutes = 10): ?int
{
    if ($appli !== 'defi-calcul' && $appli !== 'defi-conversions') return null;
    $secondes = 0;
    if (is_object($parcours) && $appli === 'defi-conversions') {
        $seances = $parcours->seances ?? null;
        foreach (is_object($seances) || is_array($seances) ? $seances : [] as $seance) {
            if (is_array($seance) && ($seance[0] ?? null) === $jour && is_int($seance[8] ?? null)) $secondes += $seance[8];
        }
    } elseif (is_object($parcours)) {
        $ouverte = $parcours->seance ?? null;
        [$plan, $fait] = is_object($ouverte) && ($ouverte->jour ?? null) === $jour ? [$ouverte->p ?? null, $ouverte->j ?? null] : [null, null];
        if (is_array($plan) && is_array($fait) && ($plan[0] ?? null) === 1) {
            $minutes = ($plan[1] ?? null) === 15 ? 15 : 10;
            $secondes = is_int($fait[4] ?? null) ? $fait[4] : 0;
        }
    }
    return min($minutes, max(1, (int)ceil(($minutes * 60 - $secondes) / 60)));
}

// Mon boulier compte ses jours depuis le 1er janvier 1970. Une carte : [0] son
// jour, [1] son rang ce jour-là (la deuxième ne s'ouvre qu'une fois la première
// finie), [8] à [11] ses quatre cases (0 : à faire). `carnet` : [questions, justes].
// Ce que le moteur écarterait (plus de justes que de questions, une classe qui
// n'existe pas) ne compte pas ici non plus.
function boulier_fini(object $parcours, string $jour): bool
{
    $numero = intdiv((int)strtotime($jour . ' 00:00:00 UTC'), 86400);
    $carnet = $parcours->carnet ?? null;
    $compte = is_object($carnet) ? ($carnet->{(string)$numero} ?? null) : null;
    if (is_array($compte) && is_int($compte[0] ?? null) && is_int($compte[1] ?? null)
        && $compte[1] >= 10 && $compte[1] <= $compte[0]) return true;
    $cartes = $parcours->cartes ?? null;
    foreach (['1', '2', '3'] as $classe) {
        $carte = is_object($cartes) ? ($cartes->{$classe} ?? null) : null;
        if (!is_array($carte) || count(array_filter($carte, 'is_int')) !== 12 || $carte[0] !== $numero) continue;
        if ($carte[1] > 1 || !in_array(0, array_slice($carte, 8), true)) return true;
    }
    return false;
}

// Le nombre qu'une colonne du journal donne à ce jour (0 : rien, ou abîmé). Une
// colonne plus courte que `jours` s'aligne sur les plus récents, comme dans les
// moteurs (lignesDuJournal).
function compte_du_jour(object $parcours, string $colonne, string $jour): int
{
    $jours = $parcours->jours ?? null;
    $journal = $parcours->journal ?? null;
    $valeurs = is_object($journal) ? ($journal->$colonne ?? null) : null;
    if (!is_array($jours) || !is_array($valeurs)) return 0;
    $rang = array_search($jour, $jours, true);
    if ($rang === false) return 0;
    $valeur = $valeurs[$rang - (count($jours) - count($valeurs))] ?? 0;
    return is_int($valeur) ? $valeur : 0;
}

// Parmi ces applis, celles dont la séance du jour n'est pas finie (l'ordre est
// gardé) ; une appli jamais ouverte reste à faire. $reglages : ceux de l'élève
// (acces_de_l_eleve), pour la durée de sa séance.
function seances_qui_restent(PDO $pdo, int $eleveId, array $applis, string $jour, array $reglages = []): array
{
    return array_keys(seances_et_minutes_qui_restent($pdo, $eleveId, $applis, $jour, $reglages));
}

// Les mêmes, chacune avec ses minutes qui manquent (null : pas en minutes).
function seances_et_minutes_qui_restent(PDO $pdo, int $eleveId, array $applis, string $jour, array $reglages = []): array
{
    if ($applis === []) return [];
    $requete = $pdo->prepare('SELECT appli, donnees FROM progressions WHERE eleve_id = ? AND appli IN (' . implode(', ', array_fill(0, count($applis), '?')) . ')');
    $requete->execute([$eleveId, ...array_values($applis)]);
    $parcours = $requete->fetchAll(PDO::FETCH_KEY_PAIR);
    $restent = [];
    foreach ($applis as $cle) {
        $lu = json_decode((string)($parcours[$cle] ?? ''), false);
        $minutes = $reglages[$cle]['minutes'] ?? 10;
        if (!seance_finie($cle, $lu, $jour, $minutes)) $restent[$cle] = minutes_qui_restent($cle, $lu, $jour, $minutes);
    }
    return $restent;
}

// Les mesures d'un niveau (« e » : pièces posées, « t » : secondes de jeu ;
// « g » et « s » : les mêmes, de la réussite jusqu'à tous les fruits)
// jugent les NIVEAUX, jamais un élève (infos.php le promet) : elles quittent
// tout parcours envoyé à un professeur à côté d'un prénom.
function soley_sans_mesures(string $appli, mixed $parcours): mixed
{
    if ($appli !== 'soley' || !is_object($parcours) || !is_object($parcours->n ?? null)) return $parcours;
    foreach ($parcours->n as $niveau) {
        if (is_object($niveau)) unset($niveau->e, $niveau->t, $niveau->g, $niveau->s);
    }
    return $parcours;
}

// Une page d'avant les mesures ne les connaît pas : en réécrivant le parcours,
// elle les effacerait. À époque égale, le plus grand reste (la règle de fusion
// du moteur) ; le zéro de « s » compte. Rend le JSON à ranger.
function soley_garder_mesures(string $nouveau, string $ancien): string
{
    $n = json_decode($nouveau, false);
    $a = json_decode($ancien, false);
    if (!is_object($n) || !is_object($a) || !is_object($n->n ?? null) || !is_object($a->n ?? null)) return $nouveau;
    if (($n->epoque ?? 0) !== ($a->epoque ?? 0)) return $nouveau;
    $change = false;
    foreach ($a->n as $id => $avant) {
        $apres = $n->n->{$id} ?? null;
        if (!is_object($avant) || !is_object($apres)) continue;
        foreach (['e', 't', 'g', 's'] as $cle) {
            if (is_int($avant->{$cle} ?? null) && $avant->{$cle} > ($apres->{$cle} ?? -1)) {
                $apres->{$cle} = $avant->{$cle};
                $change = true;
            }
        }
    }
    $json = $change ? json_encode($n, JSON_UNESCAPED_UNICODE) : false;
    return $json === false ? $nouveau : $json;
}

// Mon boulier : une page ouverte avant « Le nombre du jour » (26/12/2026) ne connaît
// ni les cartes ni les boîtes ; en réécrivant le parcours, elle les effacerait.
// À époque égale, le serveur garde les siennes. Une page à jour les envoie toujours,
// puisqu'elle a lu le serveur avant d'écrire. Rend le JSON à ranger.
function boulier_garder_cartes(string $nouveau, string $ancien): string
{
    $n = json_decode($nouveau, false);
    $a = json_decode($ancien, false);
    if (!is_object($n) || !is_object($a) || ($n->epoque ?? 0) !== ($a->epoque ?? 0)) return $nouveau;
    $cles = ['cartes', 'boites', 'vus'];
    foreach ($cles as $cle) if (isset($n->{$cle})) return $nouveau;
    $change = false;
    foreach ($cles as $cle) {
        if (!isset($a->{$cle})) continue;
        $n->{$cle} = $a->{$cle};
        $change = true;
    }
    $json = $change ? json_encode($n, JSON_UNESCAPED_UNICODE) : false;
    return $json === false ? $nouveau : $json;
}

// Cet élève a-t-il Solèy, et est-il ouvert ? null = oui ; sinon la phrase.
// (Relecture GPT du 23/12, constat 5 : les niveaux des élèves ne sont pas du
// travail à garder — sans Solèy dans son espace, ni liste, ni envoi.)
function soley_refuse_a_l_eleve(PDO $pdo, int $eleveId, string $jour): ?string
{
    $requete = $pdo->prepare('SELECT c.applis' . (ajouts_disponibles($pdo) ? ', e.ajouts' : '') . ' FROM eleves e JOIN classes c ON c.id = e.classe_id WHERE e.id = ?');
    $requete->execute([$eleveId]);
    $eleve = $requete->fetch();
    $requete->closeCursor();
    if ($eleve === false || !in_array('soley', acces_de_l_eleve($eleve, isset($eleve['ajouts']) ? (string)$eleve['ajouts'] : null, null)['applis'] ?? [], true)) {
        return "Solèy n'est pas dans ton espace.";
    }
    return soley_fermeture_de_l_eleve($pdo, $eleveId, $jour);
}

// Solèy est-il fermé à cet élève, maintenant ? null = ouvert ; sinon la
// phrase. La base n'est lue que pour « après le travail ».
// Un élève qui n'a pas Solèy dans son espace n'a pas de réglage d'ouverture
// (acces_de_l_eleve ne transmet que ceux des applis de sa classe) : rien ne
// le ferme, comme toute appli retirée — le modèle commun garde le travail et
// laisse l'appli enregistrer (choix prudent de l'étape 3 : la fermeture ne
// vient QUE du réglage du professeur).
// $classe : la ligne lue (sa colonne « reglages » porte la liste du jour).
// $courte : la version à écrire sous l'icône (soley_fermeture_courte).
function soley_fermeture(PDO $pdo, int $eleveId, array $classe, array $acces, string $jour, bool $courte = false): ?string
{
    if (!in_array('soley', $acces['applis'] ?? [], true)) return null;
    $ouverture = soley_ouverture($acces);
    $attendues = soley_seances_attendues($ouverture, seances_du_jour_de_l_eleve($classe, $acces));
    $restent = seances_et_minutes_qui_restent($pdo, $eleveId, $attendues, $jour, $acces['reglages'] ?? []);
    $phrase = soley_fermeture_pour($ouverture, $attendues, array_keys($restent));
    return $phrase !== null && $courte ? soley_fermeture_courte($ouverture, $restent) : $phrase;
}

// Même question, l'élève lu depuis la base par son identifiant (étape 3,
// 18/12/2026) : c'est ce qu'api/parcours.php appelle avant d'écrire la
// progression « soley ». La lecture de la classe, des ajouts et des réglages
// propres à l'élève reste ici, pour qu'api/parcours.php ne connaisse ni les
// uns ni les autres (règle Q1 de « qui voit quoi »). Un élève introuvable n'a
// pas Solèy : null, rien ne le ferme (le reste du contrôle le refusera).
function soley_fermeture_de_l_eleve(PDO $pdo, int $eleveId, string $jour): ?string
{
    $requete = $pdo->prepare(
        'SELECT c.applis' . (reglages_disponibles($pdo) ? ', c.reglages' : '') . (ajouts_disponibles($pdo) ? ', e.ajouts' : '')
        . (reglages_eleve_disponibles($pdo) ? ', e.reglages_eleve' : '') . '
         FROM eleves e JOIN classes c ON c.id = e.classe_id WHERE e.id = ?'
    );
    $requete->execute([$eleveId]);
    $eleve = $requete->fetch();
    $requete->closeCursor();
    if ($eleve === false) return null;
    $acces = acces_de_l_eleve($eleve, isset($eleve['ajouts']) ? (string)$eleve['ajouts'] : null,
        isset($eleve['reglages_eleve']) ? (string)$eleve['reglages_eleve'] : null);
    return soley_fermeture($pdo, $eleveId, $eleve, $acces, $jour);
}

function appli_connue(string $cle): bool
{
    return array_key_exists($cle, CATALOGUE_APPLIS);
}

// Ce que la page élève affiche, et RIEN d'autre.
//
// Lot 11 (05/09/2026, A-annexe 5) : jusqu'ici, la réponse de api/eleve.php
// recopiait l'entrée entière du catalogue — donc « cles », « mots » et
// « motifs », c'est-à-dire la description exacte de ce que le filtre du serveur
// accepte d'enregistrer. Le filtre tient (l'audit l'a éprouvé), mais publier
// son mode d'emploi à qui a un code d'élève n'apporte rien à personne : la page
// n'utilise que le nom, la description, l'adresse, l'ancre et « disponible ».
const CHAMPS_AFFICHES_APPLI = ['nom', 'description', 'url', 'ancre', 'disponible'];

function appli_affichable(string $cle): array
{
    $appli = ['cle' => $cle];
    foreach (CHAMPS_AFFICHES_APPLI as $champ) {
        $appli[$champ] = CATALOGUE_APPLIS[$cle][$champ] ?? null;
    }
    return $appli;
}

// Les activités de la classe — celles que l'élève peut vraiment ouvrir, dans
// l'ordre choisi par son professeur. Rien d'autre.
//
// Lot « retours de classe » (06/10/2026, décision de Gwenaël) : plus
// d'annonces « Bientôt ». Jusqu'ici, les activités que le catalogue annonce
// sans les avoir ouvertes suivaient, pour tout le monde ; elles restent au
// catalogue (prêtes pour le jour où elles s'ouvrent), mais un élève ne voit
// une appli que lorsqu'elle existe. Une activité pas encore ouverte, même
// inscrite dans la liste d'une classe, n'est pas montrée.
function applis_de_classe(string $liste): array
{
    $sortie = [];
    $vues = [];
    foreach (explode(',', $liste) as $cle) {
        $cle = trim($cle);
        if (!appli_connue($cle) || isset($vues[$cle])) continue;
        $vues[$cle] = true;
        if (!(CATALOGUE_APPLIS[$cle]['disponible'] ?? false) || !CATALOGUE_APPLIS[$cle]['url']) continue;
        $sortie[] = appli_affichable($cle);
    }
    return $sortie;
}

// ------------------------------------------------------- réglages d'une classe
//
// Lot « splat-suivi-5 » (08/10/2026, demande de Gwenaël : « à certaines
// classes, je veux ouvrir que les deux premiers mondes et après ouvrir le
// reste »). Une classe peut porter, par activité, ce que le catalogue déclare
// dans « reglages » — aujourd'hui une seule chose : les mondes de SPLAT!
// ouverts à la classe. Rangé dans classes.reglages (JSON) :
//
//     {"splat": {"mondes": [1, 2]}}
//
// La liste est celle des mondes OUVERTS. Tous ouverts = rien d'écrit : c'est
// l'état de toutes les classes tant que leur professeur ne choisit rien. Le
// serveur ne garde que des entiers de 1 à N, triés, sans doublon, au moins un.
//
// Un monde fermé l'est pour l'élève qui passe par son espace (la carte et les
// outils lisent la liste sous son code). Sur mathsgo.re sans code, tout reste
// ouvert : ça guide la classe, ça ne verrouille rien.

// La colonne classes.reglages existe-t-elle ? Elle arrive par migrer.php. Tant
// qu'elle manque, tout se lit « tous les mondes ouverts » et seul le choix des
// mondes répond « mise à niveau à faire » : rien d'autre ne tombe en panne si
// la migration est oubliée. Une requête par appel de page, gardée ensuite.
function reglages_disponibles(PDO $pdo): bool
{
    static $vu = [];
    $cle = spl_object_id($pdo);
    if (!array_key_exists($cle, $vu)) $vu[$cle] = colonne_existe($pdo, 'classes', 'reglages');
    return $vu[$cle];
}

// Les mots des messages, réglage par réglage : un réglage déclaré par un
// ENTIER est une liste de numéros ouverts (1 à N) — les mondes de SPLAT!,
// puis, depuis le lot « Coffres magiques sur le suivi » (21/10/2026), les
// niveaux et les opérations de Coffres magiques.
const LIBELLES_LISTES = [
    'mondes' => ['illisible' => "Liste de mondes illisible.", 'inconnu' => "Monde inconnu.",
        'dernier' => "Une classe garde au moins un monde ouvert."],
    'niveaux' => ['illisible' => "Liste de niveaux illisible.", 'inconnu' => "Niveau inconnu.",
        'dernier' => "Une classe garde au moins un niveau ouvert."],
    'operations' => ['illisible' => "Liste d'opérations illisible.", 'inconnu' => "Opération inconnue.",
        'dernier' => "Une classe garde au moins une opération ouverte."],
];

function libelle_liste(string $nom, string $cas): string
{
    return LIBELLES_LISTES[$nom][$cas] ?? LIBELLES_LISTES['mondes'][$cas];
}

// Une liste de numéros ouverts, propre : null quand ils le sont TOUS (rien à
// garder). Lecture indulgente (ce qui sort de la base) : un élément faux est
// ignoré.
function liste_lue(mixed $liste, int $nombre): ?array
{
    if (!is_array($liste)) return null;
    $numeros = [];
    foreach ($liste as $numero) {
        if (is_int($numero) && $numero >= 1 && $numero <= $nombre) $numeros[$numero] = $numero;
    }
    if ($numeros === [] || count($numeros) === $nombre) return null;
    ksort($numeros);
    return array_values($numeros);
}

// L'ancien nom, gardé : les mondes de SPLAT! sont une liste comme les autres.
function mondes_lus(mixed $liste, int $nombre): ?array
{
    return liste_lue($liste, $nombre);
}

// Lot K1b de Défi calcul (26/11/2026) : un réglage qui a changé de NOM parce
// que ses valeurs ont changé de sens. Le catalogue le déclare
// (« reglages_anciens » : l'ancien nom, le nouveau, et la valeur d'aujourd'hui
// de chaque ancienne valeur). Une ligne de la base qui porte encore l'ancien
// nom se relit sous le nouveau, avec la valeur traduite ; l'ancien nom n'est
// jamais réécrit, ni rendu au professeur (à l'élève : voir
// reglages_pour_les_pages_d_avant). Quand le nouveau nom est déjà là, il fait foi
// (l'ancien est un reste) ; une ancienne valeur qui n'est pas dans la table
// ne donne rien (le défaut). Ne sert qu'à la LECTURE de ce qui est rangé : ce
// qu'une page envoie se lit strictement (reglages_recus, reglages_eleve_recus),
// et l'ancien nom y est un réglage inconnu.
// Correctif K1b (relecture de Codex du 26/11) : une ancienne valeur écrite
// « 2.0 » dans le texte de la base vaut 2. PHP la décode en nombre à virgule,
// le navigateur (JSON.parse) en entier : le moteur et l'onglet y lisaient le
// CM1 quand le serveur ne lisait rien. Une seule règle pour les trois
// lecteurs — un nombre ENTIER, quelle que soit son écriture ; « 2.5 », un
// texte, une liste ne donnent toujours rien.
function reglages_anciens_repris(string $cle, array $brut): array
{
    foreach (CATALOGUE_APPLIS[$cle]['reglages_anciens'] ?? [] as $ancien => $regle) {
        if (!array_key_exists($ancien, $brut)) continue;
        $valeur = $brut[$ancien];
        unset($brut[$ancien]);
        if (array_key_exists($regle['vers'], $brut)) continue;
        if (is_float($valeur) && is_finite($valeur) && floor($valeur) === $valeur && abs($valeur) < 1000) $valeur = (int)$valeur;
        if (is_int($valeur) && array_key_exists($valeur, $regle['valeurs'])) $brut[$regle['vers']] = $regle['valeurs'][$valeur];
    }
    return $brut;
}

// Correctif K1b (relecture de Codex du 26/11) : ce que reçoit L'ÉLÈVE (par son
// code ou son billet, api/eleve.php) porte, à côté d'un réglage qui a changé
// de nom, l'ANCIEN nom dans l'ancienne numérotation (« rendu » dans
// « reglages_anciens »). Une page d'avant le lot restée ouverte ne connaît
// que lui : sans cela elle ignorait « etage » et ouvrait tout, par-dessus le
// plafond du professeur. La page d'aujourd'hui lit le nouveau nom, qui fait
// foi quand les deux sont là. Rien n'est écrit en base, rien ne part vers la
// page du professeur ; quand le réglage est au défaut (rien d'écrit), rien
// n'est ajouté — l'ancien défaut était « tout », lui aussi.
function reglages_pour_les_pages_d_avant(array $reglages): array
{
    foreach ($reglages as $cle => $reglage) {
        if (!is_array($reglage)) continue;
        foreach (CATALOGUE_APPLIS[$cle]['reglages_anciens'] ?? [] as $ancien => $regle) {
            $valeur = $reglage[$regle['vers']] ?? null;
            if (is_int($valeur) && isset($regle['rendu'][$valeur])) $reglages[$cle][$ancien] = $regle['rendu'][$valeur];
        }
    }
    return $reglages;
}

// Les réglages d'une classe tels qu'on les relit de la base : seulement ce que
// le catalogue déclare, et — si on la donne — seulement pour les activités de
// la liste de la classe (l'élève ne reçoit rien d'une activité qu'il n'a pas).
function reglages_lus(?string $json, ?array $applis = null): array
{
    if ($json === null || $json === '') return [];
    $brut = json_decode($json, true);
    if (!is_array($brut)) return [];
    $sortie = [];
    foreach ($brut as $cle => $reglageBrut) {
        if (!is_string($cle) || !appli_connue($cle) || !is_array($reglageBrut)) continue;
        $declares = CATALOGUE_APPLIS[$cle]['reglages'] ?? [];
        if ($declares === []) continue;
        if ($applis !== null && !in_array($cle, $applis, true)) continue;
        $reglageBrut = reglages_anciens_repris($cle, $reglageBrut);
        $reglage = [];
        foreach ($declares as $nom => $defaut) {
            // Une liste de numéros ouverts (les mondes de SPLAT!, les niveaux
            // et les opérations de Coffres magiques) : rien quand tout l'est.
            if (is_int($defaut)) {
                $liste = liste_lue($reglageBrut[$nom] ?? null, $defaut);
                if ($liste !== null) $reglage[$nom] = $liste;
            }
            // Un réglage booléen (lot « Les records ») : seul « false » est
            // gardé, « true » est le défaut et ne s'écrit pas.
            if ($defaut === true && ($reglageBrut[$nom] ?? null) === false) $reglage[$nom] = false;
            // Un nombre (lot F1) : un entier dans ses bornes, autre que le
            // défaut ; sinon, le défaut (rien).
            if (est_reglage_nombre($defaut)) {
                $valeur = $reglageBrut[$nom] ?? null;
                if (is_int($valeur) && $valeur > $defaut['de'] && $valeur <= $defaut['a']) $reglage[$nom] = $valeur;
            }
            // Un choix fermé (lot 1 « la séance ») : une des valeurs déclarées,
            // autre que le défaut (la première) ; sinon, le défaut (rien).
            if (est_reglage_choix($defaut)) {
                $valeur = $reglageBrut[$nom] ?? null;
                if (is_int($valeur) && $valeur !== $defaut['choix'][0] && in_array($valeur, $defaut['choix'], true)) $reglage[$nom] = $valeur;
            }
            // Une liste d'identifiants du livret (l'appli Cours, lib/cours.php) :
            // ceux qui existent encore au catalogue ; rien quand la liste est vide.
            if ($defaut === 'cours') {
                $liste = cours_liste_lue($nom === 'chapitres' ? 'chapitres' : 'fiches', $reglageBrut[$nom] ?? null);
                if ($liste !== null) $reglage[$nom] = $liste;
            }
        }
        if ($reglage !== []) $sortie[$cle] = $reglage;
    }
    return $sortie;
}

// Un réglage « nombre » (lot F1) est déclaré ['de' => min, 'a' => max] : deux
// entiers, min ≥ 1, min < max. Le défaut est le plus petit, qui ne s'écrit pas.
function est_reglage_nombre(mixed $declare): bool
{
    return is_array($declare) && array_keys($declare) === ['de', 'a']
        && is_int($declare['de']) && is_int($declare['a']) && $declare['de'] >= 1 && $declare['de'] < $declare['a'];
}

// Un réglage « choix » (lot 1 « la séance ») est déclaré ['choix' => [...]] :
// deux entiers au moins, tous différents ; le premier est le défaut, qui ne
// s'écrit pas. Il peut aussi se donner à un élève (reglages_eleve_recus).
function est_reglage_choix(mixed $declare): bool
{
    if (!is_array($declare) || array_keys($declare) !== ['choix']) return false;
    $choix = $declare['choix'];
    if (!is_array($choix) || !array_is_list($choix) || count($choix) < 2) return false;
    foreach ($choix as $valeur) if (!is_int($valeur)) return false;
    return count(array_unique($choix)) === count($choix);
}

// Les réglages « choix » d'une appli : ['minutes' => [10, 15], …].
function choix_declares(string $cle): array
{
    $sortie = [];
    foreach (CATALOGUE_APPLIS[$cle]['reglages'] ?? [] as $nom => $defaut) {
        if (est_reglage_choix($defaut)) $sortie[$nom] = $defaut['choix'];
    }
    return $sortie;
}

// Ceux qui peuvent se donner à UN élève (eleves.reglages_eleve) : tous les
// « choix », sauf ceux que l'appli garde à la classe (« reglages_de_classe »,
// relecture Codex n°2 de Solèy, B4, 18/12/2026 : l'ouverture de Solèy).
// Pour toute autre appli, exactement choix_declares.
function choix_individuels(string $cle): array
{
    $classe = CATALOGUE_APPLIS[$cle]['reglages_de_classe'] ?? [];
    return array_diff_key(choix_declares($cle), array_flip(is_array($classe) ? $classe : []));
}

// Ce qu'on renvoie en JSON : toujours un objet (« {} » et non « [] » quand rien
// n'est réglé), pour que la page lise reglages.splat sans se poser de question.
function reglages_json(array $reglages): array|object
{
    return $reglages === [] ? new stdClass() : $reglages;
}

// Les réglages d'une classe par sa ligne de la base (SELECT * : la colonne peut
// manquer tant que migrer.php n'a pas été ouvert).
function reglages_de_classe(array $classe, bool $pourEleve = false): array
{
    $applis = $pourEleve ? explode(',', (string)($classe['applis'] ?? '')) : null;
    return reglages_lus(isset($classe['reglages']) ? (string)$classe['reglages'] : null, $applis);
}

// Ce que le professeur envoie (classes.modifier) : lecture STRICTE. Rien n'est
// deviné ni arrangé en silence — une valeur fausse est refusée avec un message.
// Rend la nouvelle valeur complète de la colonne : les réglages actuels, dans
// lesquels on remplace ceux des activités reçues.
function reglages_recus(mixed $recus, array $actuels): array
{
    if (!is_array($recus) || ($recus !== [] && array_is_list($recus))) {
        throw new InvalidArgumentException("Réglages illisibles.");
    }
    $sortie = $actuels;
    foreach ($recus as $cle => $reglage) {
        $declares = is_string($cle) && appli_connue($cle) ? (CATALOGUE_APPLIS[$cle]['reglages'] ?? []) : [];
        if ($declares === [] || !is_array($reglage) || ($reglage !== [] && array_is_list($reglage))) {
            throw new InvalidArgumentException("Réglage inconnu.");
        }
        foreach (array_keys($reglage) as $nom) {
            if (!array_key_exists($nom, $declares)) throw new InvalidArgumentException("Réglage inconnu.");
        }
        $nouveau = $sortie[$cle] ?? [];
        foreach ($declares as $nom => $defaut) {
            if (!array_key_exists($nom, $reglage)) continue;
            // Une liste de numéros ouverts (mondes, niveaux, opérations) : des
            // entiers de 1 à N, au moins un ; tous = le défaut, rien d'écrit.
            if (is_int($defaut)) {
                $nombre = $defaut;
                $liste = $reglage[$nom];
                if (!is_array($liste) || !array_is_list($liste)) throw new InvalidArgumentException(libelle_liste($nom, 'illisible'));
                $numeros = [];
                foreach ($liste as $numero) {
                    if (!is_int($numero) || $numero < 1 || $numero > $nombre) {
                        throw new InvalidArgumentException(libelle_liste($nom, 'inconnu'));
                    }
                    $numeros[$numero] = $numero;
                }
                if ($numeros === []) throw new InvalidArgumentException(libelle_liste($nom, 'dernier'));
                ksort($numeros);
                if (count($numeros) === $nombre) unset($nouveau[$nom]);
                else $nouveau[$nom] = array_values($numeros);
                continue;
            }
            // Un nombre (lot F1, « nouveautes » de Défi calcul) : un entier
            // dans ses bornes, rien d'autre (ni « 2 » en texte, ni 2.0) ; le
            // plus petit = le défaut, donc rien d'écrit.
            if (est_reglage_nombre($defaut)) {
                $valeur = $reglage[$nom];
                if (!is_int($valeur) || $valeur < $defaut['de'] || $valeur > $defaut['a']) {
                    throw new InvalidArgumentException("Nombre hors des choix.");
                }
                if ($valeur === $defaut['de']) unset($nouveau[$nom]);
                else $nouveau[$nom] = $valeur;
                continue;
            }
            // Un choix fermé (lot 1 « la séance ») : une des valeurs déclarées,
            // rien d'autre (ni « 15 » en texte, ni 12) ; le défaut = rien d'écrit.
            if (est_reglage_choix($defaut)) {
                $valeur = $reglage[$nom];
                if (!is_int($valeur) || !in_array($valeur, $defaut['choix'], true)) {
                    throw new InvalidArgumentException("Valeur hors des choix.");
                }
                if ($valeur === $defaut['choix'][0]) unset($nouveau[$nom]);
                else $nouveau[$nom] = $valeur;
                continue;
            }
            // Une liste d'identifiants du livret (l'appli Cours) : chacun connu
            // du catalogue, rangés dans son ordre ; vide = rien d'écrit.
            if ($defaut === 'cours') {
                $liste = cours_liste_recue($nom === 'chapitres' ? 'chapitres' : 'fiches', $reglage[$nom]);
                if ($liste === []) unset($nouveau[$nom]);
                else $nouveau[$nom] = $liste;
                continue;
            }
            // Les réglages booléens (« records » de Défi tables) : vrai ou
            // faux, rien d'autre ; vrai = le défaut, donc rien d'écrit.
            if ($defaut !== true) continue;
            if (!is_bool($reglage[$nom])) throw new InvalidArgumentException("Réglage illisible.");
            if ($reglage[$nom]) unset($nouveau[$nom]);
            else $nouveau[$nom] = false;
        }
        if ($nouveau === []) unset($sortie[$cle]);
        else $sortie[$cle] = $nouveau;
    }
    return $sortie;
}

// ------------------------------------------- « avant » d'une classe (lot 5b, correctif)
//
// Relecture Codex du 30/10/2026, point 1 : classes.modifier reçoit, comme
// eleves.acces, l'état que la page croit rangé — {applis: [...]} (la liste
// des applis de la classe) et/ou {reglages: {<cle>: {...}}} (les réglages
// de l'appli que la fenêtre règle, tels que tableau les a rendus : « {} »
// quand tout est ouvert). Lecture STRICTE : une forme fausse est refusée
// (400), rien n'est deviné. Rend la forme CANONIQUE, prête à comparer :
// applis dans l'ordre du catalogue (les inconnues ignorées — un vieux nom
// resté dans une ligne ne fait pas un conflit), réglages comme reglages_recus
// les range (listes triées, « tous » = rien, « true » = rien).
function avant_de_classe_recu(mixed $recu): array
{
    if (!is_array($recu) || ($recu !== [] && array_is_list($recu))) {
        throw new InvalidArgumentException("État d'avant illisible.");
    }
    foreach (array_keys($recu) as $cle) {
        if (!in_array($cle, ['applis', 'reglages', 'jour', 'portes'], true)) throw new InvalidArgumentException("État d'avant illisible.");
    }
    $sortie = [];
    // Lot B3 : les portes que la carte « Aujourd'hui » proposait (celles de la
    // classe et celles de quelques élèves), pour reconnaître une page en
    // retard — une liste de clés, sans ordre ; voir portes_perimees().
    if (array_key_exists('portes', $recu)) {
        if (!is_array($recu['portes']) || !array_is_list($recu['portes']) || count($recu['portes']) > count(CATALOGUE_APPLIS)) {
            throw new InvalidArgumentException("État d'avant illisible.");
        }
        foreach ($recu['portes'] as $cle) {
            if (!is_string($cle)) throw new InvalidArgumentException("État d'avant illisible.");
        }
        $sortie['portes'] = array_values(array_unique($recu['portes']));
    }
    // Lot B2 « Ta liste dans Ma classe » : la liste du jour telle que la page
    // l'a reçue de « tableau » (jour_lu) — une liste de clés, comparée telle
    // quelle (l'ordre compte : c'est un ordre).
    if (array_key_exists('jour', $recu)) {
        if (!is_array($recu['jour']) || !array_is_list($recu['jour']) || count($recu['jour']) > JOUR_MAX) {
            throw new InvalidArgumentException("État d'avant illisible.");
        }
        foreach ($recu['jour'] as $cle) {
            if (!is_string($cle)) throw new InvalidArgumentException("État d'avant illisible.");
        }
        $sortie['jour'] = $recu['jour'];
    }
    if (array_key_exists('applis', $recu)) {
        if (!is_array($recu['applis']) || !array_is_list($recu['applis'])) throw new InvalidArgumentException("État d'avant illisible.");
        foreach ($recu['applis'] as $cle) {
            if (!is_string($cle)) throw new InvalidArgumentException("État d'avant illisible.");
        }
        $sortie['applis'] = applis_canoniques($recu['applis']);
    }
    if (array_key_exists('reglages', $recu)) {
        // Les clés d'appli reçues, même celles dont le réglage canonique est
        // vide (« {} » = tout ouvert) : c'est pour ELLES qu'on compare.
        $brut = $recu['reglages'];
        if (!is_array($brut) || ($brut !== [] && array_is_list($brut))) throw new InvalidArgumentException("État d'avant illisible.");
        $sortie['reglages'] = [];
        foreach ($brut as $cle => $reglage) {
            if (!is_string($cle) || !appli_connue($cle)) throw new InvalidArgumentException("État d'avant illisible.");
            if (!is_array($reglage) || ($reglage !== [] && array_is_list($reglage))) throw new InvalidArgumentException("État d'avant illisible.");
            // « {} » : tout ouvert — aussi pour une appli sans réglage (Anzan).
            $canon = $reglage === [] ? [] : reglages_recus([$cle => $reglage], []);
            $sortie['reglages'][$cle] = reglage_canonique($canon[$cle] ?? []);
        }
    }
    return $sortie;
}

// La liste des applis d'une classe, dans l'ordre du catalogue, sans
// doublon ni inconnue — la même forme pour la page et pour la base.
function applis_canoniques(array $liste): array
{
    $sortie = [];
    foreach (array_keys(CATALOGUE_APPLIS) as $cle) {
        if (in_array($cle, $liste, true)) $sortie[] = $cle;
    }
    return $sortie;
}

function reglage_canonique(array $reglage): array
{
    ksort($reglage);
    return $reglage;
}

// La page croit-elle encore ce que la ligne contient ? Comparé sous le
// verrou de la ligne (classes.modifier), seulement sur ce que « avant »
// nomme : la liste des applis si elle est donnée, et, appli par appli, les
// réglages donnés — ceux des autres applis ne comptent pas. $ajouts : les
// colonnes eleves.ajouts des élèves de la classe (ajouts_de_la_classe, lot
// B3) — la liste du jour se compare telle que la classe la voit. null : la
// règle du B2 (correctif B3, point 2 de Codex : pendant le dépôt FTP, un
// api/prof.php encore en B2 appelle cette fonction avec deux arguments — il
// doit marcher, pas répondre 500).
function meme_etat_de_classe(array $avant, array $ligne, ?array $ajouts = null): bool
{
    if (array_key_exists('applis', $avant)) {
        if ($avant['applis'] !== applis_canoniques(explode(',', (string)($ligne['applis'] ?? '')))) return false;
    }
    if (array_key_exists('reglages', $avant)) {
        $actuels = reglages_de_classe($ligne);
        foreach ($avant['reglages'] as $cle => $reglage) {
            if ($reglage !== reglage_canonique($actuels[$cle] ?? [])) return false;
        }
    }
    if (array_key_exists('jour', $avant)) {
        if ($avant['jour'] !== jour_de_classe($ligne, $ajouts)) return false;
    }
    return true;
}

// ------------------------------------------- la liste du jour (lot B2, 21/11/2026)
//
// DEPUIS LE 24/12/2026 (choix de Gwenaël) : « Le travail du jour ». La liste
// n'a plus d'ordre ni de porte Mes cours : ce sont les applis qu'il COCHE dans
// Ma classe › Réglages, parmi celles que le catalogue marque « seance_du_jour »
// (six). L'élève les voit par un point « À faire » sur le rond tant qu’elles ne sont pas
// finies (seance_finie, plus haut), et Solèy peut attendre qu'elles le soient
// (ouverture 7). Liste vide, ou « @aucun » d'une classe réglée avant : pas de
// carte ; il n'y a plus de mode automatique. Ce qui suit raconte le bloc
// d'avant ; restent vrais : où c'est rangé, le PIÈGE, « @aucun », les portes
// possibles, et l'absence de réécriture croisée.
//
// Choix de Gwenaël (planches B2, questions à choix du 21/11) : dans « Ma
// classe › Réglages », il choisit par classe ce que le grand bouton de Mon
// espace propose aujourd'hui — « D'abord / Puis / Puis », une à trois portes
// ouvertes à la classe, Mes cours toujours en dernier. Rien n'est verrouillé :
// la liste dit seulement quel bouton s'affiche en haut de l'espace de l'élève.
// Sans liste, le mode automatique du lot B1.
//
// Rangé dans classes.reglages, à côté des réglages des applis, sous la clé
// « jour » (ce n'est pas une appli : reglages_lus la saute) — aucune
// migration :
//
//     {"jour": ["defi-tables", "splat", "cours"], "splat": {"mondes": [1, 2]}}
//
// Liste vide = automatique : rien d'écrit.
//
// PIÈGE (gardé par un test) : reglages_lus ne rend que les réglages des applis,
// et reglages_recus repart de là. Toute réécriture de la colonne (régler les
// mondes de SPLAT!…) doit donc REMETTRE la liste — classes.modifier le fait
// sous le verrou, depuis la ligne relue (reglages_pour_la_base).
//
// Lot B3 « Aujourd'hui : Aucun, et les portes de quelques élèves » (21/11/2026,
// décisions de Gwenaël après son groupe mixte 4e/3e, où chaque élève a SES
// chapitres) :
//
//  1. « Aucun » — pas de bloc « Aujourd'hui » pour la classe. Rangé comme une
//     liste d'une seule clé RÉSERVÉE : {"jour": ["@aucun"]}. La liste garde
//     ainsi partout la même forme (trois chaînes au plus) : « avant », le 409,
//     tableau, la réponse à l'élève, la copie de l'onglet. « @aucun » n'est pas
//     une appli et ne peut pas le devenir (un test : aucune clé du catalogue ne
//     commence par « @ ») ; seule, elle est acceptée ; mêlée à autre chose, 400.
//
//  2. Les PORTES POSSIBLES d'une classe = celles de la classe, plus celles
//     qu'au moins un de ses élèves a en plus (eleves.ajouts). Mes cours est une
//     porte quand un chapitre est ouvert à la classe, ou à un élève en plus
//     (portes_du_jour). L'élève, lui, ne reçoit que SES portes
//     (jour_de_l_eleve) : il saute les autres étapes, sans apprendre ce que
//     les autres ont ; s'il ne lui en reste aucune, sa liste est vide et il a
//     le mode automatique.
//
//  3. PAS DE RÉÉCRITURE CROISÉE (voulu) : quand eleves.acces retire une porte
//     au dernier élève qui l'avait, la ligne de la classe n'est pas réécrite —
//     pas de second verrou, pas d'interblocage. L'étape disparaît à la LECTURE
//     (plus personne ne l'a) et revient si la porte est redonnée à un élève…
//     tant que la classe n'a pas été réécrite entre-temps : toute écriture de
//     classes.modifier range la liste telle qu'elle se voit à ce moment-là
//     (correctif B2, point 2).

const JOUR_MAX = 8;
const JOUR_AUCUN = '@aucun';

function jour_sans_bloc(array $jour): bool
{
    return $jour === [JOUR_AUCUN];
}

// Correctif B3 (relecture Codex, point 4) : « Mes cours » n'est une porte que
// si au moins un chapitre est VRAIMENT affichable — ouvert, avec une fiche
// ou son Entraînement brevet ouverts (cours_ouverts_a_l_eleve, la règle même
// de ce que l'élève voit). Avant, un chapitre ouvert dont toutes les fiches
// étaient fermées comptait : la liste proposait Mes cours, l'élève n'y
// trouvait rien et sautait l'étape. $reglage : un réglage « cours »
// ({chapitres, sans, avec}).
function cours_affichable(array $reglage): bool
{
    return ($reglage['chapitres'] ?? []) !== [] && cours_ouverts_a_l_eleve($reglage) !== [];
}

// Les portes possibles d'une classe pour la liste du jour, dans l'ordre du
// catalogue. $applis : les clés des applis de la classe ; $reglages : ses
// réglages (reglages_lus) ; $enPlus : les clés que des élèves ont en plus
// (portes_des_ajouts).
function portes_du_jour(array $applis, array $reglages, array $enPlus): array
{
    $applis = array_map('trim', $applis);
    $portes = [];
    foreach (array_keys(CATALOGUE_APPLIS) as $cle) {
        if (!appli_du_jour($cle)) continue;
        $parClasse = in_array($cle, $applis, true) && ($cle !== 'cours' || cours_affichable($reglages['cours'] ?? []));
        if ($parClasse || in_array($cle, $enPlus, true)) $portes[] = $cle;
    }
    return $portes;
}

// Les portes d'une classe par sa ligne (SELECT * : la colonne peut manquer).
// $ajouts : les colonnes eleves.ajouts de ses élèves (ajouts_de_la_classe) ;
// [] = les portes de la classe seule, sans celles de quelques élèves.
function portes_de_classe(array $classe, array $ajouts): array
{
    return portes_du_jour(explode(',', (string)($classe['applis'] ?? '')), reglages_de_classe($classe),
        portes_des_ajouts($ajouts, $classe));
}

// Les clés que les élèves d'une classe ont EN PLUS, à partir de leurs colonnes
// eleves.ajouts (lues par ajouts_lus : une appli fermée, un ajout abîmé ne
// comptent pas). Un ajout « cours » ne compte que si l'un de ses chapitres est
// affichable avec les fiches fermées et ouvertes de la CLASSE ($classe : sa
// ligne, ou la ligne qu'elle aura après l'écriture), comme pour l'élève
// (cours_de_classe_et_ajout).
function portes_des_ajouts(array $colonnes, array $classe): array
{
    $coursClasse = reglages_de_classe($classe)['cours'] ?? [];
    $cles = [];
    foreach ($colonnes as $json) {
        if ($json === null || $json === '') continue;
        foreach (ajouts_lus((string)$json) as $cle => $ajout) {
            if ($cle === 'cours' && !cours_affichable(['chapitres' => $ajout['chapitres'] ?? []]
                + array_intersect_key($coursClasse, ['sans' => true, 'avec' => true]))) continue;
            $cles[$cle] = true;
        }
    }
    return array_keys($cles);
}

// Lues en base : les colonnes eleves.ajouts des élèves de la classe. Une
// lecture simple, SANS verrou sur les lignes des élèves : dans classes.modifier
// elle se fait sous le verrou de la classe, et eleves.acces ne verrouille que
// l'élève — aucun ordre de verrous à tenir. Sur MySQL, c'est la première
// lecture cohérente de la transaction (ajouts_disponibles est demandé AVANT
// la transaction) : l'instantané part d'après le verrou.
function ajouts_de_la_classe(PDO $pdo, int $classeId): array
{
    if (!ajouts_disponibles($pdo)) return [];
    $requete = $pdo->prepare('SELECT ajouts FROM eleves WHERE classe_id = ? AND ajouts IS NOT NULL');
    $requete->execute([$classeId]);
    $colonnes = $requete->fetchAll(PDO::FETCH_COLUMN);
    $requete->closeCursor();
    return $colonnes;
}

// Les portes d'UN élève, à partir de ce qu'il voit (acces_de_l_eleve) : ses
// applis ; Mes cours seulement s'il a un chapitre affichable.
function portes_de_l_eleve(array $acces): array
{
    return array_values(array_filter($acces['applis'] ?? [],
        fn($cle) => appli_du_jour($cle) && ($cle !== 'cours' || cours_affichable($acces['reglages']['cours'] ?? []))));
}

// Correctif B3 (Codex, points 1, 4 et 6) : ce que la carte « Aujourd'hui » du
// professeur reçoit, calculé ICI (la page ne recopie pas la règle) : les
// portes possibles (« portes » : la classe et quelques élèves) et celles de
// la classe seule (« portes_classe » : sans compte, et le mode automatique).
function portes_pour_la_page(array $classe, array $ajouts): array
{
    return ['portes' => portes_de_classe($classe, $ajouts), 'portes_classe' => portes_de_classe($classe, [])];
}

// La même chose relue en base dans UN instantané (la ligne de la classe et
// les ajouts de ses élèves, qui ont coexisté) : pour eleves.acces, APRÈS son
// écriture — une lecture, sans verrou, hors de la transaction de l'élève (pas
// de réécriture croisée, pas de second verrou). null : classe disparue.
function portes_pour_la_page_en_base(PDO $pdo, int $classeId): ?array
{
    instantane_ouvrir($pdo);
    try {
        $requete = $pdo->prepare('SELECT * FROM classes WHERE id = ?');
        $requete->execute([$classeId]);
        $ligne = $requete->fetch();
        $requete->closeCursor();
        $portes = $ligne === false ? null : portes_pour_la_page($ligne, ajouts_de_la_classe($pdo, $classeId));
    } finally {
        instantane_fermer($pdo);
    }
    return $portes;
}

// La valeur rangée sous « jour », TELLE QUELLE : le JSON est lu en gardant ses
// objets comme objets (correctif B3, Codex point 9 — json_decode(…, true)
// faisait de {"0": "@aucun"} une liste, qui éteignait le bloc). null : pas de
// clé « jour » (ou une colonne illisible).
function jour_json(?string $json): mixed
{
    if ($json === null || $json === '') return null;
    $brut = json_decode($json, false);
    return $brut instanceof stdClass && property_exists($brut, 'jour') ? $brut->jour : null;
}

// La liste CANONIQUE d'une classe (correctif B3, Codex point 8) : la même pour
// tous ceux qui la lisent, AVANT toute réduction aux portes — des clés
// d'applis ouvertes au catalogue, sans doublon, les trois premières, Mes cours
// seulement en dernier. Chacun (la classe, chaque élève) n'en garde ensuite
// que ses portes, dans le même ordre : la liste d'un élève est toujours une
// partie de celle que voit le professeur, et une quatrième étape ne remonte
// jamais. « Aucun » (exactement ["@aucun"]) passe tel quel.
function jour_canonique(?string $json): array
{
    $jour = jour_json($json);
    if (!is_array($jour)) return [];   // un objet JSON n'est pas une liste
    if (jour_sans_bloc($jour)) return [JOUR_AUCUN];
    $liste = [];
    foreach ($jour as $cle) {
        if (count($liste) >= JOUR_MAX) break;
        if (!is_string($cle) || !appli_du_jour($cle) || in_array($cle, $liste, true)) continue;
        $liste[] = $cle;
    }
    return $liste;
}

// Lecture INDULGENTE (ce qui sort de la base) : la liste canonique, réduite
// aux portes données, dans son ordre. Une porte que plus personne n'a sort de
// la liste ici. « Aucun » passe tel quel.
function jour_lu(?string $json, array $portes): array
{
    $liste = jour_canonique($json);
    if (jour_sans_bloc($liste)) return $liste;
    $portes = array_map('trim', $portes);
    return array_values(array_filter($liste, fn($cle) => in_array($cle, $portes, true)));
}

// La liste du jour d'une classe par sa ligne de la base (SELECT * : la colonne
// peut manquer tant que migrer.php n'a pas été ouvert). $ajouts : les colonnes
// eleves.ajouts de ses élèves (ajouts_de_la_classe) — les étapes que seuls
// quelques élèves ont restent. null : la règle du B2 (les applis de la classe
// seulement) — pour un api/*.php encore en B2 pendant le dépôt FTP (correctif
// B3, Codex point 2) ; tout le code du lot passe ses ajouts (un test le garde).
function jour_de_classe(array $classe, ?array $ajouts = null): array
{
    $json = isset($classe['reglages']) ? (string)$classe['reglages'] : null;
    if ($ajouts === null) return jour_lu($json, explode(',', (string)($classe['applis'] ?? '')));
    return jour_lu($json, portes_de_classe($classe, $ajouts));
}

// Ce que reçoit UN élève : la liste canonique de sa classe réduite à SES
// portes ($acces : acces_de_l_eleve). Il n'apprend rien des portes des autres :
// une étape qu'il n'a pas n'est pas dans sa réponse. « Aucun » passe tel quel.
function jour_de_l_eleve(array $classe, array $acces): array
{
    return jour_lu(isset($classe['reglages']) ? (string)$classe['reglages'] : null, portes_de_l_eleve($acces));
}

// Les séances cochées qui valent pour cet élève : rien pour « Aucun » ; Solèy
// fermé à la main n'est pas à faire (l'élève ne peut pas l'ouvrir).
function seances_du_jour_de_l_eleve(array $classe, array $acces): array
{
    $jour = jour_de_l_eleve($classe, $acces);
    if (jour_sans_bloc($jour)) return [];
    return soley_ouverture($acces) === SOLEY_MANUEL_FERME ? array_values(array_diff($jour, ['soley'])) : $jour;
}

// Correctif B3 (Codex, point 3) : une page professeur d'AVANT ce lot (pas de
// « avant.portes ») ne sait montrer ni « Aucun » ni une étape que seuls
// quelques élèves ont : elle les retire de son brouillon sans le dire, et
// enregistrer remplacerait la liste par ce qu'elle a cru voir. Vrai quand la
// liste que la classe voit ($vue) est de celles-là : le serveur demande alors
// de recharger la page. Les listes ordinaires (des portes de la classe)
// restent permises à une page du B2.
function jour_hors_d_une_page_b2(array $vue, array $portesClasse): bool
{
    return jour_sans_bloc($vue) || array_diff($vue, $portesClasse) !== [];
}

// Ce que le professeur envoie (classes.modifier) : lecture STRICTE, rien n'est
// arrangé en silence. $portes : les portes possibles de la classe APRÈS
// l'écriture ; null = la forme seulement (avant le verrou : les portes se
// vérifient sous le verrou, après « avant »). « Aucun » : ["@aucun"], seule.
function jour_recu(mixed $recu, ?array $portes): array
{
    if (!is_array($recu) || !array_is_list($recu)) throw new InvalidArgumentException("Liste du jour illisible.");
    if (count($recu) > JOUR_MAX) throw new InvalidArgumentException("Trop d’applis dans la liste du jour.");
    if (jour_sans_bloc($recu)) return [JOUR_AUCUN];
    $portes = $portes === null ? null : array_map('trim', $portes);
    $liste = [];
    foreach ($recu as $cle) {
        if (!is_string($cle)) throw new InvalidArgumentException("Liste du jour illisible.");
        if ($cle === JOUR_AUCUN) throw new InvalidArgumentException("« Aucun » ne se mêle pas à une liste.");
        if (!appli_du_jour($cle) || ($portes !== null && !in_array($cle, $portes, true))) throw new InvalidArgumentException("Activité pas ouverte à la classe.");
        if (in_array($cle, $liste, true)) throw new InvalidArgumentException("Activité en double.");
        $liste[] = $cle;
    }
    return $liste;
}

// Une liste réduite aux portes qui restent (classes.modifier, quand une porte
// ferme) ; « Aucun » n'est jamais taillé.
function jour_taille(array $jour, array $portes): array
{
    if (jour_sans_bloc($jour)) return $jour;
    return array_values(array_filter($jour, fn($cle) => in_array($cle, $portes, true)));
}

// La page était-elle en retard sur les portes ? Les étapes de la liste reçue
// que la carte croyait possibles (« avant.portes ») et qui ne le sont plus
// sous le verrou ($portes) : une porte retirée ailleurs au dernier élève qui
// l'avait, le dernier chapitre fermé… Non vide = 409 avec l'état vrai, au lieu
// d'un 400 qui se répéterait (comme le point 1 du correctif B2 pour les applis
// de la classe). Sans « avant.portes » (une page d'avant ce lot), rien n'est
// périmé. Correctif B3 (suggestion 16 de Codex) : $apres, les portes APRÈS
// l'écriture — une étape qui le redevient (le même appel rouvre l'appli à la
// classe et la choisit) n'est pas périmée : la demande est valable.
function portes_perimees(array $jour, ?array $avant, array $portes, array $apres = []): array
{
    if ($avant === null || !array_key_exists('portes', $avant) || jour_sans_bloc($jour)) return [];
    return array_values(array_diff(array_intersect(array_filter($jour, 'is_string'), $avant['portes']), $portes, $apres));
}

// La liste telle qu'elle est RANGÉE (sans rien filtrer) : sert seulement à
// savoir si la colonne doit être réécrite pour dire la liste effective.
// Correctif B3 (Codex, point 9) : rendue TELLE QUELLE, objet ou valeur fausse
// compris — une clé « jour » de forme invalide ({"0": …}, null, un texte) ne
// vaut jamais une liste, et la prochaine écriture de la classe la nettoie,
// même quand sa valeur effective est vide. [] : pas de clé « jour ».
function jour_brut(?string $json): mixed
{
    if ($json === null || $json === '') return [];
    $brut = json_decode($json, false);
    return $brut instanceof stdClass && property_exists($brut, 'jour') ? $brut->jour : [];
}

// La valeur de la colonne : les réglages des applis, et la liste du jour
// devant (rien quand les deux sont vides). $controle : le prochain contrôle de
// la classe (controle_lu), rangé dans la même colonne ; qui réécrit la
// colonne le redonne ici, sinon il se perd.
function reglages_pour_la_base(array $reglages, array $jour, ?array $controle = null): ?string
{
    $tout = ($jour === [] ? [] : ['jour' => array_values($jour)])
        + ($controle === null ? [] : ['controle' => $controle]) + $reglages;
    return $tout === [] ? null : json_encode($tout, JSON_UNESCAPED_UNICODE);
}

// ---------------------------------------------------- le prochain contrôle
//
// « Mon prochain contrôle » (24/12/2026, choix de Gwenaël) : une date et les
// chapitres à revoir, UN contrôle par classe, choisis par le propriétaire
// (classes.controle). Rangé dans classes.reglages sous « controle » :
//
//     {"controle": {"jour": "2027-01-12", "chapitres": ["4e-TRI", "4e-PUI"]}}
//
// Rien à effacer le lendemain : passé son jour (heure de La Réunion), il n'est
// plus rendu à personne. L'élève ne reçoit que les chapitres qu'il voit ; s'il
// n'en voit aucun (un groupe mixte 4e/3e), le contrôle n'est pas pour lui.
const CONTROLE_CHAPITRES_MAX = 12;

function controle_jour_valide(mixed $jour): bool
{
    if (!is_string($jour) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D', $jour, $m)) return false;
    return checkdate((int)$m[2], (int)$m[3], (int)$m[1]);
}

// Lecture INDULGENTE (la base) : null si la date est fausse ou si plus aucun
// chapitre n'existe au catalogue.
function controle_lu(?string $json): ?array
{
    if ($json === null || $json === '') return null;
    $brut = json_decode($json, true);
    $controle = is_array($brut) ? ($brut['controle'] ?? null) : null;
    if (!is_array($controle) || !controle_jour_valide($controle['jour'] ?? null)) return null;
    $chapitres = cours_liste_lue('chapitres', $controle['chapitres'] ?? null);
    return $chapitres === null ? null : ['jour' => $controle['jour'], 'chapitres' => array_slice($chapitres, 0, CONTROLE_CHAPITRES_MAX)];
}

// Celui de la classe, tant que son jour n'est pas passé.
function controle_de_classe(array $classe, string $aujourdhui): ?array
{
    $controle = controle_lu(isset($classe['reglages']) ? (string)$classe['reglages'] : null);
    return $controle === null || $controle['jour'] < $aujourdhui ? null : $controle;
}

// Celui d'UN élève : seulement ses chapitres ($cours : cours_de_l_eleve).
function controle_de_l_eleve(array $classe, array $cours, string $aujourdhui): ?array
{
    $controle = controle_de_classe($classe, $aujourdhui);
    if ($controle === null) return null;
    $siens = array_values(array_intersect($controle['chapitres'], array_column($cours, 'id')));
    return $siens === [] ? null : ['jour' => $controle['jour'], 'chapitres' => $siens];
}

// Ce que le professeur envoie : lecture STRICTE. null : retirer le contrôle.
function controle_recu(mixed $recu, string $aujourdhui): ?array
{
    if ($recu === null) return null;
    if (!is_array($recu)) throw new InvalidArgumentException("Contrôle illisible.");
    if (!controle_jour_valide($recu['jour'] ?? null)) throw new InvalidArgumentException("Choisis la date du contrôle.");
    if ($recu['jour'] < $aujourdhui) throw new InvalidArgumentException("Cette date est déjà passée.");
    if ($recu['jour'] > date('Y-m-d', strtotime($aujourdhui . ' +1 year'))) throw new InvalidArgumentException("Cette date est trop loin.");
    $chapitres = cours_liste_recue('chapitres', $recu['chapitres'] ?? null);
    if ($chapitres === []) throw new InvalidArgumentException("Choisis au moins un chapitre à revoir.");
    if (count($chapitres) > CONTROLE_CHAPITRES_MAX) throw new InvalidArgumentException("Douze chapitres au plus.");
    return ['jour' => $recu['jour'], 'chapitres' => $chapitres];
}

// ---------------------------------------------------- ce qu'un élève a EN PLUS
//
// Lot « Qui voit quoi » (22/10/2026, demande de Gwenaël : « ouvrir Anzan à
// une élève, un monde de SPLAT! en plus à quelques-uns »). La règle, décidée
// par lui : ce qu'un élève voit = ce que voit sa classe + ce qu'on lui a donné
// EN PLUS. On n'enlève jamais à un élève ce que sa classe a ; pour un élève on
// ne peut qu'ajouter. Rangé dans eleves.ajouts (JSON, vide pour tout le
// monde au départ) :
//
//     {"coffres": {}}                        Coffres magiques entière, en plus
//     {"splat": {"mondes": [3]}}             le monde 3 de SPLAT! en plus
//     {"coffres": {}, "splat": {"mondes": [3, 4]}}
//     {"cours": {"chapitres": ["4e-PUI", "3e-PYT"]}}   des chapitres du livret
//                                                     (lot « cours-appli-3 »)
//
// Une clé = une appli ouverte du catalogue ; « {} » = l'appli entière ; une
// liste (mondes, niveaux, opérations) = ces numéros EN PLUS de ceux de la
// classe — seuls les réglages « liste de numéros » déclarés par l'appli sont
// acceptés, jamais un réglage booléen (les records de Défi tables suivent la
// classe). Un ajout reste rangé même quand la classe finit par avoir la même
// chose (D4) : tant que la classe l'a, il ne se voit pas ; si elle le referme
// un jour, l'élève le garde.
//
// Le serveur CALCULE « classe + ajouts » (acces_de_l_eleve) et le rend à
// l'élève sous les noms qui existent déjà, « applis » et « reglages » : l'espace
// élève, SPLAT!, Défi tables et Coffres n'ont rien à changer, ils reçoivent la
// liste et les mondes de l'élève sans savoir d'où ça vient. Une seule règle,
// ici, testée une fois.

// La colonne eleves.ajouts existe-t-elle ? Elle arrive par migrer.php. Tant
// qu'elle manque, tout se lit « rien en plus » et seule l'action du professeur
// (eleves.acces) répond « mise à niveau à faire » — comme les mondes en 10/2026.
function ajouts_disponibles(PDO $pdo): bool
{
    static $vu = [];
    $cle = spl_object_id($pdo);
    if (!array_key_exists($cle, $vu)) $vu[$cle] = colonne_existe($pdo, 'eleves', 'ajouts');
    return $vu[$cle];
}

// Les réglages « liste de numéros » qu'une appli déclare (ce qui peut se
// donner par élève) : ['mondes' => 6] pour SPLAT!, rien pour Défi tables.
function listes_declarees(string $cle): array
{
    $listes = [];
    foreach (CATALOGUE_APPLIS[$cle]['reglages'] ?? [] as $nom => $defaut) {
        if (is_int($defaut)) $listes[$nom] = $defaut;
    }
    return $listes;
}

// Les applis que le catalogue ouvre vraiment (« disponible » et une adresse) :
// les seules qui puissent être données à une classe ou à un élève.
function appli_ouverte(string $cle): bool
{
    return appli_connue($cle) && (CATALOGUE_APPLIS[$cle]['disponible'] ?? false) && (bool)CATALOGUE_APPLIS[$cle]['url'];
}

// Une appli ouverte qui peut être cochée dans « Le travail du jour » : celles
// dont on sait dire « fini pour aujourd'hui » (« seance_du_jour » au catalogue,
// 24/12/2026, choix de Gwenaël ; la fin : seance_finie). Coffres et Mes
// cours n'en sont pas : une liste déjà rangée qui les nomme les saute à la
// lecture.
function appli_du_jour(string $cle): bool
{
    return appli_ouverte($cle) && (CATALOGUE_APPLIS[$cle]['seance_du_jour'] ?? false) === true;
}

// Ce qui sort de la base : lecture INDULGENTE, mais jamais dans le sens de
// l'ouverture. Une appli inconnue ou fermée, un réglage non déclaré sont
// ignorés ; un réglage déclaré qui est PRÉSENT mais illisible (pas une liste,
// liste vide, numéros hors bornes) fait ignorer l'ajout de cette appli EN
// ENTIER — relu par Codex le 22/10/2026 : avant, « {"coffres":{"niveaux":[2],
// "operations":[9]}} » perdait les opérations, que la règle prenait ensuite
// pour « non nommées », donc toutes ouvertes ; une restriction abîmée devenait
// « tout ouvert ». Un réglage absent, lui, reste « non nommé » (T3). Rend
// [cle => []] pour une appli entière, [cle => [nom => [numéros]]] sinon.
//
// Correctif B3 (relecture Codex, point 9) : le JSON est lu en gardant ses
// objets comme objets. Une liste de numéros ou de chapitres doit être une
// vraie LISTE JSON ; un objet à clés numériques ({"0": "4e-REL"}) à sa place
// est abîmé et fait ignorer l'ajout (avant, il ouvrait le chapitre — et Mes
// cours). Ce que ajouts_pour_la_base écrit n'a jamais cette forme. Gardé du lot
// « Qui voit quoi » (testé) : « [] » vaut « {} », l'appli entière — json_encode
// d'un tableau vide l'écrit ainsi ; l'élève la voit, et la porte se compte de
// la même façon.
function ajouts_lus(?string $json): array
{
    if ($json === null || $json === '') return [];
    $brut = json_decode($json, false);
    if (!$brut instanceof stdClass) return [];
    $sortie = [];
    foreach (get_object_vars($brut) as $cle => $ajoutObjet) {
        if (!is_string($cle) || !appli_ouverte($cle) || !($ajoutObjet instanceof stdClass || $ajoutObjet === [])) continue;
        // Ses champs : une liste JSON reste un tableau PHP, un objet reste un objet.
        $ajoutBrut = $ajoutObjet === [] ? [] : get_object_vars($ajoutObjet);
        // L'appli Cours (lot « cours-appli-3 ») : seulement {"chapitres": [...]}
        // — jamais « {} » (l'appli entière, sans chapitre, n'ouvrirait rien de
        // lisible). Correctif après la relecture Codex (point 1) : la FORME est
        // lue strictement — une seule clé « chapitres », une vraie liste, rien
        // que des textes de la forme d'un chapitre (« 3e-PYT ») ; sinon l'ajout
        // est ignoré EN ENTIER (avant, {"chapitres": {"x": "3e-PYT"}} ou
        // ["3e-PYT", null] ouvraient le chapitre). Un chapitre bien formé qui
        // n'est plus au livret (retiré un jour) est seulement oublié : il ne
        // doit pas emporter les autres chapitres de l'élève. Plus rien de
        // connu : rien.
        if ($cle === 'cours') {
            $chapitres = cours_ajout_lu($ajoutBrut);
            if ($chapitres !== null) $sortie[$cle] = ['chapitres' => $chapitres];
            continue;
        }
        if ($ajoutBrut === []) { $sortie[$cle] = []; continue; }
        $ajout = [];
        foreach (listes_declarees($cle) as $nom => $nombre) {
            if (!array_key_exists($nom, $ajoutBrut)) continue;
            $numeros = [];
            foreach (is_array($ajoutBrut[$nom]) ? $ajoutBrut[$nom] : [] as $numero) {
                if (is_int($numero) && $numero >= 1 && $numero <= $nombre) $numeros[$numero] = $numero;
            }
            // Nommé mais illisible : tout l'ajout de cette appli est ignoré.
            if ($numeros === []) continue 2;
            ksort($numeros);
            $ajout[$nom] = array_values($numeros);
        }
        if ($ajout !== []) $sortie[$cle] = $ajout;
    }
    return $sortie;
}

// L'ajout « cours » d'un élève tel qu'il sort de la base : la liste des
// chapitres connus, ou null s'il est abîmé (forme fausse) ou vide.
function cours_ajout_lu(mixed $ajout): ?array
{
    if (!is_array($ajout) || array_keys($ajout) !== ['chapitres']) return null;
    $liste = $ajout['chapitres'];
    if (!is_array($liste) || $liste === [] || !array_is_list($liste)) return null;
    foreach ($liste as $id) {
        if (!is_string($id) || preg_match(COURS_MOTIF_CHAPITRE, $id) !== 1) return null;
    }
    return cours_liste_lue('chapitres', $liste);
}

// Ce que le professeur envoie (eleves.acces) : lecture STRICTE, et la valeur
// reçue REMPLACE la colonne entière (la fenêtre « Ce que voit Léa » envoie tout
// son état à chaque clic, comme ⚙ Réglages envoie la liste des mondes) — à
// condition que « avant », lu de la même façon, soit encore ce que la colonne
// contient (memes_ajouts, lot 3c). Rien n'est deviné ni arrangé en silence :
// une valeur fausse est refusée avec un message.
function ajouts_recus(mixed $recus): array
{
    if (!is_array($recus) || ($recus !== [] && array_is_list($recus))) {
        throw new InvalidArgumentException("Ajouts illisibles.");
    }
    $sortie = [];
    foreach ($recus as $cle => $ajout) {
        if (!is_string($cle) || !appli_ouverte($cle)) throw new InvalidArgumentException("Application inconnue.");
        if (!is_array($ajout) || ($ajout !== [] && array_is_list($ajout))) throw new InvalidArgumentException("Ajout illisible.");
        // L'appli Cours (lot « cours-appli-3 ») : des chapitres du livret,
        // au moins un, rien d'autre — ni « {} », ni une fiche, ni « sans » /
        // « avec » (les fiches suivent le réglage de la classe).
        if ($cle === 'cours') {
            if (array_keys($ajout) !== ['chapitres']) {
                throw new InvalidArgumentException("Pour un élève, on ouvre des chapitres : coche au moins un chapitre.");
            }
            $chapitres = cours_liste_recue('chapitres', $ajout['chapitres']);
            if ($chapitres === []) throw new InvalidArgumentException("Une liste vide n'ajoute rien : retire plutôt l'activité.");
            $sortie[$cle] = ['chapitres' => $chapitres];
            continue;
        }
        $declares = listes_declarees($cle);
        foreach (array_keys($ajout) as $nom) {
            if (!array_key_exists($nom, $declares)) throw new InvalidArgumentException("Réglage inconnu.");
        }
        // « {} » = l'appli entière. Une liste est rangée telle quelle (triée,
        // sans doublon), même complète : « tous les niveaux » n'est pas
        // « Coffres entière » — les opérations, elles, suivent la classe.
        $nouveau = [];
        foreach ($declares as $nom => $nombre) {
            if (!array_key_exists($nom, $ajout)) continue;
            $liste = $ajout[$nom];
            if (!is_array($liste) || !array_is_list($liste)) throw new InvalidArgumentException(libelle_liste($nom, 'illisible'));
            $numeros = [];
            foreach ($liste as $numero) {
                if (!is_int($numero) || $numero < 1 || $numero > $nombre) {
                    throw new InvalidArgumentException(libelle_liste($nom, 'inconnu'));
                }
                $numeros[$numero] = $numero;
            }
            if ($numeros === []) throw new InvalidArgumentException("Une liste vide n'ajoute rien : retire plutôt l'activité.");
            ksort($numeros);
            $nouveau[$nom] = array_values($numeros);
        }
        $sortie[$cle] = $nouveau;
    }
    return $sortie;
}

// Deux ajouts disent-ils la même chose ? Lot 3c (relecture Codex du 22/10/2026)
// : la page envoie avec chaque clic l'état qu'elle croit rangé (« avant »), et
// le serveur n'écrit que si c'est encore celui de la colonne — sinon un onglet
// en retard rouvrait un monde retiré ailleurs. La comparaison se fait sur la
// forme CANONIQUE : les deux côtés sortent de ajouts_lus() / ajouts_recus()
// (numéros triés, sans doublon, listes vides et applis fermées déjà écartées),
// il ne reste qu'à ranger les clés — l'ordre des applis et des réglages est
// indifférent, « {"splat":{},"coffres":{}} » vaut « {"coffres":{},"splat":{}} ».
function memes_ajouts(array $a, array $b): bool
{
    return ajouts_canoniques($a) === ajouts_canoniques($b);
}

function ajouts_canoniques(array $ajouts): array
{
    ksort($ajouts);
    foreach ($ajouts as &$ajout) ksort($ajout);
    unset($ajout);
    return $ajouts;
}

// Les ajouts en JSON : toujours un objet (« {} » pour « rien », et « {} » pour
// une appli entière — jamais « [] », que la page lirait comme une liste).
function ajouts_json(array $ajouts): object
{
    $objet = new stdClass();
    foreach ($ajouts as $cle => $ajout) {
        $objet->$cle = $ajout === [] ? new stdClass() : $ajout;
    }
    return $objet;
}

// Ce qui s'écrit dans la colonne : NULL quand il n'y a rien en plus.
function ajouts_pour_la_base(array $ajouts): ?string
{
    return $ajouts === [] ? null : json_encode(ajouts_json($ajouts), JSON_UNESCAPED_UNICODE);
}

// LA règle « classe + ajouts », à un seul endroit. Reçoit la ligne de la
// classe (applis, reglages — la colonne peut manquer) et la colonne ajouts de
// l'élève (peut manquer aussi : null). Rend ['applis' => [...clés, dans
// l'ordre du catalogue], 'reglages' => [...]] :
//
//  1. applis = les applis ouvertes de la classe ∪ les clés des ajouts ;
//  2. pour chaque appli du résultat et chaque réglage « liste » qu'elle
//     déclare, ouverts pour l'élève = ouverts par la classe ∪ la liste de
//     l'ajout, où « ouverts par la classe » = sa liste (ou tous si rien n'est
//     écrit) si la classe a l'appli, aucun sinon. Un ajout « {} » (l'appli
//     entière) ouvre tout ; une appli qui ne vient que d'un ajout ouvre tout
//     ce que l'ajout ne nomme pas (un ajout n'a jamais rien fermé).
//     « Tous » = rien d'écrit dans reglages, la convention d'aujourd'hui.
//  3. Les réglages booléens (records) et les nombres suivent la classe
//     telle quelle.
//  4. Lot 1 « la séance » (12/11/2026) : les réglages « choix » (minutes et
//     palier de Défi calcul) suivent la classe, SAUF ceux que le professeur
//     a donnés à CET élève ($reglagesEleveJson, la colonne
//     eleves.reglages_eleve) : le choix de l'élève l'emporte, même s'il est
//     le défaut (il est alors écrit, pour l'emporter sur la classe).
function acces_de_l_eleve(array $classe, ?string $ajoutsJson, ?string $reglagesEleveJson = null): array
{
    $propres = reglages_eleve_lus($reglagesEleveJson);
    $clesClasse = array_column(applis_de_classe((string)($classe['applis'] ?? '')), 'cle');
    $reglagesClasse = reglages_de_classe($classe, true);
    $ajouts = ajouts_lus($ajoutsJson);
    $applis = [];
    $reglages = [];
    foreach (array_keys(CATALOGUE_APPLIS) as $cle) {
        $parClasse = in_array($cle, $clesClasse, true);
        $parAjout = array_key_exists($cle, $ajouts);
        if (!$parClasse && !$parAjout) continue;
        $applis[] = $cle;
        $reglage = [];
        foreach (listes_declarees($cle) as $nom => $nombre) {
            // null = tous ; une liste = ceux-là seulement.
            $ouverts = $parClasse ? ($reglagesClasse[$cle][$nom] ?? null) : [];
            if ($parAjout) {
                $ajout = $ajouts[$cle];
                if ($ajout === []) $ouverts = null;
                elseif (!array_key_exists($nom, $ajout)) $ouverts = $parClasse ? $ouverts : null;
                elseif ($ouverts !== null) $ouverts = liste_lue(array_merge($ouverts, $ajout[$nom]), $nombre);
            }
            if ($ouverts !== null && $ouverts !== []) $reglage[$nom] = $ouverts;
        }
        foreach ($reglagesClasse[$cle] ?? [] as $nom => $valeur) {
            if (is_bool($valeur) || is_int($valeur)) $reglage[$nom] = $valeur;
        }
        if ($cle === 'cours') $reglage += cours_de_classe_et_ajout($classe, $parClasse, $ajouts['cours'] ?? null);
        foreach ($propres[$cle] ?? [] as $nom => $valeur) $reglage[$nom] = $valeur;
        if ($reglage !== []) $reglages[$cle] = $reglage;
    }
    return ['applis' => $applis, 'reglages' => $reglages];
}

// L'appli Cours (lot « cours-appli-3 », 14/11/2026, choix de Gwenaël : « En
// plus pour quelques élèves », comme SPLAT! et Coffres). Rend le réglage
// « cours » de l'élève : chapitres = ceux de la classe (si elle a l'appli)
// ∪ ceux de son ajout, dans l'ordre du livret ; « sans » et « avec » = ceux
// de la CLASSE, qui valent aussi pour les chapitres ouverts en plus (une
// fiche fermée à la classe l'est pour tous ; une fiche du nouveau programme
// ne s'ouvre qu'en la cochant pour la classe — décision du chef, réversible :
// un ajout n'ouvre que des chapitres). Quand la classe n'a pas l'appli (ses
// élèves « en plus » seulement), ses chapitres ne comptent pas, mais ses
// fiches fermées et ouvertes, gardées dans classes.reglages, si.
function cours_de_classe_et_ajout(array $classe, bool $parClasse, ?array $ajout): array
{
    $brut = reglages_de_classe($classe)['cours'] ?? [];
    $chapitres = array_merge($parClasse ? ($brut['chapitres'] ?? []) : [], $ajout['chapitres'] ?? []);
    $sortie = [];
    $liste = cours_liste_lue('chapitres', $chapitres);
    if ($liste !== null) $sortie['chapitres'] = $liste;
    foreach (['sans', 'avec'] as $nom) {
        if (isset($brut[$nom])) $sortie[$nom] = $brut[$nom];
    }
    return $sortie;
}

// Ce que le professeur reçoit pour chaque élève (tableau, eleves.acces) : les
// clés et les réglages calculés — ni code ni donnée d'élève.
// Correctif B3 (relecture Codex, point 4) : et ses portes pour la liste du
// jour (portes_de_l_eleve) — la carte « Aujourd'hui » compte avec elles, sans
// recopier en JavaScript la règle de Mes cours (un chapitre affichable).
function acces_json(array $acces): array
{
    return ['applis' => $acces['applis'], 'reglages' => reglages_json($acces['reglages']), 'portes' => portes_de_l_eleve($acces)];
}

// ------------------------------------------- réglages d'un élève (lot 1 « la séance »)
//
// Lot 1 « la séance » (12/11/2026, planche 7 validée par Gwenaël) : pour
// quelques élèves, une autre durée de séance ou un autre palier que ceux de
// la classe (« Autrement pour quelques élèves »). Rangés à part, dans
// eleves.reglages_eleve — PAS dans eleves.ajouts : un ajout ouvre l'appli à
// l'élève, un réglage ne fait que la régler. {"defi-calcul": {"minutes": 15,
// "etage": 1}} : seulement des réglages « choix » déclarés, avec une de
// leurs valeurs. Écrit seulement par le propriétaire de la classe
// (eleves.reglages), avec le même « avant » (409) que eleves.acces.

// La colonne eleves.reglages_eleve existe-t-elle ? Elle arrive par
// migrer.php ; tant qu'elle manque, aucun élève n'a de réglage à lui.
function reglages_eleve_disponibles(PDO $pdo): bool
{
    static $vu = [];
    $cle = spl_object_id($pdo);
    if (!array_key_exists($cle, $vu)) $vu[$cle] = colonne_existe($pdo, 'eleves', 'reglages_eleve');
    return $vu[$cle];
}

// La colonne lue (jamais d'erreur) : ce qui est déclaré et valide, le reste
// ignoré ; rangé appli par appli dans l'ordre du catalogue, réglage par
// réglage dans l'ordre de la déclaration.
function reglages_eleve_lus(?string $json): array
{
    if ($json === null || $json === '') return [];
    $brut = json_decode($json, true);
    if (!is_array($brut)) return [];
    $sortie = [];
    foreach (array_keys(CATALOGUE_APPLIS) as $cle) {
        if (!isset($brut[$cle]) || !is_array($brut[$cle])) continue;
        // (Lot K1b : l'ancien « palier » de Défi calcul, relu sous « etage ».)
        $brut[$cle] = reglages_anciens_repris($cle, $brut[$cle]);
        $reglage = [];
        foreach (choix_individuels($cle) as $nom => $choix) {
            $valeur = $brut[$cle][$nom] ?? null;
            if (is_int($valeur) && in_array($valeur, $choix, true)) $reglage[$nom] = $valeur;
        }
        if ($reglage !== []) $sortie[$cle] = $reglage;
    }
    return $sortie;
}

// Ce que le professeur envoie (eleves.reglages, et son « avant ») : lecture
// STRICTE — une appli sans réglage « choix », un nom inconnu, une valeur hors
// des choix sont refusés avec un message. « {} » : plus rien pour cet élève.
// Rend la forme canonique (celle de reglages_eleve_lus).
function reglages_eleve_recus(mixed $recus): array
{
    if (!is_array($recus) || ($recus !== [] && array_is_list($recus))) {
        throw new InvalidArgumentException("Réglages de l'élève illisibles.");
    }
    foreach ($recus as $cle => $reglage) {
        $choix = is_string($cle) && appli_connue($cle) ? choix_individuels($cle) : [];
        if ($choix === [] || !is_array($reglage) || ($reglage !== [] && array_is_list($reglage))) {
            throw new InvalidArgumentException("Réglage inconnu.");
        }
        foreach ($reglage as $nom => $valeur) {
            if (!is_string($nom) || !array_key_exists($nom, $choix)) throw new InvalidArgumentException("Réglage inconnu.");
            if (!is_int($valeur) || !in_array($valeur, $choix[$nom], true)) throw new InvalidArgumentException("Valeur hors des choix.");
        }
    }
    return reglages_eleve_lus(json_encode($recus));
}

// Correctif 5e-A (relecture de Codex du 02/12) : une page du professeur
// d'avant le lot 5e-A ne sait montrer que six ceintures — elle affiche un
// réglage « jusqu'à la 5e » (7) comme la 6e. Sans le savoir, elle le
// remplacerait au premier choix. « etages » : le nombre de ceintures que la
// page sait afficher (la page du lot l'envoie) ; absent, six. Vrai quand le
// réglage relu sous le verrou est au-delà, et que la page le change.
const ETAGES_PAGE_SANS_MARQUE = 6;
function etages_de_la_page(mixed $etages): int
{
    return is_int($etages) && $etages >= 1 && $etages <= 99 ? $etages : ETAGES_PAGE_SANS_MARQUE;
}
// (Lot « le jour validé », 04/12/2026 : 7 est le défaut d'une classe, il ne
// s'écrit plus — une classe « jusqu'à la 5e » n'a rien de rangé, une page
// d'avant le lot 5e-A peut donc la régler ; elle n'existe plus ouverte.)
function etage_change_sans_le_voir(array $avant, array $apres, int $etages): bool
{
    $etageAvant = $avant['defi-calcul']['etage'] ?? null;
    $etageApres = $apres['defi-calcul']['etage'] ?? null;
    return is_int($etageAvant) && $etageAvant > $etages && $etageApres !== $etageAvant;
}

// Pour la base : null quand il n'y a rien (la colonne reste vide).
function reglages_eleve_pour_la_base(array $reglages): ?string
{
    return $reglages === [] ? null : json_encode($reglages, JSON_UNESCAPED_UNICODE);
}

function reglages_eleve_json(array $reglages): array|object
{
    return $reglages === [] ? new stdClass() : $reglages;
}
