// Défi calcul — la progression de l'élève (version 13, lot K1b « les bases en
// trois classes », 26/11/2026 : six étages ; version 12 au lot K1 « la carte
// chez l'élève », 25/11/2026 ; le format d'avant datait du lot 2a, 05/10/2026).
//
// Ce fichier ne connaît AUCUN texte ni aucun générateur : seulement les
// codes des modules et leur nombre de niveaux ; la carte (les étages, les
// lignes, les liens « d'abord », l'ordre) lui est donnée par
// defi_calcul_core.js. Il tient le format enregistré, les ÉTOILES (une par
// compétence : un niveau d'un module) et leurs boîtes, la carte de l'élève,
// « Je tente », J'apprends, Mes calculs du jour, les ceintures, la séance,
// la fusion entre deux appareils et le rangement par code sur l'appareil.
//
// Les règles sont celles de « la carte et les clés » (conception du
// 21/11/2026, § 11 et § 12) :
//  - un ÉTAGE par palier, une ceinture par étage ; dans un étage, des
//    lignes, et dans une ligne des étoiles dans l'ordre. L'élève choisit sa
//    ligne ; l'étoile suivante d'une ligne s'ouvre quand celle d'avant a été
//    gagnée ;
//  - une étoile se GAGNE par « Je tente » (6 calculs, 5 justes) ou par
//    J'apprends (le finir la donne), au choix de l'élève ; elle entre alors
//    au début des boîtes et revient le lendemain, puis à 3, 7, 14, 30 et 60
//    jours ;
//  - elle ne BOUGE que dans Mes calculs du jour : juste, elle monte d'une
//    boîte ; les deux calculs faux, elle est PERDUE et se regagne. Nulle
//    part ailleurs une erreur ne compte ;
//  - toutes les étoiles d'un étage : la ceinture, et l'étage suivant. Rien
//    de ce qui est ouvert ne se referme, une ceinture gagnée ne se reprend
//    jamais ;
//  - plus rien n'est imposé après Mes calculs du jour : « Continuer »
//    propose, l'élève choisit.
//
// Copié de defi_tables_mon_parcours.js puis adapté, jamais partagé : Défi
// tables reste intact. Le rangement par code (empreinte SHA-256 salée, purge
// des 90 jours, état de synchronisation) est repris à l'identique, sous les
// clés « mathsgo-defi-calcul-… ».
//
// Tout ce qui est enregistré tient dans des clés courtes : le serveur compte
// les clés à toute profondeur (2 000 au plus) et borne la progression à
// 40 000 octets. Les listes ne comptent pas comme des clés. Aucun prénom sous
// un code, aucun texte libre, aucun calcul en clair.
(function initDefiCalculMonParcours(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHSGO_DEFI_CALCUL_MON_PARCOURS = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // Version 3 (lot « couverture », 06/11/2026) : A2 gagne un niveau (A2-5),
  // A8 et F5 perdent leur niveau 3, réuni au niveau 2 (reprise des boîtes
  // dans normaliserParcours) ; A9 et M9 (pas construits) passent à 2 niveaux.
  // Version 4 (lot F1 « rythme », 07/11/2026) : les boîtes 6 et 7, le plan de
  // séance à 7 nombres. Rien à reprendre d'une version 3 (une boîte 6 n'y
  // existe pas, un plan à 5 nombres se relit 0, 0). Le numéro sert au
  // SERVEUR : il refuse l'écriture d'une page de version 3 (catalogue,
  // « version_min ») — une page d'avant F1 lirait une boîte 6 ou 7 comme
  // « pas entrée » et tronquerait le plan (relecture de Codex, 07/11/2026).
  // Version 5 (lot G1 « journal + accueil », 07/11/2026) : le journal des
  // séances (`journal`, six listes d'entiers alignées sur `seances`), ce que
  // la séance ouverte a déjà fait (`seance.j`), et deux dates par compétence
  // (`d` entrée, `s` devenue sue). Une progression de version 4 se relit sans
  // rien perdre : ses séances déjà finies ont un journal « inconnu » (-1),
  // ses compétences n'ont pas de date (null). Le serveur refuse l'écriture
  // d'une page de version 4 (« version_min » 5) : elle ne connaît pas ces
  // champs et les effacerait.
  // Version 6 (correctif du lot S1 « les journaux », relecture de Codex,
  // 07/11/2026) : chaque séance du journal a son numéro (`journal.numero`) ;
  // la fusion réunit les séances par leur numéro. Une entrée de version 5
  // reçoit le sien en se relisant ; le serveur refuse l'écriture d'une page
  // de version 5 (« version_min » 6), qui effacerait les numéros.
  // Version 7 (lot 1 « la séance », 12/11/2026) : la séance au temps (10 ou
  // 15 minutes, plus de « nouveautés par séance »), le 2e calcul après un
  // faux dans Mes calculs du jour, le « lent » deux fois de suite (`l`), le
  // test à 3 calculs par marche. Le plan de séance passe à 11 nombres. Une
  // progression de version 6 se relit : ses boîtes ne bougent pas, `l` vaut
  // 0, et une séance ouverte en version 6 continue avec 10 minutes (son plan
  // à 7 nombres se relit, ses nombres 4 à 6 remis à zéro : leur sens a
  // changé). Le serveur refuse l'écriture d'une page de version 6
  // (« version_min » 7) : elle effacerait `l` et tronquerait le plan.
  // Version 8 (lot 4 « les ceintures », 14/11/2026, choix de Gwenaël) : les
  // ceintures gagnées (`ceintures`, quatre dates ou null : jaune, orange,
  // verte, bleue — une par palier). Une ceinture gagnée ne se reprend
  // jamais. Une progression de version 7 se relit sans rien perdre (aucune
  // ceinture) ; la première étape qui finit la redonne si le palier est
  // déjà tout solide. Le serveur refuse l'écriture d'une page de version 7
  // (« version_min » 8) : elle ne connaît pas `ceintures` et l'effacerait.
  // Version 9 (lot 6 « programmes 2 », 19/11/2026, choix de Gwenaël) :
  // deux niveaux neufs, posés à leur place dans leur module — F9-1
  // (« Dénominateurs multiples : dans l'unité », CE2) et F6-2 (« Fractions
  // égales : jusqu'à 20 », CM1). Les anciens F9-1, F9-2 deviennent F9-2,
  // F9-3 ; les anciens F6-2, F6-3 deviennent F6-3, F6-4. Une progression
  // de version 8 se relit : dans les lignes de F6 et F9, chaque liste
  // reçoit une case vide à la place du niveau neuf (rien n'est perdu, rien
  // n'est gagné sans avoir été joué), et le module n'est plus coché « su »
  // (comme A2 au lot « couverture ») ; les rangs du plan de la séance
  // ouverte sont recalculés (les compétences après F6 ont glissé). Le
  // serveur refuse l'écriture d'une page de version 8 (« version_min » 9) :
  // elle lirait les lignes de F6 et F9 avec les anciens numéros.
  // Version 10 (lot F4 « personne ne reste bloqué », 18/11/2026, recalé le
  // 20/11 après le lot 6 « programmes 2 » ; choix de Gwenaël après l'audit
  // des six profils) : J'apprends ne se rate plus — il
  // s'arrête sur « On continue demain » et garde, pour une compétence pas
  // encore entrée, où l'élève en est et combien de fois il s'est arrêté
  // (`ar` : 3 × les arrêts + la reprise, 1 au dessin, 2 sans aide) ; au 3e
  // arrêt, l'échéance `e` de cette compétence (null jusque-là) dit le jour
  // où ce niveau « à voir en classe » revient ; le test de palier joué
  // (`paliers`, quatre dates ou null). (« r » a existé avant le lot 3, avec
  // un autre sens : il n'est pas repris.) Une progression de version 9 (ou
  // plus ancienne, reprise d'abord comme ci-dessus) se relit sans rien perdre
  // (rien d'arrêté, aucun test de palier joué). Le serveur refuse l'écriture
  // d'une page de version 9 (« version_min » 10) : elle effacerait `ar` et
  // `paliers`.
  // Version 11 (lot C2 « doubles et moitiés », 21/11/2026, choix de Gwenaël
  // après l'audit de cohérence) : doubles et moitiés en deux niveaux. M1 passe
  // de 3 à 6 niveaux (doubles jusqu'à 40, moitiés jusqu'à 40, doubles en
  // découpant, moitiés en découpant, doubles des nombres usuels, moitiés des
  // nombres usuels), D8 de 3 à 5 (moitié des impairs, doubles et moitiés
  // des dixièmes, doubles et moitiés des centièmes). Chaque ancien niveau
  // devient celui des doubles (sa leçon était sur le double : M1-1 → M1-1,
  // M1-2 → M1-5, M1-3 → M1-3 ; D8-2 → D8-2, D8-3 → D8-4) ; les niveaux des
  // moitiés sont neufs. Une progression de version 10 se relit comme au lot
  // 6 « programmes 2 » : dans les lignes de M1 et D8, chaque liste reçoit une
  // case vide à la place de chaque niveau neuf (rien n'est perdu, rien n'est
  // gagné sans avoir été joué), le module n'est plus coché « su », et les
  // rangs du plan de la séance ouverte sont recalculés. Le serveur refuse
  // l'écriture d'une page de version 10 (« version_min » 11) : elle lirait
  // les lignes de M1 et D8 avec les anciens numéros.
  // Version 12 (lot K1 « la carte chez l'élève », 25/11/2026, choix de
  // Gwenaël des 21, 22 et 25/11 : « la carte et les étoiles » remplace le
  // couloir automatique). Le format change en entier, et c'est la dernière
  // fois avant l'ouverture : AUCUN élève n'a encore joué, une progression
  // d'avant (versions 2 à 11) REPART DE ZÉRO au lieu d'être reprise (seule
  // son époque est gardée, pour qu'une restauration du professeur gagne
  // toujours en bloc) ; tout le code de reprise des anciennes versions a
  // disparu. Par étoile (un niveau d'un module), la ligne d'un module garde :
  //   b   sa boîte (0 : l'étoile n'est pas tenue ; 1 à 7 : gagnée) ;
  //   e   son échéance (gagnée : le jour où elle revient ; sinon null —
  //       lot correctif du 29/11 : une étoile « à voir en classe » n'attend
  //       plus 7 jours, une ancienne date lue n'empêche plus de la jouer) ;
  //   a   1 quand sa leçon est faite ou qu'elle est déjà revenue une fois
  //       (0 : gagnée sans leçon et jamais revenue — son premier retour
  //       montre un exemple résolu, lot C3) ;
  //   x   au retour : 2, le 2e calcul attend (le premier était faux : il
  //       sera reposé même si la page a été fermée entre les deux, G2) ;
  //       1, un retour raté qui n'a pas fait partir l'étoile (ne sert que
  //       si SEUILS.retour.ratesDeSuite vaut 2) ;
  //   r   les « Je tente » ratés sur cette étoile, 2 au plus (lot correctif
  //       du 29/11 : « Je tente » n'est plus jamais fermé ; `r` ne sert plus
  //       qu'au professeur, à « Plus facile » et à « Continuer ») ;
  //   q   le jour du dernier « Je tente » raté ;
  //   pe  combien de fois elle a été perdue (3 : « à voir en classe ») ;
  //   d   le jour où elle a été gagnée pour la première fois, `s` celui où
  //       elle est devenue solide (boîte 4), posés une fois ;
  //   ar  un J'apprends arrêté (3 × les arrêts + la reprise, lot F4) ;
  //   g   son COMPTEUR : il monte d'un cran à chaque fois que l'étoile
  //       change. La fusion de deux appareils se décide ÉTOILE PAR ÉTOILE,
  //       sur ce compteur (le plus avancé des deux côtés), jamais sur la
  //       somme d'un module ni sur une date (relecture de Codex du 22/11,
  //       B2).
  // Ont disparu : `ok` (le module « su »), `f`, `t`, `l` (les séries jouées,
  // « entraînée avec l'aide », le « lent » : le rouge d'abord et le
  // réentraînement imposé n'existent plus). La séance : `i`, son identité
  // (tirée à l'ouverture, elle devient le numéro de sa ligne au journal :
  // deux séances différentes restent deux, G3) ; `g`, son compteur ; un plan
  // `p` de 5 nombres (plus aucun rang de compétence dedans : rien ne peut
  // désigner quelque chose de pas jouable, G6). Le journal gagne quatre
  // comptes (`seuls`, `seulsJustes`, `tests`, `testsRates`, pour la page du
  // professeur du lot K2). `paliers` : le jour où « Tente toute la
  // ceinture » a été joué, par étage. `quarts` : le remplissage de la
  // ceinture de chaque étage qu'un changement de carte ne doit pas faire
  // reculer (G9). Le serveur refuse l'écriture d'une page de version 11
  // (« version_min » 12), et ne sert plus une progression à une page qui ne
  // saurait pas la lire (B1).
  // Correctif du lot K1 (26/11/2026, relecture de Codex ; la version 12
  // n'était pas encore en ligne, elle ne change pas de numéro) :
  //  - `seance.parts` : ce que la séance ouverte a fait, PAR ONGLET (onze
  //    nombres par onglet : sa source, puis ses dix comptes) ; `seance.j` en
  //    est la somme. Deux appareils réunissent ainsi leur temps sans le
  //    compter deux fois ;
  //  - `q`, pour une étoile TENUE dont le 2e calcul attend : le jour où le
  //    premier calcul a été posé (la page le retrouve et en pose un autre) ;
  //  - une séance du journal se reconnaît à son jour et à son IDENTITÉ (les
  //    quatre derniers chiffres de `numero`), plus à son numéro entier : la
  //    même séance close à deux rangs différents n'en fait qu'une ;
  //  - une boîte abîmée n'est pas une étoile perdue, une version illisible
  //    n'est pas une remise à zéro, un jour d'entrée sans étoile jamais tenue
  //    est écarté ;
  //  - le prénom (un visiteur sans code) ne part plus du tout au serveur, qui
  //    ne connaît plus cette clé.
  // Version 13 (lot K1b « les bases en trois classes », 26/11/2026, choix de
  // Gwenaël des 22 et 26/11) : SIX étages au lieu de quatre — les bases
  // (44 étoiles) sont coupées en CP (14), CE1 (20) et CE2 (19) ; les étages
  // 2, 3, 4 (CM1, CM2, vers la 6e) deviennent les étages 4, 5, 6. Neuf
  // niveaux sont coupés par classe : la moitié du bas garde son identifiant,
  // la moitié du haut prend un numéro neuf À LA FIN de son module (A10-4,
  // A10-5, A11-4, A2-6, A3-5, A5-5, M1-7, M1-8, M1-9) — aucun rang ne bouge
  // dans les listes enregistrées, elles s'allongent seulement. `ceintures`,
  // `paliers` et `quarts` ont six places.
  // C'est la première version qui REPREND de vraies données : une
  // progression de version 12 se relit SANS RIEN PERDRE (reprendreVersion12) :
  //  - chaque étoile reste à sa place, telle quelle ;
  //  - une étoile d'un niveau coupé GAGNÉE UN JOUR (tenue, ou perdue depuis)
  //    vaut pour ses deux moitiés : la moitié du haut reçoit sa boîte, ses
  //    dates, ses compteurs (un 2e calcul qui attendait reste sur la moitié
  //    du bas : celle du haut revient avec un premier calcul) ;
  //  - ce qui n'a jamais été gagné — un « Je tente » raté, un J'apprends en
  //    cours, « à voir en classe » — reste sur la moitié du bas ;
  //  - la ceinture jaune d'avant donne les ceintures blanche-jaune, jaune et
  //    jaune-orange, le même jour ; sans elle, celles des trois étages dont
  //    toutes les étoiles sont tenues, dans l'ordre, datées du jour où leur
  //    dernière étoile a été gagnée (la table des trois étages au moment de
  //    la coupe est gardée ici : COUPE_K1B) ;
  //  - un test de ceinture joué sur les bases vaut pour les trois étages ;
  //  - la ceinture qui se remplit ne recule pas (G9) : celle que l'élève
  //    remplit maintenant (le premier des trois étages pas encore gagné)
  //    garde, dans `quarts`, le remplissage qu'il voyait sur la ceinture des
  //    bases ;
  //  - la séance, le journal, les jours ne changent pas.
  // Correctif K1b (relecture de Codex du 26/11, bloquant) — le COMPTEUR d'une
  // moitié du haut a deux étages. Reporté de l'étoile d'avant par la reprise,
  // il reste de 0 à 4 999 (COMPTEUR_HERITE_MAX) : c'est le compteur de la
  // version 12, il départage deux copies de version 12 comme leur fusion
  // l'aurait fait. Au premier geste fait EN VERSION 13 sur cette moitié du
  // haut (un retour, un « Je tente », un J'apprends, un test de ceinture), il
  // repart au-dessus de 5 000 (COMPTEUR_JOUE) et compte les gestes de la
  // version 13 : 5 001, 5 002… La fusion, qui garde le compteur le plus haut,
  // n'a pas changé d'une ligne — mais ce qui est JOUÉ sur une moitié du haut
  // passe ainsi toujours devant ce qui n'est que REPORTÉ d'avant. Avant ce
  // correctif, un appareil resté hors ligne en version 12 qui avait perdu
  // l'étoile d'avant (compteur 4) effaçait, en arrivant, le retour réussi
  // depuis en version 13 sur la moitié du haut (compteur 2 + 1) : les deux
  // compteurs n'avaient pas la même origine. (Pas d'ordre par les dates : la
  // version 12 ne garde pas le jour où une étoile a été perdue.) La moitié du
  // bas et les autres étoiles gardent leur compteur d'un seul tenant : pour
  // elles, c'est la même étoile qu'avant.
  // Les versions 2 à 11 repartent toujours de zéro (aucun élève n'avait
  // joué). Le serveur refuse l'écriture d'une page de version 12
  // (« version_min » 13). Le réglage du professeur « jusqu'où va l'appli »
  // change de nom avec la numérotation : `etage` (1 à 6) ; l'ancien, `palier`
  // (1 à 4), se relit toujours dans SA numérotation (voir etageRegle).
  // Version 14 (lot P1 « tout ouvert, et une semaine après un « Je tente »
  // réussi », 27/11/2026 ; décisions de Gwenaël : `carte-et-cles\P1\
  // defi-calcul-parcours-DECISIONS-26-11.md`, § 9 et 10) :
  //  - TOUT EST OUVERT dès le premier jour (jusqu'au réglage « jusqu'où va
  //    l'appli ») ; dans un étage, l'ordre d'une ligne reste (l'étoile
  //    suivante s'ouvre quand celle d'avant a été gagnée, les liens
  //    « d'abord » aussi). Chaque ceinture se gagne À PART (toutes les
  //    étoiles de son étage), dans n'importe quel ordre ;
  //  - « Continuer » part du CP pour tous et monte ; après un « Je tente »
  //    raté, il descend tout seul (l'étoile plus facile de la famille). Pas
  //    de classe de l'élève dans les données (le réglage du professeur
  //    « D'où part « Continuer » » : lot K2) ;
  //  - UNE SEULE RÈGLE NEUVE POUR LES RETOURS (Gwenaël, 27/11, 10 h 29) : une
  //    étoile gagnée DU PREMIER COUP à « Je tente » (jamais ratée à « Je
  //    tente », jamais perdue, aucune leçon commencée dessus) entre en
  //    boîte 4 (`SEUILS.revision.duPremierCoup`) : elle revient pour la
  //    première fois au bout de 7 jours, puis à 14, 30 et 60 jours. Toute
  //    autre étoile gagnée entre en boîte 2 : le lendemain, puis 3, 7, 14,
  //    30, 60 jours, comme en version 13. Tous les calculs reviennent pour
  //    eux-mêmes ; pas de « fin » d'une étoile ;
  //  - un retour raté = « la règle B » : l'étoile reste, descend d'une boîte
  //    et revient le lendemain ; ratée encore, elle part ;
  //  - la SORTE du calcul raté à un retour (1 à 60 ; 0 : aucune — c'est la
  //    page qui numérote les sortes d'un niveau), rangée dans `x` (× 4 :
  //    `x` va de 0 à 243, aucune clé de plus). Le 2e calcul d'un retour est
  //    de la même sorte, et le retour suivant de l'étoile commence par elle ;
  //    elle s'efface quand l'étoile monte ;
  //  - « Tente toute la ceinture » a disparu (`paliers` reste dans le format,
  //    relu et fusionné, mais plus rien ne s'en sert) ; la vitesse ne refuse
  //    plus une étoile à « Je tente » ; le premier retour d'une étoile ne
  //    montre plus d'exemple.
  // Une progression de version 13 se relit SANS RIEN PERDRE et sans rien
  // transformer : ses étoiles gardent leur boîte et leur échéance, aucune
  // sorte ; une version 12 passe d'abord par reprendreVersion12. Le serveur
  // refuse l'écriture d'une page de version 13 (« version_min » 14) : elle
  // couperait `x` à 3 (elle effacerait la sorte, et un 4 deviendrait 3 : un
  // retour raté et un 2e calcul qui n'existent pas).
  // Version 15 (lot « la 6e complète », 27/11/2026, choix de Gwenaël du
  // 26/11) : l'étage de 6e a 22 étoiles. Deux lignes s'allongent ou
  // arrivent, aucune clé neuve : « Entier × fraction » (F11) gagne un niveau
  // au bout (F11-3, « Une fraction d'un nombre ») et « Où va la virgule ? »
  // est un module neuf (D16, un niveau) ; les modules réservés D10, D11,
  // D12, D14, F10, P1 et P2 étaient déjà dans le format (leurs lignes ne
  // changent pas de taille). Une progression de version 14 se relit SANS
  // RIEN PERDRE : la ligne de F11 reçoit une case vide au bout, D16 n'y est
  // pas (vide). Le serveur refuse l'écriture d'une page de version 14
  // (« version_min » 15) : elle couperait la ligne de F11 à deux cases et
  // jetterait D16 (une étoile gagnée sur un autre appareil partirait).
  // Version 16 (lot « deux appareils », 29/11/2026 ; vieux code B4 et G2,
  // rapport C de l'audit du 28/11) : l'ORDRE DES GESTES d'une étoile, pour
  // que deux appareils partis du même état (un téléphone resté hors
  // connexion, un onglet resté ouvert depuis la veille, l'ordinateur du
  // collège) se réunissent sans rien perdre ni rien compter de travers.
  // Une liste de plus par module, aucune autre clé :
  //   w   le DERNIER GESTE QUI A RÉGLÉ l'étoile : son jour et sa sorte, en un
  //       nombre — (le jour depuis le 01/01/2026, + 1) × 5 + le rang : 0 un
  //       gain, ou un retour réussi au premier calcul (même lent) ; 1 le
  //       premier calcul faux (le 2e attend) ; 2 le 2e calcul juste
  //       (retrouvé) ; 3 une perte (le 2e faux) ; 4 un gain le jour même
  //       d'une perte (« regagnée »). C'est l'ordre dans lequel ils peuvent
  //       se suivre dans une journée sur un appareil : `w` y monte à chaque
  //       geste (un seul retour par jour) ; 0 : rien de réglé depuis la
  //       version 16 (ce qu'on sait d'avant se départage comme en version
  //       15). À la fusion, le plus haut l'emporte : une réussite plus
  //       récente n'est jamais effacée par un vieux raté ; le même jour, le
  //       rang le plus haut est aussi le plus prudent (un calcul faux passe
  //       devant une réussite, une perte devant les deux), sauf un regain,
  //       qui vient toujours après la perte.
  // (Correctif du 30/11, relecture de Codex, « lot simplifié » choisi par
  // Gwenaël : plus d'identifiant d'essai `es`. Les essais d'une étoile pas
  // tenue se réunissent par le plus grand de chaque compte : deux essais
  // joués SANS CONNEXION sur deux appareils comptent pour un, comme avant ;
  // rien d'autre ne disparaît.)
  // `q`, le jour du dernier « Je tente » raté, ne recule jamais (pas même sur
  // un appareil dont l'horloge recule). Une progression de version 15 se
  // relit SANS RIEN PERDRE : `w` vide. Le serveur refuse l'écriture d'une
  // page de version 15 (« version_min » 16) : elle effacerait `w`.
  // Version 17 (lot V2 « les étoiles coupées », 30/11/2026 ; oui de Gwenaël
  // aux points 5 à 15 du document « les seuls changements à voir », 29/11) :
  // 151 → 169 étoiles. Dix grandes étoiles se coupent ; le premier morceau
  // GARDE LA CLÉ ET LA PLACE (un élève qui avait l'étoile la garde, avec sa
  // boîte et son échéance) ; les morceaux neufs sont des niveaux AJOUTÉS À
  // LA FIN de leur module (rien n'est renuméroté), à gagner chacun. Six
  // lignes s'allongent, aucune clé neuve : A1 3 → 8, M1 9 → 13, M4 2 → 8,
  // M5 1 → 2, F1 3 → 4, P1 3 → 4 (P1-2 et P1-3 restent réservés).
  // Une progression de version 16 (ou plus ancienne) se relit SANS RIEN
  // PERDRE, deux précautions près (viderNeuves16) :
  //  - les places neuves repartent vides (aucune page d'avant ne pouvait y
  //    écrire : une copie qui y porte quelque chose est abîmée) ;
  //  - la SORTE gardée dans `x` d'une étoile coupée s'efface (ses sortes ont
  //    changé : la sorte 2 de « Tables de 2 à 5 » n'est plus la même) ; le
  //    calcul raté et le 2e calcul qui attend restent.
  // Le serveur refuse l'écriture d'une page de version 16 (« version_min »
  // 17) : elle couperait les six lignes et jetterait les étoiles neuves.
  // Version 18 (lot V3 « les calculs ratés », 30/11/2026 ; choix de Gwenaël
  // du 29/11 à 22 h 47) : une liste de plus, `rates`, les 30 derniers
  // calculs faux de l'élève, en nombres (voir « les calculs ratés »). Une
  // progression de version 17 se relit SANS RIEN PERDRE (`rates` vide). Le
  // serveur refuse l'écriture d'une page de version 17 (« version_min »
  // 18) : elle effacerait `rates`.
  // Version 19 (lot 5e-A « l'étage de la 5e », 02/12/2026 ; carte v3 du
  // collège, décidée par Gwenaël le 02/12) : LA TABLE DES MODULES DE TOUT LE
  // COLLÈGE, chaque module à son nombre d'étoiles définitif, et neuf étages
  // (les ceintures violette, marron et noire). Aucune clé neuve dans un
  // module ; des modules neufs (E1, L1, L2, F15, M14 : 26 clés chacun) ;
  // `ceintures`, `paliers` et `quarts` passent de 6 à 9 places. Les modules
  // réservés (jamais jouables) prennent leur taille définitive, plus courte
  // ou plus longue ; M4 gagne une place au bout (« Décomposer avec les
  // tables », 5e) et M11 aussi (« Quotient et reste : diviseur à deux
  // chiffres », 6e — la seule étoile neuve qu'un élève voit avec le réglage
  // par défaut). Une progression de version 18 (ou plus ancienne) se relit
  // SANS RIEN PERDRE : ses lignes gardent ce qu'elles avaient à chaque place
  // jouable ; ce qu'une page d'avant ne pouvait pas écrire (les places
  // neuves, les modules neufs, les places réservées) repart vide
  // (viderNeuves18) ; ses calculs ratés restent. Les RANGS ne se
  // recalculent pas sur les longueurs (rangDe : figés aux longueurs de la
  // version 18, les places neuves à la suite). Le serveur refuse l'écriture
  // d'une page de version 18 (« version_min » 19) : elle couperait les
  // ceintures à six places et jetterait M11-3.
  // Version 20 (lot « Jusqu'à 20 », 08/12/2026 ; choix de Gwenaël du 07/12,
  // « une seule montée de version ») : des places neuves, AU BOUT de leur
  // module — A1 9 (« Passer 10 avec 7 et 6 », CP, jouable), et, réservées
  // (palier 0, jamais affichées), celles que la 3e et la seconde attendaient :
  // L2 10 (« Factoriser : facteur commun et opposé », « Simplifier un
  // quotient littéral »), F15 3 (« Fractions : les signes partout »), C2 5
  // (« Calculs mélangés ») ; sept modules neufs à la fin — P5 (« Partager
  // selon un ratio », 3e) et les six lignes de la seconde (X8 2, X9 2, R7 2,
  // E2 4, L3 2, P6 4 : 16 places). `ceintures`, `paliers` et `quarts`
  // passent de 9 à 10 places (l'étage 10, la seconde, encore sans étoile).
  // Une progression de version 19 (ou plus ancienne) se relit SANS RIEN
  // PERDRE : chaque place qu'elle avait garde ce qu'elle avait (les places
  // réservées de la 3e aussi : le lot 3e-A les construit sans changer la
  // version) ; seules les places au-delà des longueurs de la version 19 et
  // les modules neufs repartent vides (viderNeuves19), et la sorte gardée
  // d'un retour de « Doubles et presque-doubles » (A1-7) s'efface — ses
  // sortes ont changé (7 + 4 et 7 + 5 sont partis dans A1-9). Les RANGS ne
  // bougent pas (rangDe : les places neuves de la version 20 prennent les
  // rangs d'après ceux de la version 19). La case de l'appareil change de
  // clé, comme au lot 5e-A (CLE_STOCKAGE_19 : une page de version 19 restée
  // ouverte écrit toujours dans la sienne, réunie à la neuve). Le serveur
  // refuse l'écriture d'une page de version 19 (« version_min » 20) : elle
  // couperait A1 à huit places (l'étoile neuve partirait) et les ceintures
  // à neuf.
  // Lot « correctifs de la relecture 3e-B » (09/12/2026, relecture Codex de
  // la PR 3e-B, choix de Gwenaël) : version 21, RIEN ne change dans les
  // données. Une page de version 20 restée ouverte ne connaît pas les mots
  // ajoutés au journal des calculs ratés par le lot 3e-B (« partagé »,
  // « vaut »…) : elle jetait ces calculs, puis renvoyait le parcours sans
  // eux. En version 21, le serveur ne la sert plus et refuse son écriture
  // (« version_min » 21 : « Page ancienne : recharge la page. »), et la case
  // de l'appareil change de clé (CLE_STOCKAGE_20 : l'ancienne page écrit
  // dans la sienne, relue et réunie à la neuve — les calculs ratés des deux
  // se réunissent, rien ne part). RÈGLE pour la suite : un lot qui ajoute un
  // morceau au journal (MORCEAUX) monte la version.
  // Lot « ajouts de la 3e » (09/12/2026, règle 50) : version 22, RIEN ne
  // change dans les données (les quatre places étaient réservées en version
  // 21). Le journal des calculs ratés a trois mots neufs, ceux des ratios
  // (« la 2e part a 21 de plus », « □/□ du total ») : une page de version 21
  // restée ouverte les jetterait. Elle n'est plus servie (« version_min »
  // 22), et sa case de l'appareil garde sa clé (CLE_STOCKAGE_21).
  // Lot « la seconde » (09-10/12/2026, règle 50) : version 23, RIEN ne change
  // dans les données (les seize places de la seconde étaient réservées en
  // version 20). Le journal des calculs ratés a une deuxième table de mots
  // (MORCEAUX_2, derrière le morceau 99) : une page de version 22 restée
  // ouverte jetterait ces calculs. Elle n'est plus servie (« version_min »
  // 23), et sa case de l'appareil garde sa clé (CLE_STOCKAGE_22).
  // Lot « les manques du collège » (10/12/2026 ; conception validée par
  // Gwenaël le 09/12) : version 24 (le lot « retouches » d'avant ne change
  // pas la version). Dix étoiles neuves — une place au bout de F11
  // (« Retrouver le tout ») et quatre modules neufs à la fin (N1 4, N2 2,
  // P7 2, M15 1). Une progression de version 23 (ou plus ancienne) se relit
  // SANS RIEN PERDRE : seules les places au-delà des longueurs de la
  // version 23 et les modules neufs repartent vides (viderNeuves23) ; les
  // RANGS ne bougent pas (NIVEAUX_23, figée : les places neuves prennent
  // les rangs d'après). Quatre étages gagnent des étoiles (le CM2 une, la
  // 6e cinq, la 5e trois, la 4e une) : la ceinture qui se remplissait ne
  // recule pas (G9, garderQuartsAvant24). Le journal a neuf mots neufs
  // (« Arrondi au dixième : 3,147 ≈ □ », « Le plus petit multiple commun de
  // 6 et 8 : □ ») : une page de version 23 n'est plus servie (« version_min »
  // 24), et sa case de l'appareil garde sa clé (CLE_STOCKAGE_23).
  // Lot « journal des étoiles » (13/12/2026 ; lot 1 de la vue prof) :
  // version 25. Une liste de plus, `gestes` (le journal des étoiles, voir
  // « le journal des étoiles ») ; on garde plus de calculs ratés : 100 (30
  // avant). Les séances et les jours ne changent pas (60). Une progression
  // de version 24 se relit SANS RIEN PERDRE (`gestes` vide ; ses 30 calculs
  // ratés restent, la liste grandit ensuite). Une page de version
  // 24 restée ouverte couperait les calculs ratés à 30 et jetterait le
  // journal : elle n'écrit plus (« version_min » 25), et sa case de
  // l'appareil garde sa clé (CLE_STOCKAGE_24).
  // Lot « la seconde complète » (15/12/2026 ; choix de Gwenaël du 15/12,
  // relecture de Fable) : version 26. Sept étoiles neuves dans la seconde —
  // une place au bout de X9 (« Racines et identités »), de E2 (« 𝑥² = a :
  // la réponse en racine ») et de L3 (« La lettre en bas : même
  // dénominateur »), et un module neuf à la fin, G1 « Dans un repère » (4).
  // Une progression de version 25 (ou plus ancienne) se relit SANS RIEN
  // PERDRE : seules les places au-delà des longueurs de la version 25 et le
  // module neuf repartent vides (viderNeuves25) ; les RANGS ne bougent pas
  // (NIVEAUX_25, figée). La seconde passe de 16 à 23 étoiles : la ceinture
  // qui se remplissait ne recule pas (G9, garderQuartsAvant26). Le journal a
  // des mots neufs (« milieu », « pente »…) : une page de version 25 n'est
  // plus servie (« version_min » 26), et sa case de l'appareil garde sa clé
  // (CLE_STOCKAGE_25).
  // Lot « la première » (16/12/2026 ; choix de Gwenaël du 15/12, relecture
  // de Fable) : version 27. L'étage 11, « La première » (spécialité), caché
  // tant que le professeur ne le choisit pas : deux modules neufs à la fin,
  // S1 « Suites » (4) et Q1 « Second degré » (5), puis cinq modules
  // réservés pour les lignes à venir (V1 6, V2 2, T1 3, W1 3, P9 1 — elles
  // viendront sans montée de version). Une progression de version 26 (ou
  // plus ancienne) se relit SANS RIEN PERDRE : seuls les modules neufs
  // repartent vides (viderNeuves26) ; les RANGS ne bougent pas (NIVEAUX_26,
  // figée). Les ceintures passent à onze places. Le journal a des mots
  // neufs (« u », « Δ », « racine »…) : une page de version 26 n'est plus
  // servie (« version_min » 27, au lot d'après), et sa case de l'appareil
  // garde sa clé (CLE_STOCKAGE_26).
  // Lot « la proportionnalité au CM1 et au CM2 » (16/12/2026 ; planches
  // validées par Gwenaël le 15/12) : version 28. Deux étoiles neuves, deux
  // places au bout de P7 : P7-3 « Proportionnalité : le double, la moitié »
  // (CM1) et P7-4 « Proportionnalité : j'ajoute, je passe par 1 » (CM2).
  // Une progression de version 27 (ou plus ancienne) se relit SANS RIEN
  // PERDRE : seules les places au-delà des longueurs de la version 27
  // repartent vides (viderNeuves27) ; les RANGS ne bougent pas (NIVEAUX_27,
  // figée). Le CM1 passe de 34 à 35 étoiles, le CM2 de 44 à 45 : la ceinture
  // qui se remplissait ne recule pas (G9, garderQuartsAvant28). Pas de mot
  // neuf au journal (« kg », « m », « L », « € », « → » y sont déjà), mais
  // une page de version 27 restée ouverte couperait P7 à deux places : dès
  // qu'une copie de version 28 existe, elle ne la lit ni ne la remplace
  // (« Page ancienne » ; le serveur, déposé avant la page, garde
  // « version_min » 27), et sa case de l'appareil garde sa clé
  // (CLE_STOCKAGE_27).
  // Lot « les mots des programmes » (17/12/2026 ; vérification de la seconde
  // et de la première avec les programmes officiels, choix de Gwenaël du
  // 17/12) : version 29. Aucune étoile ni place de plus : huit énoncés de la
  // seconde et de la première prennent les mots des programmes (« taux de
  // variation entre 2 et 3 », « coefficient directeur », « tangente en 3 »,
  // « taux global », « deux racines de somme… », « parabole 𝑦 = … »).
  // Une progression de version 28 se relit telle quelle. Le journal des
  // calculs ratés a sept mots neufs (MORCEAUX_2) : une page de version 28
  // restée ouverte ne saurait pas les relire ; dès qu'une copie de version 29
  // existe, elle ne la lit ni ne la remplace (« Page ancienne » ; le serveur,
  // déposé avant la page, garde « version_min » 28), et sa case de
  // l'appareil garde sa clé (CLE_STOCKAGE_28).
  // Lot « le carnet de l'année » (17/12/2026 ; lot 2 du suivi sur l'année,
  // proposition validée par Gwenaël le 15/12) : version 30. Une liste de
  // plus, `carnet` (voir « le carnet de l'année ») : pour chaque jour de
  // travail, ses minutes, ses calculs du jour faits et justes — 300 jours,
  // une année scolaire, quand les séances n'en gardent que 60. Une
  // progression de version 29 (ou plus ancienne) se relit SANS RIEN PERDRE :
  // son carnet se remplit aussitôt de ses 60 séances et de ses jours. Une
  // page de version 29 restée ouverte jetterait le carnet : dès qu'une copie
  // de version 30 existe, elle ne la lit ni ne la remplace (« Page
  // ancienne » ; le serveur, déposé avant la page, garde « version_min »
  // 29), et sa case de l'appareil garde sa clé (CLE_STOCKAGE_29).
  // Lot « Décimaux : un peu de tout » (17/12/2026 ; planche H1, validée par
  // Gwenaël le 17/12) : version 31. Une étoile neuve en 6e, D14-3, dans la
  // place que D14 réservait depuis le lot « compléter le cycle 4 » (aucune
  // page d'avant n'a pu y écrire) : aucune place de plus, une progression de
  // version 30 se relit telle quelle. La 6e passe de 29 à 30 étoiles : la
  // ceinture qui se remplissait ne recule pas (G9, garderQuartsAvant31). Une
  // page de version 30 restée ouverte ne montrerait pas D14-3 : dès qu'une
  // copie de version 31 existe, elle ne la lit ni ne la remplace (« Page
  // ancienne » ; le serveur, déposé avant la page, garde « version_min »
  // 29), et sa case de l'appareil garde sa clé (CLE_STOCKAGE_30).
  // Lot « Je fais le point » (19/12/2026 ; planche P-2, validée par Gwenaël
  // le 19/12) : version 32. Une liste de plus, `points` (voir « Je fais le
  // point ») : les points que l'élève se lance lui-même, leur jour, sur quoi,
  // leur score — les 20 derniers. Une progression de version 31 (ou plus
  // ancienne) se relit SANS RIEN PERDRE : elle n'a pas de point. Une page de
  // version 31 restée ouverte jetterait les points : dès qu'une copie de
  // version 32 existe, elle ne la lit ni ne la remplace (« Page ancienne » ;
  // le serveur, déposé avant la page, garde « version_min » 29), et sa case
  // de l'appareil garde sa clé (CLE_STOCKAGE_31).
  // Lot « les mots du programme » (20/12/2026 ; choix de Gwenaël du 20/12) :
  // version 33. Aucune étoile ni place de plus : des calculs de sept étoiles
  // viennent aussi en mots (« Le cube de 5 », « Le quart de 20 billes »,
  // « Le tiers de 12 € », « Le quart de 340 », « La racine carrée de 81 »,
  // « image de −2 », « antécédent de −13 »). Une progression de version 32
  // se relit telle quelle. Le journal des calculs ratés a six mots neufs
  // (MORCEAUX_2) : une page de version 32 restée ouverte ne saurait pas les
  // relire ; dès qu'une copie de version 33 existe, elle ne la lit ni ne la
  // remplace (« Page ancienne » ; le serveur, déposé avant la page, garde
  // « version_min » 29), et sa case de l'appareil garde sa clé
  // (CLE_STOCKAGE_32).
  // Lot « les types de J'apprends » (23/12/2026, demande de Gwenaël : savoir,
  // type par type, ce qui est réussi et ce qui est à revoir) : version 34.
  // Une liste de plus par module, `m` : les marques des types de chaque
  // étoile (voir « Les marques des types »). Une progression de version 33
  // se relit SANS RIEN PERDRE : elle n'a pas de marque. Une page de version
  // 33 restée ouverte jetterait les marques : dès qu'une copie de version 34
  // existe, elle ne la lit ni ne la remplace (« Page ancienne » ; le
  // serveur, déposé avant la page, garde « version_min » 29), et sa case de
  // l'appareil garde sa clé (CLE_STOCKAGE_33).
  // Lot « les mots et le choix de l'opération » (23/12/2026 ; choix de
  // Gwenaël du 23/12) : version 35. Sept étoiles neuves, deux modules à la
  // fin : O1 « Les mots des opérations » (4 : CE2, CM1, 5e, 4e) et O2
  // « Choisir l'opération » (3 : CE2, CM1, 5e). Une progression de version
  // 34 (ou plus ancienne) se relit SANS RIEN PERDRE : les deux modules
  // repartent vides (viderNeuves34) ; les RANGS ne bougent pas (NIVEAUX_34,
  // figée). Quatre étages gagnent des étoiles : la ceinture qui se
  // remplissait ne recule pas (G9, garderQuartsAvant35). Le journal des
  // calculs ratés a deux mots neufs (« différence », « quotient ») ; un petit
  // problème s'y garde par son numéro et ses nombres, « P12;24;6 ». Une page
  // de version 34 restée ouverte ne saurait pas les relire : dès qu'une copie
  // de version 35 existe, elle ne la lit ni ne la remplace (« Page
  // ancienne » ; le serveur, déposé avant la page, garde « version_min » 29),
  // et sa case de l'appareil garde sa clé (CLE_STOCKAGE_34).
  // Lot « les étoiles qui manquent » (23/12/2026, choix de Gwenaël) : la
  // MÊME version 35. Seize étoiles de plus : des places au bout de M1,
  // M2, A5, N1, N2 et M15, deux modules neufs à la fin (E4, L5). « Arrondi à
  // l'unité » (N2-1) passe au CM1 et « Le plus petit multiple commun »
  // (M15-1) au CM2, sans changer de clé. Une progression de version 34 se
  // relit SANS RIEN PERDRE : ses étoiles restent, les places neuves
  // repartent vides (viderNeuves34), les RANGS ne bougent pas (NIVEAUX_34,
  // figée) ; aucune ceinture gagnée ne se referme (NEUVES_EM du noyau), la
  // ceinture qui se remplissait ne recule pas (G9, garderQuartsAvant35). Le
  // journal des calculs ratés a deux mots neufs (MORCEAUX : « centaine »,
  // « dizaine ») : une page de version 34 restée
  // ouverte ne saurait pas les relire ; dès qu'une copie de version 35
  // existe, elle ne la lit ni ne la remplace (« Page ancienne » ; le serveur,
  // déposé avant la page, garde « version_min » 29), et sa case de l'appareil
  // garde sa clé (CLE_STOCKAGE_34).
  // Lot « heures et durées » (23/12/2026 ; choix de Gwenaël du 23/12), dans la
  // MÊME version 35 : le module H1, neuf étoiles (deux au CE1, au CE2, au CM1
  // et en 6e, une au CM2). Tout ce qui précède vaut aussi pour lui
  // (viderNeuves34, NIVEAUX_34, garderQuartsAvant35). Au journal des calculs ratés, un calcul s'y garde
  // par son écriture et ses nombres, « H6;532;697 ».
  // Lot « diviser avec les tables » (23/12/2026), dans la MÊME version 35 :
  // une place au bout de M4, M4-10, au CE2. M4-1 et M4-2 (CE1) gardent leur
  // clé et leur étoile gagnée ; elles ne tirent plus de « ÷ ».
  // Lot « les petits problèmes » (23/12/2026 ; demandes de Gwenaël du 23/12) :
  // version 36. Les étoiles « Problèmes » du CE2 à la 3e, sept modules à la
  // fin : O3 (CE2, 3), O4 (CM1, 2), O5 (CM2, 2), O6 (6e, 2), O7 (5e, 2), O8
  // (4e, 2), O9 (3e, 1). Eux seuls ont une liste de plus, `v` : où l'élève
  // en est dans son paquet d'histoires, type par type — pour qu'une histoire
  // ne revienne qu'après toutes les autres, et dans son autre version (voir
  // « le paquet des problèmes »). Une progression de version 35 (ou plus
  // ancienne) se relit SANS RIEN PERDRE : ces modules partent vides
  // (viderNeuves35) ; les RANGS ne bougent pas (NIVEAUX_35, figée) ; la
  // ceinture qui se remplissait ne recule pas (G9, garderQuartsAvant36). Le
  // journal des calculs ratés garde un problème par son numéro, sa version et
  // son jeu de nombres, « P101;1;3 ». Une page de version 35 restée ouverte ne
  // lit ni ne remplace une copie de version 36 (« Page ancienne »), et sa
  // case de l'appareil garde sa clé (CLE_STOCKAGE_35).
  const VERSION = 36;
  // Les versions d'avant qui se relisent (les autres repartent de zéro) : la
  // 12 est reprise (reprendreVersion12), la 13, la 14 et la 15 se relisent
  // telles quelles.
  const VERSION_REPRISE = 12;
  const VERSION_13 = 13;
  const VERSION_14 = 14;
  const VERSION_15 = 15;
  const VERSION_16 = 16;
  const VERSION_17 = 17;
  const VERSION_18 = 18;
  const VERSION_19 = 19;
  const VERSION_20 = 20;
  const VERSION_21 = 21;
  const VERSION_22 = 22;
  const VERSION_23 = 23;
  const VERSION_24 = 24;
  const VERSION_26 = 26;
  const VERSION_27 = 27;
  const VERSION_28 = 28;
  const VERSION_29 = 29;
  const VERSION_31 = 31;
  // La version des sept étoiles « Mots et problèmes », FIGÉE.
  const VERSION_MOTS = 35;
  // La version des étoiles « Problèmes », FIGÉE.
  const VERSION_PROBLEMES = 36;
  // La version où `points` apparaît, FIGÉE (comme VERSION_CARNET).
  const VERSION_POINTS = 32;
  // La version où `carnet` apparaît, FIGÉE (comme VERSION_GESTES).
  const VERSION_CARNET = 30;
  // (Relecture de Codex du 14/12 : la version où `gestes` apparaît, FIGÉE —
  // une version 26 relira les journaux de la 25.)
  const VERSION_GESTES = 25;
  // Les versions relues telles quelles (12 passe d'abord par sa reprise).
  const RELUES = new Set([13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36]);
  // Correctif 5e-A (relecture de Codex du 02/12, point bloquant) : la case
  // de l'appareil change de clé à la version 19. Une page de version 18
  // restée ouverte écrit sa case sous l'ancienne clé, celle-ci sous la neuve :
  // aucune des deux ne peut plus écrire par-dessus l'autre (le stockage de
  // l'appareil n'a pas de verrou : entre la lecture et l'écriture d'un
  // onglet, l'autre pouvait écrire, et une étoile gagnée disparaissait).
  // L'ancienne case est relue et réunie à la neuve (rattacherAncienne) ;
  // elle n'est jamais retirée, sauf par « Effacer mon historique » et la
  // purge. Les versions d'après la 19 gardent la clé neuve (versionEnAvance).
  // Lot « Jusqu'à 20 » (version 20) : la même chose une seconde fois — la
  // case de la version 19 garde sa clé (CLE_STOCKAGE_19), la version 20 a la
  // sienne, et les deux anciennes cases sont relues et réunies
  // (rattacherAncienne).
  // (Correctifs relecture 3e-B, version 21 : une troisième fois — la case de
  // la version 20 garde sa clé, CLE_STOCKAGE_20.)
  // (Lot « ajouts de la 3e », version 22 : la case de la version 21 garde
  // sa clé, CLE_STOCKAGE_21.)
  // (Lot « la seconde », version 23 : la case de la version 22 garde sa
  // clé, CLE_STOCKAGE_22.)
  // (Lot « les manques du collège », version 24 : la case de la version 23
  // garde sa clé, CLE_STOCKAGE_23.)
  // (Lot « journal des étoiles », version 25 : la case de la version 24
  // garde sa clé, CLE_STOCKAGE_24.)
  // (Lot « la seconde complète » : la version 26 change de clé ; celle de la
  // version 25 garde sa clé, CLE_STOCKAGE_25.)
  // (Lot « la première » : la version 27 change de clé ; celle de la
  // version 26 garde sa clé, CLE_STOCKAGE_26.)
  // (Lot « la proportionnalité au CM1 et au CM2 » : la version 28 change de
  // clé ; celle de la version 27 garde sa clé, CLE_STOCKAGE_27.)
  // (Lot « les mots des programmes » : la version 29 change de clé ; celle
  // de la version 28 garde sa clé, CLE_STOCKAGE_28.)
  // (Lot « le carnet de l'année » : la version 30 change de clé ; celle de
  // la version 29 garde sa clé, CLE_STOCKAGE_29.)
  // (Lot « Décimaux : un peu de tout » : la version 31 change de clé ;
  // celle de la version 30 garde sa clé, CLE_STOCKAGE_30.)
  // (Lot « Je fais le point » : la version 32 change de clé ; celle de la
  // version 31 garde sa clé, CLE_STOCKAGE_31.)
  // (Lot « les mots du programme » : la version 33 change de clé ; celle de
  // la version 32 garde sa clé, CLE_STOCKAGE_32.)
  // (Lot « les types de J'apprends », version 34 : la même chose ; celle de
  // la version 33 garde sa clé, CLE_STOCKAGE_33.)
  // (Lot « les mots et le choix de l'opération » : la version 35 change de
  // clé ; celle de la version 34 garde sa clé, CLE_STOCKAGE_34.)
  // (Lot « les petits problèmes » : la version 36 change de clé ; celle de la
  // version 35 garde sa clé, CLE_STOCKAGE_35.)
  const CLE_STOCKAGE = "mathsgo-defi-calcul-progression-36";
  const CLE_STOCKAGE_35 = "mathsgo-defi-calcul-progression-35";
  const CLE_STOCKAGE_34 = "mathsgo-defi-calcul-progression-34";
  const CLE_STOCKAGE_33 = "mathsgo-defi-calcul-progression-33";
  const CLE_STOCKAGE_32 = "mathsgo-defi-calcul-progression-32";
  const CLE_STOCKAGE_31 = "mathsgo-defi-calcul-progression-31";
  const CLE_STOCKAGE_30 = "mathsgo-defi-calcul-progression-30";
  const CLE_STOCKAGE_29 = "mathsgo-defi-calcul-progression-29";
  const CLE_STOCKAGE_28 = "mathsgo-defi-calcul-progression-28";
  const CLE_STOCKAGE_27 = "mathsgo-defi-calcul-progression-27";
  const CLE_STOCKAGE_26 = "mathsgo-defi-calcul-progression-26";
  const CLE_STOCKAGE_25 = "mathsgo-defi-calcul-progression-25";
  const CLE_STOCKAGE_24 = "mathsgo-defi-calcul-progression-24";
  const CLE_STOCKAGE_23 = "mathsgo-defi-calcul-progression-23";
  const CLE_STOCKAGE_22 = "mathsgo-defi-calcul-progression-22";
  const CLE_STOCKAGE_21 = "mathsgo-defi-calcul-progression-21";
  const CLE_STOCKAGE_20 = "mathsgo-defi-calcul-progression-20";
  const CLE_STOCKAGE_19 = "mathsgo-defi-calcul-progression";
  const CLE_STOCKAGE_18 = "mathsgo-defi-calcul-parcours";
  // Les anciennes cases, de la plus récente à la plus ancienne.
  const CLES_ANCIENNES = Object.freeze([CLE_STOCKAGE_35, CLE_STOCKAGE_34, CLE_STOCKAGE_33, CLE_STOCKAGE_32, CLE_STOCKAGE_31, CLE_STOCKAGE_30, CLE_STOCKAGE_29, CLE_STOCKAGE_28, CLE_STOCKAGE_27, CLE_STOCKAGE_26, CLE_STOCKAGE_25, CLE_STOCKAGE_24, CLE_STOCKAGE_23, CLE_STOCKAGE_22, CLE_STOCKAGE_21, CLE_STOCKAGE_20, CLE_STOCKAGE_19, CLE_STOCKAGE_18]);
  const PRENOM_MAX = 20;
  // Le code de suivi et l'identité vivent dans l'ONGLET, sous les mêmes clés
  // que Défi tables : c'est le même élève, entré par le même espace.
  const CLE_CODE = "mathsgo-suivi-code";
  const ALPHABET_CODE = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const LONGUEUR_CODE = 6;

  // Les 74 codes et leur nombre de niveaux, dans l'ordre de la carte (les
  // 45 modules construits ou à construire, puis les 29 réservés). Un test
  // compare cette table aux fiches de defi_calcul_core.js. Carte v3 (lot
  // « couverture ») : A2 5, A8 2, A9 2, M9 2, F5 2. Lot 6 « programmes 2 »
  // (version 9) : F6 4, F9 3. Lot C2 (version 11) : M1 6, D8 5. Lot K1b
  // (version 13) : A10 5, A11 4, A2 6, A3 5, A5 5, M1 9. Lot V2 (version
  // 17) : A1 8, M1 13, M4 8, M5 2, F1 4, P1 4.
  // Lot 5e-A (version 19) : la table de la carte v3 du collège (partie 6) —
  // M4 9, M11 3 ; les réservés à leur taille définitive (R1 1, R2 2, R3 1,
  // R4 2, R5 3, X2 2, X4 2, X5 2, X6 2, C5 2, D11 2, D13 1, D15 2, F7 2,
  // F10 2, P3 3, P4 4) ; cinq modules neufs à la fin (E1 6, L1 4, L2 8,
  // F15 2, M14 1). L'ordre des codes ne change pas : les neufs viennent
  // après D16.
  // Lot « Jusqu'à 20 » (version 20) : A1 9, C2 5, L2 10, F15 3 (une place
  // de plus au bout, ou deux) ; sept modules neufs à la fin (P5 1, X8 2,
  // X9 2, R7 2, E2 4, L3 2, P6 4).
  // Lot « corrections de la 3e » (version 21) : quatre modules neufs à la
  // fin (L4 1, E3 1, P8 1, R8 1), réservés pour le lot d'ajouts de la 3e.
  // Lot « les manques du collège » (version 24) : F11 4 ; quatre modules
  // neufs à la fin (N1 4, N2 2, P7 2, M15 1).
  const NIVEAUX = Object.freeze({
    A1: 9, A10: 5, A11: 4, A2: 6, A3: 5, A4: 4, A5: 6, A6: 4, A7: 3, A8: 2, A9: 2,
    M4: 10, M1: 14, M2: 3, M3: 3, M5: 2, M6: 2, M13: 3, M7: 3, M8: 3, M9: 2, M10: 3, M11: 3, M12: 3,
    C1: 3, C3: 3, C4: 2,
    D1: 3, D2: 4, D3: 3, D4: 3, D5: 2, D6: 3, D7: 3, D8: 5, D9: 2,
    F2: 2, F1: 4, F3: 3, F4: 2, F5: 2, F6: 4, F8: 3, F9: 3, F11: 4,
    D10: 3, D11: 2, D12: 2, D13: 1, D14: 3, D15: 2, F7: 2, F10: 2, F12: 2, F13: 3,
    P1: 4, P2: 3, P3: 3, P4: 4, R1: 1, R2: 2, R3: 1, R4: 2, R5: 3, R6: 2,
    X1: 3, X2: 2, X3: 2, X4: 2, X5: 2, X6: 2, X7: 3, C2: 5, C5: 2,
    // Lot « la 6e complète » (version 15) : un module neuf, à la fin.
    D16: 1,
    // Lot 5e-A (version 19) : les modules neufs du collège, à la fin.
    E1: 6, L1: 4, L2: 10, F15: 3, M14: 1,
    // Lot « Jusqu'à 20 » (version 20) : le ratio de la 3e, puis les six
    // lignes de la seconde, à la fin.
    // (Lot « la seconde complète », version 26 : X9 3, E2 5, L3 3.)
    P5: 1, X8: 2, X9: 3, R7: 2, E2: 5, L3: 3, P6: 4,
    // Lot « corrections de la 3e » (version 21) : quatre places réservées
    // pour le lot d'ajouts de la 3e, à la fin.
    L4: 1, E3: 1, P8: 1, R8: 1,
    // Lot « les manques du collège » (version 24) : comparer, arrondir, la
    // proportionnalité de tête, les multiples communs.
    // (Lot « la proportionnalité au CM1 et au CM2 », version 28 : P7 4.)
    // (Lot « les étoiles qui manquent », version 34 : N1 8, N2 4, M15 2 ; et
    // plus haut A5 6, M1 14, M2 3.)
    N1: 8, N2: 4, P7: 4, M15: 2,
    // Lot « la seconde complète » (version 26) : « Dans un repère ».
    G1: 4,
    // Lot « la première » (version 27) : les suites, le second degré, puis
    // les places réservées de la première.
    S1: 4, Q1: 5, V1: 6, V2: 2, T1: 3, W1: 3, P9: 1,
    // Lot « les mots et le choix de l'opération » (version 35).
    O1: 4, O2: 3,
    // Lot « les étoiles qui manquent » (même version) : la même chose des deux
    // côtés, les 𝑥 et les 𝑥².
    E4: 3, L5: 3,
    // Lot « heures et durées » (même version 35).
    H1: 9,
    // Lot « les petits problèmes » (version 36).
    O3: 3, O4: 2, O5: 2, O6: 2, O7: 2, O8: 2, O9: 1
  });
  // La table de la version 35, FIGÉE : elle ne sert qu'aux rangs (rangDe) et
  // à relire une copie d'avant le lot « les petits problèmes »
  // (viderNeuves35). Elle ne suit PAS la carte si celle-ci change.
  const NIVEAUX_35 = Object.freeze({
    A1: 9, A10: 5, A11: 4, A2: 6, A3: 5, A4: 4, A5: 6, A6: 4, A7: 3, A8: 2, A9: 2, M4: 10, M1: 14, M2: 3, M3: 3, M5: 2,
    M6: 2, M13: 3, M7: 3, M8: 3, M9: 2, M10: 3, M11: 3, M12: 3, C1: 3, C3: 3, C4: 2, D1: 3, D2: 4, D3: 3, D4: 3, D5: 2,
    D6: 3, D7: 3, D8: 5, D9: 2, F2: 2, F1: 4, F3: 3, F4: 2, F5: 2, F6: 4, F8: 3, F9: 3, F11: 4, D10: 3, D11: 2, D12: 2,
    D13: 1, D14: 3, D15: 2, F7: 2, F10: 2, F12: 2, F13: 3, P1: 4, P2: 3, P3: 3, P4: 4, R1: 1, R2: 2, R3: 1, R4: 2, R5: 3,
    R6: 2, X1: 3, X2: 2, X3: 2, X4: 2, X5: 2, X6: 2, X7: 3, C2: 5, C5: 2, D16: 1, E1: 6, L1: 4, L2: 10, F15: 3, M14: 1,
    P5: 1, X8: 2, X9: 3, R7: 2, E2: 5, L3: 3, P6: 4, L4: 1, E3: 1, P8: 1, R8: 1, N1: 8, N2: 4, P7: 4, M15: 2, G1: 4,
    S1: 4, Q1: 5, V1: 6, V2: 2, T1: 3, W1: 3, P9: 1, O1: 4, O2: 3, E4: 3, L5: 3, H1: 9
  });
  // La table de la version 34, FIGÉE : elle ne sert qu'aux rangs (rangDe) et
  // à relire une copie d'avant le lot « les mots et le choix de
  // l'opération » (viderNeuves34). Elle ne suit PAS la carte si celle-ci change.
  const NIVEAUX_34 = Object.freeze({
    A1: 9, A10: 5, A11: 4, A2: 6, A3: 5, A4: 4, A5: 5, A6: 4, A7: 3, A8: 2, A9: 2,
    M4: 9, M1: 13, M2: 2, M3: 3, M5: 2, M6: 2, M13: 3, M7: 3, M8: 3, M9: 2, M10: 3, M11: 3, M12: 3,
    C1: 3, C3: 3, C4: 2,
    D1: 3, D2: 4, D3: 3, D4: 3, D5: 2, D6: 3, D7: 3, D8: 5, D9: 2,
    F2: 2, F1: 4, F3: 3, F4: 2, F5: 2, F6: 4, F8: 3, F9: 3, F11: 4,
    D10: 3, D11: 2, D12: 2, D13: 1, D14: 3, D15: 2, F7: 2, F10: 2, F12: 2, F13: 3,
    P1: 4, P2: 3, P3: 3, P4: 4, R1: 1, R2: 2, R3: 1, R4: 2, R5: 3, R6: 2,
    X1: 3, X2: 2, X3: 2, X4: 2, X5: 2, X6: 2, X7: 3, C2: 5, C5: 2,
    D16: 1,
    E1: 6, L1: 4, L2: 10, F15: 3, M14: 1,
    P5: 1, X8: 2, X9: 3, R7: 2, E2: 5, L3: 3, P6: 4,
    L4: 1, E3: 1, P8: 1, R8: 1,
    N1: 4, N2: 2, P7: 4, M15: 1,
    G1: 4,
    S1: 4, Q1: 5, V1: 6, V2: 2, T1: 3, W1: 3, P9: 1
  });
  // La table de la version 27, FIGÉE : elle ne sert qu'aux rangs (rangDe) et
  // à relire une copie d'avant le lot « la proportionnalité au CM1 et au
  // CM2 » (viderNeuves27). Elle ne suit PAS la carte si celle-ci change.
  const NIVEAUX_27 = Object.freeze({
    A1: 9, A10: 5, A11: 4, A2: 6, A3: 5, A4: 4, A5: 5, A6: 4, A7: 3, A8: 2, A9: 2,
    M4: 9, M1: 13, M2: 2, M3: 3, M5: 2, M6: 2, M13: 3, M7: 3, M8: 3, M9: 2, M10: 3, M11: 3, M12: 3,
    C1: 3, C3: 3, C4: 2,
    D1: 3, D2: 4, D3: 3, D4: 3, D5: 2, D6: 3, D7: 3, D8: 5, D9: 2,
    F2: 2, F1: 4, F3: 3, F4: 2, F5: 2, F6: 4, F8: 3, F9: 3, F11: 4,
    D10: 3, D11: 2, D12: 2, D13: 1, D14: 3, D15: 2, F7: 2, F10: 2, F12: 2, F13: 3,
    P1: 4, P2: 3, P3: 3, P4: 4, R1: 1, R2: 2, R3: 1, R4: 2, R5: 3, R6: 2,
    X1: 3, X2: 2, X3: 2, X4: 2, X5: 2, X6: 2, X7: 3, C2: 5, C5: 2,
    D16: 1,
    E1: 6, L1: 4, L2: 10, F15: 3, M14: 1,
    P5: 1, X8: 2, X9: 3, R7: 2, E2: 5, L3: 3, P6: 4,
    L4: 1, E3: 1, P8: 1, R8: 1,
    N1: 4, N2: 2, P7: 2, M15: 1,
    G1: 4,
    S1: 4, Q1: 5, V1: 6, V2: 2, T1: 3, W1: 3, P9: 1
  });
  // La table de la version 26, FIGÉE : elle ne sert qu'aux rangs (rangDe)
  // et à relire une copie d'avant le lot « la première » (viderNeuves26).
  const NIVEAUX_26 = Object.freeze({
    A1: 9, A10: 5, A11: 4, A2: 6, A3: 5, A4: 4, A5: 5, A6: 4, A7: 3, A8: 2, A9: 2,
    M4: 9, M1: 13, M2: 2, M3: 3, M5: 2, M6: 2, M13: 3, M7: 3, M8: 3, M9: 2, M10: 3, M11: 3, M12: 3,
    C1: 3, C3: 3, C4: 2,
    D1: 3, D2: 4, D3: 3, D4: 3, D5: 2, D6: 3, D7: 3, D8: 5, D9: 2,
    F2: 2, F1: 4, F3: 3, F4: 2, F5: 2, F6: 4, F8: 3, F9: 3, F11: 4,
    D10: 3, D11: 2, D12: 2, D13: 1, D14: 3, D15: 2, F7: 2, F10: 2, F12: 2, F13: 3,
    P1: 4, P2: 3, P3: 3, P4: 4, R1: 1, R2: 2, R3: 1, R4: 2, R5: 3, R6: 2,
    X1: 3, X2: 2, X3: 2, X4: 2, X5: 2, X6: 2, X7: 3, C2: 5, C5: 2,
    D16: 1,
    E1: 6, L1: 4, L2: 10, F15: 3, M14: 1,
    P5: 1, X8: 2, X9: 3, R7: 2, E2: 5, L3: 3, P6: 4,
    L4: 1, E3: 1, P8: 1, R8: 1,
    N1: 4, N2: 2, P7: 2, M15: 1,
    G1: 4
  });
  // La table des versions 24 et 25, FIGÉE : elle ne sert qu'aux rangs
  // (rangDe) et à relire une copie d'avant le lot « la seconde complète »
  // (viderNeuves25). Elle ne suit PAS la carte si celle-ci change plus tard.
  const NIVEAUX_25 = Object.freeze({
    A1: 9, A10: 5, A11: 4, A2: 6, A3: 5, A4: 4, A5: 5, A6: 4, A7: 3, A8: 2, A9: 2,
    M4: 9, M1: 13, M2: 2, M3: 3, M5: 2, M6: 2, M13: 3, M7: 3, M8: 3, M9: 2, M10: 3, M11: 3, M12: 3,
    C1: 3, C3: 3, C4: 2,
    D1: 3, D2: 4, D3: 3, D4: 3, D5: 2, D6: 3, D7: 3, D8: 5, D9: 2,
    F2: 2, F1: 4, F3: 3, F4: 2, F5: 2, F6: 4, F8: 3, F9: 3, F11: 4,
    D10: 3, D11: 2, D12: 2, D13: 1, D14: 3, D15: 2, F7: 2, F10: 2, F12: 2, F13: 3,
    P1: 4, P2: 3, P3: 3, P4: 4, R1: 1, R2: 2, R3: 1, R4: 2, R5: 3, R6: 2,
    X1: 3, X2: 2, X3: 2, X4: 2, X5: 2, X6: 2, X7: 3, C2: 5, C5: 2,
    D16: 1,
    E1: 6, L1: 4, L2: 10, F15: 3, M14: 1,
    P5: 1, X8: 2, X9: 2, R7: 2, E2: 4, L3: 2, P6: 4,
    L4: 1, E3: 1, P8: 1, R8: 1,
    N1: 4, N2: 2, P7: 2, M15: 1
  });
  const CODES = Object.freeze(Object.keys(NIVEAUX));
  // La table des versions 20 à 23, FIGÉE : elle ne sert qu'aux rangs
  // (rangDe) et à relire une copie d'avant le lot « les manques du
  // collège » (viderNeuves23). Elle ne suit PAS la carte si celle-ci change
  // plus tard.
  const NIVEAUX_23 = Object.freeze({
    A1: 9, A10: 5, A11: 4, A2: 6, A3: 5, A4: 4, A5: 5, A6: 4, A7: 3, A8: 2, A9: 2,
    M4: 9, M1: 13, M2: 2, M3: 3, M5: 2, M6: 2, M13: 3, M7: 3, M8: 3, M9: 2, M10: 3, M11: 3, M12: 3,
    C1: 3, C3: 3, C4: 2,
    D1: 3, D2: 4, D3: 3, D4: 3, D5: 2, D6: 3, D7: 3, D8: 5, D9: 2,
    F2: 2, F1: 4, F3: 3, F4: 2, F5: 2, F6: 4, F8: 3, F9: 3, F11: 3,
    D10: 3, D11: 2, D12: 2, D13: 1, D14: 3, D15: 2, F7: 2, F10: 2, F12: 2, F13: 3,
    P1: 4, P2: 3, P3: 3, P4: 4, R1: 1, R2: 2, R3: 1, R4: 2, R5: 3, R6: 2,
    X1: 3, X2: 2, X3: 2, X4: 2, X5: 2, X6: 2, X7: 3, C2: 5, C5: 2,
    D16: 1,
    E1: 6, L1: 4, L2: 10, F15: 3, M14: 1,
    P5: 1, X8: 2, X9: 2, R7: 2, E2: 4, L3: 2, P6: 4,
    L4: 1, E3: 1, P8: 1, R8: 1
  });
  // La table de la version 19, FIGÉE : elle ne sert qu'aux rangs (rangDe) et
  // à relire une copie d'avant le lot « Jusqu'à 20 » (viderNeuves19). Elle
  // ne suit PAS la carte si celle-ci change plus tard.
  const NIVEAUX_19 = Object.freeze({
    A1: 8, A10: 5, A11: 4, A2: 6, A3: 5, A4: 4, A5: 5, A6: 4, A7: 3, A8: 2, A9: 2,
    M4: 9, M1: 13, M2: 2, M3: 3, M5: 2, M6: 2, M13: 3, M7: 3, M8: 3, M9: 2, M10: 3, M11: 3, M12: 3,
    C1: 3, C3: 3, C4: 2,
    D1: 3, D2: 4, D3: 3, D4: 3, D5: 2, D6: 3, D7: 3, D8: 5, D9: 2,
    F2: 2, F1: 4, F3: 3, F4: 2, F5: 2, F6: 4, F8: 3, F9: 3, F11: 3,
    D10: 3, D11: 2, D12: 2, D13: 1, D14: 3, D15: 2, F7: 2, F10: 2, F12: 2, F13: 3,
    P1: 4, P2: 3, P3: 3, P4: 4, R1: 1, R2: 2, R3: 1, R4: 2, R5: 3, R6: 2,
    X1: 3, X2: 2, X3: 2, X4: 2, X5: 2, X6: 2, X7: 3, C2: 4, C5: 2,
    D16: 1,
    E1: 6, L1: 4, L2: 8, F15: 2, M14: 1
  });
  const CODES_19 = Object.freeze(Object.keys(NIVEAUX_19));
  // La table de la version 18, FIGÉE : elle ne sert qu'aux rangs (rangDe) et
  // à relire une copie d'avant le lot 5e-A (viderNeuves18). Elle ne suit
  // PAS la carte si celle-ci change plus tard.
  const NIVEAUX_18 = Object.freeze({
    A1: 8, A10: 5, A11: 4, A2: 6, A3: 5, A4: 4, A5: 5, A6: 4, A7: 3, A8: 2, A9: 2,
    M4: 8, M1: 13, M2: 2, M3: 3, M5: 2, M6: 2, M13: 3, M7: 3, M8: 3, M9: 2, M10: 3, M11: 2, M12: 3,
    C1: 3, C3: 3, C4: 2,
    D1: 3, D2: 4, D3: 3, D4: 3, D5: 2, D6: 3, D7: 3, D8: 5, D9: 2,
    F2: 2, F1: 4, F3: 3, F4: 2, F5: 2, F6: 4, F8: 3, F9: 3, F11: 3,
    D10: 3, D11: 3, D12: 2, D13: 3, D14: 3, D15: 3, F7: 3, F10: 3, F12: 2, F13: 3,
    P1: 4, P2: 3, P3: 4, P4: 3, R1: 2, R2: 3, R3: 3, R4: 3, R5: 4, R6: 2,
    X1: 3, X2: 3, X3: 2, X4: 3, X5: 4, X6: 3, X7: 3, C2: 4, C5: 3,
    D16: 1
  });
  // Les places qu'une page de version 18 pouvait jouer (de 0), par module :
  // M4 0 à 7, M11 0 et 1… — les autres places d'une copie d'avant repartent
  // vides. Ce sont les niveaux construits de la version 18 : la liste est
  // écrite ici, figée, et un test la compare au noyau de la version 18.
  const JOUABLES_18 = Object.freeze({
    A1: 8, A10: 5, A11: 4, A2: 6, A3: 5, A4: 4, A5: 5, A6: 4, A7: 3, A8: 2, A9: 2,
    M4: 8, M1: 13, M2: 2, M3: 3, M5: 2, M6: 2, M13: 3, M7: 3, M8: 3, M9: 2, M10: 3, M11: 2, M12: 3,
    C1: 3, C3: 3, C4: 2,
    D1: 3, D2: 4, D3: 3, D4: 3, D5: 2, D6: 3, D7: 3, D8: 5, D9: 2,
    F2: 2, F1: 4, F3: 3, F4: 2, F5: 2, F6: 4, F8: 3, F9: 3, F11: 3,
    // (P1-2 et P1-3 étaient réservés : P1-1 et P1-4 seulement.)
    D10: 2, D11: 1, D12: 1, D14: 1, F10: 1, P1: Object.freeze([1, 4]), P2: 1, D16: 1
  });
  const jouable18 = (id, niveau) => {
    const j = JOUABLES_18[id];
    return Array.isArray(j) ? j.includes(niveau) : niveau <= (j || 0);
  };

  // Lot K1b : la coupe des bases, telle qu'elle était le jour où la version
  // 12 est devenue la version 13 (elle ne sert qu'à relire une version 12 :
  // elle ne suit PAS la carte si celle-ci change plus tard).
  //  - `niveaux` : combien de niveaux avaient, en version 12, les six
  //    modules qui en ont gagné ;
  //  - `moities` : pour chacun, [le rang de la moitié du bas, le rang de la
  //    moitié du haut] (de 0) de chaque niveau coupé ;
  //  - `etages` : les étoiles du CP, du CE1 et du CE2 (les 44 étoiles de
  //    l'étage du bas d'avant, et les 9 moitiés du haut).
  const gelerListes = objet => Object.freeze(Object.fromEntries(Object.entries(objet).map(([cle, liste]) => [cle, Object.freeze(liste.map(x => (Array.isArray(x) ? Object.freeze(x) : x)))])));
  const COUPE_K1B = Object.freeze({
    niveaux: Object.freeze({A10: 3, A11: 3, A2: 5, A3: 4, A5: 4, M1: 6}),
    moities: gelerListes({A10: [[0, 3], [1, 4]], A11: [[1, 3]], A2: [[0, 5]], A3: [[0, 4]], A5: [[0, 4]], M1: [[0, 6], [1, 7], [3, 8]]}),
    etages: Object.freeze([
      Object.freeze(["A1-1", "A1-2", "A1-3", "A10-1", "A10-2", "A4-1", "A4-2", "A5-1", "A2-1", "A11-2", "A3-1", "M1-1", "M1-2", "M1-4"]),
      Object.freeze(["A10-4", "A10-5", "A4-3", "A11-1", "A11-4", "A7-1", "A2-6", "A3-5", "A2-2", "A2-3", "A3-2", "A5-5", "A6-1", "M1-3", "M1-9",
        "M4-1", "M4-2", "M8-1", "F8-1", "F8-2"]),
      Object.freeze(["A10-3", "A11-3", "A7-2", "A8-1", "A5-2", "A6-2", "A5-3", "M1-7", "M1-8", "M1-5", "M1-6", "M2-1", "M3-1", "M5-1", "M6-1", "M6-2",
        "M8-2", "F6-1", "F9-1"])
    ])
  });

  // Correctif K1b : les deux étages du compteur `g` d'une moitié du haut
  // (voir en tête, « Correctif K1b »). `HAUTES` : par module, les rangs (de
  // 0) des neuf moitiés du haut.
  const COMPTEUR_HERITE_MAX = 4999;
  const COMPTEUR_JOUE = 5000;
  const HAUTES = Object.freeze(Object.fromEntries(Object.entries(COUPE_K1B.moities).map(([id, paires]) => [id, Object.freeze(paires.map(([, haut]) => haut))])));
  const moitieDuHaut = (id, index) => Object.prototype.hasOwnProperty.call(HAUTES, id) && HAUTES[id].includes(index);

  // Lot V2 (version 17) : les places neuves de chaque module allongé (de 0),
  // dans l'ordre de NEUVES_V2 du noyau. Elles servent aussi aux rangs.
  const NEUVES_16 = Object.freeze({A1: Object.freeze([3, 4, 5, 6, 7]), M1: Object.freeze([9, 10, 11, 12]), M4: Object.freeze([2, 3, 4, 5, 6, 7]),
    M5: Object.freeze([1]), F1: Object.freeze([3]), P1: Object.freeze([3])});

  // Le rang d'une compétence : sa place dans la liste de toutes les
  // compétences (227 depuis la version 13), module après module. Plus rien
  // d'enregistré ne s'en sert depuis la version 12 (le plan de la séance ne
  // désigne plus aucune compétence) ; il reste un nom court et stable.
  // Correctif V2 (relecture de Codex du 30/11, point 3) : la page s'en sert
  // pour retrouver le premier calcul d'un retour (sa graine). Avant, le rang
  // dépendait de la longueur des modules d'avant : les cinq places neuves
  // d'A1 faisaient passer « Ajouter un chiffre en passant la dizaine » (A10-2) du rang
  // 4 au rang 9, et un retour raté en version 16 ne retrouvait plus son
  // calcul en version 17 (le 2e calcul pouvait répéter le premier). Une
  // place d'avant le lot V2 garde son rang de la version 16 (0 à 228, module
  // après module, aux longueurs de la version 16) ; les 18 places neuves
  // prennent les rangs suivants (229 à 246), dans l'ordre de NEUVES_V2 du
  // noyau (celui de NEUVES_16, juste au-dessus).
  // Lot 5e-A (version 19) : les rangs restent ceux de la version 18 — ils
  // se comptent sur NIVEAUX_18 (figée), jamais sur les longueurs du jour
  // (règle 14) ; les places neuves de la version 19 (au-delà de la longueur
  // de la version 18, et les modules neufs) prennent les rangs suivants
  // (247…), module après module, dans l'ordre des codes. Une place réservée
  // qui a disparu (R1-2…) garde son rang, qui ne sert plus.
  const CODES_18 = Object.freeze(Object.keys(NIVEAUX_18));
  const RANGS = (() => {
    const debut = {};
    const neuves = {};
    let rang = 0;
    CODES_18.forEach(id => { debut[id] = rang; rang += NIVEAUX_18[id] - (NEUVES_16[id] ? NEUVES_16[id].length : 0); });
    Object.keys(NEUVES_16).forEach(id => NEUVES_16[id].forEach(i => { neuves[`${id}-${i + 1}`] = rang; rang += 1; }));
    CODES_19.forEach(id => {
      for (let n = (NIVEAUX_18[id] || 0) + 1; n <= NIVEAUX_19[id]; n += 1) { neuves[`${id}-${n}`] = rang; rang += 1; }
    });
    // (Lot « Jusqu'à 20 », version 20 : les places neuves après celles de la
    // version 19, module après module, dans l'ordre des codes — A1-9 d'abord.
    // Lot « les manques du collège » : comptées sur NIVEAUX_23, figée.)
    Object.keys(NIVEAUX_23).forEach(id => {
      for (let n = (NIVEAUX_19[id] || 0) + 1; n <= NIVEAUX_23[id]; n += 1) { neuves[`${id}-${n}`] = rang; rang += 1; }
    });
    // (Lot « les manques du collège », version 24 : les places neuves après
    // celles des versions 20 à 23 — F11-4, puis N1, N2, P7, M15. Lot « la
    // seconde complète » : comptées sur NIVEAUX_25, figée.)
    Object.keys(NIVEAUX_25).forEach(id => {
      for (let n = (NIVEAUX_23[id] || 0) + 1; n <= NIVEAUX_25[id]; n += 1) { neuves[`${id}-${n}`] = rang; rang += 1; }
    });
    // (Lot « la seconde complète », version 26 : X9-3, E2-5, L3-3, puis G1 ;
    // lot « la première » : comptées sur NIVEAUX_26, figée.)
    Object.keys(NIVEAUX_26).forEach(id => {
      for (let n = (NIVEAUX_25[id] || 0) + 1; n <= NIVEAUX_26[id]; n += 1) { neuves[`${id}-${n}`] = rang; rang += 1; }
    });
    // (Lot « la première », version 27 : S1, Q1, puis les réservés —
    // comptés sur NIVEAUX_27, figée.)
    Object.keys(NIVEAUX_27).forEach(id => {
      for (let n = (NIVEAUX_26[id] || 0) + 1; n <= NIVEAUX_27[id]; n += 1) { neuves[`${id}-${n}`] = rang; rang += 1; }
    });
    // (Lot « la proportionnalité au CM1 et au CM2 », version 28 : P7-3, P7-4.)
    // (Comptés sur NIVEAUX_34, figée.)
    Object.keys(NIVEAUX_34).forEach(id => {
      for (let n = (NIVEAUX_27[id] || 0) + 1; n <= NIVEAUX_34[id]; n += 1) { neuves[`${id}-${n}`] = rang; rang += 1; }
    });
    // (Lot « les mots et le choix de l'opération », version 35 : O1, O2 ; lot
    // « les étoiles qui manquent », même version : A5-6, M1-14, M2-3, N1-5 à
    // N1-8, N2-3, N2-4, M15-2, E4, L5.)
    // (Comptés sur NIVEAUX_35, figée.)
    Object.keys(NIVEAUX_35).forEach(id => {
      for (let n = (NIVEAUX_34[id] || 0) + 1; n <= NIVEAUX_35[id]; n += 1) { neuves[`${id}-${n}`] = rang; rang += 1; }
    });
    // (Lot « les petits problèmes », version 36 : O3 à O9.)
    CODES.forEach(id => {
      for (let n = (NIVEAUX_35[id] || 0) + 1; n <= NIVEAUX[id]; n += 1) { neuves[`${id}-${n}`] = rang; rang += 1; }
    });
    return Object.freeze({debut: Object.freeze(debut), neuves: Object.freeze(neuves), total: rang});
  })();

  function rangDe(id, niveau) {
    const cle = `${id}-${niveau}`;
    return Object.prototype.hasOwnProperty.call(RANGS.neuves, cle) ? RANGS.neuves[cle] : RANGS.debut[id] + niveau - 1;
  }

  function competenceDeRang(rang) {
    const neuve = Object.keys(RANGS.neuves).find(cle => RANGS.neuves[cle] === rang);
    if (neuve) return {module: neuve.split("-")[0], niveau: Number(neuve.split("-")[1])};
    const id = CODES_18.find(code => rang >= RANGS.debut[code] && rang < RANGS.debut[code] + NIVEAUX_18[code] - (NEUVES_16[code] ? NEUVES_16[code].length : 0));
    if (!id) return null;
    const niveau = rang - RANGS.debut[id] + 1;
    // (Une place réservée disparue au lot 5e-A : plus de compétence.)
    return niveau <= NIVEAUX[id] ? {module: id, niveau} : null;
  }

  const SEUILS = Object.freeze({
    // Un entraînement à longueur adaptée (scénario du 30/10, couches du
    // 31/10) : l'outil à manipuler d'abord (les perles, le glisse-nombres),
    // 2 justes ; puis l'image (la droite, le tableau), 2 justes ; puis rien.
    // Lot F4 (18/11/2026, choix de Gwenaël) : réussi à 5 justes sur les 6
    // derniers calculs sans aide. Une erreur seule, une fois sans aide : le
    // dessin revient pour UN calcul (juste, on repart sans aide, la fenêtre
    // est gardée) ; deux erreurs de suite : l'outil, comme avant.
    entraine: Object.freeze({avecOutil: 2, sansOutil: 5, fenetre: 6, erreurs: 2, maximum: 25}),
    // Lot F4 : J'apprends ne se rate plus. Il s'arrête sur « On continue
    // demain » dès que la séance a passé son temps (les minutes prévues et la
    // minute de tolérance) s'il a déjà fait 4 calculs, et au plus tard au
    // bout de 25 calculs ; il garde où l'élève en est (au dessin, ou sans
    // aide) et reprend là le lendemain, sans « On te montre ». Au 3e arrêt
    // sur la même étoile, elle est « à voir en classe » (signalée au
    // professeur) et attend 7 jours : l'élève passe à la suite.
    // Lot correctif du 29/11 (choix de Gwenaël) : elle n'attend plus — elle
    // reste jouable, ses deux boutons restent ; « à voir en classe » reste
    // pour le professeur, l'étoile d'après dans sa ligne s'ouvre, et
    // « Continuer » passe aux autres étoiles avant de la reproposer.
    // Lot « parcours d'une étoile » : J'apprends passe par tous les cas de
    // « Je tente » (jusqu'à `casMax`) ; 40 calculs au plus (la leçon et
    // jusqu'à 3 calculs par cas avant l'arrêt « On fait une pause »).
    // Lot « réparations de l'audit » (choix de Gwenaël du 06/12) : un cas
    // raté a `tours` tours (le dessin, puis un pareil sans aide) ; raté
    // encore, il passe à la fin, après les autres cas, pour `tours` tours de
    // plus ; raté encore, J'apprends s'arrête (« On continue demain ») et
    // reprend aux cas. Avant, un même cas revenait jusqu'à 19 fois de suite.
    apprends: Object.freeze({maximum: 40, avantArret: 4, arrets: 3, casMax: 12, tours: 2, passages: 2}),
    // « Je m'entraîne encore » (sur une étoile gagnée, sans effet sur les
    // boîtes) : commence au dessin, fini à 3 justes de suite sans aide, 20
    // calculs au plus. (Le nom `rattrapage` date du « rouge d'abord ».)
    rattrapage: Object.freeze({sansOutil: 3, maximum: 20}),
    // Les boîtes : délais de retour 1, 1, 3, 7, 14, 30, 60 jours. Une étoile
    // gagnée (par « Je tente » ou par J'apprends) entre AU DÉBUT des boîtes,
    // en boîte 2, et revient le lendemain (choix de Gwenaël du 21/11,
    // 20 h 53) ; placée par « Tente toute la ceinture », en boîte 4 ; elle
    // est solide en boîte 4 (une information pour le professeur seulement).
    // (Lot P1 : « Tente toute la ceinture » n'existe plus ; la boîte d'entrée
    // est la 2 ; `duPremierCoup` : la boîte d'entrée d'une étoile gagnée
    // du premier coup à « Je tente » — la 4, son premier retour au bout de
    // 7 jours ; choix de Gwenaël du 27/11.)
    // Lot « l'étoile qui a tenu » (15/12/2026, planche T-1 validée par
    // Gwenaël) : `tenue` — une étoile « a tenu » quand l'élève l'a retrouvée
    // au moins une semaine après (elle est montée de la boîte 4, celle des
    // 7 jours, à la 5) ; l'élève le voit (coche verte sur la carte, « a tenu
    // 1 semaine » au bilan). Ce n'est pas le « tenu » de la grille du
    // professeur (retourReussi : un retour réussi, même le lendemain).
    revision: Object.freeze({boites: 7, delais: Object.freeze([1, 1, 3, 7, 14, 30, 60]), entree: 2, duPremierCoup: 4, su: 4, tenue: 5}),
    // Lot P1 : `sortes` : le plus grand numéro de sorte gardé pour un retour
    // raté.
    sortes: 60,
    // Lot P1 — « Continuer » DESCEND TOUT SEUL : quand l'étoile qu'il allait
    // proposer a déjà un « Je tente » raté, il propose d'abord l'étoile
    // « plus facile » (etoilePlusFacile), tant qu'il y en a une ; sinon
    // l'étoile elle-même (J'apprends, ou « Je tente » le lendemain).
    // Quand rien de plus facile n'existe dans la famille de l'étoile ratée,
    // il ne descend dans l'étage d'en dessous que si l'élève y tient moins
    // d'une étoile sur `partDessous` (2 : moins de la moitié) — sinon il est
    // prêt pour la leçon de l'étoile ratée, et c'est elle qu'il propose.
    // Il y descend aussi quand la leçon de l'étoile s'est déjà arrêtée
    // `arrets` fois (« On continue demain » deux fois : l'élève n'est pas
    // prêt), avant de la reprendre.
    continuer: Object.freeze({descend: true, partDessous: 2, arrets: 2}),
    // « Je tente » (choix de Gwenaël des 21, 22 et 25/11) : 6 calculs, 5
    // justes, l'étoile est gagnée ; arrêt au 2e faux. Lot correctif du 29/11
    // (choix de Gwenaël du 28/11) : « Je tente » et « J'apprends » toujours
    // côte à côte, sans limite d'essais — plus de « retenter demain », plus
    // de fermeture au 2e raté. `essais` n'est plus que la borne du compte
    // des ratés `r` (le signal du professeur, « Plus facile »). Pour
    // un niveau « par cœur », juste mais lent deux fois de suite compte faux.
    // Lot P1 : la vitesse ne refuse plus une étoile (six réponses justes à
    // plus de 5 s rataient le test, alors que l'écran dit « 5 justes ») ;
    // `lentMs` ne sert plus qu'à compter les réponses lentes (`lents`).
    // Lot V1 « le tirage » (choix de Gwenaël du 29/11) : « Je tente » va
    // jusqu'au bout ; ses calculs (`calculs`, 6 par défaut ; un par fait pour
    // une étoile par cœur, `maximum` au plus) viennent de la carte (`tentes`
    // de chaque module) ; une erreur permise, deux à partir de `deuxFauxDes`
    // calculs (environ 80 % de justes). `justes` : pour 6 calculs.
    // Lot V2 « les étoiles coupées » : 5 calculs au moins (`auMoins`) —
    // « Table de 10 » a 5 faits.
    tente: Object.freeze({calculs: 6, justes: 5, fauxPermis: 1, maximum: 12, deuxFauxDes: 10, auMoins: 5, essais: 2, lentMs: 5000}),
    // Un retour dans Mes calculs du jour : un calcul ; faux, un 2e ; le 2e
    // juste, c'était un accident (rien ne bouge, elle revient demain). Les
    // deux faux : le retour est raté, et L'ÉTOILE PART TOUT DE SUITE (choix
    // de Gwenaël du 25/11, 17 h 10 : « il ne la connaît pas, il la
    // retravaille » — sa règle du 21/11, qui remplace son choix de 16 h le
    // même jour, « elle revient demain, puis elle part »). Elle sort des
    // boîtes, se regagne par « Je tente » (le jour même s'il veut) ou par
    // J'apprends, et rentre alors au début des boîtes. `ratesDeSuite` :
    // combien de retours ratés de suite font partir l'étoile — 1 ; à 2, on
    // retrouve la règle de 16 h (au premier, elle descend d'une boîte et
    // revient le lendemain), le moteur sait faire les deux. Perdue 3 fois :
    // « à voir en classe ».
    // Lot P1 (choix de Gwenaël du 26/11, 22 h 34) : `ratesDeSuite` vaut 2 —
    // « la règle B ». Au premier retour raté, l'étoile reste, descend d'une
    // boîte, revient le lendemain ; ratée encore, elle part.
    // Lot correctif du 29/11 (choix de Gwenaël) : `ratesDeSuite` revient à
    // 1 — deux calculs faux au même retour, l'étoile part le jour même ;
    // elle se regagne aussitôt (« Je tente » ou J'apprends) et, regagnée,
    // rentre en boîte 2 : elle revient le lendemain.
    // Lot « parcours d'une étoile » (choix de Gwenaël du 05/12) : le premier
    // retour (boîte d'entrée) a `premierCalculs` calculs ; `premierFaux`
    // faux font partir l'étoile, un seul la fait revenir le lendemain.
    retour: Object.freeze({ratesDeSuite: 1, perdues: 3, premierCalculs: 3, premierFaux: 2}),
    // Mes calculs du jour : ce qui est dû, un calcul par étoile, par PAQUETS
    // de 10, les plus anciennes d'abord (choix de Gwenaël du 21/11, 21 h 10).
    // Le premier paquet est le seul passage obligé ; « Continuer » propose
    // le paquet suivant dès qu'une étoile a 3 jours de retard. Pour un
    // niveau « par cœur » de `lentes` (16 étoiles, 19/12), un calcul juste au-delà de 5 s ne fait pas
    // monter (et ne fait jamais perdre l'étoile).
    // Lot « les retours » (07/12/2026, la règle des retours du 06/12,
    // `vision-finale\REGLE-DES-RETOURS.md`, choix de Gwenaël) : le paquet se
    // compte en POINTS, `paquet` (30) au plus — un calcul vaut 1 point, `dur`
    // (2) à partir de l'étage `etageDur` (la 5e, la 4e et au-delà). Le 2e
    // calcul après une erreur ne compte pas. L'ordre : les sortes ratées
    // (et un 2e calcul qui attend), puis le calcul qui compte de chaque étoile
    // revenue (la plus en retard d'abord), puis les AUTRES SORTES de ces
    // étoiles, celles qui attendent depuis le plus longtemps d'abord ; ce qui
    // ne rentre pas attend le lendemain. `depuis` : le jour du lot — les
    // étoiles dont le dernier geste réglé est d'avant n'ont pas d'autres
    // sortes en attente (leur tour n'a pas commencé). `retard` ne sert plus
    // qu'à compter (« Continuer » ne relance plus de paquet : « Encore des
    // calculs du jour », au choix de l'élève).
    // Lot « l'étoile qui a tenu » (planche T-2 validée par Gwenaël le
    // 15/12) : `partSeance` — le paquet de la séance s'arrête quand cette
    // part des minutes prévues est passée (5 min sur 10), entre deux étoiles ;
    // le reste revient le lendemain. Les 30 points ne changent pas.
    // Règle « juste, mais lent » (choix de Gwenaël du 19/12, 13 h 53) : les
    // 5 s (`lentMs`, mesurées jusqu'à Valider) ne valent plus que pour les
    // 16 étoiles à savoir sans réfléchir (`lentes` : sommes du CP, doubles et
    // moitiés jusqu'à 20, les tables, carrés de 0 à 12, racines des carrés
    // parfaits). Les 22 autres étoiles « par cœur » n'ont plus de règle de
    // lenteur : un calcul juste fait monter, même lent.
    jour: Object.freeze({paquet: 30, dur: 2, etageDur: 7, retard: 3, lentMs: 5000,
      lentes: Object.freeze(["A1-1", "A1-2", "A1-4", "A1-5", "A1-6", "M4-3", "M4-4", "M4-5", "M4-6", "M4-7", "M4-8", "M1-1", "M1-2", "X1-1", "X1-2", "X3-1"]),
      depuis: "2026-12-07", autresParEtoile: 3, partSeance: 0.5}),
    // « Tente toute la ceinture » : 12 calculs (le dernier niveau de chaque
    // module dans l'étage, les derniers de l'ordre de la carte). Un faux
    // permis : tout l'étage est gagné ; sinon les modules dont le calcul est
    // juste gardent leurs étoiles de l'étage. Ces étoiles reviennent
    // étalées : 8 par jour au plus, à partir du 7e jour.
    // La séance au temps : 10 minutes, ou 15 au choix du professeur. Une
    // étape de la carte ne commence que si le temps actif plus sa durée
    // habituelle tient dans les minutes prévues, plus une minute ; la
    // première est toujours permise. Durées (en secondes) : « Je tente » 1
    // minute, J'apprends 4 (simulateur du lot K0).
    // `paliers` : jusqu'où va l'appli (lot K1b : 1 le CP, 2 le CE1, 3 le CE2,
    // 4 le CM1, 5 le CM2, 6 la 6e, 7 la 5e : tout depuis le lot « le jour
    // validé »), réglé par le professeur ; au-delà, rien ne se montre.
    // `paliers` est le DÉFAUT (rien d'écrit), `etagesMax` le plus haut
    // réglage permis. Lot 4e-A1 (04/12/2026) : « La 4e » (8) se construit
    // cachée — 8 se règle (un compte d'essai, une classe), le défaut reste
    // la 5e. Lot « ouvrir la 4e » (06/12/2026, choix de Gwenaël) : la 4e est
    // finie (lot 4e-B2), `paliers` passe à 8 — tout le monde la voit.
    // Lot 3e-A (08/12/2026) : « La 3e » (9) se construit cachée — 9 se
    // règle, le défaut reste la 4e. Lot « ajouts de la 3e » (09/12/2026,
    // choix de Gwenaël) : la 3e est finie, `paliers` passe à 9 — tout le
    // monde la voit. Lot « la seconde » (09-10/12/2026) : « La seconde » (10)
    // se construit cachée — 10 se règle, le défaut reste la 3e. Lot « un
    // seul ? dans les flèches » (10/12/2026, choix de Gwenaël) : la seconde
    // s'ouvre, `paliers` passe à 10 — tout le monde la voit. Lot « ouvrir la
    // première » (23/12/2026, choix de Gwenaël) : « La première » (11), la
    // spécialité maths, s'ouvre, `paliers` passe à 11.
    seance: Object.freeze({garder: 60, etapes: 99, minutes: Object.freeze([10, 15]), defaut: 10, tolerance: 60,
      // (Lot « la séance ne s'arrête plus trop tôt », 18/12/2026, vérification
      // de nuit après le lot « Continuer reste là » : J'apprends commence s'il
      // reste 2 minutes — il s'arrête de lui-même entre deux cas quand le
      // temps est passé, et reprend le lendemain. Avant : 4 minutes ; un élève
      // rapide finissait 2 séances sur 3 avant 9 min 30.)
      // (Puis, même jour, choix de Gwenaël : J'apprends commence TOUJOURS tant
      // que la séance n'a pas atteint sa durée — 1 minute, comme « Je tente »,
      // avec la minute de tolérance. Il s'arrête entre deux cas et reprend le
      // lendemain à son étape, lot « la leçon reprend ».)
      durees: Object.freeze({tente: 60, apprends: 60, encore: 150}), paliers: 11, etagesMax: 11}),
    // Les étoiles gagnées dans une séance, au journal : un compte.
    nouveautes: Object.freeze({maximum: 99}),
    // Le journal d'une séance (lot G1) : des comptes bornés, la durée en
    // minutes de temps actif (90 au plus). La séance ouverte compte ses
    // secondes (90 minutes au plus).
    // `tempsSeul` (correctif K1) : une séance laissée ouverte où rien n'a été
    // fini (ni étape, ni calcul du jour) compte quand même pour son jour à
    // partir d'une minute de travail.
    journal: Object.freeze({compte: 999, minutes: 90, secondes: 5400, tempsSeul: 60}),
    // `jours` : les jours où l'élève a fait au moins un calcul, séance ou
    // pas (correctif F4). Lot « le jour validé » (04/12/2026) : ce sont eux
    // qui valident le jour vert de Mon espace et de la fiche du professeur
    // (resumeSuivi) ; gardés 60 jours, comme les séances (avant : 14).
    jours: Object.freeze({garder: 60}),
    // Lot « le carnet de l'année » (17/12/2026) : un jour de travail par
    // rangée, 300 jours (une année scolaire, vacances comprises, même en
    // venant tous les jours). Ses minutes (999 au plus) et ses calculs du
    // jour (9 999 au plus) : la somme de ses séances.
    carnet: Object.freeze({garder: 300, minutes: 999, calculs: 9999}),
    // Lot « Je fais le point » (19/12/2026) : les 20 derniers points, de 10,
    // 20 ou 30 calculs ; à partir de 10 étoiles gagnées.
    points: Object.freeze({garder: 20, calculs: Object.freeze([10, 20, 30]), defaut: 20, etoilesMin: 10}),
    compteur: 9999,
    causes: 12,
    // Correctif après la relecture Codex du 18/12/2026 : D14 a 19 erreurs
    // connues depuis la version 31 (L2 en a 16) ; avec 12 places, une cause
    // nouvelle (« 3,14 × 10 = 30,14 », la 17) ne se gardait pas, et la
    // réunion de deux appareils gardait les 12 plus petits numéros. Ces
    // modules ont autant de places que d'erreurs connues (11 clés de plus au
    // pire). Un test les compare au noyau.
    causesPar: Object.freeze({D14: 19, L2: 16}),
    // Les ceintures : une par étage, dans l'ordre. Celle de l'étage en cours
    // se remplit de sa couleur quart par quart (choix de Gwenaël du 22/11) ;
    // `barrettes` : ce que lit encore la page du professeur (3 au plus).
    // (Lot K1b : six étages, six ceintures à gagner.)
    // (Lot 5e-A : neuf étages déclarés, neuf places ; un étage sans étoile
    // ne se montre pas et sa ceinture ne se gagne pas.)
    // (Lot « Jusqu'à 20 », version 20 : dix places — l'étage 10, la seconde,
    // réservé ; il n'a pas encore d'étoile, il ne se montre pas.)
    ceintures: Object.freeze({nombre: 11, quarts: 4, barrettes: 3})
  });

  // Le plan de la séance en cours, `seance.p` : cinq nombres. Plus aucun
  // rang de compétence dedans (relecture de Codex du 22/11, G6) : ce que la
  // séance propose se recalcule à chaque fois sur l'état des étoiles.
  //   [0] 1 si la séance est ouverte (commencée, pas finie) ;
  //   [1] les minutes prévues, 10 ou 15 (le réglage à l'ouverture) ;
  //   [2] 1 si le paquet en cours est le passage OBLIGÉ (le premier paquet
  //       de Mes calculs du jour, avant la carte) ;
  //   [3] les étoiles qui restent à demander dans le paquet en cours (10 au
  //       plus ; 0 : pas de paquet en cours) ;
  //   [4] les étapes de la carte commencées dans cette séance (« Je
  //       tente », J'apprends, « Tente toute la ceinture ») : tant qu'il
  //       vaut 0, la prochaine est toujours permise.
  const PLAN = Object.freeze({ouverte: 0, minutes: 1, obligatoire: 2, paquet: 3, commences: 4});
  // Lot F4 : où reprend un J'apprends arrêté (`ar`).
  const REPRISE = Object.freeze({montre: 0, dessin: 1, seul: 2});
  const PLAN_MAX = Object.freeze([1, SEUILS.seance.minutes[SEUILS.seance.minutes.length - 1], 1, SEUILS.jour.paquet, 99]);
  // L'identité d'une séance, tirée à son ouverture (1 à 9 999) ; 0 : aucune.
  const IDENTITE_MAX = 9999;

  // Le journal des séances (lot G1 « journal + accueil », 07/11/2026). Pour
  // chaque séance FINIE, rangée comme `seances` (la même place dans chaque
  // liste) : les calculs du jour faits, combien étaient justes, les étoiles
  // gagnées par J'apprends (`nouveautes`), les étoiles gagnées par « Je
  // tente » ou « Tente toute la ceinture » (`prouvees`), les étoiles perdues
  // au retour (`rouges`), la durée en minutes de temps actif, le numéro de
  // la séance ; et, depuis la version 12 (pour la page du professeur du lot
  // K2) : les calculs faits SANS AIDE dans J'apprends et combien étaient
  // justes (`seuls`, `seulsJustes`), les premiers retours d'étoiles placées
  // par « Tente toute la ceinture » et combien ont été ratés (`tests`,
  // `testsRates` ; version 14 : les premiers retours à 7 jours des étoiles
  // gagnées du premier coup à « Je tente »). Rien que des entiers : ni heure, ni calcul, ni réponse.
  // -1 : pas connu (une valeur abîmée).
  // Le NUMÉRO d'une séance : son rang dans sa journée × 10 000 + son
  // IDENTITÉ (1 à 9 999, tirée à l'ouverture de la séance, version 12 —
  // relecture de Codex du 22/11, G3 : avant, une empreinte de ses nombres,
  // et deux séances aux mêmes nombres faites chacune sur son appareil n'en
  // faisaient qu'une). Deux copies d'une même séance ont la même identité,
  // d'un appareil à l'autre : elles se dédoublonnent ; deux séances
  // différentes en ont deux (sauf une fois sur 10 000). Le rang range la
  // journée dans l'ordre où l'élève l'a jouée ; ce n'est ni une heure ni une
  // durée. -1 : une séance sans numéro — son entrée ne dit rien, elle est
  // « blanche ». Une entrée connue sans numéro (abîmée) en reçoit un par sa
  // place dans la journée et l'empreinte de ses nombres : le même sur
  // chaque appareil, rien de tiré au hasard.
  const NUMERO_RANG = 10000;
  const NUMERO_RANGS = 99;
  const NUMERO_MAX = NUMERO_RANGS * NUMERO_RANG + NUMERO_RANG - 1;
  const JOURNAL = Object.freeze(["calculs", "justes", "nouveautes", "prouvees", "rouges", "minutes", "numero",
    "seuls", "seulsJustes", "tests", "testsRates"]);
  const JOURNAL_MAX = Object.freeze([SEUILS.journal.compte, SEUILS.journal.compte, SEUILS.nouveautes.maximum,
    SEUILS.journal.compte, SEUILS.journal.compte, SEUILS.journal.minutes, NUMERO_MAX,
    SEUILS.journal.compte, SEUILS.journal.compte, SEUILS.journal.compte, SEUILS.journal.compte]);
  // Ce que la séance OUVERTE a déjà fait, `seance.j` : dix nombres, versés
  // au journal quand elle finit.
  //   [0] calculs du jour faits, [1] justes, [2] étoiles gagnées par « Je
  //   tente » ou par un test de ceinture, [3] étoiles perdues, [4] secondes
  //   de temps actif, [5] étoiles gagnées par J'apprends, [6] calculs sans
  //   aide dans J'apprends, [7] justes parmi eux, [8] premiers retours
  //   d'étoiles placées par un test de ceinture, [9] ratés parmi eux.
  const EN_COURS = Object.freeze({calculs: 0, justes: 1, prouvees: 2, rouges: 3, secondes: 4, nouveautes: 5,
    seuls: 6, seulsJustes: 7, tests: 8, testsRates: 9});
  const EN_COURS_MAX = Object.freeze([SEUILS.journal.compte, SEUILS.journal.compte, SEUILS.journal.compte,
    SEUILS.journal.compte, SEUILS.journal.secondes, SEUILS.nouveautes.maximum,
    SEUILS.journal.compte, SEUILS.journal.compte, SEUILS.journal.compte, SEUILS.journal.compte]);

  // Correctif K1 (relecture de Codex du 26/11) : ce que la séance ouverte a
  // fait est gardé PAR ONGLET, `seance.parts` — une liste à plat, onze
  // nombres par onglet qui y a travaillé : sa SOURCE (un nombre de 1 à
  // 9 999 tiré par l'onglet, gardé dans l'onglet seulement ; 0 : pas connue),
  // puis ses dix comptes (l'ordre de `seance.j`). `seance.j` en est la somme,
  // recalculée à chaque relecture. La fusion de deux appareils réunit les
  // parts : pour une même source, le plus grand de chaque compte (un onglet
  // ne fait que monter les siens) ; d'une source à l'autre, la somme. Le
  // temps commun n'est donc compté qu'une fois, et ce que chaque appareil a
  // ajouté de son côté est gardé (avant : la séance d'un seul des deux, en
  // bloc). Huit onglets au plus ; au-delà, on ajoute à la dernière part.
  const SOURCE_MAX = 9999;
  const PARTS_MAX = 8;
  const PART = 1 + EN_COURS_MAX.length;

  // Les parts lues : [{source, valeurs}], une par source (la même source
  // deux fois : le plus grand de chaque compte), sans part vide, triées par
  // source, huit au plus (les plus petites sources : le même choix sur
  // chaque appareil).
  function lireParts(brut) {
    const liste = Array.isArray(brut) ? brut : [];
    const parSource = new Map();
    for (let debut = 0; debut + PART <= liste.length; debut += PART) {
      const source = entier(liste[debut], 0, SOURCE_MAX, -1);
      if (source < 0) continue;
      const valeurs = EN_COURS_MAX.map((maximum, index) => entier(liste[debut + 1 + index], 0, maximum));
      if (!valeurs.some(Boolean)) continue;
      const avant = parSource.get(source);
      parSource.set(source, avant ? avant.map((valeur, index) => Math.max(valeur, valeurs[index])) : valeurs);
    }
    return [...parSource.keys()].sort((x, y) => x - y).slice(0, PARTS_MAX).map(source => ({source, valeurs: parSource.get(source)}));
  }

  // Les parts posées dans la séance, et leur somme dans `j` (jamais plus de
  // justes que de calculs, ni de ratés que de retours).
  function poserParts(seance, groupes) {
    const ranges = groupes.slice().sort((x, y) => x.source - y.source);
    seance.parts = [].concat(...ranges.map(groupe => [groupe.source, ...groupe.valeurs]));
    const j = EN_COURS_MAX.map((maximum, index) => Math.min(maximum, ranges.reduce((somme, groupe) => somme + groupe.valeurs[index], 0)));
    if (j[EN_COURS.justes] > j[EN_COURS.calculs]) j[EN_COURS.justes] = j[EN_COURS.calculs];
    if (j[EN_COURS.seulsJustes] > j[EN_COURS.seuls]) j[EN_COURS.seulsJustes] = j[EN_COURS.seuls];
    if (j[EN_COURS.testsRates] > j[EN_COURS.tests]) j[EN_COURS.testsRates] = j[EN_COURS.tests];
    seance.j = j;
  }

  // Les parts de deux copies, réunies (voir ci-dessus).
  function reunirParts(premieres, secondes) {
    return lireParts([].concat(...[...premieres, ...secondes].map(groupe => [groupe.source, ...groupe.valeurs])));
  }

  // Les minutes d'une séance : 10 ou 15 (un vrai nombre, pas « 15 » en
  // texte) ; tout le reste vaut 10.
  function minutesDeSeance(valeur) {
    return Number.isInteger(valeur) && SEUILS.seance.minutes.includes(valeur) ? valeur : SEUILS.seance.defaut;
  }

  // Jusqu'à quel étage va l'appli : 1 à 6 ; tout le reste vaut 6 (tout).
  // Lot 5e-A : 7 aussi, « jusqu'à la 5e » (SEUILS.seance.etagesMax).
  // Lot « le jour validé » (04/12/2026, choix de Gwenaël) : la 5e est
  // finie, le défaut (`paliers`) devient 7 — tout le monde la voit.
  // (Lot 4e-A1 : 8, « jusqu'à la 4e », se règle — `etagesMax`. Lot « ouvrir
  // la 4e » (06/12/2026) : 8 est aussi le défaut. Lot 3e-A : 9, « jusqu'à
  // la 3e », se règle ; le défaut reste 8. Lot « ajouts de la 3e » : 9
  // est le défaut. Lot « la seconde » : 10, « jusqu'à la seconde », se
  // règle ; le défaut reste 9. Lot « un seul ? dans les flèches » : 10 est
  // le défaut. Lot « ouvrir la première » : 11 est le défaut.)
  function palierDeSeance(valeur) {
    return Number.isInteger(valeur) && valeur >= 1 && valeur <= SEUILS.seance.etagesMax ? valeur : SEUILS.seance.paliers;
  }

  // Lot « ceinture de départ » (24/12/2026, choix de Gwenaël) : l'étage d'où
  // « Commencer » et « Continuer » partent, réglé par le professeur (la
  // classe, ou un élève) ; tout le reste vaut 1, le CP — comme avant le lot.
  // Il ne ferme rien et ne donne rien : seul l'ordre change (ordreDesEtages).
  function departDeSeance(valeur) {
    return Number.isInteger(valeur) && valeur >= 1 && valeur <= SEUILS.seance.etagesMax ? valeur : 1;
  }

  // Lot K1b : ce que règle le professeur, « jusqu'où va l'appli ». Le réglage
  // s'appelle `etage` (1 le CP … 6 vers la 6e : tout). L'ancien, `palier` (1
  // les bases, 2 CM1, 3 CM2, 4 tout — lot 1 « la séance »), arrive encore
  // d'un serveur ou d'un onglet d'avant le lot : il est TOUJOURS lu dans
  // l'ancienne numérotation — un 2 d'avant veut dire CM1 (l'étage 4), jamais
  // CE1. Rien d'un ancien numéro ne peut donc ouvrir moins, ni plus, que ce
  // qu'il ouvrait.
  // (Lot « le jour validé » : l'ancien 4, « tout », est tout — la 5e aussi,
  // comme le serveur, lib/applis.php ; lot « ouvrir la 4e » : la 4e aussi ;
  // lot « ajouts de la 3e » : la 3e aussi ; lot « un seul ? dans les
  // flèches » : la seconde aussi ; lot « ouvrir la première » : la
  // première aussi.)
  const ETAGES_DES_PALIERS_12 = Object.freeze({1: 3, 2: 4, 3: 5, 4: 11});
  function etageRegle(lu) {
    const r = lu && typeof lu === "object" && !Array.isArray(lu) ? lu : {};
    if (Object.prototype.hasOwnProperty.call(r, "etage")) return palierDeSeance(r.etage);
    if (Number.isInteger(r.palier) && Object.prototype.hasOwnProperty.call(ETAGES_DES_PALIERS_12, r.palier)) return ETAGES_DES_PALIERS_12[r.palier];
    return SEUILS.seance.paliers;
  }

  // Les minutes prévues d'un plan (0 : un plan de version 6).
  function minutesDuPlan(plan) {
    return minutesDeSeance(plan[PLAN.minutes]);
  }

  function cloner(valeur) {
    return JSON.parse(JSON.stringify(valeur));
  }

  // Un ENTIER borné, sinon `defaut`. Le type est contrôlé AVANT toute
  // conversion (relecture de Codex du 22/11, G5) : seul un vrai nombre
  // entier passe — ni un booléen (true valait 1 : une boîte gagnée sans
  // jouer), ni un texte, ni une liste d'un seul nombre, ni un objet (sa
  // conversion pouvait lever une exception et vider tout le parcours).
  function entier(valeur, minimum, maximum, defaut = 0) {
    if (typeof valeur !== "number" || !Number.isInteger(valeur) || valeur < minimum || valeur > maximum) return defaut;
    return valeur;
  }

  // Une date est un VRAI jour, « AAAA-MM-JJ », rien d'autre : la même règle
  // que le serveur (lib/progression.php, date_reelle : checkdate, année 1 à
  // 9999). Lot G1 : la forme seule ne suffit plus — le serveur retire d'une
  // liste « 2026-02-30 » ou « 0000-01-01 », et les listes alignées (les
  // séances et leur journal, les dates des compétences) glisseraient d'un
  // rang ; ici, elles sont écartées (séances) ou valent null (compétences).
  function dateOuNull(valeur) {
    if (typeof valeur !== "string") return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valeur);
    if (!m) return null;
    const [annee, mois, jour] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (annee < 1 || mois < 1 || mois > 12 || jour < 1) return null;
    const bissextile = annee % 4 === 0 && (annee % 100 !== 0 || annee % 400 === 0);
    const jours = [31, bissextile ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mois - 1];
    return jour <= jours ? valeur : null;
  }

  // LE jour du parcours : le jour local de l'appareil.
  function jourLocal(instant = new Date()) {
    const d = instant instanceof Date && !Number.isNaN(instant.getTime()) ? instant : new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  // « AAAA-MM-JJ » + n jours, en jours locaux (midi, pour ignorer les
  // changements d'heure).
  function ajouterJours(jour, nombre) {
    const d = new Date(`${jour}T12:00:00`);
    if (Number.isNaN(d.getTime())) return jour;
    d.setDate(d.getDate() + nombre);
    return jourLocal(d);
  }

  function ecartJours(premier, second) {
    const a = new Date(`${premier}T12:00:00`);
    const b = new Date(`${second}T12:00:00`);
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
    return Math.round((b - a) / 86400000);
  }

  // Le lundi de la semaine d'un jour (semaine du lundi au dimanche).
  function lundiDe(jour) {
    const d = new Date(`${jour}T12:00:00`);
    if (Number.isNaN(d.getTime())) return jour;
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return jourLocal(d);
  }

  // Le délai de retour d'une boîte, en jours, et le jour où une compétence
  // revient quand elle vient d'y entrer.
  function delaiDeBoite(boite) {
    return SEUILS.revision.delais[entier(boite, 1, SEUILS.revision.boites, 1) - 1];
  }

  const DELAI_MAX = Math.max(...SEUILS.revision.delais);

  function echeanceDeBoite(boite, jour) {
    return ajouterJours(jour, delaiDeBoite(boite));
  }

  // La couleur d'une boîte : gris (pas entrée), rouge (à revoir), bleu (en
  // route), vert (sue).
  function couleurDeBoite(boite) {
    if (!boite) return "gris";
    if (boite === 1) return "rouge";
    return boite >= SEUILS.revision.su ? "vert" : "bleu";
  }

  function normaliserJours(liste) {
    const jours = new Set();
    (Array.isArray(liste) ? liste : []).forEach(valeur => {
      const jour = dateOuNull(valeur);
      if (jour) jours.add(jour);
    });
    return [...jours].sort().slice(-SEUILS.jours.garder);
  }

  // Les jours des séances finies : des dates, répétées quand il y a eu
  // plusieurs séances le même jour, les plus récentes gardées.
  function normaliserSeances(liste) {
    return normaliserSeancesEtJournal(liste, null).seances;
  }

  function journalVide() {
    const journal = {};
    JOURNAL.forEach(champ => { journal[champ] = []; });
    return journal;
  }

  // Une entrée du journal, propre : onze entiers, -1 quand ce n'est pas
  // connu ; jamais plus de justes que de calculs (ni de ratés que de
  // retours) ; un numéro de rang 0 n'en est pas un.
  function entreePropre(brute) {
    const entree = JOURNAL_MAX.map((maximum, index) => entier(brute[index], -1, maximum, -1));
    const borner = (tout, partie) => {
      const [t, p] = [JOURNAL.indexOf(tout), JOURNAL.indexOf(partie)];
      if (entree[t] >= 0 && entree[p] > entree[t]) entree[p] = entree[t];
    };
    borner("calculs", "justes");
    borner("seuls", "seulsJustes");
    borner("tests", "testsRates");
    const numero = JOURNAL.indexOf("numero");
    if (entree[numero] >= 0 && entree[numero] < NUMERO_RANG) entree[numero] = -1;
    return entree;
  }

  // Les séances finies ET leur journal, rangés ensemble (lot G1) : chaque
  // date garde son entrée. Une liste du journal plus courte que les séances
  // (une progression d'avant le lot G1, ou abîmée) s'aligne sur les plus
  // récentes : les plus anciennes valent -1 (pas connu). Une date qui n'en
  // est pas part avec son entrée ; puis le tri par date (stable : deux
  // séances du même jour gardent leur ordre), le numéro des entrées connues
  // qui n'en ont pas (correctif S1), le rangement et les 60 plus récentes.
  function normaliserSeancesEtJournal(listeBrute, journalBrut) {
    const dates = Array.isArray(listeBrute) ? listeBrute : [];
    const journal = journalBrut && typeof journalBrut === "object" && !Array.isArray(journalBrut) ? journalBrut : {};
    const colonnes = JOURNAL.map(champ => {
      const liste = Array.isArray(journal[champ]) ? journal[champ] : [];
      const decalage = dates.length - liste.length;
      return index => (index - decalage >= 0 && index - decalage < liste.length ? liste[index - decalage] : -1);
    });
    const paires = [];
    dates.forEach((brute, index) => {
      const jour = dateOuNull(brute);
      if (jour) paires.push({jour, entree: entreePropre(colonnes.map(lire => lire(index)))});
    });
    const parJour = paires.map((paire, rang) => ({paire, rang}))
      .sort((x, y) => (x.paire.jour < y.paire.jour ? -1 : x.paire.jour > y.paire.jour ? 1 : x.rang - y.rang))
      .map(x => x.paire);
    return rangerSeances(numeroter(parJour));
  }

  // Le numéro de chaque séance, rangé avec elle.
  const I_NUMERO = JOURNAL.indexOf("numero");
  const numeroDe = entree => entree[I_NUMERO];
  const estBlanche = entree => entree.every((valeur, index) => index === I_NUMERO || valeur < 0) && numeroDe(entree) < 0;
  const entreeBlanche = () => JOURNAL.map(() => -1);
  const rangDuNumero = numero => (numero >= NUMERO_RANG ? Math.floor(numero / NUMERO_RANG) : 0);
  // Correctif K1 (relecture de Codex du 26/11) : une séance du journal se
  // RECONNAÎT à son identité (les quatre derniers chiffres de son numéro) et
  // à son jour ; son rang ne sert qu'à la ranger dans sa journée. Avant, la
  // même séance close au rang 2 sur un appareil et au rang 3 sur l'autre
  // restait deux séances, et ses minutes comptaient deux fois.
  const identiteDuNumero = numero => (numero >= NUMERO_RANG ? numero % NUMERO_RANG : -1);
  const cleDeSeance = paire => `${paire.jour} ${identiteDuNumero(numeroDe(paire.entree))}`;

  // Deux copies d'une même séance (le même jour, la même identité) : celle
  // qui en sait le plus (le moins de « pas connu »), puis le plus grand
  // total, puis un choix fixe sur le texte — la même dans les deux sens, et
  // quel que soit l'ordre. Le numéro n'entre pas dans le choix ; la séance
  // garde le plus petit de ses deux rangs.
  function meilleureEntree(x, y) {
    const sans = entree => entree.filter((_, index) => index !== I_NUMERO);
    const connues = entree => sans(entree).filter(v => v >= 0).length;
    const total = entree => sans(entree).reduce((somme, v) => somme + Math.max(0, v), 0);
    let choisie;
    if (connues(x) !== connues(y)) choisie = connues(x) > connues(y) ? x : y;
    else if (total(x) !== total(y)) choisie = total(x) > total(y) ? x : y;
    else choisie = JSON.stringify(sans(x)) >= JSON.stringify(sans(y)) ? x : y;
    const copie = choisie.slice();
    copie[I_NUMERO] = Math.min(numeroDe(x), numeroDe(y));
    return copie;
  }

  // L'empreinte des nombres d'une entrée (FNV-1a), de 0 à 9 999.
  function empreinteEntree(entree) {
    let h = 2166136261;
    const texte = entree.filter((_, index) => index !== I_NUMERO).join(",");
    for (let i = 0; i < texte.length; i += 1) {
      h ^= texte.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h % NUMERO_RANG;
  }

  // Des paires {jour, entree} triées par jour : une entrée connue sans
  // numéro en reçoit un (sa place dans la journée, son empreinte). Deux
  // entrées sans numéro aux mêmes nombres le même jour restent deux séances :
  // la 2e prend l'empreinte suivante.
  function numeroter(paires) {
    const places = new Map();
    const empreintes = new Map();
    return paires.map(({jour, entree}) => {
      const place = (places.get(jour) || 0) + 1;
      places.set(jour, place);
      if (numeroDe(entree) >= 0 || estBlanche(entree)) return {jour, entree};
      const copie = entree.slice();
      const empreinte = empreinteEntree(entree);
      const deja = empreintes.get(`${jour} ${empreinte}`) || 0;
      empreintes.set(`${jour} ${empreinte}`, deja + 1);
      copie[I_NUMERO] = Math.min(place, NUMERO_RANGS) * NUMERO_RANG + (empreinte + deja) % NUMERO_RANG;
      return {jour, entree: copie};
    });
  }

  // Le numéro d'une séance qui finit `jour` : le rang qui suit la journée
  // (ses séances, et les rangs déjà pris), puis son IDENTITÉ (tirée à son
  // ouverture, G3) ; sans identité (une donnée abîmée), l'empreinte de ses
  // nombres.
  function numeroNeuf(paires, jour, entree, identite = 0) {
    const duJour = paires.filter(paire => paire.jour === jour);
    const rang = Math.min(NUMERO_RANGS, 1 + Math.max(duJour.length, ...duJour.map(paire => rangDuNumero(numeroDe(paire.entree)))));
    return rang * NUMERO_RANG + (identite >= 1 && identite <= IDENTITE_MAX ? identite : empreinteEntree(entree));
  }

  // Des paires {jour, entree} : une seule par identité et par jour (la
  // meilleure), triées par jour, les blanches d'abord puis par numéro (une
  // journée dans l'ordre où elle a été jouée), les 60 plus récentes — en
  // deux formes, `seances` (les dates) et `journal`.
  function rangerSeances(paires) {
    const vues = new Map();
    const gardees = [];
    paires.forEach(paire => {
      const numero = numeroDe(paire.entree);
      if (numero < 0) {
        gardees.push(paire);
        return;
      }
      const cle = cleDeSeance(paire);
      const avant = vues.get(cle);
      if (!avant) {
        const copie = {jour: paire.jour, entree: paire.entree};
        vues.set(cle, copie);
        gardees.push(copie);
      } else avant.entree = meilleureEntree(avant.entree, paire.entree);
    });
    const triees = gardees.map((paire, rang) => ({paire, rang}))
      .sort((x, y) => (x.paire.jour < y.paire.jour ? -1 : x.paire.jour > y.paire.jour ? 1
        : numeroDe(x.paire.entree) !== numeroDe(y.paire.entree) ? numeroDe(x.paire.entree) - numeroDe(y.paire.entree) : x.rang - y.rang))
      .map(x => x.paire).slice(-SEUILS.seance.garder);
    const journal = journalVide();
    triees.forEach(({entree}) => JOURNAL.forEach((champ, index) => journal[champ].push(entree[index])));
    return {seances: triees.map(paire => paire.jour), journal};
  }

  // Les séances de deux appareils (ou plus), réunies (correctif S1). Par
  // jour : chaque séance numérotée une fois (la meilleure de ses copies) ;
  // puis, s'il le faut, des séances blanches pour que la journée compte
  // autant de séances que le plus grand des comptes — une séance sans
  // numéro d'un côté (une copie d'avant le journal) peut être une séance
  // numérotée de l'autre : on ne la double pas. Les 60 plus récentes, APRÈS
  // la réunion. Le résultat ne dépend que de ce qui est réuni : ni du sens,
  // ni de l'ordre des fusions, et une entrée connue n'est jamais effacée.
  function reunirSeances(...cotes) {
    const parJour = new Map();
    cotes.forEach(paires => {
      const comptes = new Map();
      paires.forEach(({jour, entree}) => {
        comptes.set(jour, (comptes.get(jour) || 0) + 1);
        if (!parJour.has(jour)) parJour.set(jour, {seances: 0, numeros: new Map()});
        const numero = numeroDe(entree);
        if (numero < 0) return;
        // (Par identité : la même séance close à deux rangs n'en fait qu'une.)
        const numeros = parJour.get(jour).numeros;
        const identite = identiteDuNumero(numero);
        numeros.set(identite, numeros.has(identite) ? meilleureEntree(numeros.get(identite), entree) : entree.slice());
      });
      comptes.forEach((compte, jour) => {
        const j = parJour.get(jour);
        j.seances = Math.max(j.seances, compte);
      });
    });
    const paires = [];
    parJour.forEach(({seances, numeros}, jour) => {
      for (let i = numeros.size; i < seances; i += 1) paires.push({jour, entree: entreeBlanche()});
      numeros.forEach(entree => paires.push({jour, entree}));
    });
    return rangerSeances(paires);
  }

  function pairesDe(parcours) {
    return parcours.seances.map((jour, index) => ({jour, entree: JOURNAL.map(champ => parcours.journal[champ][index])}));
  }

  // La séance d'identité `identite` est-elle au journal de `jour` ?
  function seanceAuJournal(parcours, jour, identite) {
    return identite > 0 && parcours.seances.some((date, index) => date === jour && identiteDuNumero(parcours.journal.numero[index]) === identite);
  }

  function enCoursVide() {
    return EN_COURS_MAX.map(() => 0);
  }

  function nettoyerPrenom(valeur) {
    if (typeof valeur !== "string") return "";
    return valeur.replace(/\s+/g, " ").trim().slice(0, PRENOM_MAX);
  }

  // ------------------------------------------------------------------ le format

  function listeDe(nombre, valeur = 0) {
    return Array.from({length: nombre}, () => valeur);
  }

  // Version 16 : le jour d'un geste, en nombre (0 le 01/01/2026 ; borné, en
  // 2047 : `w` reste sous les 39 059 que le serveur accepte).
  const JOUR_ZERO = "2026-01-01";
  const JOURS_MAX = 7810;
  function indexDuJour(jour) {
    const d = dateOuNull(jour);
    return d ? Math.min(JOURS_MAX, Math.max(0, ecartJours(JOUR_ZERO, d))) : 0;
  }
  // `w` : le dernier geste qui a réglé l'étoile (voir « Version 16 »).
  const W_RANGS = 5;
  const RANG = Object.freeze({regle: 0, attend: 1, retrouve: 2, perdue: 3, regagnee: 4});
  const W_MAX = (JOURS_MAX + 1) * W_RANGS + W_RANGS - 1;
  const jourDeW = w => Math.floor(w / W_RANGS) - 1;
  const rangDeW = w => w % W_RANGS;
  // Il ne redescend jamais, même sur un appareil dont l'horloge recule : le
  // geste suivant est toujours au-dessus du précédent. Correctif du 30/11
  // (relecture de Codex, bloquant 4) : quand l'horloge recule, le geste garde
  // son VRAI rang — il prend le jour du geste d'avant si son rang est plus
  // haut (une perte après un premier calcul faux), sinon le jour suivant.
  // (Avant : « + 1 », qui donnait à une perte le rang d'une étoile
  // retrouvée.)
  function poserW(ligne, index, aujourdhui, rang) {
    const ancien = ligne.w[index];
    let voulu = (indexDuJour(aujourdhui) + 1) * W_RANGS + rang;
    if (voulu <= ancien) voulu = (jourDeW(ancien) + (rang > rangDeW(ancien) ? 1 : 2)) * W_RANGS + rang;
    ligne.w[index] = Math.min(W_MAX, voulu);
  }

  // La ligne d'un module (version 12) : une case par étoile dans chaque
  // liste (le détail est écrit en tête de fichier, « Version 12 »), le jour
  // `vu` où le module a été joué pour la dernière fois, et les erreurs par
  // cause `c`. Une date absente vaut null, et surtout pas "" — le serveur
  // remplace à sa place toute valeur qu'il refuse (lib/applis.php,
  // « listes ») : une liste ne glisse jamais d'une case.
  function moduleVide(id, niveaux = NIVEAUX[id]) {
    const k = niveaux;
    return {vu: null, b: listeDe(k), e: listeDe(k, null), a: listeDe(k), x: listeDe(k), r: listeDe(k), q: listeDe(k, null),
      pe: listeDe(k), d: listeDe(k, null), s: listeDe(k, null), ar: listeDe(k), g: listeDe(k), w: listeDe(k), m: listeDe(k), ...(aUnPaquet(id) ? {v: listeDe(k)} : {}), c: {}};
  }

  // Le paquet des problèmes (version 36) : une étoile « Problèmes » a jusqu'à
  // quatre types, et chaque type son paquet d'histoires, dans un ordre propre
  // à l'élève (defi_calcul_problemes.js). `v` retient, type par type, combien
  // de cartes sont passées : le tour suivant reprend les mêmes histoires dans
  // leur AUTRE version. Un compteur ne fait que monter (perdre l'étoile ne
  // l'efface pas : ce que l'élève a lu, il l'a lu) ; deux appareils se
  // réunissent alors sans date, le plus grand des deux, type par type. Les
  // quatre compteurs d'une étoile tiennent dans un seul nombre, en base 1 024.
  // Seuls les modules des problèmes ont cette liste (le serveur compte les
  // clés).
  const PAQUETS = Object.freeze({modules: Object.freeze(["O3", "O4", "O5", "O6", "O7", "O8", "O9"]), types: 4, base: 1024, max: 1024 ** 4 - 1});
  function aUnPaquet(id) { return PAQUETS.modules.includes(id); }
  const cartesDe = nombre => Array.from({length: PAQUETS.types}, (_, t) => Math.floor(nombre / PAQUETS.base ** t) % PAQUETS.base);
  const nombreDesCartes = cartes => cartes.reduce((somme, c, t) => somme + c * PAQUETS.base ** t, 0);
  // Les cartes passées d'une étoile, type par type (0 à 3).
  function paquetDe(parcours, id, niveau) {
    const ligne = parcours && parcours.modules && parcours.modules[id];
    return cartesDe((ligne && ligne.v && ligne.v[niveau - 1]) || 0);
  }
  // Des problèmes viennent de passer : `cartes`, [{type, compteur}] (voir
  // CORE.problemesAvance). Rien d'autre ne bouge.
  function appliquerPaquet(parcours, {module: id, niveau, cartes} = {}, {aujourdhui = jourLocal()} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    const n = Object.prototype.hasOwnProperty.call(NIVEAUX, id) ? entier(niveau, 1, NIVEAUX[id], 0) : 0;
    if (!n || !aUnPaquet(id) || !Array.isArray(cartes)) return refus(copie, "inconnue");
    const avant = paquetDe(copie, id, n);
    const apres = avant.slice();
    cartes.forEach(({type, compteur} = {}) => {
      if (Number.isInteger(type) && type >= 0 && type < PAQUETS.types) apres[type] = Math.max(apres[type], entier(compteur, 0, PAQUETS.base - 1));
    });
    if (apres.every((c, t) => c === avant[t])) return {parcours: copie, change: false};
    ligneAChanger(copie, id, aujourdhui).v[n - 1] = nombreDesCartes(apres);
    return {parcours: copie, change: true};
  }

  // Les marques des types (version 34) : une étoile a de 1 à 4 types de
  // calculs (defi_calcul_types.js, numérotés à partir de 1). La règle entière
  // (écrite après deux relectures de Codex, 23/12/2026) :
  //
  //  1. CE QUI EST GARDÉ, dans un seul nombre par étoile : quatre compteurs
  //     de 0 à 999, un par type, qui ne font que monter, et au-dessus le
  //     nombre de fois où l'étoile a été perdue. 2 004 001 se lit : perdue
  //     jamais ; type 1 à 1, type 2 à 4, type 3 à 2.
  //  2. CE QUE DIT UN COMPTEUR : 0, jamais fait ; sinon son reste par 3 —
  //     1 : ✓ par « Je tente » ; 2 : ✓ par « J'apprends » ; 0 : à revoir.
  //  3. QUI LE CHANGE : un type fini dans « J'apprends » (✓ appris, ou à
  //     revoir), un « Je tente » compté ou arrêté (✓, ou à revoir). Le
  //     compteur monte au prochain nombre qui dit la nouvelle marque ; la
  //     même marque ne le bouge pas, et « Je tente » ne retire pas « appris ».
  //     Rien d'autre ne bouge : ni la boîte, ni la date de retour.
  //  4. CE QUI ANNULE TOUT : l'étoile perdue (les quatre à 0, le nombre de
  //     pertes monte) et la remise à zéro (l'époque du parcours).
  //  5. DEUX COPIES : la plus grande des deux, type par type, chacun à part.
  //     Une copie qui a vu moins de pertes n'a plus de marques à donner.
  //     (Faits en même temps depuis la même copie : « à revoir » l'emporte
  //     sur ✓, et ✓ appris sur ✓ par « Je tente ».)
  //  6. UNE PAGE D'AVANT (version 33) ne connaît pas les marques, mais compte
  //     les pertes dans `pe` (3 au plus) : le nombre de pertes d'ici n'est
  //     jamais au-dessous, et une perte notée là-bas les annule aussi.
  const MARQUES = Object.freeze({types: 4, base: 1000, pertes: 999, max: 10 ** 15 - 1, ok: "ok", revoir: "revoir", appris: "appris"});
  const RESTES = Object.freeze({ok: 1, appris: 2, revoir: 0});
  const UNE_PERTE = MARQUES.base ** MARQUES.types;
  const pertesDe = nombre => Math.floor(nombre / UNE_PERTE);
  const compteursDe = nombre => Array.from({length: MARQUES.types}, (_, t) => Math.floor(nombre / MARQUES.base ** t) % MARQUES.base);
  const nombreDe = (pertes, compteurs) => compteurs.reduce((somme, c, t) => somme + c * MARQUES.base ** t, Math.min(MARQUES.pertes, pertes) * UNE_PERTE);
  const lireMarque = compteur => (!compteur ? null : compteur % 3 ? MARQUES.ok : MARQUES.revoir);
  const estAppris = compteur => compteur % 3 === RESTES.appris;
  function compteurMarque(compteur, marque) {
    if (lireMarque(compteur) === marque || (marque === MARQUES.appris && estAppris(compteur))) return compteur;
    const suivant = compteur + ((RESTES[marque] - compteur % 3 + 3) % 3 || 3);
    // (Au bout, après des centaines de changements : la marque reste juste.)
    return suivant < MARQUES.base ? suivant : suivant - 3;
  }
  // Les marques d'une étoile : quatre places (type 1 à 4), "ok", "revoir" ou
  // null (jamais fait).
  function marquesDe(parcours, id, niveau) {
    const ligne = parcours && parcours.modules && parcours.modules[id];
    return compteursDe((ligne && ligne.m && ligne.m[niveau - 1]) || 0).map(lireMarque);
  }

  // Lot F4 : lire et écrire `ar` (29 au plus). Correctif du 30/11 (relecture
  // de Codex, bloquant 3) : le compte s'arrête à 9 au lieu de tourner (10 →
  // 7) — la semaine d'attente qui revenait tous les 3 arrêts n'existe plus
  // depuis le lot correctif du 29/11, et un compte qui redescend se
  // réunissait de travers (une copie d'avant remontait à 9). « À voir en
  // classe » dès le 3e arrêt, inchangé.
  const ARRETS_MAX = 9;
  function arretSuivant(arrets) {
    return Math.min(ARRETS_MAX, arrets + 1);
  }
  const arretsDe = (ligne, index) => Math.floor(ligne.ar[index] / 3);
  const repriseDe = (ligne, index) => ligne.ar[index] % 3;
  function poserArret(ligne, index, arrets, reprise) {
    ligne.ar[index] = Math.min(ARRETS_MAX, Math.max(0, arrets)) * 3 + entier(reprise, 0, REPRISE.seul);
  }
  // `x` : un retour raté (1), et le 2e calcul qui attend (2) ; lot P1, au-
  // dessus (× 4) : la SORTE du calcul raté à un retour (0 : aucune, 1 à 60).
  // Rangée dans `x` plutôt que dans une liste à elle : une clé par module de
  // plus aurait mis le pire cas à 2 027 clés, au-dessus des 2 000 que le
  // serveur accepte. `x` va donc de 0 à 243.
  const X_RATE = 1;
  const X_SECOND = 2;
  const X_SORTE = 4;
  const X_MAX = X_RATE + X_SECOND + X_SORTE * SEUILS.sortes;
  function sorteDe(ligne, index) {
    return Math.floor(ligne.x[index] / X_SORTE);
  }
  function poserSorte(ligne, index, sorte) {
    ligne.x[index] = (ligne.x[index] % X_SORTE) + X_SORTE * entier(sorte, 0, SEUILS.sortes);
  }

  function planVide() {
    return PLAN_MAX.map(() => 0);
  }

  function seanceVide() {
    return {jour: null, etape: 0, n: 0, i: 0, g: 0, p: planVide(), j: enCoursVide(), parts: []};
  }

  function creerParcours() {
    return {
      version: VERSION,
      epoque: 0,
      prenom: "",
      modules: {},
      seance: seanceVide(),
      seances: [],
      journal: journalVide(),
      jours: [],
      ceintures: ceinturesVides(),
      paliers: ceinturesVides(),
      quarts: quartsVides(),
      // Lot V3 : les calculs ratés (voir plus bas, « les calculs ratés »).
      rates: [],
      // Lot « journal des étoiles » (version 25).
      gestes: [],
      // Lot « le carnet de l'année » (version 30).
      carnet: [],
      // Lot « Je fais le point » (version 32).
      points: []
    };
  }

  // Une date par étage (null : pas gagnée, pas joué).
  function ceinturesVides() {
    return Array.from({length: SEUILS.ceintures.nombre}, () => null);
  }

  // Le remplissage de la ceinture de chaque étage à ne pas faire reculer (0
  // à 3 quarts ; 0 : rien à garder).
  function quartsVides() {
    return Array.from({length: SEUILS.ceintures.nombre}, () => 0);
  }

  // Une liste d'entiers bornés, à la longueur du format : chaque valeur
  // reste à SA place (une valeur refusée vaut 0), ce qui dépasse est coupé,
  // ce qui manque vaut 0.
  function normaliserListe(brut, nombre, maximum) {
    const liste = Array.isArray(brut) ? brut : [];
    return Array.from({length: nombre}, (_, index) => entier(liste[index], 0, maximum));
  }

  function normaliserDates(brut, nombre) {
    const liste = Array.isArray(brut) ? brut : [];
    return Array.from({length: nombre}, (_, index) => dateOuNull(liste[index]));
  }

  // `aujourdhui` : le jour de la relecture, passé par l'appelant — jamais
  // l'horloge du poste relue ici (relecture de Codex du 22/11 : deux
  // appareils qui réparaient la même copie à des dates différentes
  // fabriquaient deux échéances).
  // `niveaux` : combien de niveaux a la ligne lue (le format d'aujourd'hui ;
  // moins pour une ligne de version 12 d'un module coupé au lot K1b).
  // Correctif P1 (relecture de Codex du 27/11) : `xMax`, la plus grande
  // valeur de `x` que la version lue pouvait écrire — 3 avant la version 14
  // (une copie de version 13 abîmée à 241 était lue 0 par la page de
  // version 13 : elle l'est encore, au lieu de devenir « sorte 60, un
  // retour raté »).
  // Les places des causes d'erreur d'un module (correctif du 18/12/2026).
  function causesMax(id) { return Math.max(SEUILS.causes, SEUILS.causesPar[id] || 0); }

  function normaliserModule(id, brut, aujourdhui = jourLocal(), niveaux = NIVEAUX[id], xMax = X_MAX) {
    const k = niveaux;
    const ligne = moduleVide(id, k);
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) return ligne;
    const jour = dateOuNull(aujourdhui) || jourLocal();
    ligne.vu = dateOuNull(brut.vu);
    ligne.b = normaliserListe(brut.b, k, SEUILS.revision.boites);
    ligne.a = normaliserListe(brut.a, k, 1);
    ligne.x = normaliserListe(brut.x, k, xMax);
    ligne.r = normaliserListe(brut.r, k, SEUILS.tente.essais);
    ligne.pe = normaliserListe(brut.pe, k, SEUILS.retour.perdues);
    ligne.ar = normaliserListe(brut.ar, k, ARRETS_MAX * 3 + REPRISE.seul);
    ligne.g = normaliserListe(brut.g, k, SEUILS.compteur);
    ligne.w = normaliserListe(brut.w, k, W_MAX);
    ligne.m = normaliserListe(brut.m, k, MARQUES.max).map((nombre, i) => (pertesDe(nombre) < ligne.pe[i] ? nombreDe(ligne.pe[i], []) : nombre));
    if (ligne.v) ligne.v = normaliserListe(brut.v, k, PAQUETS.max);
    ligne.d = normaliserDates(brut.d, k);
    ligne.s = normaliserDates(brut.s, k);
    const echeances = Array.isArray(brut.e) ? brut.e : [];
    const rates = normaliserDates(brut.q, k);
    const boites = Array.isArray(brut.b) ? brut.b : [];
    for (let i = 0; i < k; i += 1) {
      // Correctif K1 (relecture de Codex du 26/11) : une boîte ABÎMÉE (99,
      // un texte, une case qui manque) n'est pas une étoile perdue. Cette
      // copie ne sait plus rien de cette étoile : son compteur vaut 0, et à
      // la fusion toute copie valide passe devant (avant, la boîte lue 0
      // gagnait à compteur égal, et l'étoile partait).
      if (entier(boites[i], 0, SEUILS.revision.boites, -1) < 0) {
        ligne.x[i] = 0; ligne.ar[i] = 0; ligne.r[i] = 0; ligne.g[i] = 0;
        ligne.w[i] = 0; ligne.m[i] = nombreDe(ligne.pe[i], []);
      }
      if (ligne.b[i]) {
        // Gagnée : une échéance (abîmée ou absente : le jour de la
        // relecture, elle revient tout de suite) ; plus rien d'arrêté ni de
        // tenté. `q` : le jour de son premier calcul faux tant que le 2e
        // attend (pour que le 2e calcul soit un AUTRE calcul, même la page
        // rechargée entre les deux).
        // Correctif P1 (relecture de Codex du 27/11) : une échéance plus
        // d'un an après le plus long délai d'une boîte (une date abîmée, le
        // 31/12/9999) ne peut venir d'aucun geste : l'étoile revient tout de
        // suite, au lieu de ne plus jamais revenir. (Un an de marge : une
        // horloge d'appareil en avance, des tests qui jouent des mois
        // d'avance, ne la font pas revenir plus tôt.)
        ligne.e[i] = dateOuNull(echeances[i]) || jour;
        if (ligne.e[i] > ajouterJours(jour, DELAI_MAX + 365)) ligne.e[i] = jour;
        ligne.ar[i] = 0; ligne.r[i] = 0;
        ligne.q[i] = ligne.x[i] & X_SECOND ? rates[i] : null;
      } else {
        // Pas tenue : rien du retour ; le jour du dernier « Je tente » raté
        // ne vaut que s'il y en a eu un. (Lot P1 : ni sorte ratée.)
        // Lot correctif du 29/11 : plus d'échéance (plus de semaine
        // d'attente) — une date lue d'une ancienne copie est oubliée.
        ligne.x[i] = 0;
        ligne.e[i] = null;
        ligne.q[i] = ligne.r[i] ? rates[i] : null;
        // Jamais perdue et pas tenue : elle n'a jamais été gagnée (une
        // étoile ne quitte ses boîtes qu'en se perdant, et `pe` monte). Un
        // jour d'entrée resté là est incohérent (une copie abîmée) : écarté —
        // Mon espace comptait « +1 étoile cette semaine » sur une étoile
        // jamais tenue. Gagnée puis perdue, elle garde son jour d'entrée.
        if (!ligne.pe[i]) ligne.d[i] = null;
        // Version 16 : un dernier geste réglé seulement sur une étoile déjà
        // gagnée un jour.
        if (!ligne.pe[i]) ligne.w[i] = 0;
      }
      // Solide un jour : seulement une étoile déjà gagnée un jour.
      if (!ligne.d[i] && !ligne.b[i]) ligne.s[i] = null;
    }
    if (brut.c && typeof brut.c === "object" && !Array.isArray(brut.c)) {
      Object.keys(brut.c).filter(cause => /^\d{1,2}$/.test(cause)).sort((x, y) => Number(x) - Number(y))
        .slice(0, causesMax(id)).forEach(cause => {
          const compte = entier(brut.c[cause], 1, SEUILS.compteur);
          if (compte) ligne.c[String(Number(cause))] = compte;
        });
    }
    return ligne;
  }

  function normaliserPlan(brut) {
    const liste = Array.isArray(brut) ? brut : [];
    const plan = PLAN_MAX.map((maximum, index) => entier(liste[index], 0, maximum));
    // Les minutes : 10 ou 15, sinon 0 (lu 10).
    if (!SEUILS.seance.minutes.includes(plan[PLAN.minutes])) plan[PLAN.minutes] = 0;
    // Une séance fermée n'a ni paquet ni étape.
    if (plan[PLAN.ouverte] !== 1) return planVide();
    if (!plan[PLAN.paquet]) plan[PLAN.obligatoire] = 0;
    return plan;
  }

  // La version d'une progression brute (relecture de Codex du 22/11, B1 et
  // G5) : un ENTIER de 1 à 999, un vrai nombre — sinon 0, « illisible ».
  // Une version absente, en texte ou fractionnaire (10,5) n'est JAMAIS prise
  // pour une version ancienne à reprendre.
  function versionDe(brut) {
    const version = brut && typeof brut === "object" && !Array.isArray(brut) ? brut.version : null;
    return typeof version === "number" && Number.isInteger(version) && version >= 1 && version <= 999 ? version : 0;
  }

  // Écrite par une page PLUS RÉCENTE que ce moteur : rien n'en est lu, rien
  // n'en est fusionné ni enregistré par-dessus (B1). Une version au-delà de
  // 999 (le serveur la refuse) compte comme plus récente, elle aussi.
  function tropRecente(brut) {
    const version = brut && typeof brut === "object" && !Array.isArray(brut) ? brut.version : null;
    return typeof version === "number" && Number.isInteger(version) && version > VERSION;
  }

  // Lot K1b : une progression de VERSION 12, reprise en version 13 (les
  // règles sont en haut du fichier). Rend un objet brut au format de la
  // version 13, que normaliserParcours relit ensuite comme n'importe quel
  // autre ; `brut` n'est pas modifié. Elle ne dépend que de la copie lue et
  // du jour de la relecture : deux appareils qui reprennent la même copie
  // obtiennent la même chose, et reprendre puis fusionner donne ce que donne
  // fusionner puis reprendre — sauf pour `quarts`, le remplissage gardé de
  // la ceinture en cours (G9), qui n'est qu'un souvenir de l'écran : la
  // fusion en garde le plus haut.
  const PAR_ETOILE_12 = Object.freeze(["b", "e", "a", "x", "r", "q", "pe", "d", "s", "ar", "g"]);
  function reprendreVersion12(brut, aujourdhui) {
    const modules = {};
    const source = brut.modules && typeof brut.modules === "object" && !Array.isArray(brut.modules) ? brut.modules : {};
    CODES.forEach(id => {
      if (!Object.prototype.hasOwnProperty.call(source, id)) return;
      const avant = COUPE_K1B.niveaux[id];
      if (!avant) { modules[id] = source[id]; return; }
      // La ligne relue AVEC SES NIVEAUX D'AVANT : une liste plus longue (une
      // copie trafiquée) ne devient pas les étoiles neuves.
      const ligne = normaliserModule(id, source[id], aujourdhui, avant);
      const neuve = moduleVide(id);
      neuve.vu = ligne.vu;
      neuve.c = ligne.c;
      PAR_ETOILE_12.forEach(cle => { for (let i = 0; i < avant; i += 1) neuve[cle][i] = ligne[cle][i]; });
      COUPE_K1B.moities[id].forEach(([bas, haut]) => {
        // Le compteur suit toujours (c'est lui qui départage deux appareils :
        // les deux moitiés doivent départager pareil). Jamais gagnée : rien
        // d'autre ne passe à la moitié du haut.
        // Correctif K1b : il reste dans l'étage « reporté d'avant » (4 999
        // au plus) — un geste fait en version 13 sur la moitié du haut passe
        // toujours devant (marquer).
        const herite = Math.min(COMPTEUR_HERITE_MAX, ligne.g[bas]);
        neuve.g[haut] = herite;
        if (!ligne.b[bas] && !ligne.d[bas]) return;
        PAR_ETOILE_12.forEach(cle => { neuve[cle][haut] = ligne[cle][bas]; });
        neuve.g[haut] = herite;
        // Un J'apprends ne se partage pas ; le 2e calcul qui attend reste à
        // la moitié du bas (celle du haut revient avec un premier calcul).
        neuve.ar[haut] = 0;
        neuve.x[haut] &= X_RATE;
        if (ligne.b[bas]) neuve.q[haut] = null;
      });
      modules[id] = neuve;
    });
    // (Les quatre ceintures de la version 12 : un nombre figé.)
    const quatre = 4;
    const ceintures = normaliserDates(brut.ceintures, quatre);
    const tests = normaliserDates(brut.paliers, quatre);
    const quarts = normaliserListe(brut.quarts, quatre, SEUILS.ceintures.quarts - 1);
    // Les ceintures des trois étages nés des bases.
    let trois = [ceintures[0], ceintures[0], ceintures[0]];
    if (!ceintures[0]) {
      trois = [null, null, null];
      for (let etage = 0; etage < COUPE_K1B.etages.length; etage += 1) {
        const jours = COUPE_K1B.etages[etage].map(cle => {
          const [id, numero] = cle.split("-");
          const ligne = Object.prototype.hasOwnProperty.call(modules, id) ? normaliserModule(id, modules[id], aujourdhui) : null;
          return ligne && ligne.b[numero - 1] > 0 ? ligne.d[numero - 1] : null;
        });
        // (Dans l'ordre : une ceinture ne se donne pas au-dessus d'un étage
        // pas fini. Une étoile tenue sans jour d'entrée connu : pas de jour
        // pour la ceinture, la prochaine étape jouée la donnera.)
        if (jours.some(jour => !jour)) break;
        trois[etage] = jours.slice().sort().pop();
      }
    }
    // G9 — la ceinture qui se remplit ne recule pas. Ce que l'élève voyait
    // sur la ceinture des bases (ses étoiles tenues sur les 44 d'avant, ou
    // le remplissage déjà gardé s'il était plus haut) est gardé pour la
    // ceinture qu'il remplit maintenant : le premier des trois étages pas
    // encore gagné. Les deux autres partent de leur compte. (Sans cela, un
    // élève qui a gagné d'abord les tables et les fractions verrait un quart
    // devenir zéro : 12 étoiles sur 44, puis 2 sur 14.) Le compte, lui, dit
    // toujours vrai ; une ceinture ne se gagne que par ses étoiles.
    const nes = [0, 0, 0];
    const enCours = trois.findIndex(jour => !jour);
    if (enCours >= 0) {
      const hautes = new Set(Object.keys(COUPE_K1B.moities).flatMap(id => COUPE_K1B.moities[id].map(([, haut]) => `${id}-${haut + 1}`)));
      const avant = COUPE_K1B.etages.flat().filter(cle => !hautes.has(cle));
      const tenues = avant.filter(cle => {
        const [id, numero] = cle.split("-");
        const ligne = Object.prototype.hasOwnProperty.call(modules, id) ? normaliserModule(id, modules[id], aujourdhui) : null;
        return Boolean(ligne && ligne.b[numero - 1] > 0);
      }).length;
      const vu = tenues === avant.length ? 0 : Math.floor(SEUILS.ceintures.quarts * tenues / avant.length);
      nes[enCours] = Math.min(SEUILS.ceintures.quarts - 1, Math.max(quarts[0], vu));
    }
    return Object.assign({}, brut, {
      version: VERSION_13, modules,
      ceintures: [...trois, ...ceintures.slice(1)],
      paliers: [tests[0], tests[0], tests[0], ...tests.slice(1)],
      quarts: [...nes, ...quarts.slice(1)]
    });
  }

  // `aujourdhui` : le jour de la relecture (les dates de repli et les bornes
  // se calculent sur lui).
  // Une progression d'une AUTRE version que la nôtre :
  //  - de version 12 : REPRISE en version 13, sans rien perdre (lot K1b,
  //    reprendreVersion12) ;
  //  - plus ancienne (2 à 11) ou de version illisible : elle repart de zéro
  //    (aucun élève n'avait joué avant la version 12). Son époque
  //    est gardée : une version restaurée par le professeur, ou une remise à
  //    zéro, gagne toujours en bloc ; le prénom (un visiteur sans code) aussi ;
  //  - plus récente : rendue vide, elle aussi — l'appelant (charger,
  //    recevoir, sauver) ne l'utilise pas et passe en lecture seule.
  // Correctif du lot « la 6e complète » (relecture de Codex du 28/11) : les
  // étoiles qu'une page de version 14 (ou plus ancienne) ne pouvait PAS
  // jouer — les dix étoiles neuves de La 6e. Une copie ancienne qui porte
  // quelque chose à ces places (une copie abîmée ou trafiquée : aucun geste
  // n'a pu l'écrire) ne donne pas d'étoile : ces places repartent vides.
  //  - `modules` : les modules qui n'avaient aucun niveau jouable avant (leur
  //    ligne entière repart vide, niveaux réservés compris) ;
  //  - F11 : sa troisième case seulement, et les causes de « Une fraction
  //    d'un nombre » (7, 8, 9), qu'aucune page ancienne ne pouvait compter.
  const NEUVES_15 = Object.freeze({modules: Object.freeze(["D10", "D11", "D12", "D14", "F10", "P1", "P2", "D16"]), F11: 2, causesF11: Object.freeze(["7", "8", "9"])});
  // Lot V2 (version 17) : ce qu'une copie de version 16 ou plus ancienne ne
  // pouvait pas écrire — les places des 18 étoiles neuves (de 0 : A1 3 à 7,
  // M1 9 à 12, M4 2 à 7, M5 1, F1 3, P1 3) — repart vide ; et la sorte
  // gardée dans `x` des onze étoiles coupées (ou changées) s'efface.
  // (NEUVES_16 : plus haut, avant les rangs.)
  const COUPEES_16 = Object.freeze({A1: Object.freeze([0, 1]), M1: Object.freeze([0, 1, 4, 5]), M4: Object.freeze([0, 1]), M5: Object.freeze([0]), F1: Object.freeze([0]), P1: Object.freeze([0])});
  function viderNeuves16(parcours) {
    Object.keys(NEUVES_16).forEach(id => {
      const ligne = parcours.modules[id];
      if (!ligne) return;
      const vide = moduleVide(id);
      NEUVES_16[id].forEach(i => Object.keys(vide).forEach(champ => { if (Array.isArray(vide[champ])) ligne[champ][i] = vide[champ][i]; }));
      COUPEES_16[id].forEach(i => { ligne.x[i] &= X_RATE + X_SECOND; });
    });
  }
  // Lot 5e-A (version 19) : ce qu'une copie de version 18 ou plus ancienne
  // ne pouvait pas écrire repart vide — les modules neufs (E1, L1, L2,
  // F15, M14) et, dans chaque ligne, toute place qu'une page de version 18
  // ne jouait pas (les places neuves, M4-9 et M11-3 ; les places réservées).
  // Les places jouables gardent tout. Les lignes ont déjà la longueur du
  // jour (normaliserModule) : une place réservée disparue est déjà coupée.
  function viderNeuves18(parcours) {
    Object.keys(parcours.modules).forEach(id => {
      if (!Object.prototype.hasOwnProperty.call(NIVEAUX_18, id)) { delete parcours.modules[id]; return; }
      const ligne = parcours.modules[id];
      const vide = moduleVide(id);
      for (let i = 0; i < NIVEAUX[id]; i += 1) {
        if (jouable18(id, i + 1)) continue;
        Object.keys(vide).forEach(champ => { if (Array.isArray(vide[champ])) ligne[champ][i] = vide[champ][i]; });
      }
    });
  }
  // Lot « Jusqu'à 20 » (version 20) : ce qu'une copie de version 19 ou plus
  // ancienne ne pouvait pas écrire repart vide — les modules neufs (P5, X8,
  // X9, R7, E2, L3, P6) et, dans chaque ligne, les places au-delà de sa
  // longueur de la version 19 (A1-9, C2-5, L2-9 et L2-10, F15-3). Toutes les
  // autres places gardent tout, réservées comprises (le lot 3e-A construit
  // des étoiles de la 3e en version 19). (« Doubles et presque-doubles »
  // perd 7 + 4 et 7 + 5 : le numéro de leur sorte reste, vide, dans le
  // noyau — SORTES_FIGEES ; rien à effacer ici.)
  function viderNeuves19(parcours) {
    Object.keys(parcours.modules).forEach(id => {
      if (!Object.prototype.hasOwnProperty.call(NIVEAUX_19, id)) { delete parcours.modules[id]; return; }
      const ligne = parcours.modules[id];
      const vide = moduleVide(id);
      for (let i = NIVEAUX_19[id]; i < NIVEAUX[id]; i += 1) {
        Object.keys(vide).forEach(champ => { if (Array.isArray(vide[champ])) ligne[champ][i] = vide[champ][i]; });
      }
    });
  }
  // Lot « les manques du collège » (version 24) : les places au-delà des
  // longueurs de la version 23 (F11-4) et les modules neufs (N1, N2, P7,
  // M15) repartent vides — aucune page d'avant ne pouvait y écrire.
  function viderNeuves23(parcours) {
    Object.keys(parcours.modules).forEach(id => {
      if (!Object.prototype.hasOwnProperty.call(NIVEAUX_23, id)) { delete parcours.modules[id]; return; }
      const ligne = parcours.modules[id];
      const vide = moduleVide(id);
      for (let i = NIVEAUX_23[id]; i < NIVEAUX[id]; i += 1) {
        Object.keys(vide).forEach(champ => { if (Array.isArray(vide[champ])) ligne[champ][i] = vide[champ][i]; });
      }
    });
  }
  // Lot « la seconde complète » (version 26) : les places au-delà des
  // longueurs de la version 25 (X9-3, E2-5, L3-3) et le module neuf (G1)
  // repartent vides — aucune page d'avant ne pouvait y écrire.
  function viderNeuves25(parcours) {
    Object.keys(parcours.modules).forEach(id => {
      if (!Object.prototype.hasOwnProperty.call(NIVEAUX_25, id)) { delete parcours.modules[id]; return; }
      const ligne = parcours.modules[id];
      const vide = moduleVide(id);
      for (let i = NIVEAUX_25[id]; i < NIVEAUX[id]; i += 1) {
        Object.keys(vide).forEach(champ => { if (Array.isArray(vide[champ])) ligne[champ][i] = vide[champ][i]; });
      }
    });
  }
  // Lot « la première » (version 27) : les modules neufs (S1, Q1 et les
  // réservés) repartent vides — aucune page d'avant ne pouvait y écrire.
  function viderNeuves26(parcours) {
    Object.keys(parcours.modules).forEach(id => {
      if (!Object.prototype.hasOwnProperty.call(NIVEAUX_26, id)) delete parcours.modules[id];
    });
  }
  // Lot « la proportionnalité au CM1 et au CM2 » (version 28) : les places
  // au-delà des longueurs de la version 27 (P7-3, P7-4) repartent vides —
  // aucune page d'avant ne pouvait y écrire.
  function viderNeuves27(parcours) {
    Object.keys(parcours.modules).forEach(id => {
      if (!Object.prototype.hasOwnProperty.call(NIVEAUX_27, id)) { delete parcours.modules[id]; return; }
      const ligne = parcours.modules[id];
      const vide = moduleVide(id);
      for (let i = NIVEAUX_27[id]; i < NIVEAUX[id]; i += 1) {
        Object.keys(vide).forEach(champ => { if (Array.isArray(vide[champ])) ligne[champ][i] = vide[champ][i]; });
      }
    });
  }
  // Lots « les mots et le choix de l'opération » et « les étoiles qui manquent » (version 35) : les places au-delà des
  // longueurs de la version 34 et les modules neufs (O1, O2, E4, L5) repartent vides
  // — aucune page d'avant ne pouvait y écrire.
  function viderNeuves34(parcours) {
    Object.keys(parcours.modules).forEach(id => {
      if (!Object.prototype.hasOwnProperty.call(NIVEAUX_34, id)) { delete parcours.modules[id]; return; }
      const ligne = parcours.modules[id];
      const vide = moduleVide(id);
      for (let i = NIVEAUX_34[id]; i < NIVEAUX[id]; i += 1) {
        Object.keys(vide).forEach(champ => { if (Array.isArray(vide[champ])) ligne[champ][i] = vide[champ][i]; });
      }
    });
  }
  // … — G9 : du CE1 à la 3e, chaque ceinture a des étoiles de plus (ou une
  // qui arrive d'un autre étage) ; un élève qui remplissait l'une d'elles
  // garde le remplissage qu'il voyait sur les étoiles de la version 34
  // (FIGÉES).
  const ETAGES_34 = Object.freeze({
    2: Object.freeze(["A10-4", "A10-5", "A4-3", "A11-1", "A11-4", "A7-1", "A2-6", "A3-5", "A2-2", "A2-3", "A3-2", "A5-5", "A6-1", "M1-3", "M1-9", "M4-3", "M4-4", "M4-5",
      "M4-6", "M4-1", "M4-7", "M4-8", "M4-2", "M8-1", "F8-1", "F8-2"]),
    3: Object.freeze(["A10-3", "A11-3", "A7-2", "A8-1", "A5-2", "A6-2", "A5-3", "M1-7", "M1-8", "M1-5", "M1-11", "M1-12", "M1-6", "M1-13", "M2-1", "M3-1", "M5-1", "M5-2",
      "M6-1", "M6-2", "M8-2", "F6-1", "F9-1"]),
    4: Object.freeze(["A6-3", "A3-3", "A7-3", "A4-4", "A8-2", "A2-4", "A2-5", "M2-2", "M7-1", "M3-2", "M7-2", "M8-3", "M10-1", "P7-3", "M11-1", "M12-1", "M11-2", "D1-1",
      "D2-1", "D3-1", "F1-1", "F1-4", "D1-2", "D4-1", "F2-1", "F5-1", "F6-2", "F5-2", "F3-1", "F3-2", "F8-3", "F9-2", "C1-1", "C3-1", "C3-2"]),
    5: Object.freeze(["A5-4", "A6-4", "A3-4", "A9-1", "M3-3", "M7-3", "M10-2", "D9-1", "D9-2", "M13-1", "M13-2", "M12-2", "M13-3", "P7-4", "D2-2", "D3-2", "D1-3", "D2-3",
      "D3-3", "F1-2", "D6-1", "D4-2", "D5-1", "D6-2", "D4-3", "D7-1", "N2-1", "D8-1", "D8-2", "D8-3", "D8-4", "D8-5", "F2-2", "F6-3", "F6-4", "F9-3",
      "F3-3", "F4-1", "F11-1", "F4-2", "C1-2", "C3-3", "C1-3", "C4-1", "C4-2"]),
    6: Object.freeze(["N1-1", "N2-2", "D5-2", "D6-3", "A9-2", "D7-2", "D7-3", "D2-4", "D10-1", "D10-2", "D11-1", "D14-1", "D12-1", "D16-1", "D14-3", "M9-1", "M10-3",
      "M12-3", "M9-2", "M11-3", "F1-3", "F11-2", "F11-3", "F11-4", "M15-1", "F10-1", "P7-1", "P1-1", "P1-4", "P2-1"]),
    7: Object.freeze(["R1-1", "R2-1", "N1-2", "R3-1", "R2-2", "R4-1", "R4-2", "C2-1", "C2-2", "C2-3", "C2-4", "C5-1", "X1-1", "X1-2", "X1-3", "M4-9", "D11-2", "D13-1",
      "D15-1", "D15-2", "D14-2", "N1-3", "F10-2", "P1-2", "P2-2", "P7-2", "L1-1", "L1-2", "E1-1", "L2-1", "L2-2", "L2-3"]),
    8: Object.freeze(["R5-1", "R5-2", "R5-3", "R6-1", "R6-2", "R8-1", "F7-1", "F12-1", "F12-2", "F13-1", "F13-2", "F13-3", "F15-1", "F15-2", "N1-4", "X2-1", "X2-2",
      "X7-1", "X7-2", "X4-1", "X4-2", "X3-1", "X3-2", "P3-1", "P3-2", "P4-1", "P4-2", "P4-3", "P3-3", "L1-3", "E1-2", "E1-3", "L2-6", "L2-4", "L2-5"]),
    9: Object.freeze(["M14-1", "F7-2", "F15-3", "X5-1", "X7-3", "X5-2", "C2-5", "X6-1", "X6-2", "E1-4", "E3-1", "E1-6", "E1-5", "L1-4", "L2-9", "L2-7", "L4-1", "C5-2",
      "L2-8", "L2-10", "P4-4", "P5-1", "P8-1"])
  });
  // Lot « les petits problèmes » (version 36) : O3 à O9 partent vides — aucune
  // page d'avant ne pouvait y écrire.
  function viderNeuves35(parcours) {
    Object.keys(parcours.modules).forEach(id => {
      if (!Object.prototype.hasOwnProperty.call(NIVEAUX_35, id)) delete parcours.modules[id];
    });
  }
  // Le même lot — G9 : du CE2 à la 3e, chaque étage gagne une à trois
  // étoiles ; un élève qui remplissait l'une de ces ceintures garde le
  // remplissage qu'il voyait sur les étoiles de la version 35 (FIGÉES).
  const ETAGES_35 = Object.freeze({
    3: Object.freeze(["A10-3", "A11-3", "M1-7", "M4-10", "M2-1", "A5-2", "A6-2", "M1-8", "M3-1", "A7-2", "M1-5", "M1-11", "M1-12", "M5-1", "M5-2", "M6-1", "A8-1",
      "M1-6", "M1-13", "F6-1", "A5-3", "F9-1", "M6-2", "M8-2", "N1-6", "O1-1", "O2-1", "H1-3", "H1-4"]),
    4: Object.freeze(["A2-4", "A6-3", "D1-1", "M2-2", "F2-1", "A3-3", "D2-1", "D3-1", "M7-1", "A7-3", "F1-1", "F1-4", "A2-5", "M3-2", "D1-2", "F3-1", "A4-4",
      "M7-2", "D4-1", "F3-2", "C1-1", "A8-2", "F5-1", "M8-3", "C3-1", "M10-1", "P7-3", "C3-2", "F6-2", "M11-1", "F5-2", "F8-3", "M12-1", "M11-2", "F9-2", "N1-7",
      "N2-1", "N2-3", "O1-2", "O2-2", "H1-5", "H1-6"]),
    5: Object.freeze(["A5-4", "A6-4", "D2-2", "D3-2", "M3-3", "F2-2", "D8-1", "F3-3", "M13-1", "D1-3", "D2-3", "D3-3", "F1-2", "D6-1", "M7-3", "D4-2", "D5-1",
      "F4-1", "D6-2", "M13-2", "D8-2", "D8-3", "F6-3", "A3-4", "D4-3", "C1-2", "D7-1", "M10-2", "F6-4", "D8-4", "D8-5", "D9-1", "C3-3", "M12-2", "D9-2", "M13-3",
      "A9-1", "C1-3", "F11-1", "C4-1", "F9-3", "C4-2", "F4-2", "P7-4", "M15-1", "M15-2", "H1-7"]),
    6: Object.freeze(["D2-4", "N1-1", "N2-4", "N2-2", "D5-2", "M9-1", "F1-3", "D10-1", "D6-3", "M10-3", "D11-1", "A9-2", "D10-2", "D7-2", "M12-3", "D14-1", "F11-2",
      "N1-8", "P7-1", "P1-1", "P1-4", "M9-2", "D7-3", "D12-1", "F11-3", "F11-4", "D16-1", "P2-1", "F10-1", "M11-3", "D14-3", "H1-8", "H1-9"]),
    7: Object.freeze(["R1-1", "R2-1", "N1-2", "R3-1", "R2-2", "R4-1", "R4-2", "C2-1", "X1-1", "C2-2", "X1-2", "C2-3", "X1-3", "C2-4", "C5-1", "M4-9", "D11-2",
      "D13-1", "D15-1", "D15-2", "D14-2", "N1-3", "F10-2", "P1-2", "P2-2", "P7-2", "L1-1", "L1-2", "E1-1", "E4-1", "E4-2", "L2-1", "L2-2", "L2-3", "O1-3", "O2-3"]),
    8: Object.freeze(["R5-1", "R5-2", "R5-3", "R6-1", "R6-2", "F7-1", "F12-1", "F12-2", "F13-1", "F13-2", "F13-3", "F15-1", "F15-2", "N1-4", "X2-1", "X2-2", "X7-1",
      "X7-2", "X4-1", "X4-2", "X3-1", "X3-2", "P3-1", "P3-2", "P4-1", "P4-2", "P4-3", "P3-3", "L1-3", "L5-1", "E1-2", "E1-3", "L2-6", "L2-4", "L5-2", "L2-5",
      "L5-3", "O1-4", "R8-1"]),
    9: Object.freeze(["M14-1", "F7-2", "X5-1", "X7-3", "X5-2", "X6-1", "X6-2", "F15-3", "C2-5", "E1-4", "E3-1", "E4-3", "E1-6", "E1-5", "L1-4", "L2-9", "L2-7",
      "L4-1", "C5-2", "L2-8", "L2-10", "P4-4", "P5-1", "P8-1"])
  });
  function garderQuartsAvant36(parcours) {
    Object.keys(ETAGES_35).forEach(etage => {
      const k = Number(etage) - 1;
      if (parcours.ceintures[k]) return;
      const liste = ETAGES_35[etage];
      const tenues = liste.filter(cle => {
        const [id, numero] = cle.split("-");
        return tenue(ligneDe(parcours, id), Number(numero) - 1);
      }).length;
      if (tenues >= liste.length) return;
      const vu = Math.floor(SEUILS.ceintures.quarts * tenues / liste.length);
      parcours.quarts[k] = Math.min(SEUILS.ceintures.quarts - 1, Math.max(parcours.quarts[k], vu));
    });
  }
  function garderQuartsAvant35(parcours) {
    Object.keys(ETAGES_34).forEach(etage => {
      const k = Number(etage) - 1;
      if (parcours.ceintures[k]) return;
      const liste = ETAGES_34[etage];
      const tenues = liste.filter(cle => {
        const [id, numero] = cle.split("-");
        return tenue(ligneDe(parcours, id), Number(numero) - 1);
      }).length;
      if (tenues >= liste.length) return;
      const vu = Math.floor(SEUILS.ceintures.quarts * tenues / liste.length);
      parcours.quarts[k] = Math.min(SEUILS.ceintures.quarts - 1, Math.max(parcours.quarts[k], vu));
    });
  }
  // Lot « la proportionnalité au CM1 et au CM2 » — G9 : le CM1 passe de 34 à
  // 35 étoiles, le CM2 de 44 à 45 ; un élève qui remplissait l'une de ces
  // ceintures garde le remplissage qu'il voyait sur les étoiles de la
  // version 27 (FIGÉES).
  const ETAGES_27 = Object.freeze({
    4: Object.freeze(["A2-4", "A6-3", "D1-1", "M2-2", "F2-1", "A3-3", "D2-1", "D3-1", "M7-1", "A7-3", "F1-1", "F1-4", "A2-5", "M3-2", "D1-2", "F3-1", "A4-4",
      "M7-2", "D4-1", "F3-2", "C1-1", "A8-2", "F5-1", "M8-3", "C3-1", "M10-1", "C3-2", "F6-2", "M11-1", "F5-2", "F8-3", "M12-1", "M11-2", "F9-2"]),
    5: Object.freeze(["A5-4", "A6-4", "D2-2", "D3-2", "M3-3", "F2-2", "D8-1", "F3-3", "M13-1", "D1-3", "D2-3", "D3-3", "F1-2", "D6-1", "M7-3", "D4-2", "D5-1",
      "F4-1", "D6-2", "M13-2", "D8-2", "D8-3", "F6-3", "A3-4", "D4-3", "C1-2", "D7-1", "N2-1", "M10-2", "F6-4", "D8-4", "D8-5", "D9-1", "C3-3", "M12-2", "D9-2",
      "M13-3", "A9-1", "C1-3", "F11-1", "C4-1", "F9-3", "C4-2", "F4-2"])
  });
  // Lot « Décimaux : un peu de tout » — G9 : la 6e passe de 29 à 30
  // étoiles ; un élève qui remplissait cette ceinture garde le remplissage
  // qu'il voyait sur les étoiles de la version 30 (FIGÉES).
  const ETAGES_30 = Object.freeze({
    6: Object.freeze(["N1-1", "N2-2", "D5-2", "D6-3", "A9-2", "D7-2", "D7-3", "D2-4", "D10-1", "D10-2", "D11-1", "D14-1", "D12-1", "D16-1", "M9-1", "M10-3", "M12-3", "M9-2", "M11-3", "F1-3", "F11-2", "F11-3", "F11-4", "M15-1", "F10-1", "P7-1", "P1-1", "P1-4", "P2-1"])
  });
  function garderQuartsAvant31(parcours) {
    Object.keys(ETAGES_30).forEach(etage => {
      const k = Number(etage) - 1;
      if (parcours.ceintures[k]) return;
      const liste = ETAGES_30[etage];
      const tenues = liste.filter(cle => {
        const [id, numero] = cle.split("-");
        return tenue(ligneDe(parcours, id), Number(numero) - 1);
      }).length;
      if (tenues >= liste.length) return;
      const vu = Math.floor(SEUILS.ceintures.quarts * tenues / liste.length);
      parcours.quarts[k] = Math.min(SEUILS.ceintures.quarts - 1, Math.max(parcours.quarts[k], vu));
    });
  }
  function garderQuartsAvant28(parcours) {
    Object.keys(ETAGES_27).forEach(etage => {
      const k = Number(etage) - 1;
      if (parcours.ceintures[k]) return;
      const liste = ETAGES_27[etage];
      const tenues = liste.filter(cle => {
        const [id, numero] = cle.split("-");
        return tenue(ligneDe(parcours, id), Number(numero) - 1);
      }).length;
      if (tenues >= liste.length) return;
      const vu = Math.floor(SEUILS.ceintures.quarts * tenues / liste.length);
      parcours.quarts[k] = Math.min(SEUILS.ceintures.quarts - 1, Math.max(parcours.quarts[k], vu));
    });
  }
  // Lot « la seconde complète » — G9 : la seconde passe de 16 à 23 étoiles ;
  // un élève qui la remplissait garde le remplissage qu'il voyait sur les
  // 16 étoiles de la version 25 (FIGÉES).
  const ETAGES_25 = Object.freeze({
    10: Object.freeze(["X8-1", "X8-2", "X9-1", "X9-2", "R7-1", "R7-2", "E2-1", "E2-2", "E2-3", "E2-4", "L3-1", "L3-2", "P6-1", "P6-2", "P6-3", "P6-4"])
  });
  function garderQuartsAvant26(parcours) {
    Object.keys(ETAGES_25).forEach(etage => {
      const k = Number(etage) - 1;
      if (parcours.ceintures[k]) return;
      const liste = ETAGES_25[etage];
      const tenues = liste.filter(cle => {
        const [id, numero] = cle.split("-");
        return tenue(ligneDe(parcours, id), Number(numero) - 1);
      }).length;
      if (tenues >= liste.length) return;
      const vu = Math.floor(SEUILS.ceintures.quarts * tenues / liste.length);
      parcours.quarts[k] = Math.min(SEUILS.ceintures.quarts - 1, Math.max(parcours.quarts[k], vu));
    });
  }
  // Lot « les manques du collège » — G9, la ceinture qui se remplit ne
  // recule pas : le CM2 passe de 43 à 44 étoiles, la 6e de 24 à 29, la 5e
  // de 29 à 32, la 4e de 34 à 35. Un élève qui remplissait l'une de ces
  // ceintures (pas encore gagnée) garde le remplissage qu'il voyait sur les
  // étoiles de la version 23 (le compte, lui, dit toujours vrai). Les
  // étoiles de chaque étage en version 23, FIGÉES (comme CP_19).
  const ETAGES_23 = Object.freeze({
    5: Object.freeze(["A5-4", "A6-4", "A3-4", "A9-1", "M3-3", "M7-3", "M10-2", "D9-1", "D9-2", "M13-1", "M13-2", "M12-2", "M13-3", "D2-2", "D3-2", "D1-3", "D2-3",
      "D3-3", "F1-2", "D6-1", "D4-2", "D5-1", "D6-2", "D4-3", "D7-1", "D8-1", "D8-2", "D8-3", "D8-4", "D8-5", "F2-2", "F6-3", "F6-4", "F9-3", "F3-3", "F4-1",
      "F11-1", "F4-2", "C1-2", "C3-3", "C1-3", "C4-1", "C4-2"]),
    6: Object.freeze(["D5-2", "D6-3", "A9-2", "D7-2", "D7-3", "D2-4", "D10-1", "D10-2", "D11-1", "D14-1", "D12-1", "D16-1", "M9-1", "M10-3", "M12-3", "M9-2",
      "M11-3", "F1-3", "F11-2", "F11-3", "F10-1", "P1-1", "P1-4", "P2-1"]),
    7: Object.freeze(["R1-1", "R2-1", "R3-1", "R2-2", "R4-1", "R4-2", "C2-1", "C2-2", "C2-3", "C2-4", "C5-1", "X1-1", "X1-2", "X1-3", "M4-9", "D11-2", "D13-1",
      "D15-1", "D15-2", "D14-2", "F10-2", "P1-2", "P2-2", "L1-1", "L1-2", "E1-1", "L2-1", "L2-2", "L2-3"]),
    8: Object.freeze(["R5-1", "R5-2", "R5-3", "R6-1", "R6-2", "R8-1", "F7-1", "F12-1", "F12-2", "F13-1", "F13-2", "F13-3", "F15-1", "F15-2", "X2-1", "X2-2",
      "X7-1", "X7-2", "X4-1", "X4-2", "X3-1", "X3-2", "P3-1", "P3-2", "P4-1", "P4-2", "P4-3", "P3-3", "L1-3", "E1-2", "E1-3", "L2-6", "L2-4", "L2-5"])
  });
  function garderQuartsAvant24(parcours) {
    Object.keys(ETAGES_23).forEach(etage => {
      const k = Number(etage) - 1;
      if (parcours.ceintures[k]) return;
      const liste = ETAGES_23[etage];
      const tenues = liste.filter(cle => {
        const [id, numero] = cle.split("-");
        return tenue(ligneDe(parcours, id), Number(numero) - 1);
      }).length;
      if (tenues >= liste.length) return;
      const vu = Math.floor(SEUILS.ceintures.quarts * tenues / liste.length);
      parcours.quarts[k] = Math.min(SEUILS.ceintures.quarts - 1, Math.max(parcours.quarts[k], vu));
    });
  }
  // Lot « Jusqu'à 20 » — G9, la ceinture qui se remplit ne recule pas : le
  // CP passe de 20 à 21 étoiles (« Passer 10 avec 7 et 6 »). Un élève qui
  // remplissait la ceinture du CP (pas encore gagnée) garde le remplissage
  // qu'il voyait sur les 20 étoiles de la version 17 à 19 (5 étoiles : un
  // quart ; 10 : deux ; 15 : trois) — sinon 5 sur 21 n'en ferait aucun. Le
  // compte, lui, dit toujours vrai (« 15 étoiles sur 21 ») ; une ceinture ne
  // se gagne que par ses étoiles. (Le lot V2 et le lot 5e-A ne gardaient
  // rien : leurs copies, d'avant la version 17, avaient un autre CP.)
  const CP_19 = Object.freeze(["A1-1", "A1-4", "A1-5", "A1-6", "A1-2", "A1-7", "A1-8", "A1-3", "A10-1", "M1-1",
    "A2-1", "A10-2", "A11-2", "M1-2", "M1-10", "A3-1", "A4-1", "A4-2", "A5-1", "M1-4"]);
  function garderQuartsDuCP19(parcours) {
    if (parcours.ceintures[0]) return;
    const tenues = CP_19.filter(cle => {
      const [id, numero] = cle.split("-");
      return tenue(ligneDe(parcours, id), Number(numero) - 1);
    }).length;
    if (tenues >= CP_19.length) return;
    const vu = Math.floor(SEUILS.ceintures.quarts * tenues / CP_19.length);
    parcours.quarts[0] = Math.min(SEUILS.ceintures.quarts - 1, Math.max(parcours.quarts[0], vu));
  }
  // (Une progression ne porte que les modules touchés : un module absent est
  // vide.)
  function viderNeuves15(parcours) {
    NEUVES_15.modules.forEach(id => { delete parcours.modules[id]; });
    const ligne = parcours.modules.F11;
    if (!ligne) return;
    const vide = moduleVide("F11");
    Object.keys(vide).forEach(champ => { if (Array.isArray(vide[champ])) ligne[champ][NEUVES_15.F11] = vide[champ][NEUVES_15.F11]; });
    NEUVES_15.causesF11.forEach(cause => { delete ligne.c[cause]; });
  }

  function normaliserParcours(brut, {aujourdhui = jourLocal()} = {}) {
    const parcours = creerParcours();
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) return parcours;
    if (tropRecente(brut)) return parcours;
    parcours.prenom = nettoyerPrenom(brut.prenom);
    // Correctif K1 (relecture de Codex du 26/11) : une version ILLISIBLE
    // (« 12 » en texte, absente) n'est pas une remise à zéro — son époque ne
    // vaut rien. Avant, cette copie vide gardait son époque, et une époque
    // plus haute effaçait en bloc le travail valide de l'autre appareil.
    if (!versionDe(brut)) return parcours;
    parcours.epoque = entier(brut.epoque, 0, 1000000);
    const jour = dateOuNull(aujourdhui) || jourLocal();
    const lue = versionDe(brut);
    const xMax = lue >= VERSION_14 ? X_MAX : X_RATE + X_SECOND;
    // (Les étoiles neuves de La 6e : vides dans une copie d'avant la version
    // 15 — viderNeuves15.)
    const ancienne = lue < VERSION_15;
    if (lue === VERSION_REPRISE) brut = reprendreVersion12(brut, jour);
    else if (!RELUES.has(lue)) return parcours;
    if (brut.modules && typeof brut.modules === "object" && !Array.isArray(brut.modules)) {
      CODES.forEach(id => {
        if (!Object.prototype.hasOwnProperty.call(brut.modules, id)) return;
        parcours.modules[id] = normaliserModule(id, brut.modules[id], jour, NIVEAUX[id], xMax);
      });
    }
    if (ancienne) viderNeuves15(parcours);
    // (Lot V2 : les étoiles neuves et les sortes des étoiles coupées.)
    if (lue < VERSION_17) viderNeuves16(parcours);
    // (Lot 5e-A : les places et les modules neufs du collège.)
    if (lue < VERSION_19) viderNeuves18(parcours);
    // (Lot « Jusqu'à 20 » : les places et les modules neufs de la version 20.)
    if (lue < VERSION_20) viderNeuves19(parcours); // (version 21 : rien de neuf à vider)
    // (Lot « les manques du collège » : les places et les modules neufs de la
    // version 24.)
    if (lue < VERSION_24) viderNeuves23(parcours);
    // (Lot « la seconde complète » : les places et le module neufs de la
    // version 26.)
    if (lue < VERSION_26) viderNeuves25(parcours);
    // (Lot « la première » : les modules neufs de la version 27.)
    if (lue < VERSION_27) viderNeuves26(parcours);
    // (Lot « la proportionnalité au CM1 et au CM2 » : les places neuves de la
    // version 28.)
    if (lue < VERSION_28) viderNeuves27(parcours);
    // (Lot « les mots et le choix de l'opération » : O1 et O2 ; et les places
    // du lot « les étoiles qui manquent ».)
    if (lue < VERSION_MOTS) viderNeuves34(parcours);
    // (Lot « les petits problèmes » : O3 à O9.)
    if (lue < VERSION_PROBLEMES) viderNeuves35(parcours);
    const seance = brut.seance && typeof brut.seance === "object" && !Array.isArray(brut.seance) ? brut.seance : {};
    parcours.seance = {
      jour: dateOuNull(seance.jour),
      etape: entier(seance.etape, 0, SEUILS.seance.etapes),
      n: entier(seance.n, 0, SEUILS.compteur),
      i: entier(seance.i, 0, IDENTITE_MAX),
      g: entier(seance.g, 0, SEUILS.compteur),
      p: normaliserPlan(seance.p),
      j: enCoursVide(),
      parts: []
    };
    // Une séance ouverte a un jour et une identité ; sinon elle est fermée.
    if (parcours.seance.p[PLAN.ouverte] === 1 && (!parcours.seance.jour || !parcours.seance.i)) parcours.seance.p = planVide();
    const rangees = normaliserSeancesEtJournal(brut.seances, brut.journal);
    parcours.seances = rangees.seances;
    parcours.journal = rangees.journal;
    // Correctif K1 : une séance ouverte que le journal dit finie (le même
    // jour, la même identité : close sur un autre appareil) est finie.
    if (parcours.seance.p[PLAN.ouverte] === 1 && seanceAuJournal(parcours, parcours.seance.jour, parcours.seance.i)) parcours.seance.p = planVide();
    if (parcours.seance.p[PLAN.ouverte] !== 1) { parcours.seance.etape = 0; parcours.seance.i = 0; parcours.seance.g = 0; }
    // Ce que la séance ouverte a fait : rien quand elle n'est pas ouverte.
    // Ses parts font foi ; `j` seul (une copie sans parts) devient la part
    // d'une source pas connue.
    if (parcours.seance.p[PLAN.ouverte] === 1) {
      let groupes = lireParts(seance.parts);
      if (!groupes.length && Array.isArray(seance.j)) groupes = lireParts([0, ...EN_COURS_MAX.map((_, index) => seance.j[index])]);
      poserParts(parcours.seance, groupes);
    }
    parcours.jours = normaliserJours(brut.jours);
    parcours.ceintures = normaliserDates(brut.ceintures, SEUILS.ceintures.nombre);
    parcours.paliers = normaliserDates(brut.paliers, SEUILS.ceintures.nombre);
    parcours.quarts = normaliserListe(brut.quarts, SEUILS.ceintures.nombre, SEUILS.ceintures.quarts - 1);
    // (Lot « Jusqu'à 20 » : la ceinture du CP ne recule pas, G9.)
    if (lue >= VERSION_17 && lue < VERSION_20) garderQuartsDuCP19(parcours);
    // (Lot « les manques du collège » : le CM2, la 6e, la 5e et la 4e ne
    // reculent pas non plus.)
    if (lue < VERSION_24) garderQuartsAvant24(parcours);
    // (Lot « la seconde complète » : la seconde ne recule pas non plus.)
    if (lue < VERSION_26) garderQuartsAvant26(parcours);
    // (Lot « la proportionnalité au CM1 et au CM2 » : le CM1 et le CM2 ne
    // reculent pas non plus.)
    if (lue < VERSION_28) garderQuartsAvant28(parcours);
    // (Lot « Décimaux : un peu de tout » : la 6e ne recule pas non plus.)
    if (lue < VERSION_31) garderQuartsAvant31(parcours);
    // (Lot « les mots et le choix de l'opération » : ni les étages du lot
    // « les étoiles qui manquent » : du CE1 à la 3e, aucun ne recule.)
    if (lue < VERSION_MOTS) garderQuartsAvant35(parcours);
    // (Lot « les petits problèmes » : du CE2 à la 3e, non plus.)
    if (lue < VERSION_PROBLEMES) garderQuartsAvant36(parcours);
    // Lot V3 (version 18) : les calculs ratés. Une copie d'avant n'en a pas.
    // (Lot 5e-A : ceux d'une copie de version 18 restent.)
    parcours.rates = lue >= VERSION_18 ? normaliserRates(brut.rates) : [];
    // Lot « journal des étoiles » (version 25) : une copie d'avant n'en a pas.
    parcours.gestes = lue >= VERSION_GESTES ? normaliserGestes(brut.gestes) : [];
    // Lot « le carnet de l'année » (version 30) : le carnet lu, puis complété
    // par les séances et les jours que la copie garde (une copie d'avant
    // n'a que ceux-là : son carnet en sort tout rempli).
    parcours.carnet = completerCarnet(parcours, lue >= VERSION_CARNET ? brut.carnet : []);
    // Lot « Je fais le point » (version 32) : une copie d'avant n'en a pas.
    parcours.points = lue >= VERSION_POINTS ? normaliserPoints(brut.points) : [];
    return parcours;
  }

  function definirPrenom(parcours, prenom) {
    const copie = normaliserParcours(parcours);
    copie.prenom = nettoyerPrenom(prenom);
    return copie;
  }

  // « Recommencer à zéro » : tout s'efface, l'époque monte — à la fusion,
  // l'époque la plus haute gagne en bloc, l'ancien travail ne revient pas.
  function remettreAZero(parcours) {
    const neuf = creerParcours();
    neuf.epoque = normaliserParcours(parcours).epoque + 1;
    return neuf;
  }

  // Correctif V3 après Codex (B4) : un parcours qui n'a que des calculs
  // ratés (un « Je tente » abandonné après un premier faux) n'est pas vide —
  // « Effacer mon historique » se montre, et la reprise du suivi l'envoie.
  function estVide(parcours) {
    return !parcours.prenom && !Object.keys(parcours.modules).length && !parcours.seances.length && !parcours.jours.length
      && !(Array.isArray(parcours.rates) && parcours.rates.length) && !(Array.isArray(parcours.gestes) && parcours.gestes.length)
      && !(Array.isArray(parcours.carnet) && parcours.carnet.length) && !(Array.isArray(parcours.points) && parcours.points.length);
  }

  // La ligne d'un module, pour la LIRE (ligneAChanger pour l'écrire). Un
  // module jamais touché rend toujours la même ligne vide, gelée : la carte
  // la demande des centaines de fois par écran.
  const LIGNES_VIDES = new Map();
  function ligneVide(id) {
    let ligne = LIGNES_VIDES.get(id);
    if (!ligne) {
      ligne = moduleVide(id);
      Object.keys(ligne).forEach(cle => { if (ligne[cle] && typeof ligne[cle] === "object") Object.freeze(ligne[cle]); });
      Object.freeze(ligne);
      LIGNES_VIDES.set(id, ligne);
    }
    return ligne;
  }
  function ligneDe(parcours, id) {
    return parcours.modules[id] || ligneVide(id);
  }

  function noterJour(parcours, date) {
    const jour = dateOuNull(date);
    if (jour && !parcours.jours.includes(jour)) parcours.jours = normaliserJours([...parcours.jours, jour]);
  }

  // Une ligne de module posée dans la copie. Un module qui entre pour la
  // première fois prend sa place dans l'ordre des codes, comme à la
  // relecture (normaliserParcours, fusionner) : le même parcours s'écrit
  // toujours avec le même JSON (sinon la page croit avoir à renvoyer).
  function poserLigne(copie, id, ligne) {
    const nouveau = !Object.prototype.hasOwnProperty.call(copie.modules, id);
    copie.modules[id] = ligne;
    if (!nouveau) return;
    const ranges = {};
    CODES.forEach(code => { if (Object.prototype.hasOwnProperty.call(copie.modules, code)) ranges[code] = copie.modules[code]; });
    copie.modules = ranges;
  }

  // La ligne d'un module, prête à être changée dans la copie : posée, et son
  // jour `vu` mis à aujourd'hui.
  function ligneAChanger(copie, id, aujourdhui) {
    const ligne = copie.modules[id] || moduleVide(id);
    poserLigne(copie, id, ligne);
    ligne.vu = aujourdhui;
    return ligne;
  }

  // ------------------------------------------------------ la carte et les étoiles
  //
  // `carte` : ce que rend CORE.carte() — les modules (ce qui est construit,
  // le palier et le type de chaque niveau), l'ordre du parcours, une étoile
  // après l'autre (« A1-1 », « A1-2 », …), les LIGNES de chaque étage
  // ([{etage, nom, cles}]) et les liens « d'abord » ({étoile: étoile à gagner
  // avant}). L'ÉTAGE d'une étoile est le palier de son niveau. Seules les
  // étoiles des modules construits sont sur la carte.
  // Lot V2 : `neuves`, les étoiles neuves du lot V2 (elles ne ferment rien :
  // planDeCarte).
  function normaliserCarte(carte) {
    if (Array.isArray(carte)) return {modules: carte, ordre: carte.flatMap(f => Array.from({length: f.niveaux || 0}, (_, i) => `${f.id}-${i + 1}`)), lignes: [], dabord: {}, dessous: {}, sansRepli: [], neuves: []};
    if (carte && typeof carte === "object") {
      return {modules: Array.isArray(carte.modules) ? carte.modules : [], ordre: Array.isArray(carte.ordre) ? carte.ordre : [],
        lignes: Array.isArray(carte.lignes) ? carte.lignes : [], dabord: carte.dabord && typeof carte.dabord === "object" ? carte.dabord : {},
        dessous: carte.dessous && typeof carte.dessous === "object" ? carte.dessous : {},
        sansRepli: Array.isArray(carte.sansRepli) ? carte.sansRepli.map(String) : [],
        neuves: Array.isArray(carte.neuves) ? carte.neuves.map(String) : []};
    }
    return {modules: [], ordre: [], lignes: [], dabord: {}, dessous: {}, sansRepli: [], neuves: []};
  }

  function ficheCarte(carte, id) {
    return normaliserCarte(carte).modules.find(fiche => fiche.id === id) || null;
  }

  function construits(carte) {
    return normaliserCarte(carte).modules.filter(fiche => fiche.construit && Object.prototype.hasOwnProperty.call(NIVEAUX, fiche.id));
  }

  // Le palier d'une compétence (0 : pas dans la carte) et son type.
  function palierDe(carte, id, niveau) {
    const fiche = ficheCarte(carte, id);
    // (Lot « la seconde » : jusqu'à 10 — avant, 9 au plus, et une étoile de
    // la seconde se serait rangée dans la 3e.)
    return fiche && Array.isArray(fiche.paliers) ? entier(fiche.paliers[niveau - 1], 0, SEUILS.ceintures.nombre) : fiche ? entier(fiche.palier, 0, SEUILS.ceintures.nombre) : 0;
  }

  function typeDe(carte, id, niveau) {
    const fiche = ficheCarte(carte, id);
    return fiche && Array.isArray(fiche.types) && fiche.types[niveau - 1] === "F" ? "F" : "P";
  }
  // Lot V1 : le nombre de calculs du « Je tente » d'une étoile (6 quand la
  // carte ne le dit pas), et ce qu'il faut pour la gagner.
  // Lot « les retours » : les cartes d'un tour des retours (CORE.tourDeRetour,
  // donné par la carte, `tours`) ; 1 : rien d'autre que le calcul qui compte.
  function tourDeCarte(carte, id, niveau) {
    const fiche = ficheCarte(carte, id);
    return fiche && Array.isArray(fiche.tours) ? entier(fiche.tours[niveau - 1], 1, SEUILS.sortes, 1) : 1;
  }
  function calculsDeTentative(carte, id, niveau) {
    const fiche = ficheCarte(carte, id);
    return fiche && Array.isArray(fiche.tentes) ? entier(fiche.tentes[niveau - 1], SEUILS.tente.auMoins, SEUILS.tente.maximum, SEUILS.tente.calculs) : SEUILS.tente.calculs;
  }
  function compteDeTentative(total) {
    const calculs = entier(total, 1, SEUILS.tente.maximum, SEUILS.tente.calculs);
    const fauxPermis = calculs >= SEUILS.tente.deuxFauxDes ? 2 : 1;
    return {calculs, fauxPermis, justes: calculs - fauxPermis};
  }

  // L'ordre du parcours restreint aux modules construits : [{module, niveau}].
  function parcoursConstruit(carte) {
    const {ordre} = normaliserCarte(carte);
    const ids = new Set(construits(carte).map(fiche => fiche.id));
    const liste = [];
    ordre.forEach(cle => {
      const [id, numero] = String(cle).split("-");
      const niveau = Number(numero);
      if (ids.has(id) && Number.isInteger(niveau) && niveau >= 1 && niveau <= NIVEAUX[id]) liste.push({module: id, niveau});
    });
    return liste;
  }

  // Le PLAN de la carte, calculé une fois par carte : pour chaque étoile,
  // son étage, sa ligne, l'étoile d'avant dans sa ligne, ses liens
  // « d'abord » ; les lignes de chaque étage ; les étoiles de chaque étage,
  // dans l'ordre. Une étoile que la table des lignes oublie (une carte de
  // test, un niveau ajouté sans sa ligne) reçoit une ligne à elle, au nom de
  // son module : elle reste jouable. Un lien « d'abord » qui sort de l'étage
  // ou qui remonte l'ordre de la carte est ignoré.
  const PLANS = new WeakMap();
  function planDeCarte(carte) {
    const cleCache = carte && typeof carte === "object" ? carte : null;
    if (cleCache && PLANS.has(cleCache)) return PLANS.get(cleCache);
    const c = normaliserCarte(carte);
    const etoiles = new Map();
    const ordre = [];
    parcoursConstruit(carte).forEach(({module: id, niveau}) => {
      const etage = palierDe(carte, id, niveau);
      const cle = `${id}-${niveau}`;
      if (!etage || etage > SEUILS.ceintures.nombre || etoiles.has(cle)) return;
      // (Lot « ouverture rapide » : la taille du « Je tente » et le tour des
      // retours d'une étoile sont lus à la première demande — les calculer
      // pour toutes les étoiles fabriquait, à l'ouverture, les calculs de
      // toute la carte.)
      let tente = null, tour = null;
      const etoile = {cle, module: id, niveau, index: niveau - 1, etage, rang: ordre.length, type: typeDe(carte, id, niveau),
        get tente() { return tente === null ? (tente = calculsDeTentative(carte, id, niveau)) : tente; },
        get tour() { return tour === null ? (tour = tourDeCarte(carte, id, niveau)) : tour; },
        ligne: -1, nomLigne: "", place: 0, avant: null, dabord: []};
      etoiles.set(cle, etoile);
      ordre.push(etoile);
    });
    const lignes = [];
    // Lot V2 « les étoiles coupées » : une étoile neuve attend celle d'avant
    // dans sa ligne ; une étoile d'avant le lot attend la première d'avant
    // elle qui n'est pas neuve — les étoiles neuves ne ferment rien (rien de
    // ce qui était ouvert ne se referme).
    const neuves = new Set(c.neuves);
    const avantDe = (liste, place) => {
      if (!place) return null;
      if (neuves.has(liste[place].cle)) return liste[place - 1].cle;
      for (let k = place - 1; k >= 0; k -= 1) if (!neuves.has(liste[k].cle)) return liste[k].cle;
      return null;
    };
    const poser = (etage, nom, cles) => {
      const liste = cles.map(cle => etoiles.get(cle)).filter(e => e && e.etage === etage && e.ligne < 0).sort((x, y) => x.rang - y.rang);
      if (!liste.length) return;
      const ligne = {etage, nom: String(nom || ""), etoiles: liste};
      liste.forEach((etoile, place) => {
        etoile.ligne = lignes.length; etoile.nomLigne = ligne.nom; etoile.place = place; etoile.avant = avantDe(liste, place);
      });
      lignes.push(ligne);
    };
    c.lignes.forEach(l => { if (l && Array.isArray(l.cles)) poser(entier(l.etage, 0, SEUILS.ceintures.nombre), l.nom, l.cles.map(String)); });
    // Les étoiles sans ligne : une ligne par module et par étage.
    const sans = new Map();
    ordre.filter(e => e.ligne < 0).forEach(e => {
      const cle = `${e.etage} ${e.module}`;
      if (!sans.has(cle)) sans.set(cle, {etage: e.etage, nom: e.module, cles: []});
      sans.get(cle).cles.push(e.cle);
    });
    sans.forEach(l => poser(l.etage, l.nom, l.cles));
    Object.keys(c.dabord).forEach(cle => {
      const etoile = etoiles.get(cle);
      const liens = Array.isArray(c.dabord[cle]) ? c.dabord[cle] : [c.dabord[cle]];
      if (!etoile) return;
      liens.forEach(lien => {
        const avant = etoiles.get(String(lien));
        if (avant && avant.etage === etoile.etage && avant.rang < etoile.rang && avant.cle !== etoile.avant && !etoile.dabord.includes(avant.cle)) etoile.dabord.push(avant.cle);
      });
    });
    const etages = [];
    for (let n = 1; n <= SEUILS.ceintures.nombre; n += 1) {
      const liste = ordre.filter(e => e.etage === n);
      etages.push({etage: n, etoiles: liste, lignes: lignes.filter(l => l.etage === n)});
    }
    // Lot « Plus facile et tablette » (17/12/2026) : l'étoile qui prépare
    // chaque étoile, en dessous (DESSOUS du noyau) ; un lien qui ne descend
    // pas d'étage, ou vers une étoile hors de la carte, est ignoré.
    const dessous = new Map();
    Object.keys(c.dessous).forEach(cle => {
      const etoile = etoiles.get(cle);
      const liens = Array.isArray(c.dessous[cle]) ? c.dessous[cle] : [c.dessous[cle]];
      if (!etoile) return;
      const liste = liens.map(String).filter(lien => etoiles.has(lien) && etoiles.get(lien).etage < etoile.etage);
      if (liste.length) dessous.set(cle, liste);
    });
    // (Lot « petits défauts d'écran », 19/12/2026 : les étoiles de DESSOUS
    // dont l'étoile d'avant dans la ligne est un autre savoir.)
    const sansRepli = new Set(c.sansRepli);
    const plan = {etoiles, ordre, lignes, etages, dessous, sansRepli};
    if (cleCache) PLANS.set(cleCache, plan);
    return plan;
  }

  const etoilesDeLEtage = (plan, etage) => (plan.etages[etage - 1] ? plan.etages[etage - 1].etoiles : []);

  // ------------------------------------------------- l'état d'une étoile

  // Tenue : l'étoile est gagnée, elle est dans les boîtes.
  const tenue = (ligne, index) => ligne.b[index] > 0;
  // Gagnée un jour : sa date `d` ne s'efface jamais.
  const dejaGagnee = (ligne, index) => Boolean(ligne.d[index]);
  // Quelque chose a été fait sur cette étoile : elle ne se referme plus.
  const touchee = (ligne, index) => Boolean(ligne.b[index] || ligne.d[index] || ligne.ar[index] || ligne.r[index]);

  // Une étoile « à voir en classe » (3 J'apprends arrêtés) attendait son
  // jour de retour (7 jours). Lot correctif du 29/11 (choix de Gwenaël) :
  // plus jamais — elle reste jouable. (Gardé pour les appels : toujours
  // faux.)
  function enAttente() {
    return false;
  }

  // « À voir en classe » (pour l'élève et pour la page du professeur) :
  //  - une étoile pas tenue dont J'apprends s'est arrêté 3 fois (lot F4), ou
  //    qui a été perdue 3 fois (l'élève qui gagne, perd et regagne en
  //    boucle) ;
  //  - une étoile tenue, perdue 3 fois, tant qu'elle n'est pas solide.
  function aVoirEnClasse(ligne, index) {
    const perdues = ligne.pe[index] >= SEUILS.retour.perdues;
    if (!ligne.b[index]) return perdues || arretsDe(ligne, index) >= SEUILS.apprends.arrets;
    return perdues && ligne.b[index] < SEUILS.revision.su;
  }

  // Une étoile est PASSÉE quand celle d'après peut s'ouvrir : elle a été
  // gagnée un jour (perdue depuis, elle ne referme rien) ; ou elle est « à
  // voir en classe » après 3 arrêts — la ligne ne reste jamais bloquée.
  // (Lot correctif du 29/11 : tout de suite, plus après une semaine.)
  function passee(ligne, index) {
    if (dejaGagnee(ligne, index) || tenue(ligne, index)) return true;
    return arretsDe(ligne, index) >= SEUILS.apprends.arrets;
  }

  // La PORTE d'un étage : ouverte quand toutes les étoiles de l'étage d'en
  // dessous ont été gagnées un jour — une étoile « à voir en classe » ne la
  // bloque pas (elle retient seulement la ceinture). Rien de ce qui est
  // ouvert ne se referme : une ceinture déjà gagnée, un test de ceinture déjà
  // joué ou une étoile déjà touchée dans l'étage le gardent ouvert, même si
  // une étoile d'en dessous se perd ou si une copie plus ancienne revient.
  // Lot P1 (choix de Gwenaël du 26/11 : « on ouvre tout ») : il n'y a plus de
  // porte — tout étage qui a des étoiles est ouvert dès le premier jour.
  // C'est le réglage du professeur (« jusqu'où va l'appli ») qui borne ce
  // qui se montre, et l'ordre dans une ligne qui borne ce qui se joue.
  function porteOuverte(parcours, plan, etage) {
    return etage >= 1 && etage <= SEUILS.ceintures.nombre && etoilesDeLEtage(plan, etage).length > 0;
  }

  // Lot P1 — l'ordre dans lequel « Continuer » parcourt les étages : du bas
  // vers le haut, pour tous (choix de Gwenaël du 27/11 : pas de classe de
  // l'élève ; « D'où part « Continuer » », un réglage du professeur : lot K2).
  // Lot « ceinture de départ » (24/12/2026) : ce réglage — du départ vers le
  // haut, puis les étages d'avant, du bas vers le départ. Un départ au-delà
  // du dernier étage montré vaut ce dernier étage.
  function ordreDesEtages(reglage, depart = 1) {
    const haut = Math.min(SEUILS.ceintures.nombre, reglage);
    const premier = Math.min(departDeSeance(depart), haut);
    const liste = [];
    for (let etage = premier; etage <= haut; etage += 1) liste.push(etage);
    for (let etage = 1; etage < premier; etage += 1) liste.push(etage);
    return liste;
  }


  // L'étoile qui tient celle-ci fermée (sa clé), ou null : celle d'avant
  // dans sa ligne d'abord, puis ses liens « d'abord ».
  function fermeePar(parcours, plan, etoile) {
    const pasPassee = cle => {
      const autre = plan.etoiles.get(cle);
      return Boolean(autre) && !passee(ligneDe(parcours, autre.module), autre.index);
    };
    if (etoile.avant && pasPassee(etoile.avant)) return etoile.avant;
    return etoile.dabord.find(pasPassee) || null;
  }

  // L'état d'une étoile, pour l'élève — TROIS dessins (choix de Gwenaël du
  // 22/11) : `fermee` (un cadenas), `aGagner` (une étoile vide), `gagnee`
  // (une étoile pleine). Le reste se dit dans le panneau de l'étoile et sert
  // à « Continuer » :
  //   visible       son étage est dans le réglage du professeur ;
  //   dabord        fermée : l'étoile à gagner d'abord (« Fermée. D'abord :
  //                 … ») ; null quand c'est la porte de l'étage qui est fermée ;
  //   aRegagner     pas tenue, mais déjà gagnée un jour (« Tu l'avais gagnée.
  //                 Regagne ton étoile. ») ;
  //   enCours       un J'apprends commencé (« On reprend là où tu en
  //                 étais. »), `reprise` : 1 aux cas (lot « parcours d'une
  //                 étoile » ; avant : au dessin), 2 tous les cas vus ;
  //   pret          tous les cas de J'apprends vus : « Je tente » d'abord ;
  //   aVoir         « à voir en classe » ; `attend` : le jour où elle se
  //                 rejoue (null : elle se joue) ;
  //   tente         toujours "" (lot correctif du 29/11 : « Je tente » n'est
  //                 plus jamais fermé ; avant : "aujourdhui", "ferme") ;
  //   rate          un « Je tente » raté sur elle (`r`) : le panneau propose
  //                 « Plus facile » dessous, « Continuer » propose J'apprends ;
  //   actions       ce que le panneau propose : {tente, apprends, entraine} ;
  //   boite, solide, due (elle revient aujourd'hui), second (son 2e calcul
  //   attend), premierRetour (gagnée sans leçon, jamais revenue : son
  //   retour montre un exemple résolu) — pour une étoile gagnée.
  // `prof` (le mode professeur) : toutes les étoiles sont ouvertes.
  // Lot « évaluation personnalisée, les écrans » (18/12/2026, planche E-v2,
  // choix de Gwenaël du 18/12) : `ouvertes`, les étoiles de la liste de
  // l'évaluation de l'élève (un Set de clés, ou null). Une étoile de cette
  // liste est OUVERTE pour lui, même fermée sur sa carte (l'étoile d'avant
  // pas gagnée, une ceinture au-delà du réglage) : il peut l'apprendre, la
  // tenter, et la gagner pour de bon. `evaluation` le dit à la page.
  function etatDe(parcours, plan, etoile, aujourdhui, reglage, prof = false, ouvertes = null) {
    const ligne = ligneDe(parcours, etoile.module);
    const i = etoile.index;
    const visible = etoile.etage <= reglage;
    const forcee = Boolean(ouvertes && ouvertes.has(etoile.cle));
    const base = {cle: etoile.cle, module: etoile.module, niveau: etoile.niveau, etage: etoile.etage, ligne: etoile.nomLigne, place: etoile.place,
      type: etoile.type, visible, boite: ligne.b[i], solide: ligne.b[i] >= SEUILS.revision.su, aTenu: aTenu(ligne, i), dejaGagnee: dejaGagnee(ligne, i) || tenue(ligne, i),
      aVoir: aVoirEnClasse(ligne, i), dabord: null, aRegagner: false, enCours: false, pret: false, reprise: 0, attend: null, tente: "", rate: false,
      due: false, second: false, premierRetour: false, evaluation: forcee, actions: {tente: false, apprends: false, entraine: false}};
    if (tenue(ligne, i)) {
      // (Lot P1 : `premierRetour` reste lu par la page du professeur, mais
      // plus aucun exemple ne se montre à un premier retour.)
      return Object.assign(base, {etat: "gagnee", due: ligne.e[i] <= aujourdhui, second: Boolean(ligne.x[i] & X_SECOND),
        premierRetour: !ligne.a[i], actions: {tente: false, apprends: false, entraine: visible || prof || forcee}});
    }
    const porte = prof || forcee || (visible && porteOuverte(parcours, plan, etoile.etage));
    const bloque = prof || forcee || !porte || touchee(ligne, i) ? null : fermeePar(parcours, plan, etoile);
    if (!porte || bloque) return Object.assign(base, {etat: "fermee", dabord: bloque});
    // Lot correctif du 29/11 : « Je tente » et « J'apprends » toujours côte
    // à côte, sans limite d'essais, et plus d'attente de 7 jours.
    // Lot « parcours d'une étoile » : `pret` — tous les cas de J'apprends
    // vus (la reprise est `seul`) : l'étoile se gagne à « Je tente » ; ce
    // n'est plus un J'apprends « en cours ».
    const pret = repriseDe(ligne, i) === REPRISE.seul;
    return Object.assign(base, {etat: "aGagner", aRegagner: dejaGagnee(ligne, i), enCours: ligne.ar[i] > 0 && !pret, pret, reprise: repriseDe(ligne, i),
      rate: ligne.r[i] > 0, actions: {tente: true, apprends: true, entraine: false}});
  }

  // Les étoiles ouvertes par l'évaluation, quoi qu'on reçoive : un Set de
  // clés, ou null.
  function clesOuvertes(ouvertes) {
    if (ouvertes instanceof Set) return ouvertes.size ? ouvertes : null;
    if (!Array.isArray(ouvertes)) return null;
    const cles = new Set(ouvertes.filter(cle => typeof cle === "string"));
    return cles.size ? cles : null;
  }

  function etatEtoile(parcours, carte, id, niveau, {aujourdhui = jourLocal(), palier = SEUILS.seance.paliers, prof = false, ouvertes = null} = {}) {
    const plan = planDeCarte(carte);
    const etoile = plan.etoiles.get(`${id}-${niveau}`);
    if (!etoile) return null;
    return etatDe(normaliserParcours(parcours, {aujourdhui}), plan, etoile, aujourdhui, palierDeSeance(palier), prof, clesOuvertes(ouvertes));
  }

  // Une étoile gagnée sans leçon (par « Je tente » ou par un test de
  // ceinture) et jamais revenue depuis : son premier retour dans Mes calculs
  // du jour montre un exemple résolu avant une écriture que la leçon montre
  // (lot C3 ; la page sait laquelle). `a` passe à 1 quand la leçon est faite
  // ou quand ce premier retour est passé.
  function premierRetourSansLecon(parcours, id, niveau) {
    if (!parcours || !parcours.modules || !Object.prototype.hasOwnProperty.call(NIVEAUX, id)) return false;
    const ligne = parcours.modules[id];
    const index = Number(niveau) - 1;
    if (!ligne || !Array.isArray(ligne.b) || !Array.isArray(ligne.a) || !(index >= 0 && index < NIVEAUX[id])) return false;
    return ligne.b[index] > 0 && !ligne.a[index];
  }

  // Les étoiles par étage (tenues, solides, total) et par couleur. (La page
  // du professeur lit `sues` : les solides, et `entrees` : les tenues.)
  function compter(parcours, carte) {
    const paliers = new Map();
    const competences = {gris: 0, rouge: 0, bleu: 0, vert: 0};
    let modulesSus = 0;
    let modules = 0;
    normaliserCarte(carte).modules.filter(fiche => Object.prototype.hasOwnProperty.call(NIVEAUX, fiche.id)).forEach(fiche => {
      const ligne = ligneDe(parcours, fiche.id);
      let dansLaCarte = false;
      let tousSolides = true;
      ligne.b.forEach((boite, index) => {
        const palier = palierDe(carte, fiche.id, index + 1);
        if (!palier) return;
        dansLaCarte = true;
        const compte = paliers.get(palier) || {palier, sues: 0, entrees: 0, total: 0};
        compte.total += 1;
        if (boite) compte.entrees += 1;
        if (boite >= SEUILS.revision.su) compte.sues += 1;
        else tousSolides = false;
        paliers.set(palier, compte);
        competences[couleurDeBoite(boite)] += 1;
      });
      if (dansLaCarte) {
        modules += 1;
        if (tousSolides) modulesSus += 1;
      }
    });
    const liste = [...paliers.values()].sort((x, y) => x.palier - y.palier);
    return {
      paliers: liste,
      sues: liste.reduce((s, p) => s + p.sues, 0),
      entrees: liste.reduce((s, p) => s + p.entrees, 0),
      total: liste.reduce((s, p) => s + p.total, 0),
      modulesSus,
      modules,
      competences
    };
  }

  // ------------------------------------------------------------ les ceintures
  //
  // Une ceinture par étage — jaune (les bases), orange (CM1), verte (CM2),
  // bleue (vers la 6e) ; tout le monde part en ceinture blanche. Lot K1
  // (choix de Gwenaël du 21/11, 20 h 53) : la ceinture d'un étage est gagnée
  // quand TOUTES ses étoiles sont tenues en même temps (plus « toutes
  // solides ») ; une étoile « à voir en classe » ne bloque pas la porte de
  // l'étage suivant, mais elle retient la ceinture. Les ceintures se gagnent
  // dans l'ordre, jamais au-delà du réglage du professeur, et une ceinture
  // gagnée ne se reprend JAMAIS.
  // La ceinture de l'étage en cours se remplit de sa couleur QUART PAR QUART
  // (choix de Gwenaël du 22/11), « 17 étoiles sur 44 » à côté. Une étoile
  // perdue fait reculer le compte, donc parfois un quart ; un CHANGEMENT DE
  // CARTE (des étoiles ajoutées à un étage), jamais (relecture de Codex du
  // 22/11, G9) : `quarts` garde, par étage, le remplissage que l'élève avait
  // avant le changement (voir garderRemplissage), et l'écran ne montre
  // jamais moins.

  // Les étoiles d'un étage : [{module, niveau, ligne}].
  function competencesDuPalier(parcours, carte, palier) {
    return etoilesDeLEtage(planDeCarte(carte), palier).map(e => ({module: e.module, niveau: e.niveau, ligne: ligneDe(parcours, e.module)}));
  }

  // Donne les ceintures que les étoiles méritent (dans l'ordre, à la suite
  // de celles déjà gagnées). Modifie `copie` ; rend les étages gagnés.
  // `aujourdhui` null (une ceinture complétée par la fusion de deux
  // appareils) : son jour est le plus récent des jours où ses étoiles ont
  // été gagnées — le même, quel que soit l'appareil qui fusionne, et quand.
  function gagnerCeintures(copie, carte, aujourdhui, palierMax = SEUILS.seance.paliers) {
    const gagnees = [];
    if (!carte) return gagnees;
    const plan = planDeCarte(carte);
    const jusqua = Math.min(SEUILS.ceintures.nombre, palierDeSeance(palierMax));
    for (let etage = 1; etage <= jusqua; etage += 1) {
      if (copie.ceintures[etage - 1]) continue;
      const liste = etoilesDeLEtage(plan, etage);
      // (Lot P1 : chaque ceinture se gagne à part — un étage pas fini ne
      // retient plus celles d'au-dessus.)
      if (!liste.length || !liste.every(e => tenue(ligneDe(copie, e.module), e.index))) continue;
      const jour = aujourdhui || liste.map(e => ligneDe(copie, e.module).d[e.index]).filter(Boolean).sort().pop();
      // (Aucun jour d'entrée connu : la prochaine étape jouée la donnera.)
      if (!jour) continue;
      copie.ceintures[etage - 1] = jour;
      gagnees.push(etage);
    }
    return gagnees;
  }

  // Les quarts remplis de la ceinture d'un étage (0 à 4) : ce que les
  // étoiles tenues donnent, jamais moins que ce qu'un changement de carte a
  // demandé de garder ; 4 seulement quand tout est tenu.
  function quartsDe(parcours, plan, etage) {
    const liste = etoilesDeLEtage(plan, etage);
    if (!liste.length) return {etoiles: 0, total: 0, quarts: 0};
    const etoiles = liste.filter(e => tenue(ligneDe(parcours, e.module), e.index)).length;
    const calcule = Math.floor(SEUILS.ceintures.quarts * etoiles / liste.length);
    const garde = etoiles === liste.length ? calcule : Math.min(SEUILS.ceintures.quarts - 1, entier(parcours.quarts[etage - 1], 0, SEUILS.ceintures.quarts - 1));
    return {etoiles, total: liste.length, quarts: Math.max(calcule, garde)};
  }

  // Un changement de carte (G9) : à appeler par la reprise d'une version
  // quand des étoiles ont été ajoutées à un étage, ou retirées. Pour chaque
  // étage, le remplissage que l'élève voyait avec `carteAvant` est gardé
  // dans `quarts` (jamais moins que ce qui y était déjà) : l'écran ne
  // recule pas. Rend une copie.
  function garderRemplissage(parcours, carteAvant, {aujourdhui = jourLocal()} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    const plan = planDeCarte(carteAvant);
    for (let etage = 1; etage <= SEUILS.ceintures.nombre; etage += 1) {
      const avant = Math.min(SEUILS.ceintures.quarts - 1, quartsDe(copie, plan, etage).quarts);
      copie.quarts[etage - 1] = Math.max(copie.quarts[etage - 1], avant);
    }
    return copie;
  }

  // Où en est l'élève : la ceinture qu'il porte (0 blanche, 1 jaune…, 4
  // bleue), la prochaine (null : plus rien à gagner jusqu'au réglage du
  // professeur), et pour la prochaine : ses étoiles tenues sur combien
  // (« 17 étoiles sur 44 »), ses quarts remplis (0 à 3). `barrettes`,
  // `solides` et `unJour` : ce que lisent encore la page du professeur et
  // la tuile de Mon espace (les quarts, les étoiles tenues, les étoiles
  // gagnées un jour).
  // Lot P1 : les ceintures sont une COLLECTION. `porte` : la plus haute
  // ceinture gagnée (0 : aucune) ; `gagnees` : combien ; `prochaine` : la
  // ceinture que l'élève remplit — la première pas gagnée dans l'ordre de
  // « Continuer » (ordreDesEtages : du bas vers le haut).
  function etatCeintures(parcours, carte, palierMax = SEUILS.seance.paliers, depart = 1) {
    const p = normaliserParcours(parcours);
    const plan = planDeCarte(carte);
    const dates = p.ceintures.slice();
    const jusqua = palierDeSeance(palierMax);
    let porte = 0;
    dates.forEach((date, index) => { if (date && index < jusqua) porte = index + 1; });
    const gagnees = dates.filter((date, index) => date && index < jusqua).length;
    const suivante = ordreDesEtages(jusqua, depart).find(etage => !dates[etage - 1] && etoilesDeLEtage(plan, etage).length) || 0;
    const liste = suivante ? etoilesDeLEtage(plan, suivante) : [];
    if (!liste.length) {
      return {porte, gagnees, dates, prochaine: null, etoiles: 0, quarts: 0, barrettes: 0, solides: 0, unJour: 0, total: 0,
        fini: true};
    }
    const q = quartsDe(p, plan, suivante);
    const quarts = Math.min(SEUILS.ceintures.quarts - 1, q.quarts);
    const unJour = liste.filter(e => dejaGagnee(ligneDe(p, e.module), e.index)).length;
    return {porte, gagnees, dates, prochaine: suivante, etoiles: q.etoiles, quarts, barrettes: Math.min(SEUILS.ceintures.barrettes, quarts),
      solides: q.etoiles, unJour, total: q.total, fini: false};
  }

  // (Lot P1 : « Tente toute la ceinture » a disparu — choix de Gwenaël du
  // 26/11 : « on va laisser mes élèves valider leurs 6 calculs ».)

  // ------------------------------------------------------- la carte de l'élève

  // Tout ce que la carte montre, étage par étage : la porte, la ceinture
  // (gagnée ou en train de se remplir), « Tente toute la ceinture », les
  // lignes et l'état de chaque étoile. Les étages au-delà du réglage du
  // professeur ne sont pas rendus (`prof` : le mode professeur, tout est
  // ouvert et tout est rendu).
  // Lot P1 : `courant` : l'étage où l'élève travaille (le premier, du bas,
  // qui a encore une étoile à gagner).
  function carteEleve(parcours, carte, {aujourdhui = jourLocal(), palier = SEUILS.seance.paliers, depart = 1, prof = false, ouvertes = null} = {}) {
    const forcees = clesOuvertes(ouvertes);
    const p = normaliserParcours(parcours, {aujourdhui});
    const plan = planDeCarte(carte);
    // (Lot 5e-A : le mode professeur montre tout jusqu'à la 6e, la 5e avec
    // `?essai=1` seulement.)
    const reglage = prof ? Math.max(SEUILS.seance.paliers, palierDeSeance(palier)) : palierDeSeance(palier);
    const etages = plan.etages.filter(e => e.etoiles.length && e.etage <= reglage).map(({etage, lignes}) => {
      const q = quartsDe(p, plan, etage);
      return {
        etage,
        ouvert: prof || porteOuverte(p, plan, etage),
        ceinture: p.ceintures[etage - 1],
        etoiles: q.etoiles, total: q.total, quarts: p.ceintures[etage - 1] ? SEUILS.ceintures.quarts : Math.min(SEUILS.ceintures.quarts - 1, q.quarts),
        lignes: lignes.map(l => ({nom: l.nom, etoiles: l.etoiles.map(e => etatDe(p, plan, e, aujourdhui, reglage, prof, forcees))}))
      };
    });
    // L'étage où l'élève travaille : dans l'ordre de « Continuer », le
    // premier qui a encore une étoile à gagner.
    // (Retours d'élèves du 03/12/2026 : quand tout est gagné, le DERNIER
    // étage — avant, le premier : Mon espace montrait la ceinture
    // blanche-jaune à un élève qui avait fini la 6e.)
    const ordre = ordreDesEtages(reglage, depart).map(n => etages.find(e => e.etage === n)).filter(Boolean);
    const courant = ordre.find(e => e.etoiles < e.total) || ordre[ordre.length - 1] || null;
    return {etages, courant: courant ? courant.etage : 0,
      etoiles: etages.reduce((s, e) => s + e.etoiles, 0), total: etages.reduce((s, e) => s + e.total, 0),
      ceintures: etages.filter(e => e.ceinture).length};
  }

  // -------------------------------------------------------- Mes calculs du jour
  //
  // Ce qui est DÛ : les étoiles tenues dont l'échéance est arrivée, dans le
  // réglage du professeur — une étoile gagnée dans un étage que le réglage
  // ne montre plus garde son étoile, mais ne revient pas tant que le réglage
  // ne remonte pas (relecture de Codex du 22/11, G8). L'ordre : l'étoile
  // dont le 2e calcul attend d'abord (G2 : il est reposé, même si la page a
  // été fermée entre les deux, même sur un autre appareil) ; puis les plus
  // anciennes (l'échéance, puis la boîte la plus basse, puis l'ordre de la
  // carte).
  function etoilesDues(parcours, plan, aujourdhui, reglage) {
    const dues = [];
    plan.ordre.forEach(etoile => {
      if (etoile.etage > reglage) return;
      const ligne = parcours.modules[etoile.module];
      if (!ligne || !tenue(ligne, etoile.index) || !ligne.e[etoile.index] || ligne.e[etoile.index] > aujourdhui) return;
      const second = Boolean(ligne.x[etoile.index] & X_SECOND);
      dues.push({etoile, echeance: ligne.e[etoile.index], boite: ligne.b[etoile.index], second, premierLe: second ? ligne.q[etoile.index] : null, sorte: sorteDe(ligne, etoile.index)});
    });
    return dues.sort((p, q) => Number(q.second) - Number(p.second) || (p.echeance < q.echeance ? -1 : p.echeance > q.echeance ? 1 : 0)
      || p.boite - q.boite || p.etoile.rang - q.etoile.rang);
  }

  // Lot « les retours » (07/12/2026, la règle des retours du 06/12) — ce que
  // valent les calculs d'une étoile dans le paquet : 1 point, 2 à partir de
  // l'étage de la 5e.
  function pointsDe(etoile) {
    return etoile && etoile.etage >= SEUILS.jour.etageDur ? SEUILS.jour.dur : 1;
  }
  // Le TOUR des retours d'une étoile (point 5 de la règle) : son compteur `g`
  // est la carte du paquet de retours (CORE.calculDeRetour) ; chaque calcul
  // posé (le calcul qui compte, ou une autre sorte) fait monter `g` d'un cran
  // (le 2e calcul après une erreur, non : c'est la même sorte). Un tour =
  // `tour` cartes alignées (de k × tour à (k + 1) × tour − 1) : toutes les
  // sortes y passent. Ce qui reste du tour en cours à partir de la carte `g`.
  const resteDuTour = (g, tour) => (tour > 1 ? (tour - (g % tour)) % tour : 0);
  // Au gain (et après le premier retour) : le tour suivant commence — rien
  // ne reste en attente.
  function alignerTour(ligne, index, tour) {
    if (!(tour > 1)) return;
    const reste = resteDuTour(ligne.g[index], tour);
    if (reste && ligne.g[index] + reste <= SEUILS.compteur) ligne.g[index] += reste;
  }
  // Les autres sortes d'une étoile tenue, à poser : {depart, reste, depuis}
  // — les cartes `depart`, `depart + 1`… (`reste` en tout), en attente
  // depuis `depuis` ; null : aucune. Une étoile revenue aujourd'hui (son
  // calcul qui compte est la carte `g`) : les cartes après lui. Une étoile
  // qui ne revient pas : ce qui reste de son tour, si son dernier geste réglé
  // date du lot ou d'après. Rien pour une étoile dont un 2e calcul attend,
  // dont une sorte ratée revient, ni pour son premier retour (3 calculs).
  function autresSortes(ligne, etoile, aujourdhui) {
    const i = etoile.index;
    // (Relecture Codex du 18/12/2026 : le tour d'une étoile se calcule
    // parfois — D14-3, ≈ 1 s sur un téléphone. Il n'est lu qu'en dernier, pour
    // une étoile qui peut encore avoir des sortes à poser.)
    if (!tenue(ligne, i) || (ligne.x[i] & (X_SECOND | X_RATE)) || sorteDe(ligne, i)) return null;
    const due = Boolean(ligne.e[i]) && ligne.e[i] <= aujourdhui;
    if (due) {
      if (estPremierRetour(ligne.b[i], false, ligne.w[i]) || !(etoile.tour > 1)) return null;
      const depart = ligne.g[i] + 1;
      const reste = resteDuTour(depart, etoile.tour);
      return reste ? {depart, reste, depuis: aujourdhui, due} : null;
    }
    if (!ligne.w[i] || jourDeW(ligne.w[i]) < indexDuJour(SEUILS.jour.depuis) || !(etoile.tour > 1)) return null;
    const reste = resteDuTour(ligne.g[i], etoile.tour);
    return reste ? {depart: ligne.g[i], reste, depuis: ajouterJours(JOUR_ZERO, jourDeW(ligne.w[i])), due} : null;
  }

  // Le paquet du jour (lot « les retours ») : `points` points au plus, dans
  // l'ordre de la règle. Chaque élément :
  //   {module, niveau, role, points, carte, sorte, second, premierLe, premier}
  //   role     "rate" (un 2e calcul qui attend, ou une sorte ratée qui
  //            revient), "compte" (le calcul qui compte d'une étoile
  //            revenue), "autre" (une autre sorte : ne fait jamais monter) ;
  //   carte    le compteur à donner à CORE.calculDeRetour ;
  //   premier  le premier retour d'une étoile apprise (3 calculs) ;
  //   points   ce que l'élément coûte (le premier retour : 3 calculs).
  // Rend aussi `disponibles` : les points de tout ce qui pourrait se jouer
  // aujourd'hui (le paquet compris) — « Encore » se propose tant qu'il en
  // reste après le paquet.
  function composerPaquet(parcours, plan, aujourdhui, reglage, points = SEUILS.jour.paquet) {
    const budget0 = Math.max(0, Math.floor(points));
    const elements = [];
    const autres = [];
    let disponibles = 0;
    const premierCalculs = SEUILS.retour.premierCalculs;
    etoilesDues(parcours, plan, aujourdhui, reglage).forEach(c => {
      const ligne = parcours.modules[c.etoile.module];
      const i = c.etoile.index;
      const premier = !c.second && estPremierRetour(ligne.b[i], false, ligne.w[i]);
      // (Relecture Codex, gênant 2 : le 2e calcul qui attend — la page
      // rechargée — ne coûte rien, comme quand il suit tout de suite.)
      const pts = c.second ? 0 : pointsDe(c.etoile) * (premier ? premierCalculs : 1);
      const rate = c.second || Boolean(c.sorte) || Boolean(ligne.x[i] & X_RATE);
      elements.push({etoile: c.etoile, module: c.etoile.module, niveau: c.etoile.niveau, role: rate ? "rate" : "compte", points: pts, carte: ligne.g[i],
        sorte: c.sorte, second: c.second, premierLe: c.premierLe, premier});
    });
    // (Les ratés d'abord : etoilesDues met le 2e calcul en tête, puis les
    // plus en retard.)
    elements.sort((a, b) => Number(b.role === "rate") - Number(a.role === "rate"));
    plan.ordre.forEach(etoile => {
      if (etoile.etage > reglage) return;
      const ligne = parcours.modules[etoile.module];
      if (!ligne) return;
      const a = autresSortes(ligne, etoile, aujourdhui);
      if (a) autres.push(Object.assign({etoile}, a));
    });
    let budget = budget0;
    const pris = [];
    const comptees = new Set();
    elements.forEach(e => {
      disponibles += e.points;
      if (e.points <= budget) { budget -= e.points; pris.push(e); comptees.add(e.etoile.cle); }
    });
    // Les autres sortes : les plus anciennes d'abord ; le même jour, chacune
    // son tour, étoile après étoile (une carte par étoile à chaque tour).
    // Celles d'une étoile revenue aujourd'hui seulement si son calcul qui
    // compte est dans le paquet.
    const files = autres.filter(a => !a.due || comptees.has(a.etoile.cle));
    files.forEach(a => { disponibles += a.reste * pointsDe(a.etoile); });
    const jours = [...new Set(files.map(a => a.depuis))].sort();
    // (Étude des profils du 07/12, choix de Gwenaël : 3 autres sortes au
    // plus par étoile dans un paquet — une table ne revient plus 8 fois de
    // suite ; le reste de son tour attend le paquet suivant.)
    const maxi = SEUILS.jour.autresParEtoile;
    jours.forEach(jour => {
      const groupe = files.filter(a => a.depuis === jour).map(a => Object.assign({}, a, {reste: Math.min(a.reste, maxi)}));
      for (let k = 0; budget > 0 && groupe.some(a => k < a.reste); k += 1) {
        groupe.forEach(a => {
          const pts = pointsDe(a.etoile);
          if (k >= a.reste || pts > budget) return;
          budget -= pts;
          pris.push({etoile: a.etoile, module: a.etoile.module, niveau: a.etoile.niveau, role: "autre", points: pts, carte: a.depart + k,
            sorte: 0, second: false, premierLe: null, premier: false});
        });
      }
    });
    return {elements: pris, points: budget0 - budget, disponibles};
  }

  // Le paquet à jouer maintenant (lot « les retours ») : `maximum` points au
  // plus (30 par défaut ; dans une séance qui a un paquet en cours, ce qu'il
  // en reste). [{module, niveau, du: true, role, points, carte, second,
  // premierLe, premier, premierRetour: false, sorte}] — voir composerPaquet.
  function tirerCalculsDuJour(parcours, carte, {aujourdhui = jourLocal(), palier = SEUILS.seance.paliers, maximum = null} = {}) {
    const p = normaliserParcours(parcours, {aujourdhui});
    const ouverte = seanceOuverte(p, aujourdhui);
    const enCours = ouverte ? p.seance.p[PLAN.paquet] : 0;
    const plan = planDeCarte(carte);
    // (Le paquet épuisé, un 2e calcul qui attend : lui seul — il ne coûte rien.)
    const seulSecond = ouverte && !enCours && secondEnAttente(p, plan, aujourdhui, palierDeSeance(palier));
    const points = Number.isInteger(maximum) && maximum > 0 ? maximum : enCours || (seulSecond ? 0 : SEUILS.jour.paquet);
    return composerPaquet(p, plan, aujourdhui, palierDeSeance(palier), points).elements
      .map(e => ({module: e.module, niveau: e.niveau, du: true, role: e.role, points: e.points, carte: e.carte, second: e.second, premierLe: e.premierLe,
        premier: e.premier, premierRetour: false, sorte: e.sorte}));
  }

  // Combien d'étoiles reviennent aujourd'hui (`dues`), combien ont 3 jours de
  // retard ou plus, et ce qui se joue encore en POINTS (`points` : tout ce
  // qui pourrait se jouer aujourd'hui, les autres sortes comprises ; un
  // paquet en prend 30 au plus).
  function compterDues(parcours, plan, aujourdhui, reglage) {
    const dues = etoilesDues(parcours, plan, aujourdhui, reglage);
    const limite = ajouterJours(aujourdhui, -SEUILS.jour.retard);
    const paquet = composerPaquet(parcours, plan, aujourdhui, reglage, SEUILS.jour.paquet);
    return {dues: dues.length, enRetard: dues.filter(c => c.echeance <= limite).length, points: paquet.disponibles, paquet: paquet.points};
  }


  // ------------------------------------------------------------------ la séance

  function aujourdhuiFinie(parcours, aujourdhui) {
    return parcours.seances.includes(aujourdhui);
  }

  // Une séance est ouverte quand elle a été commencée aujourd'hui et qu'elle
  // n'est pas finie. Celle de la veille ne compte plus.
  function seanceOuverte(parcours, aujourdhui = jourLocal()) {
    return parcours.seance.jour === aujourdhui && parcours.seance.p[PLAN.ouverte] === 1;
  }

  // Le temps actif de la séance ouverte, en secondes (0 si elle ne l'est pas).
  function secondesDeSeance(parcours, aujourdhui) {
    return seanceOuverte(parcours, aujourdhui) ? parcours.seance.j[EN_COURS.secondes] : 0;
  }

  // Une séance change : son compteur monte (la fusion de deux appareils
  // garde la séance la plus avancée, voir fusionner). Il repart de 1 à
  // chaque séance ouverte.
  function marquerSeance(copie) {
    copie.seance.g = Math.min(SEUILS.compteur, copie.seance.g + 1);
  }

  // L'identité d'une séance qui s'ouvre : 1 à 9 999. `alea` (un nombre de 0
  // à 1, pour les tests et le simulateur) ; sinon le hasard du poste.
  function identiteNeuve(alea) {
    const tirage = typeof alea === "number" && alea >= 0 && alea < 1 ? alea : Math.random();
    return 1 + Math.floor(tirage * IDENTITE_MAX);
  }

  // Ouvre une séance neuve dans la copie. Le premier paquet de Mes calculs
  // du jour est le passage obligé de la PREMIÈRE séance du jour (une 2e
  // séance ne les refait pas : ce qui reste dû se joue par le bouton « Mes
  // calculs du jour : encore N »).
  function ouvrir(copie, plan, aujourdhui, minutes, reglage, alea) {
    // Une séance laissée ouverte un autre jour : elle se ferme et compte
    // pour son jour, si elle a fait quelque chose.
    // (Correctif K1 : le temps seul compte aussi, dès une minute — deux
    // minutes d'un J'apprends quitté avant la fin disparaissaient le
    // lendemain.)
    if (copie.seance.p[PLAN.ouverte] === 1 && copie.seance.jour !== aujourdhui) {
      if (seanceAFaitQuelqueChose(copie.seance)) fermer(copie, copie.seance.jour);
    }
    const p = planVide();
    p[PLAN.ouverte] = 1;
    p[PLAN.minutes] = minutesDeSeance(minutes);
    // (Lot « les retours » : le paquet en points, 30 au plus.)
    const paquet = aujourdhuiFinie(copie, aujourdhui) ? 0 : compterDues(copie, plan, aujourdhui, reglage).paquet;
    if (paquet) { p[PLAN.obligatoire] = 1; p[PLAN.paquet] = Math.min(SEUILS.jour.paquet, paquet); }
    // (Une identité déjà prise par une séance finie ce jour-là : la suivante.)
    let identite = identiteNeuve(alea);
    while (seanceAuJournal(copie, aujourdhui, identite)) identite = identite % IDENTITE_MAX + 1;
    copie.seance = {jour: aujourdhui, etape: 0, n: copie.seance.n, i: identite, g: 1, p, j: enCoursVide(), parts: []};
  }

  // Une séance ouverte qui a fait quelque chose compte pour son jour quand
  // elle est laissée là : une étape, un calcul du jour, ou au moins une
  // minute de travail (quelques secondes d'un écran ouvert puis quitté ne
  // font pas une séance au journal).
  function seanceAFaitQuelqueChose(seance) {
    return seance.etape > 0 || seance.j[EN_COURS.calculs] > 0 || seance.j[EN_COURS.secondes] >= SEUILS.journal.tempsSeul;
  }

  // « Commencer » : la séance est ouverte et rangée, pour qu'elle se
  // reprenne telle quelle le jour même, ici ou sur un autre appareil. Une
  // séance déjà ouverte aujourd'hui n'est pas touchée.
  // `minutes` et `palier` : les réglages du professeur.
  function ouvrirSeance(parcours, carte, {aujourdhui = jourLocal(), minutes = SEUILS.seance.defaut, palier = SEUILS.seance.paliers, alea = null} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    if (seanceOuverte(copie, aujourdhui)) return copie;
    ouvrir(copie, planDeCarte(carte), aujourdhui, minutes, palierDeSeance(palier), alea);
    return copie;
  }

  // Ce qui reste du paquet en cours : jamais plus que ce qui est dû.
  function resteDuPaquet(parcours, plan, aujourdhui, reglage) {
    if (!seanceOuverte(parcours, aujourdhui)) return 0;
    const reste = parcours.seance.p[PLAN.paquet] ? Math.min(parcours.seance.p[PLAN.paquet], compterDues(parcours, plan, aujourdhui, reglage).points) : 0;
    if (reste) return reste;
    // (Relecture Codex, gênant 2 : un 2e calcul attend — la page rechargée
    // après un faux sur le dernier point — : le paquet n'est pas fini, il
    // reste ce calcul, qui ne coûte rien.)
    return secondEnAttente(parcours, plan, aujourdhui, reglage) ? 1 : 0;
  }
  function secondEnAttente(parcours, plan, aujourdhui, reglage) {
    return etoilesDues(parcours, plan, aujourdhui, reglage).some(c => c.second);
  }

  // Une étape de la carte peut-elle commencer ? La première d'une séance,
  // toujours ; ensuite, seulement si le temps actif plus sa durée habituelle
  // tient dans les minutes prévues, plus une minute (décision du lot K0 :
  // sans cela, un J'apprends lancé à la 9e minute s'arrêtait aussitôt et
  // comptait comme un arrêt). `action` : "tente", "apprends", "encore",
  // "ceinture".
  function tientDansLeTemps(parcours, action, aujourdhui) {
    if (!seanceOuverte(parcours, aujourdhui)) return true;
    const p = parcours.seance.p;
    if (!p[PLAN.commences]) return true;
    const duree = SEUILS.seance.durees[action] || SEUILS.seance.durees.tente;
    return parcours.seance.j[EN_COURS.secondes] + duree <= minutesDeSeance(p[PLAN.minutes]) * 60 + SEUILS.seance.tolerance;
  }

  // Le temps prévu est-il passé (sans la minute de tolérance) ? Passé, la
  // séance ne propose plus de paquet de Mes calculs du jour en plus (le
  // bouton « encore N » reste : c'est l'élève qui choisit).
  function tempsPasse(parcours, aujourdhui) {
    return seanceOuverte(parcours, aujourdhui) && parcours.seance.j[EN_COURS.secondes] >= minutesDeSeance(parcours.seance.p[PLAN.minutes]) * 60;
  }

  function peutCommencer(parcours, action, {aujourdhui = jourLocal()} = {}) {
    return tientDansLeTemps(normaliserParcours(parcours, {aujourdhui}), action, aujourdhui);
  }

  // « Continuer » : ce que la séance propose maintenant, recalculé à chaque
  // fois sur l'état des étoiles (jamais lu dans un plan : G6).
  //   {type: "paquet", calculs, raison}   Mes calculs du jour : "obligatoire"
  //        (le premier paquet, avant la carte), "encours" (un paquet
  //        commencé), "retard" (une étoile a 3 jours de retard : le paquet
  //        suivant passe avant une nouvelle étoile, décision du lot K0) ;
  //   {type: "etoile", module, niveau, action, raison, depart}   une étoile :
  //        "enCours" (le J'apprends commencé, `depart` : où il reprend),
  //        puis "aRegagner" (« D'abord : … »), puis "suivante" (la première
  //        étoile à gagner dans l'ordre de la carte). `action` : "apprends"
  //        pour un J'apprends commencé ou une étoile dont un « Je tente » a
  //        été raté, sinon "tente" (le panneau de l'étoile propose toujours
  //        les deux). Lot correctif du 29/11 : une étoile « à voir en
  //        classe » n'attend plus, mais « Continuer » ne la repropose
  //        qu'après toutes les autres (raison "aVoir") ;
  //   {type: "rien", toutGagne, prochainRetour}   plus rien à gagner (ou
  //        tout attend) : `prochainRetour`, dans combien de jours revient la
  //        prochaine étoile (« Tout est gagné. Tes étoiles reviennent dans 3
  //        jours. » ; null : aucune).
  // `sansPaquet` : l'étoile seulement (le but du jour, « Aujourd'hui :
  // l'étoile … »), sans regarder le temps de la séance — le but du jour ne
  // change pas parce que la séance avance.
  // `sauf` (lot correctif du 29/11) : des clés d'étoiles (« A10-2 ») que
  // « Continuer » ne propose pas — la page y met une étoile dont J'apprends
  // vient de faire une pause (25 calculs) : « Une autre étoile ».
  // Correctif K1 (relecture de Codex du 26/11) : dans une séance ouverte,
  // « Continuer » ne propose que ce qui TIENT ENCORE dans le temps — la
  // première étoile, dans l'ordre ci-dessus, dont l'action tient
  // (tientDansLeTemps). C'est la même sélection qui dit si la séance a
  // encore quelque chose à jouer (resteAFaire, `aFermer`). Avant, à 8 min
  // 20 après un « Je tente » raté, la séance restait ouverte (un « Je
  // tente » tenait encore), « Continuer » proposait le J'apprends de cette
  // étoile (4 minutes : il ne tenait plus), et la page fermait la séance
  // alors qu'une autre étoile pouvait encore se tenter. Quand il reste des
  // étoiles mais que plus rien ne tient : {type: "rien", tempsFini: true}.
  // Lot P1 : « Continuer » part du CP et monte (ordreDesEtages) ; dans un étage, ligne après
  // ligne, et dans une ligne dans l'ordre : tant qu'une ligne a une étoile à
  // jouer, « Continuer » y reste (il enchaîne les étoiles de la ligne).
  // Rendu en plus pour une étoile : `etage`, `ligne` (son nom) et
  // `resteLigne` (les étoiles encore à gagner dans cette ligne, elle
  // comprise) — « Aujourd'hui : 8 calculs du jour, puis la ligne Fractions ».
  function continuerSur(parcours, plan, aujourdhui, reglage, sansPaquet = false, sauf = null, depart = 1) {
    const exclues = new Set(Array.isArray(sauf) ? sauf : []);
    if (!sansPaquet) {
      const reste = resteDuPaquet(parcours, plan, aujourdhui, reglage);
      if (reste) return {type: "paquet", calculs: reste, raison: parcours.seance.p[PLAN.obligatoire] ? "obligatoire" : "encours"};
      const compte = compterDues(parcours, plan, aujourdhui, reglage);
      // Avant « Commencer » : le premier paquet de la première séance du jour.
      // (Lot « les retours », règle 8 : après le paquet, rien n'est imposé —
      // plus de paquet relancé pour un retard ; « Encore des calculs du
      // jour » est au choix de l'élève. `calculs` : des points.)
      if (!seanceOuverte(parcours, aujourdhui) && !aujourdhuiFinie(parcours, aujourdhui) && compte.paquet) return {type: "paquet", calculs: compte.paquet, raison: "obligatoire"};
    }
    let enCours = null;
    let aRegagner = null;
    let suivante = null;
    let aVoir = null;
    let aGagner = 0;
    let visibles = 0;
    let jouables = 0;
    // Un J'apprends commencé se reprend ; un « Je tente » déjà raté sur
    // l'étoile : J'apprends (lot correctif du 29/11 : « Je tente » n'est plus
    // refusé, c'est ce raté qui décide) ; sinon « Je tente ».
    // (Lot « J'apprends des tables », 07/12/2026 : les bases des tables
    // aussi — avant, « Continuer » leur proposait toujours « Je tente ».)
    const actionDe = etat => (etat.enCours || etat.rate || !etat.actions.tente ? "apprends" : "tente");
    const tient = etat => sansPaquet || tientDansLeTemps(parcours, actionDe(etat), aujourdhui);
    const restes = new Map();
    for (const etage of ordreDesEtages(reglage, depart)) {
      for (const ligneCarte of plan.etages[etage - 1].lignes) {
        for (const etoile of ligneCarte.etoiles) {
          visibles += 1;
          const etat = etatDe(parcours, plan, etoile, aujourdhui, reglage);
          if (etat.etat !== "gagnee") { aGagner += 1; restes.set(ligneCarte, (restes.get(ligneCarte) || 0) + 1); }
          if (etat.etat !== "aGagner" || etat.attend) continue;
          jouables += 1;
          // (Lot « Continuer reste là » : le temps ne fait plus sauter une
          // étoile, voir plus bas.)
          if (exclues.has(etat.cle)) continue;
          etat.ligneCarte = ligneCarte;
          if (etat.aVoir) { if (!aVoir) aVoir = etat; continue; }
          if (etat.enCours && !enCours) enCours = etat;
          else if (etat.aRegagner && !aRegagner) aRegagner = etat;
          else if (!suivante) suivante = etat;
        }
      }
    }
    let choisie = enCours || aRegagner || suivante || aVoir;
    let raison = choisie === enCours ? "enCours" : choisie === aRegagner ? "aRegagner" : choisie === suivante ? "suivante" : "aVoir";
    // « Continuer » descend tout seul : l'étoile choisie a un « Je tente »
    // raté — d'abord l'étoile plus facile, si elle tient dans le temps (et
    // celle d'en dessous encore, si celle-là aussi a été ratée).
    // Une leçon arrêtée deux fois descend de la même façon (elle sera reprise
    // quand il n'y aura plus rien à jouer en dessous).
    const leconArretee = etat => etat === enCours && arretsDe(ligneDe(parcours, etat.module), etat.niveau - 1) >= SEUILS.continuer.arrets;
    if (SEUILS.continuer.descend && choisie && (choisie === suivante || leconArretee(choisie))) {
      for (let garde = 0; garde < SEUILS.ceintures.nombre; garde += 1) {
        const etoile = plan.etoiles.get(choisie.cle);
        if (!ligneDe(parcours, etoile.module).r[etoile.index] && !leconArretee(choisie)) break;
        // (Rien de plus facile dans sa famille — les décimaux du CM1 n'ont
        // rien en dessous : la première étoile qui se joue dans l'étage d'en
        // dessous le plus proche. Un élève très fragile redescend ainsi
        // jusqu'à ce qu'il sait faire, au lieu de buter sur une leçon.)
        const facile = etoilePlusFacile(parcours, plan, etoile, aujourdhui, reglage) || premiereEnDessous(parcours, plan, etoile, aujourdhui, reglage, depart);
        if (!facile || exclues.has(`${facile.module}-${facile.niveau}`)) break;
        const autre = plan.etoiles.get(`${facile.module}-${facile.niveau}`);
        const etat = etatDe(parcours, plan, autre, aujourdhui, reglage);
        etat.ligneCarte = plan.lignes[autre.ligne];
        choisie = etat;
        raison = "plusFacile";
      }
    }
    // Lot « Continuer reste là » (17/12/2026, simulation de 16 semaines,
    // choix de Gwenaël : « Continuer ramène là où il était ») : l'étoile
    // choisie ne tient plus dans le temps de la séance (son J'apprends
    // demande 4 minutes) — la séance est finie, l'étoile attend demain.
    // Avant (correctif K1 du 26/11), « Continuer » prenait la première étoile
    // de TOUTE la carte dont « Je tente » tenait encore : un élève du CE2 se
    // voyait proposer, en fin de séance, « Je tente » d'une étoile de 6e ou
    // de 3e jamais apprise ; il la ratait, elle demandait alors J'apprends à
    // son tour, et la fois suivante « Continuer » sautait plus loin encore
    // (jusqu'à 7 ceintures, une fois par séance chez l'élève moyen).
    if (choisie && !tient(choisie)) {
      return {type: "rien", toutGagne: false, tempsFini: true, prochainRetour: null,
        attend: {module: choisie.module, niveau: choisie.niveau, action: actionDe(choisie), raison}};
    }
    if (choisie) {
      return {type: "etoile", module: choisie.module, niveau: choisie.niveau, raison,
        action: actionDe(choisie), depart: choisie.reprise, etage: choisie.etage, ligne: choisie.ligne, resteLigne: restes.get(choisie.ligneCarte) || 1};
    }
    let prochain = null;
    plan.ordre.forEach(etoile => {
      const ligne = parcours.modules[etoile.module];
      if (etoile.etage > reglage || !ligne || !tenue(ligne, etoile.index) || !ligne.e[etoile.index]) return;
      if (!prochain || ligne.e[etoile.index] < prochain) prochain = ligne.e[etoile.index];
    });
    // (Lot « finir la séance », 24/12/2026 : tout est gagné, mais un 2e calcul
    // attend depuis hier — le paquet ne le comptait pas, il ne coûte rien.)
    if (visibles > 0 && aGagner === 0 && !sansPaquet && !aujourdhuiFinie(parcours, aujourdhui)
      && secondEnAttente(parcours, plan, aujourdhui, reglage)) return {type: "paquet", calculs: 1, raison: "encours"};
    return {type: "rien", toutGagne: visibles > 0 && aGagner === 0, tempsFini: jouables > 0, prochainRetour: prochain ? Math.max(0, ecartJours(aujourdhui, prochain)) : null};
  }

  function continuer(parcours, carte, {aujourdhui = jourLocal(), palier = SEUILS.seance.paliers, depart = 1, sansPaquet = false, sauf = null} = {}) {
    const p = normaliserParcours(parcours, {aujourdhui});
    return continuerSur(p, planDeCarte(carte), aujourdhui, palierDeSeance(palier), sansPaquet, sauf, depart);
  }

  // Reste-t-il quelque chose à faire dans la séance ouverte ? Du temps pour
  // la plus courte des étapes (« Je tente ») — ou la première étape de la
  // carte, toujours permise —, et de quoi le remplir : un paquet, une étoile
  // à gagner, ou un test de ceinture proposé.
  // (Correctif K1 : ce que « Continuer » propose est ce qui tient encore —
  // la même sélection, continuerSur.)
  function resteAFaire(parcours, plan, aujourdhui, reglage, depart = 1) {
    if (resteDuPaquet(parcours, plan, aujourdhui, reglage)) return true;
    const suite = continuerSur(parcours, plan, aujourdhui, reglage, false, null, depart);
    if (suite.type !== "rien") return true;
    // (Lot « finir la séance » : tout est gagné et le paquet du jour est fait.
    // Les calculs « encore » restent au choix de l'élève ; avant, ils
    // gardaient la séance ouverte, sans bouton pour la finir.)
    if (suite.toutGagne && parcours.seance.etape > 0) return false;
    if (!tientDansLeTemps(parcours, "tente", aujourdhui)) return false;
    return Boolean(compterDues(parcours, plan, aujourdhui, reglage).points) && !tempsPasse(parcours, aujourdhui);
  }

  // Où en est la séance, pour l'accueil et la carte :
  //   ouverte, finies (les séances finies aujourd'hui), minutes, secondes ;
  //   obligatoire   les étoiles du premier paquet à jouer avant la carte
  //                 (« Avant : tes 6 calculs du jour. ») ; 0 : la carte ;
  //   paquet        ce qui reste d'un paquet commencé (obligatoire ou non) ;
  //   encore        les étoiles encore dues en plus (« Mes calculs du jour :
  //                 encore 14 ») ;
  //   continuer     ce que « Continuer » propose (voir continuer) ;
  //   but           le but du jour : l'étoile de « Continuer », sans paquet ;
  //   tempsPasse    plus assez de temps pour une étape de plus ;
  //   aFermer       une séance ouverte qui n'a plus rien à jouer (le temps
  //                 est passé pendant une étape quittée au milieu) : la page
  //                 appelle fermerSeance.
  function etatSeance(parcours, carte, {aujourdhui = jourLocal(), minutes = SEUILS.seance.defaut, palier = SEUILS.seance.paliers, depart = 1, sauf = null} = {}) {
    const p = normaliserParcours(parcours, {aujourdhui});
    const plan = planDeCarte(carte);
    const reglage = palierDeSeance(palier);
    const ouverte = seanceOuverte(p, aujourdhui);
    const compte = compterDues(p, plan, aujourdhui, reglage);
    const reste = resteDuPaquet(p, plan, aujourdhui, reglage);
    const premier = !ouverte && !aujourdhuiFinie(p, aujourdhui) ? compte.paquet : 0;
    const obligatoire = ouverte ? (p.seance.p[PLAN.obligatoire] ? reste : 0) : premier;
    const paquet = ouverte ? reste : premier;
    return {
      ouverte,
      finies: p.seances.filter(jour => jour === aujourdhui).length,
      minutes: ouverte ? minutesDeSeance(p.seance.p[PLAN.minutes]) : minutesDeSeance(minutes),
      secondes: secondesDeSeance(p, aujourdhui),
      etape: ouverte ? p.seance.etape : 0,
      // Ouverte, mais rien n'y est fait (un écran ouvert puis quitté).
      vide: ouverte && !seanceAFaitQuelqueChose(p.seance),
      obligatoire,
      paquet,
      // (Lot « les retours » : en points — ce qui se joue encore aujourd'hui
      // après le paquet ; `reviennent` : les étoiles qui reviennent.)
      encore: Math.max(0, compte.points - paquet),
      reviennent: compte.dues,
      continuer: continuerSur(p, plan, aujourdhui, reglage, false, sauf, depart),
      but: continuerSur(p, plan, aujourdhui, reglage, true, sauf, depart),
      tempsPasse: ouverte && !tientDansLeTemps(p, "tente", aujourdhui),
      // Le temps prévu est passé : plus de paquet proposé en plus.
      tempsEcoule: tempsPasse(p, aujourdhui),
      aFermer: ouverte && !resteAFaire(p, plan, aujourdhui, reglage, depart)
    };
  }

  // Une étape vient d'être jouée dans la séance : elle avance. Quand il ne
  // reste rien à faire (ou plus de temps), la séance est finie et comptée.
  // Une séance commencée hier et continuée après minuit continue : elle
  // compte pour le jour où elle finit. Sans séance ouverte, une séance
  // s'ouvre (la page appelle « Commencer » d'abord ; ceci est un filet).
  // `deCarte` : une étape de la carte (« Je tente », J'apprends, un test de
  // ceinture), qui compte pour « la première est toujours permise ».
  function avancerSeance(copie, plan, aujourdhui, reglage, deCarte, depart = 1) {
    if (copie.seance.p[PLAN.ouverte] !== 1) ouvrir(copie, plan, aujourdhui, SEUILS.seance.defaut, reglage, null);
    const s = copie.seance;
    s.jour = aujourdhui;
    s.etape = Math.min(SEUILS.seance.etapes, s.etape + 1);
    if (deCarte) s.p[PLAN.commences] = Math.min(PLAN_MAX[PLAN.commences], s.p[PLAN.commences] + 1);
    marquerSeance(copie);
    if (resteAFaire(copie, plan, aujourdhui, reglage, depart)) return false;
    fermer(copie, aujourdhui);
    return true;
  }

  // La séance ouverte est finie : elle compte, et le plan se referme. Sa
  // ligne est écrite au journal, sous son identité.
  function fermer(copie, jour) {
    const fait = copie.seance.j.slice();
    const identite = copie.seance.i;
    copie.seance = {
      jour,
      etape: 0,
      n: Math.min(SEUILS.compteur, copie.seance.n + 1),
      i: 0,
      g: 0,
      p: planVide(),
      j: enCoursVide(),
      parts: []
    };
    const secondes = fait[EN_COURS.secondes];
    const entree = JOURNAL.map(() => -1);
    const poser = (champ, valeur) => { entree[JOURNAL.indexOf(champ)] = valeur; };
    poser("calculs", fait[EN_COURS.calculs]);
    poser("justes", fait[EN_COURS.justes]);
    poser("nouveautes", fait[EN_COURS.nouveautes]);
    poser("prouvees", fait[EN_COURS.prouvees]);
    poser("rouges", fait[EN_COURS.rouges]);
    poser("minutes", secondes ? Math.max(1, Math.min(SEUILS.journal.minutes, Math.round(secondes / 60))) : 0);
    poser("seuls", fait[EN_COURS.seuls]);
    poser("seulsJustes", fait[EN_COURS.seulsJustes]);
    poser("tests", fait[EN_COURS.tests]);
    poser("testsRates", fait[EN_COURS.testsRates]);
    // (Lot « finir la séance » : la vraie séance prend la place de la journée
    // blanche du même jour — compterJourSansRien, validerJour.)
    const dejaFinies = pairesDe(copie);
    const blanche = dejaFinies.findIndex(paire => paire.jour === jour && estBlanche(paire.entree));
    if (blanche >= 0) dejaFinies.splice(blanche, 1);
    const propre = entreePropre(entree);
    propre[I_NUMERO] = numeroNeuf(dejaFinies, jour, propre, identite);
    const rangees = rangerSeances([...dejaFinies, {jour, entree: propre}]);
    copie.seances = rangees.seances;
    copie.journal = rangees.journal;
  }

  // Une séance ouverte qui n'a plus rien à jouer (`aFermer`), ou que l'élève
  // arrête lui-même (`force` : « Séance terminée » demandé par la page) : elle se
  // ferme et compte. Rien d'autre ne change.
  function fermerSeance(parcours, carte, {aujourdhui = jourLocal(), palier = SEUILS.seance.paliers, depart = 1, force = false} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    if (!seanceOuverte(copie, aujourdhui)) return {parcours: copie, fermee: false};
    if (!force && resteAFaire(copie, planDeCarte(carte), aujourdhui, palierDeSeance(palier), depart)) return {parcours: copie, fermee: false};
    fermer(copie, aujourdhui);
    return {parcours: copie, fermee: true};
  }

  // Le temps actif d'une étape (lot G1) : la page le mesure (les gestes de
  // l'élève, les silences comptés une minute au plus) et le donne à la fin
  // de chaque étape, AVANT d'appliquer l'étape (c'est sur lui que la séance
  // décide si elle continue). Il s'ajoute à la séance ouverte, et seulement
  // à elle.
  // `source` : l'onglet qui a mesuré ce temps (voir `seance.parts`).
  function noterTemps(parcours, secondes, {source = 0} = {}) {
    const copie = normaliserParcours(parcours);
    const ajout = entier(Math.round(Number(secondes)), 0, SEUILS.journal.secondes);
    if (copie.seance.p[PLAN.ouverte] !== 1 || !ajout) return copie;
    compterEnCours(copie, EN_COURS.secondes, ajout, source);
    marquerSeance(copie);
    return copie;
  }

  // Ajoute à ce que la séance ouverte a fait, dans la part de `source`
  // (l'onglet qui joue ; 0 : pas connue). Une 9e source ajoute à la dernière
  // part.
  function compterEnCours(parcours, index, ajout, source = 0) {
    if (parcours.seance.p[PLAN.ouverte] !== 1 || !ajout) return;
    const cle = entier(source, 0, SOURCE_MAX);
    const groupes = lireParts(parcours.seance.parts);
    let groupe = groupes.find(g => g.source === cle);
    if (!groupe && groupes.length >= PARTS_MAX) groupe = groupes[groupes.length - 1];
    if (!groupe) {
      groupe = {source: cle, valeurs: enCoursVide()};
      groupes.push(groupe);
    }
    // (Jamais plus que ce que la séance entière peut porter.)
    const place = EN_COURS_MAX[index] - (parcours.seance.j[index] - groupe.valeurs[index]);
    groupe.valeurs[index] = Math.max(groupe.valeurs[index], Math.min(place, groupe.valeurs[index] + ajout));
    poserParts(parcours.seance, groupes);
  }

  // Un paquet de Mes calculs du jour commence (le bouton « Mes calculs du
  // jour : encore N », ou le paquet que « Continuer » propose quand une
  // étoile a 3 jours de retard) : 10 étoiles dues au plus. Un paquet déjà en
  // cours n'est pas touché ; sans séance ouverte, elle s'ouvre.
  function commencerPaquet(parcours, carte, {aujourdhui = jourLocal(), palier = SEUILS.seance.paliers} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    const plan = planDeCarte(carte);
    const reglage = palierDeSeance(palier);
    if (!seanceOuverte(copie, aujourdhui)) ouvrir(copie, plan, aujourdhui, minutesDeSeance(copie.seance.p[PLAN.minutes]), reglage, null);
    if (resteDuPaquet(copie, plan, aujourdhui, reglage)) return copie;
    copie.seance.p[PLAN.paquet] = Math.min(SEUILS.jour.paquet, compterDues(copie, plan, aujourdhui, reglage).paquet);
    copie.seance.p[PLAN.obligatoire] = 0;
    marquerSeance(copie);
    return copie;
  }

  // Lot « finir la séance » (24/12/2026, choix de Gwenaël : on laisse
  // tranquille l'élève qui a tout gagné et n'a rien à revoir). Le jour où il
  // ouvre l'appli compte quand même, une fois : une séance « blanche » (rien
  // n'est connu d'elle : ni calculs ni minutes inventés pour le professeur),
  // que la réunion de deux appareils ne double pas. Rend le parcours, et
  // `compte` : vrai quand le jour vient d'être compté.
  function compterJourSansRien(parcours, carte, {aujourdhui = jourLocal(), palier = SEUILS.seance.paliers} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    // (Une séance ouverte où rien n'est fait ne compte pas : elle se referme.)
    const ouverte = seanceOuverte(copie, aujourdhui);
    if ((ouverte && seanceAFaitQuelqueChose(copie.seance)) || aujourdhuiFinie(copie, aujourdhui)) return {parcours: copie, compte: false};
    const plan = planDeCarte(carte);
    const reglage = palierDeSeance(palier);
    const suite = continuerSur(copie, plan, aujourdhui, reglage);
    if (suite.type !== "rien" || !suite.toutGagne || compterDues(copie, plan, aujourdhui, reglage).points) return {parcours: copie, compte: false};
    // (Une séance laissée ouverte un autre jour : elle compte pour son jour.)
    if (!ouverte && copie.seance.p[PLAN.ouverte] === 1 && seanceAFaitQuelqueChose(copie.seance)) fermer(copie, copie.seance.jour);
    if (ouverte) {
      copie.seance.p = planVide();
      marquerSeance(copie);
    }
    ajouterJourBlanc(copie, aujourdhui);
    return {parcours: copie, compte: true};
  }
  function ajouterJourBlanc(copie, jour) {
    const rangees = rangerSeances([...pairesDe(copie), {jour, entree: entreeBlanche()}]);
    copie.seances = rangees.seances;
    copie.journal = rangees.journal;
  }
  // Ses minutes sont faites et la page se cache ou se ferme : le jour compte
  // dès maintenant, et la séance RESTE ouverte — l'élève qui revient la
  // continue, tout ce qu'il fait y est noté, et elle prend la place de cette
  // journée blanche en se fermant. (Règle de Gwenaël du 24/12 ; relecture
  // Codex 2.)
  function validerJour(parcours, {aujourdhui = jourLocal()} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    if (!tempsPasse(copie, aujourdhui) || aujourdhuiFinie(copie, aujourdhui)) return {parcours: copie, compte: false};
    ajouterJourBlanc(copie, aujourdhui);
    return {parcours: copie, compte: true};
  }
  // La dernière réponse d'un paquet est donnée : l'étape est faite, même si la
  // page se ferme avant le bilan. (Relecture Codex du 24/12.)
  function noterPaquetFini(parcours, {aujourdhui = jourLocal()} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    if (!seanceOuverte(copie, aujourdhui) || copie.seance.etape) return copie;
    copie.seance.etape = 1;
    marquerSeance(copie);
    return copie;
  }

  // Le paquet en cours est fini (la page l'appelle quand elle n'a plus de
  // calcul à poser) : l'étape est faite. Ce qui n'a pas été joué reste dû —
  // rien ne se perd, rien n'est sanctionné. Rend `encore` : les étoiles
  // encore dues.
  function terminerCalculsDuJour(parcours, {aujourdhui = jourLocal(), carte = null, palier = SEUILS.seance.paliers, depart = 1} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    const plan = planDeCarte(carte);
    const reglage = palierDeSeance(palier);
    const ceintures = gagnerCeintures(copie, carte, aujourdhui, reglage);
    // Sans séance ouverte, il n'y a pas d'étape à compter.
    if (copie.seance.p[PLAN.ouverte] !== 1) return {parcours: copie, finie: false, encore: compterDues(copie, plan, aujourdhui, reglage).points, ceintures};
    copie.seance.p[PLAN.paquet] = 0;
    copie.seance.p[PLAN.obligatoire] = 0;
    const finie = avancerSeance(copie, plan, aujourdhui, reglage, false, depart);
    return {parcours: copie, finie, encore: compterDues(copie, plan, aujourdhui, reglage).points, ceintures};
  }

  // ---------------------------------------------------------- apprendre, s'entraîner

  // L'entraînement à longueur adaptée, calcul après calcul. `reponses` : les
  // premières réponses données, {juste, outil} où `outil` dit ce qui était
  // affiché pour ce calcul : "image" (la droite, le tableau), "manip" (les
  // perles, le glisse-nombres) ou "aucun". Options :
  //   genre             "apprends" (J'apprends en une étape, lot 2),
  //                     "entraine" (Je m'entraîne, l'écran d'un module du
  //                     professeur) ou "rattrape" (Je m'entraîne encore, une
  //                     compétence rouge) ;
  //   manip             false quand le niveau n'a pas d'outil à manipuler
  //                     (au-delà de 100 perles) : on commence à l'image ;
  //   toutesFormesVues  lu et ignoré (lot correctif du 29/11 : la variété
  //                     des calculs est un objectif du tirage, plus une
  //                     condition de fin — vieux code B1).
  // Rend :
  //   outil    ce qu'il faut afficher pour le calcul SUIVANT ;
  //   reussi   J'apprends, Je m'entraîne : 5 justes sur les 6 derniers
  //            calculs sans aide (UNE seule règle, la même pour le
  //            compteur, la fin de la série et l'enregistrement) ; encore :
  //            3 justes de suite sans outil ;
  //   fini     réussi, ou 25 calculs joués (encore : 20).
  // Je m'entraîne : l'outil à manipuler d'abord, 2 justes ; puis l'image,
  // 2 justes ; puis rien. Je m'entraîne encore : l'image d'abord, 2 justes,
  // puis rien. Une erreur fait revenir l'image, 2 erreurs de suite l'outil à
  // manipuler — qui laisse sa place à l'image dès un juste.
  // Lot F4 (18/11/2026, choix de Gwenaël) — J'apprends et Je m'entraîne :
  //  - réussi à 5 justes sur les 6 derniers calculs sans aide (la
  //    « fenêtre »), le dernier juste ; une erreur seule sans aide fait
  //    revenir le dessin pour UN calcul — juste, on repart sans aide et la
  //    fenêtre est gardée (ce calcul ne compte ni pour ni contre) ; deux
  //    erreurs de suite : l'outil (ou le dessin), et la fenêtre repart ;
  //  - J'apprends ne se rate plus : il s'arrête (`fini` sans `reussi`, et
  //    `arrete`) quand `tempsFini` (la page : la séance a passé son temps)
  //    et qu'il a déjà fait 4 calculs, au plus tard au bout de 25 calculs. `reprise` dit où il
  //    reprendra demain : sans aide (2) s'il y était, au dessin (1) sinon ;
  //  - `depart` : où il commence (0 normal, 1 au dessin, 2 sans aide), la
  //    reprise d'un J'apprends arrêté.
  // Je m'entraîne encore (« rattrape ») garde 3 justes de suite sans aide.
  // Lot « parcours d'une étoile » (05/12/2026, choix de Gwenaël) —
  // J'apprends NE DONNE PLUS L'ÉTOILE. Après la leçon (l'outil, le dessin,
  // J'écris : les réponses sans `cas`, comptées comme avant), l'élève passe
  // par les `cas` cas de « Je tente » (`cas` : combien, donné par la page,
  // CORE.casDApprendre) ; une réponse d'un cas porte son numéro (`cas`, de
  // 0) et son rôle (`role` : "essai", essayé seul ; "dessin" ; "pareil", un
  // calcul pareil sans aide). Un cas est VU quand son essai est juste du
  // premier coup, ou qu'un « pareil » est juste. Tous vus : `vu` (et `fini`)
  // — l'élève choisit alors « Je tente » ou « Je m'entraîne encore ».
  // `reussi` reste faux pour J'apprends : seul « Je tente » gagne l'étoile.
  // Arrêts inchangés (le temps de la séance, ou `apprends.maximum` calculs) ;
  // la reprise d'un J'apprends arrêté : pendant la leçon, la leçon (`montre`,
  // 0) ; pendant les cas, aux cas (`dessin`, 1) ; tous les cas vus : `seul`
  // (2), l'élève est prêt pour « Je tente ». (Un élève prêt qui s'arrête en
  // refaisant les cas reste prêt : appliquerSerie n'écrit rien.)
  // Les tours ratés de chaque cas de J'apprends : [cas, nombre de « pareil
  // sans aide » faux].
  function toursRates(reponses) {
    const compte = new Map();
    (Array.isArray(reponses) ? reponses : []).forEach(r => {
      if (r && Number.isInteger(r.cas) && r.cas >= 0 && r.role === "pareil" && !r.juste) compte.set(r.cas, (compte.get(r.cas) || 0) + 1);
    });
    return [...compte.entries()];
  }

  // `toursAvant` (relecture de Codex du lot, P2) : les « pareil » déjà
  // ratés aujourd'hui pour chaque cas, avant un rechargement de la page (la
  // page les garde sur l'appareil) — ils comptent dans les deux tours.
  function suivreApprends(liste, {cas = 0, manip = true, depart = 0, tempsFini = false, toursAvant = []} = {}) {
    const lecon = liste.filter(r => !Number.isInteger(r.cas));
    const base = suivreEntrainement(lecon, {genre: "entraine", manip, depart});
    const deCas = liste.filter(r => Number.isInteger(r.cas) && r.cas >= 0);
    const vus = new Set(deCas.filter(r => r.juste && r.outil === "aucun" && (r.role === "essai" || r.role === "pareil")).map(r => r.cas));
    const nombre = entier(cas, 0, SEUILS.apprends.casMax);
    const vu = nombre > 0 && vus.size >= nombre && [...vus].every(k => k < nombre);
    // (Lot « réparations de l'audit » : un cas pas vu dont les « pareil »
    // sont ratés `tours` × `passages` fois arrête J'apprends.)
    const avant = k => (Array.isArray(toursAvant) ? entier(toursAvant[k], 0, 99) : 0);
    const totaux = new Map(toursRates(deCas));
    (Array.isArray(toursAvant) ? toursAvant : []).forEach((_, k) => { if (avant(k) > 0) totaux.set(k, (totaux.get(k) || 0) + avant(k)); });
    const bloque = !vu && [...totaux.entries()].some(([k, rates]) => !vus.has(k) && rates >= SEUILS.apprends.tours * SEUILS.apprends.passages);
    // (Lot « réparations de l'audit », point C7 : le temps passé arrête
    // J'apprends ENTRE DEUX CAS — jamais après un essai faux ou un calcul
    // avec le dessin, qui attendent leur suite ; pendant la leçon, comme
    // avant.)
    // (Relecture de Codex du lot, P1 : « entre deux cas », c'est quand
    // AUCUN cas n'attend sa suite — ni un essai faux, ni un dessin dont le
    // pareil n'est pas joué (il peut attendre derrière un autre cas), ni un
    // pareil faux au milieu d'un tour de deux.)
    const dernieres = new Map();
    const ratesDe = new Map();
    deCas.forEach(r => {
      if (vus.has(r.cas)) return;
      dernieres.set(r.cas, r);
      if (r.role === "pareil" && !r.juste) ratesDe.set(r.cas, (ratesDe.get(r.cas) || avant(r.cas)) + 1);
    });
    const attend = [...dernieres.entries()].some(([k, r]) => r.role === "dessin" || (r.role === "essai" && !r.juste)
      || (r.role === "pareil" && !r.juste && ratesDe.get(k) % SEUILS.apprends.tours !== 0));
    const entreDeuxCas = deCas.length === 0 || !Number.isInteger(liste[liste.length - 1].cas) || !attend;
    const arrete = !vu && (bloque || liste.length >= SEUILS.apprends.maximum || (tempsFini && entreDeuxCas && liste.length >= SEUILS.apprends.avantArret));
    const auxCas = deCas.length > 0 || entier(depart, 0, REPRISE.seul) === REPRISE.seul;
    return {
      outil: auxCas ? "aucun" : base.outil, reussi: false, vu, fini: vu || arrete, arrete, bloque,
      justes: liste.filter(r => r.juste).length, total: liste.length,
      vus: vus.size, cas: nombre, justesDeSuite: 0, sur: 0, objectif: nombre,
      // (Relecture de Codex, 4b : arrêté pendant la leçon — avant les cas —,
      // il reprend la leçon, J'écris compris ; pendant les cas, aux cas.)
      reprise: vu ? REPRISE.seul : auxCas || entier(depart, 0, REPRISE.seul) >= REPRISE.dessin ? REPRISE.dessin : REPRISE.montre
    };
  }

  function suivreEntrainement(reponses, {genre = "entraine", manip = true, depart = 0, tempsFini = false, cas = 0, toursAvant = []} = {}) {
    const liste = Array.isArray(reponses) ? reponses.filter(Boolean) : [];
    if (genre === "apprends") return suivreApprends(liste, {cas, manip, depart, tempsFini, toursAvant});
    // Lot « réparations de l'audit » (planche RA-3, choix de Gwenaël du
    // 06/12) : « Je m'entraîne » sur une étoile gagnée se joue à l'envers —
    // une série sans aide, comme « Je tente » (les « essai ») ; un faux
    // ajoute un calcul pareil avec le dessin, puis un pareil sans aide. La
    // page la mène au bout ; le compte : les essais justes du premier coup.
    if (genre === "rattrape" && liste.some(r => r.role)) {
      const essais = liste.filter(r => r.role === "essai");
      const justes = essais.filter(r => r.juste).length;
      return {outil: "aucun", reussi: essais.length > 0 && justes === essais.length, fini: false, arrete: false,
        justes, total: essais.length, justesDeSuite: 0, sur: 0, objectif: 1};
    }
    const encore = genre === "rattrape";
    const apprends = genre === "apprends";
    const {avecOutil, erreurs, fenetre: tailleFenetre} = SEUILS.entraine;
    const sansOutil = encore ? SEUILS.rattrapage.sansOutil : SEUILS.entraine.sansOutil;
    const maximum = encore ? SEUILS.rattrapage.maximum : apprends ? SEUILS.apprends.maximum : SEUILS.entraine.maximum;
    const debut = encore ? 0 : entier(depart, 0, REPRISE.seul);
    let outil = encore ? "image" : debut === REPRISE.seul ? "aucun" : debut === REPRISE.dessin || !manip ? "image" : "manip";
    // L'outil à manipuler du début dure 2 justes ; celui qui revient après 2
    // erreurs, un seul.
    let manipDuDebut = outil === "manip";
    let justesAvecOutil = 0;
    let justesSansOutil = 0;
    let erreursDeSuite = 0;
    // Lot F4 : les réponses sans aide depuis le dernier retour en arrière
    // (true juste, false faux), et le dessin d'UN calcul après une erreur.
    let seuls = [];
    let rappelDessin = false;
    let seulAtteint = outil === "aucun";
    liste.forEach(reponse => {
      // Relecture 2b (11/11/2026) : l'image rendue au premier calcul d'une
      // écriture nouvelle est un rappel. Juste, il ne compte ni avec ni sans
      // outil (la suite de justes ne repart pas de zéro) ; faux, c'est une
      // erreur comme une autre.
      if (reponse.juste && reponse.rappel) return;
      if (encore) {
        // Correctif F4 (point 11) : comme avant le lot F4 — deux erreurs de
        // suite rendent l'outil à manipuler (s'il y en a un), qui laisse sa
        // place au dessin dès un juste.
        if (reponse.juste) {
          erreursDeSuite = 0;
          if (reponse.outil === "aucun") justesSansOutil += 1;
          else { justesAvecOutil += 1; justesSansOutil = 0; }
          if (outil === "manip") outil = "image";
          else if (outil === "image" && justesAvecOutil >= avecOutil) { outil = "aucun"; justesAvecOutil = 0; }
        } else {
          erreursDeSuite += 1;
          justesAvecOutil = 0;
          justesSansOutil = 0;
          outil = erreursDeSuite >= erreurs && manip ? "manip" : "image";
        }
        return;
      }
      if (reponse.juste) {
        erreursDeSuite = 0;
        if (rappelDessin) { rappelDessin = false; outil = "aucun"; return; }
        if (reponse.outil === "aucun") { seuls.push(true); seulAtteint = true; }
        else { justesAvecOutil += 1; seuls = []; }
        // Les perles du début : 2 justes, puis l'image (2 justes à elle) ;
        // celles d'après 2 erreurs : un juste, puis l'image, qui part au 2e
        // juste avec l'outil.
        if (outil === "manip" && manipDuDebut) {
          if (justesAvecOutil >= avecOutil) { outil = "image"; justesAvecOutil = 0; manipDuDebut = false; }
        } else if (outil === "manip") outil = "image";
        else if (outil === "image" && justesAvecOutil >= avecOutil) { outil = "aucun"; justesAvecOutil = 0; }
      } else {
        erreursDeSuite += 1;
        justesAvecOutil = 0;
        manipDuDebut = false;
        if (reponse.outil === "aucun") { seuls.push(false); seulAtteint = true; }
        // Une erreur seule, sans aide : le dessin pour un calcul, la fenêtre
        // est gardée. Deux de suite : on repart de l'outil (ou du dessin).
        if (erreursDeSuite === 1 && reponse.outil === "aucun") { rappelDessin = true; outil = "image"; return; }
        rappelDessin = false;
        seuls = [];
        outil = erreursDeSuite >= erreurs && manip ? "manip" : "image";
      }
    });
    // Réussi sur ce que l'élève a vraiment eu à l'écran : la dernière
    // réponse, juste et sans aide.
    const derniere = liste.filter(r => !(r.juste && r.rappel)).slice(-1)[0];
    const fenetre = seuls.slice(-tailleFenetre);
    const justesFenetre = fenetre.filter(Boolean).length;
    const reussi = encore
      ? justesSansOutil >= sansOutil
      : Boolean(derniere) && derniere.juste && derniere.outil === "aucun" && justesFenetre >= sansOutil;
    const arrete = !reussi && (liste.length >= maximum || (apprends && tempsFini && liste.length >= SEUILS.apprends.avantArret));
    const justesDeSuite = encore ? justesSansOutil : justesFenetre;
    return {
      outil, reussi, fini: reussi || arrete, arrete,
      justes: liste.filter(r => r.juste).length, total: liste.length,
      // Correctif F4 (point 13) : `sur`, combien de calculs sans aide la
      // fenêtre compte (6 au plus) — le compteur dit « 4 justes sur 5 » des 5
      // derniers, jamais « 6 justes sur 5 ». (Je m'entraîne encore : les
      // justes de suite.)
      justesDeSuite, sur: encore ? justesSansOutil : fenetre.length, objectif: sansOutil,
      // Où reprend un J'apprends arrêté (lot F4).
      reprise: seulAtteint && (outil === "aucun" || rappelDessin) ? REPRISE.seul : REPRISE.dessin
    };
  }

  // Le verdict d'un entraînement fini : `reponses` = les premières réponses
  // {juste, outil}.
  function verdictEntrainement(reponses, options = {}) {
    const suivi = suivreEntrainement(reponses, options);
    return {justes: suivi.justes, total: suivi.total, reussi: suivi.reussi};
  }

  function ajouterCauses(ligne, causes, id) {
    Object.keys(causes || {}).forEach(cause => {
      if (!/^\d{1,2}$/.test(cause)) return;
      const cle = String(Number(cause));
      const ajout = entier(causes[cause], 0, SEUILS.compteur);
      if (!ajout) return;
      if (!ligne.c[cle] && Object.keys(ligne.c).length >= causesMax(id)) return;
      ligne.c[cle] = Math.min(SEUILS.compteur, (ligne.c[cle] || 0) + ajout);
    });
  }

  // ------------------------------------------------- gagner, perdre une étoile

  // L'étoile change : son compteur monte d'un cran (c'est lui qui départage
  // deux appareils, étoile par étoile).
  // Correctif K1b : pour une MOITIÉ DU HAUT, le premier geste de la version
  // 13 fait repartir le compteur au-dessus de ce que la reprise a pu
  // reporter de la version 12 (5 001, puis 5 002…) — voir en tête. Le module
  // est demandé à chaque appel, et un module inconnu arrête tout : un geste
  // ajouté plus tard ne peut pas l'oublier sans qu'un test le dise.
  function marquer(id, ligne, index) {
    if (!Object.prototype.hasOwnProperty.call(NIVEAUX, id)) throw new TypeError("marquer : module inconnu");
    const depart = moitieDuHaut(id, index) ? Math.max(ligne.g[index], COMPTEUR_JOUE) : ligne.g[index];
    ligne.g[index] = Math.min(SEUILS.compteur, depart + 1);
  }

  // L'étoile est gagnée : elle entre dans les boîtes tout de suite (une
  // seule marque pour l'élève, choix de Gwenaël du 21/11) — en boîte 2,
  // retour le lendemain ; `duPremierCoup` (lot P1, choix de Gwenaël du
  // 27/11) : gagnée du premier coup à « Je tente », en boîte 4, premier
  // retour au bout de 7 jours. `lecon` : par J'apprends (sa leçon est faite).
  // Lot « les retours » : `tour` (tourDeCarte) — le tour des retours repart
  // au début (rien en attente).
  function gagner(id, ligne, index, aujourdhui, {lecon = false, duPremierCoup = false, tour = 1} = {}) {
    const boite = duPremierCoup ? SEUILS.revision.duPremierCoup : SEUILS.revision.entree;
    ligne.b[index] = boite;
    ligne.e[index] = echeanceDeBoite(boite, aujourdhui);
    ligne.x[index] = 0;
    ligne.ar[index] = 0;
    ligne.r[index] = 0;
    ligne.q[index] = null;
    if (!ligne.d[index]) ligne.d[index] = aujourdhui;
    if (boite >= SEUILS.revision.su && !ligne.s[index]) ligne.s[index] = aujourdhui;
    if (lecon) ligne.a[index] = 1;
    // Version 16 : gagnée le jour même d'une perte, elle est « regagnée »
    // (au-dessus de la perte) ; sinon un geste réglé comme un autre.
    // (Correctif du 30/11 : « le jour même » ou plus tard — une horloge qui
    // a reculé depuis la perte.)
    const regagnee = ligne.w[index] > 0 && jourDeW(ligne.w[index]) >= indexDuJour(aujourdhui);
    poserW(ligne, index, aujourdhui, regagnee ? RANG.regagnee : RANG.regle);
    marquer(id, ligne, index);
    alignerTour(ligne, index, tour);
  }

  // L'étoile est perdue : elle sort des boîtes et se regagne comme une
  // étoile à gagner (« Je tente », le jour même s'il veut, ou J'apprends ;
  // ses deux essais de « Je tente » repartent de zéro). Rien de ce qu'elle
  // avait ouvert ne se referme (`d` reste). Perdue 3 fois : « à voir en
  // classe ».
  function perdre(id, ligne, index, aujourdhui) {
    ligne.b[index] = 0;
    ligne.e[index] = null;
    ligne.x[index] = 0;
    ligne.ar[index] = 0;
    ligne.r[index] = 0;
    ligne.q[index] = null;
    ligne.pe[index] = Math.min(SEUILS.retour.perdues, ligne.pe[index] + 1);
    // Ses types sont à refaire : les marques d'avant ne valent plus.
    ligne.m[index] = nombreDe(pertesDe(ligne.m[index]) + 1, []);
    poserW(ligne, index, aujourdhui, RANG.perdue);
    marquer(id, ligne, index);
  }

  // Ce que rend une étape refusée : rien n'a changé. `refuse` dit pourquoi
  // ("inconnue" : pas sur la carte ; "fermee" ; "gagnee" ; "attend" : « à
  // voir en classe », pas encore revenue ; "tente" : « Je tente » fermé ;
  // "pasGagnee" ; "pasDue" ; "ceinture" : le test de ceinture n'est pas
  // proposé). Relecture de Codex du 22/11 (G1, G6) : à la remise d'une
  // étape, tout ce que vérifiait sa proposition est revérifié — une autre
  // copie a pu arriver entre-temps.
  const refus = (copie, raison, plus = {}) => Object.assign({parcours: copie, refuse: raison, evenements: [], finie: false, ceintures: []}, plus);

  // Une série finie, hors Mes calculs du jour. `serie` :
  //   {module, niveau, genre: "apprends" | "encore",
  //    reponses: [{juste, outil}], causes: {cause: nombre},
  //    manip, tempsFini}
  // Avec `seance: true`, la série est une étape de la séance du jour.
  //  - apprends (J'apprends, lot F4 : on montre, puis l'élève fait, jusqu'à
  //    5 justes sur les 6 derniers sans aide) : sur une étoile À GAGNER.
  //    Réussi, l'étoile est gagnée, tout de suite, et sa leçon est faite ;
  //    arrêté (« On continue demain », ou « On fait une pause » à 25
  //    calculs), il garde où l'élève en est ; au 3e arrêt sur la même
  //    étoile, « à voir en classe » pour le professeur — lot correctif du
  //    29/11 : elle reste jouable, l'étoile suivante de sa ligne s'ouvre ;
  //  - encore (« Je m'entraîne encore ») : sur une étoile GAGNÉE, sans aucun
  //    effet sur les boîtes — s'entraîner ne fait perdre aucune étoile.
  //    (« entraine » et « rattrape », les anciens noms, sont lus « encore ».)
  // Une erreur ne fait JAMAIS rien perdre ici.
  // Les types réussis ou à revoir d'une étoile (`marques` : {1: "ok", 3:
  // "revoir"} ; "appris" : le ✓ d'un type fini dans J'apprends), à la fin d'un
  // type de J'apprends ou d'un « Je tente ». Rien
  // d'autre ne bouge : ni la boîte, ni les essais, ni le journal.
  function appliquerMarques(parcours, {module: id, niveau, marques} = {}, {aujourdhui = jourLocal()} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    const n = Object.prototype.hasOwnProperty.call(NIVEAUX, id) ? entier(niveau, 1, NIVEAUX[id], 0) : 0;
    if (!n || !marques || typeof marques !== "object") return refus(copie, "inconnue");
    const avant = (copie.modules[id] && copie.modules[id].m[n - 1]) || 0;
    const apres = nombreDe(pertesDe(avant), compteursDe(avant).map((c, t) => (Object.prototype.hasOwnProperty.call(RESTES, marques[t + 1]) ? compteurMarque(c, marques[t + 1]) : c)));
    if (apres === avant) return {parcours: copie, change: false};
    // (Le compteur `g` ne bouge pas : il est la carte du paquet de retours ;
    // un cran de plus faisait revenir l'étoile gagnée dès le lendemain —
    // relecture de Codex du 23/12.)
    const ligne = ligneAChanger(copie, id, aujourdhui);
    ligne.m[n - 1] = apres;
    return {parcours: copie, change: true};
  }

  function suivreTypes(reponses, types, reprise) {
    const faits = types === "faits";
    const arrete = types === "arret";
    return {justes: reponses.filter(r => r.juste).length, total: reponses.length, reussi: faits, vu: faits, arrete, bloque: arrete, reprise};
  }

  function appliquerSerie(parcours, serie, {aujourdhui = jourLocal(), carte = null, seance = false, palier = SEUILS.seance.paliers, depart: ceintureDeDepart = 1, source = 0, ouvertes = null} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    const plan = planDeCarte(carte);
    const reglage = palierDeSeance(palier);
    const id = serie && serie.module;
    const etoile = Object.prototype.hasOwnProperty.call(NIVEAUX, id) ? plan.etoiles.get(`${id}-${entier(serie.niveau, 1, NIVEAUX[id], 1)}`) : null;
    if (!etoile) return refus(copie, "inconnue", {verdict: null});
    const etat = etatDe(copie, plan, etoile, aujourdhui, reglage, false, clesOuvertes(ouvertes));
    const apprends = serie.genre === "apprends";
    if (apprends && etat.etat !== "aGagner") return refus(copie, etat.etat === "gagnee" ? "gagnee" : "fermee", {verdict: null});
    if (!apprends && etat.etat !== "gagnee") return refus(copie, "pasGagnee", {verdict: null});
    const n = etoile.niveau;
    const ligne = ligneAChanger(copie, id, aujourdhui);
    const evenements = [];
    const reponses = Array.isArray(serie.reponses) ? serie.reponses.filter(Boolean) : [];
    // Un J'apprends arrêté reprend là où il en était (le moteur le sait :
    // `ar`, jamais la page). Les règles de l'écran — le niveau a-t-il un
    // outil à manipuler (`manip`), le temps de la séance est-il passé
    // (`tempsFini`) — viennent de la page ; le résultat est calculé ici, une
    // fois, avec elles. (Lot correctif du 29/11 : `toutesFormesVues` n'est
    // plus lu.)
    const depart = apprends ? repriseDe(ligne, n - 1) : 0;
    // (J'apprends par types, 23/12/2026 : la page dit où en est l'étoile —
    // `types` : "faits" (tous finis ici, la leçon est faite), "revus" (tous
    // réussis, certains à « Je tente » : le raté est repris, la leçon n'est
    // pas dite faite), "arret" (un type arrêté, à revoir) ou "encore".)
    const suivi = apprends && serie.types ? suivreTypes(reponses, serie.types, depart)
      : suivreEntrainement(reponses, {genre: apprends ? "apprends" : "rattrape", depart,
      manip: serie.manip !== false, tempsFini: serie.tempsFini === true, cas: serie.cas, toursAvant: serie.toursAvant});
    const verdict = {justes: suivi.justes, total: suivi.total, reussi: suivi.reussi, vu: Boolean(suivi.vu)};
    if (apprends && serie.types === "revus") reprendreRate(id, ligne, n - 1);
    ajouterCauses(ligne, serie.causes, id);
    // (Lot « le jour validé » : une série remise sans un seul calcul fait —
    // J'apprends ouvert puis refermé — ne fait pas un jour de travail.)
    if (reponses.length) noterJour(copie, aujourdhui);
    if (apprends) {
      // Le journal : les calculs faits sans aide, et combien étaient justes
      // (le rappel au dessin d'une écriture nouvelle ne compte pas).
      const seuls = reponses.filter(r => r.outil === "aucun" && !r.rappel);
      if (seance) {
        compterEnCours(copie, EN_COURS.seuls, seuls.length, source);
        compterEnCours(copie, EN_COURS.seulsJustes, seuls.filter(r => r.juste).length, source);
      }
      if (suivi.vu) {
        // Lot « parcours d'une étoile » : tous les cas sont vus — la leçon
        // est faite (`a`), l'étoile n'est PAS gagnée (« Je tente » la
        // donne ; gagnée ensuite, elle revient le lendemain). La reprise
        // passe aux cas (`seul`) : J'apprends rouvert va droit aux cas
        // (« Je m'entraîne encore ») ; le compte des arrêts ne change pas.
        // Le format ne change pas (version 19).
        poserLeconFaite(id, ligne, n - 1);
        evenements.push({type: "vu", module: id, niveau: n});
      } else if (suivi.arrete && repriseDe(ligne, n - 1) === REPRISE.seul) {
        // Lot « parcours d'une étoile » (relecture de Codex, 1a) : un élève
        // qui avait vu tous les cas et s'arrête dans « Je m'entraîne encore »
        // reste prêt — rien n'est écrit, ni arrêt, ni reprise.
        evenements.push({type: "arrete", module: id, niveau: n, reprise: REPRISE.seul, arrets: arretsDe(ligne, n - 1), aVoir: false, retour: null,
          pause: suivi.total >= SEUILS.apprends.maximum});
      } else if (suivi.arrete) {
        // Lot correctif du 29/11 (vieux code G3) : un arrêt n'est écrit que
        // si le suivi le déclare (le temps de la séance passé, ou 25
        // calculs) — une série remise avant sa fin n'écrit rien. Et plus de
        // semaine d'attente au 3e arrêt : « à voir en classe » (pour le
        // professeur) seulement ; l'étoile reste jouable.
        const arrets = arretSuivant(arretsDe(ligne, n - 1));
        // (Correctif du 30/11 : au 9e arrêt et après, le compte ne monte
        // plus ; la reprise ne recule pas non plus — `ar` ne redescend
        // jamais, une copie d'avant ne peut pas le remonter.)
        const avant = ligne.ar[n - 1];
        poserArret(ligne, n - 1, arrets, suivi.reprise);
        ligne.ar[n - 1] = Math.max(avant, ligne.ar[n - 1]);
        ligne.e[n - 1] = null;
        marquer(id, ligne, n - 1);
        noterGeste(copie, id, n - 1, aujourdhui, GESTES.arrete);
        evenements.push({type: "arrete", module: id, niveau: n, reprise: suivi.reprise, arrets, aVoir: arrets === SEUILS.apprends.arrets, retour: null,
          pause: suivi.total >= SEUILS.apprends.maximum, ...(suivi.bloque ? {bloque: true} : {})});
      }
    }
    const ceintures = gagnerCeintures(copie, carte, aujourdhui, reglage);
    const finie = seance ? avancerSeance(copie, plan, aujourdhui, reglage, true, ceintureDeDepart) : false;
    return {parcours: copie, verdict, evenements, finie, ceintures};
  }

  // Correctif P1 (relecture de Codex du 27/11) : une leçon OUVERTE (« On te
  // montre » à l'écran) sur une étoile pas tenue — même quittée aussitôt,
  // sans réponse. `a` (« leçon faite ou déjà revenue ») passe à 1 : gagnée
  // ensuite à « Je tente », elle n'est plus « du premier coup » (elle
  // revient le lendemain, pas dans 7 jours). Rien d'autre ne change (ni
  // arrêt, ni compteur) ; une étoile tenue, ou déjà marquée, est rendue
  // telle quelle.
  function noterLeconCommencee(parcours, {module, niveau} = {}, {aujourdhui = jourLocal()} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    if (!Object.prototype.hasOwnProperty.call(NIVEAUX, module)) return copie;
    const index = entier(niveau, 1, NIVEAUX[module], 1) - 1;
    const avant = ligneDe(copie, module);
    if (avant.b[index] || avant.a[index]) return copie;
    const ligne = ligneAChanger(copie, module, aujourdhui);
    ligne.a[index] = 1;
    return copie;
  }

  // Les `types` premiers types de l'étoile viennent-ils tous de J'apprends ?
  function typesAppris(parcours, {module, niveau, types} = {}) {
    const index = Object.prototype.hasOwnProperty.call(NIVEAUX, module) ? entier(niveau, 1, NIVEAUX[module], 0) - 1 : -1;
    const combien = entier(types, 1, MARQUES.types, 0);
    const ligne = index >= 0 && parcours ? ligneDe(parcours, module) : null;
    return Boolean(ligne && combien) && compteursDe(ligne.m[index]).slice(0, combien).every(estAppris);
  }

  // Tous les types (`types` : combien) finis dans J'apprends, chacun sur un
  // appareil : aucun des deux n'a pu dire « la leçon est faite ». La page le
  // dit ici quand elle les voit réunis (relectures de Codex du 23/12). Un ✓
  // gagné par « Je tente » ne compte pas. Rien si la leçon n'a jamais été
  // ouverte, si l'étoile est gagnée ou si c'est déjà noté.
  function noterLeconFaite(parcours, {module, niveau, types} = {}, {aujourdhui = jourLocal()} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    const index = Object.prototype.hasOwnProperty.call(NIVEAUX, module) ? entier(niveau, 1, NIVEAUX[module], 0) - 1 : -1;
    const avant = index >= 0 ? ligneDe(copie, module) : null;
    const combien = entier(types, 1, MARQUES.types, 0);
    if (!avant || !combien || avant.b[index] || !avant.a[index] || repriseDe(avant, index) === REPRISE.seul
      || !typesAppris(copie, {module, niveau, types})) return {parcours: copie, change: false};
    poserLeconFaite(module, ligneAChanger(copie, module, aujourdhui), index);
    return {parcours: copie, change: true};
  }
  function poserLeconFaite(id, ligne, index) {
    const avant = ligne.ar[index];
    poserArret(ligne, index, arretsDe(ligne, index), REPRISE.seul);
    ligne.ar[index] = Math.max(avant, ligne.ar[index]);
    ligne.a[index] = 1;
    reprendreRate(id, ligne, index);
  }
  // Le « Je tente » raté d'avant est repris par la leçon : « Continuer »
  // propose maintenant « Je tente » (plus J'apprends, plus « Plus facile »).
  function reprendreRate(id, ligne, index) {
    ligne.r[index] = 0;
    ligne.q[index] = null;
    marquer(id, ligne, index);
  }

  // ------------------------------------------------------------------ « Je tente »

  // « Je tente » joué. `tentative` : {module, niveau, reponses: [{juste, ms}],
  // causes}. Le compte est fait ICI, sur les réponses : 6 calculs au plus,
  // gagné à 5 justes avec un faux au plus (lot V1 : les calculs de l'étoile
  // — `tentes` de la carte —, tous joués : une erreur permise jusqu'à 9
  // calculs, deux à partir de 10) ; pour un niveau « par cœur »
  // (type F), un calcul juste mais lent (plus de 5 s) deux fois de suite
  // compte faux. Gagnée : l'étoile entre au début des boîtes, elle revient
  // le lendemain. Ratée : `r` monte (2 au plus) et `q` garde le jour ; lot
  // correctif du 29/11 : « Je tente » reste proposé, sans limite d'essais.
  // Les autres étoiles ne sont pas touchées.
  // Lot P1 : la vitesse ne refuse plus rien — `lents` compte seulement les
  // réponses justes mais lentes d'un niveau « par cœur » (une information).
  // Ratée : `plusFacile`, l'étoile à proposer juste en dessous (ou null).
  function appliquerTentative(parcours, tentative, {aujourdhui = jourLocal(), carte = null, seance = false, palier = SEUILS.seance.paliers, depart = 1, source = 0, ouvertes = null} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    const plan = planDeCarte(carte);
    const reglage = palierDeSeance(palier);
    const id = tentative && tentative.module;
    const etoile = Object.prototype.hasOwnProperty.call(NIVEAUX, id) ? plan.etoiles.get(`${id}-${entier(tentative.niveau, 1, NIVEAUX[id], 1)}`) : null;
    const vide = {reussi: false, justes: 0, faux: 0, total: 0};
    if (!etoile) return refus(copie, "inconnue", vide);
    const etat = etatDe(copie, plan, etoile, aujourdhui, reglage, false, clesOuvertes(ouvertes));
    if (etat.etat !== "aGagner") return refus(copie, etat.etat === "gagnee" ? "gagnee" : "fermee", vide);
    const compte = compteDeTentative(etoile.tente);
    const reponses = (Array.isArray(tentative.reponses) ? tentative.reponses.filter(Boolean) : []).slice(0, compte.calculs);
    if (!reponses.length) return refus(copie, "vide", vide);
    let justes = 0;
    let faux = 0;
    let lents = 0;
    reponses.forEach(reponse => {
      const juste = Boolean(reponse.juste);
      if (juste && etoile.type === "F" && Number(reponse.ms) > SEUILS.tente.lentMs) lents += 1;
      if (juste) justes += 1;
      else faux += 1;
    });
    // (Lot V1 : tous les calculs joués — 8 justes sur 10 pour 10 calculs.)
    const reussi = justes >= compte.justes && faux <= compte.fauxPermis;
    const n = etoile.niveau;
    const ligne = ligneAChanger(copie, id, aujourdhui);
    const evenements = [];
    ajouterCauses(ligne, tentative.causes, id);
    noterJour(copie, aujourdhui);
    if (reussi) {
      // Lot P1 — « une semaine après un « Je tente » réussi » (choix de
      // Gwenaël du 27/11) : du premier coup, c'est-à-dire jamais ratée à « Je
      // tente » (`r`), jamais perdue (`pe`), aucune leçon commencée ou
      // arrêtée dessus (`ar`) — elle revient au bout de 7 jours. Sinon, le
      // lendemain. L'appli regarde ce que l'élève a montré sur l'étoile.
      // Correctif P1 (relecture de Codex du 27/11) : une leçon OUVERTE puis
      // quittée sans réponse compte aussi (`a`, posé par
      // noterLeconCommencee) — avant, seul un arrêt avec des réponses
      // comptait.
      const duPremierCoup = !ligne.r[n - 1] && !ligne.pe[n - 1] && !ligne.ar[n - 1] && !ligne.a[n - 1];
      // (Lot « parcours d'une étoile » : J'apprends ne gagne plus ; une
      // étoile gagnée à « Je tente » après tous les cas de J'apprends (la
      // reprise est `seul`) compte au journal comme avant celles de
      // J'apprends, `nouveautes` ; sinon, `prouvees`.)
      const apresLecon = repriseDe(ligne, n - 1) === REPRISE.seul;
      // (Lot « journal des étoiles » : déjà gagnée un jour — `d` —, elle est
      // regagnée ; sinon gagnée après tous les cas de J'apprends, ou à
      // « Je tente ».)
      const geste = ligne.d[n - 1] ? GESTES.regagnee : apresLecon ? GESTES.gagneeApprends : GESTES.gagneeTente;
      gagner(id, ligne, n - 1, aujourdhui, {duPremierCoup, tour: carte ? tourDeCarte(carte, id, n) : 1});
      noterGeste(copie, id, n - 1, aujourdhui, geste);
      evenements.push({type: "gagnee", module: id, niveau: n, par: "tente", duPremierCoup, retour: ligne.e[n - 1]});
      if (seance) compterEnCours(copie, apresLecon ? EN_COURS.nouveautes : EN_COURS.prouvees, 1, source);
    } else {
      ligne.r[n - 1] = Math.min(SEUILS.tente.essais, ligne.r[n - 1] + 1);
      // (Correctif du 30/11, relecture de Codex, bloquant 4 : le plus récent
      // de l'ancien jour et d'aujourd'hui — une horloge qui recule ne
      // l'antidate pas.)
      ligne.q[n - 1] = dateLaPlusRecente(ligne.q[n - 1], aujourdhui);
      marquer(id, ligne, n - 1);
      noterGeste(copie, id, n - 1, aujourdhui, GESTES.tenteRate);
      // (Lot correctif du 29/11 : plus jamais fermé — `ferme` reste faux.)
      evenements.push({type: "tenteRate", module: id, niveau: n, ferme: false});
    }
    const ceintures = gagnerCeintures(copie, carte, aujourdhui, reglage);
    const finie = seance ? avancerSeance(copie, plan, aujourdhui, reglage, true, depart) : false;
    return {parcours: copie, reussi, justes, faux, lents, total: reponses.length, evenements, finie, ceintures,
      plusFacile: reussi ? null : etoilePlusFacile(copie, plan, etoile, aujourdhui, reglage)};
  }

  // Lot P1 — « Plus facile : … » après un « Je tente » raté (pas de test de
  // positionnement : le diagnostic, c'est « Je tente »).
  // Lot « Plus facile et tablette » (17/12/2026, comparaison avec l'appli de
  // GPT) : l'étoile qui PRÉPARE celle-ci, juste en dessous, choisie à la main
  // (DESSOUS du noyau, plan.dessous). Avant, la règle prenait la première
  // étoile d'une ligne voisine par le nom ou par un module partagé :
  // « Soustraire un relatif » proposait « Comparer des décimaux », les
  // fractions de 4e « Passer sous zéro ». Pour chaque étoile de la liste, la
  // première d'abord :
  //  - déjà tenue, ou au-dessus du réglage : la suivante de la liste ;
  //  - à gagner et jouable : c'est elle ;
  //  - fermée (l'élève a des trous plus bas) : l'étoile juste avant elle dans
  //    sa ligne, si elle est du même module et jouable (la même chose, plus
  //    simple : « Carrés : de 7 à 12 » fermée → « Carrés : de 0 à 6 ») ;
  //    sinon ce qui la prépare elle-même, un seul cran de plus (« 𝑥² = a » →
  //    « Racines des carrés parfaits », fermée → « Carrés : de 7 à 12 »).
  //    Jamais une autre étoile de la ligne : une ligne mêle des savoirs
  //    (« Puissances de 10 et racines »).
  // Rien : null (« J'apprends » de l'étoile est la bonne aide).
  function etoilePlusFacile(parcours, plan, etoile, aujourdhui, reglage) {
    const jouable = autre => {
      const etat = etatDe(parcours, plan, autre, aujourdhui, reglage);
      return etat.etat === "aGagner" && !etat.attend;
    };
    const vers = autre => ({module: autre.module, niveau: autre.niveau, etage: autre.etage, ligne: autre.nomLigne});
    const cibles = autre => ((plan.dessous && plan.dessous.get(autre.cle)) || []).map(cle => plan.etoiles.get(cle))
      .filter(cible => cible && cible.etage < autre.etage && cible.etage <= reglage);
    const chercher = (cible, crans) => {
      if (tenue(ligneDe(parcours, cible.module), cible.index)) return null;
      if (jouable(cible)) return cible;
      const sienne = plan.lignes[cible.ligne];
      const juste = sienne && cible.place > 0 && !(plan.sansRepli && plan.sansRepli.has(cible.cle)) ? sienne.etoiles[cible.place - 1] : null;
      if (juste && juste.module === cible.module && jouable(juste)) return juste;
      if (crans > 0) {
        for (const sous of cibles(cible)) {
          const trouvee = chercher(sous, crans - 1);
          if (trouvee) return trouvee;
        }
      }
      return null;
    };
    for (const cible of cibles(etoile)) {
      const trouvee = chercher(cible, 1);
      if (trouvee) return vers(trouvee);
    }
    return null;
  }

  // La première étoile qui se joue dans l'étage d'en dessous le plus proche
  // (ligne après ligne) : le repli de « Continuer » quand rien de plus facile
  // n'existe dans la famille de l'étoile ratée ET que l'élève tient moins de
  // la moitié des étoiles de l'étage juste en dessous.
  // Lot « ceinture de départ » : un élève que son professeur fait partir du
  // CM1 n'a rien gagné au CE2 — ce compte ne dit plus rien de lui. Ce repli
  // reste donc au-dessus du départ, sauf quand la leçon elle-même a été
  // arrêtée deux fois (« pas prêt ») : là, il descend comme avant. (L'étoile
  // plus facile de la même famille, elle, se propose toujours.)
  function premiereEnDessous(parcours, plan, etoile, aujourdhui, reglage, depart = 1) {
    const dessous = etoilesDeLEtage(plan, etoile.etage - 1);
    const tenues = dessous.filter(e => tenue(ligneDe(parcours, e.module), e.index)).length;
    const pasPret = arretsDe(ligneDe(parcours, etoile.module), etoile.index) >= SEUILS.continuer.arrets;
    const premier = Math.min(departDeSeance(depart), reglage);
    // (« <= » : ratée sous le départ, où l'étoile plus facile l'a menée,
    // elle ne renvoie pas non plus au CP — relecture Codex, point 2.)
    if (!pasPret && etoile.etage <= premier) return null;
    if (!dessous.length || (!pasPret && tenues * SEUILS.continuer.partDessous >= dessous.length)) return null;
    for (let etage = Math.min(etoile.etage - 1, reglage); etage >= (pasPret ? 1 : premier); etage -= 1) {
      for (const l of plan.etages[etage - 1].lignes) {
        for (const autre of l.etoiles) {
          const etat = etatDe(parcours, plan, autre, aujourdhui, reglage);
          if (etat.etat === "aGagner" && !etat.attend) return {module: autre.module, niveau: autre.niveau, etage: autre.etage, ligne: autre.nomLigne};
        }
      }
    }
    return null;
  }

  function plusFacile(parcours, carte, id, niveau, {aujourdhui = jourLocal(), palier = SEUILS.seance.paliers} = {}) {
    const plan = planDeCarte(carte);
    const etoile = plan.etoiles.get(`${id}-${niveau}`);
    return etoile ? etoilePlusFacile(normaliserParcours(parcours, {aujourdhui}), plan, etoile, aujourdhui, palierDeSeance(palier)) : null;
  }

  // -------------------------------------------------------- un retour

  // UNE réponse de Mes calculs du jour — le seul moment où une étoile peut
  // se perdre. `retour` : {module, niveau, juste, ms, cause}. L'étoile doit
  // être tenue et due.
  //  Le premier calcul :
  //  - juste : la boîte monte (7 au plus), nouvelle échéance ; pour un niveau
  //    « par cœur » de `SEUILS.jour.lentes` (19/12), juste mais lent (plus de 5 s) : elle ne monte pas et
  //    revient demain — une réponse lente ne fait jamais perdre l'étoile
  //    (décision du lot K0) ;
  //  - faux (ou « Je ne sais pas ») : RIEN ne bouge encore, un 2e calcul est
  //    attendu (`secondAVenir`). Il est noté sur l'étoile : la page fermée
  //    entre les deux, il sera reposé au retour de l'élève, ici ou sur un
  //    autre appareil, même si rien d'autre n'est dû (G2).
  //  Le 2e calcul :
  //  - juste : c'était un accident — rien ne bouge, elle revient demain ;
  //  - faux : le retour est raté, l'étoile part (voir SEUILS.retour) ; la
  //    correction se fait sur un écran, plus aucun réentraînement imposé.
  // Dans une séance ouverte, le paquet en cours avance d'une étoile quand
  // son retour est RÉGLÉ (pas après un premier calcul faux).
  // `mouvement` dit ce qui s'est passé : {module, niveau, avant, apres,
  // regle, secondAVenir, deuxieme, accident, rate, perdue, lent, monte,
  // sens, aVoir, jours}.
  // Le premier retour d'une étoile (lot « parcours d'une étoile ») : elle
  // est dans la boîte d'entrée (gagnée, pas encore remontée) et aucun 2e
  // calcul n'attend.
  // (2e relecture de Codex, point 5 : seulement juste après le GAIN — le
  // dernier geste réglé `w`, quand on le donne, est un gain ou un regain.
  // Après un premier retour à un faux, l'étoile reste en boîte d'entrée, mais
  // son retour du lendemain est un retour ordinaire, qui commence par la
  // sorte ratée.)
  function estPremierRetour(boite, attendu = false, w = null) {
    if (boite !== SEUILS.revision.entree || attendu) return false;
    if (!Number.isInteger(w) || w <= 0) return true;
    return rangDeW(w) === RANG.regle || rangDeW(w) === RANG.regagnee;
  }

  function appliquerRetour(parcours, retour, {aujourdhui = jourLocal(), carte = null, source = 0} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    const id = retour && retour.module;
    const evenements = [];
    if (!Object.prototype.hasOwnProperty.call(NIVEAUX, id)) return {parcours: copie, mouvement: null, evenements, refuse: "inconnue"};
    const index = entier(retour.niveau, 1, NIVEAUX[id], 1) - 1;
    const avant = ligneDe(copie, id);
    const boite = avant.b[index];
    if (!boite) return {parcours: copie, mouvement: null, evenements, refuse: "pasGagnee"};
    if (!avant.e[index] || avant.e[index] > aujourdhui) return {parcours: copie, mouvement: null, evenements, refuse: "pasDue"};
    // Correctif K1 (relecture de Codex du 26/11) : la page dit À QUEL calcul
    // l'élève répond (`deuxieme` : le premier, ou le 2e). Si l'étoile n'en
    // est pas là — un autre appareil a répondu entre-temps, et son état est
    // arrivé pendant que ce calcul était à l'écran —, la réponse est
    // périmée : rien ne change. `secondAVenir` dit alors si un 2e calcul
    // attend (la page le pose). Avant, une réponse fausse au PREMIER calcul,
    // donnée sur chaque appareil, comptait pour deux faux : l'étoile partait.
    // Correctif P1 (relecture de Codex du 27/11) : avec le 2e calcul, la
    // page dit aussi le jour où le PREMIER a été raté (`premierLe`, celui
    // qu'elle avait quand elle l'a posé). Un 2e calcul resté à l'écran
    // d'un retour déjà réglé ailleurs — et l'étoile ratée à nouveau, au
    // premier calcul du retour suivant — n'est plus pris pour le 2e calcul
    // de ce retour-là : il est périmé. Avant, un faux à ce vieux calcul
    // faisait partir l'étoile.
    const attendu = Boolean(avant.x[index] & X_SECOND);
    const autreRetour = retour.deuxieme === true && attendu && typeof retour.premierLe === "string" && retour.premierLe !== avant.q[index];
    // (Relecture Codex du lot « les retours », point 2 : deux appareils. Le
    // 2e calcul d'une AUTRE sorte que celle qui attend — ratée ailleurs —
    // est périmé ; un calcul qui compte posé sur une carte que l'autre
    // appareil a déjà jouée (`carte` ≠ `g`) aussi : sinon une carte du tour
    // serait sautée.)
    const sorteAttendue = sorteDe(avant, index);
    const autreSorte = retour.deuxieme === true && attendu && sorteAttendue && Number.isInteger(retour.sorte) && retour.sorte > 0 && retour.sorte !== sorteAttendue;
    const autreCarte = !retour.premier && retour.deuxieme !== true && !attendu && !sorteAttendue && Number.isInteger(retour.carte) && retour.carte !== avant.g[index];
    if ((typeof retour.deuxieme === "boolean" && retour.deuxieme !== attendu) || autreRetour || autreSorte || autreCarte) {
      return {parcours: copie, evenements, refuse: "perime",
        mouvement: {module: id, niveau: index + 1, avant: boite, apres: boite, regle: false, perime: true, secondAVenir: attendu, deuxieme: attendu,
          premierLe: attendu ? avant.q[index] : null,
          accident: false, rate: false, perdue: false, lent: false, monte: false, sens: "reste", aVoir: false, jours: 0}};
    }
    const ligne = ligneAChanger(copie, id, aujourdhui);
    noterJour(copie, aujourdhui);
    // Lot « parcours d'une étoile » (choix de Gwenaël du 05/12) : le PREMIER
    // RETOUR d'une étoile gagnée (boîte d'entrée, `SEUILS.revision.entree` :
    // le lendemain du gain ; rien d'attendu) se joue en `premier.calculs`
    // calculs de sortes différentes (3), remis ensemble avec leurs `faux` :
    // aucun faux, elle monte ; un faux, elle reste et revient le lendemain
    // (comme un 2e calcul juste) ; deux faux, elle part (comme deux faux).
    // Les retours suivants ne changent pas.
    const premier = estPremierRetour(boite, attendu, avant.w[index]) && retour.premier && typeof retour.premier === "object"
      ? {calculs: entier(retour.premier.calculs, 1, SEUILS.retour.premierCalculs, SEUILS.retour.premierCalculs), faux: entier(retour.premier.faux, 0, SEUILS.retour.premierCalculs)} : null;
    const juste = premier ? premier.faux < SEUILS.retour.premierFaux : retour.juste === true;
    // Lot « les retours » : ce que coûte ce calcul dans le paquet (pointsDe ;
    // le premier retour, ses 3 calculs), décompté à la PREMIÈRE réponse — le
    // 2e calcul après une erreur ne coûte rien.
    const etoileCarte = carte ? planDeCarte(carte).etoiles.get(`${id}-${index + 1}`) : null;
    const prix = pointsDe(etoileCarte) * (premier ? premier.calculs : 1);
    const tour = etoileCarte ? etoileCarte.tour : 1;
    // Le journal : un calcul du jour de plus dans la séance ouverte, juste
    // ou pas — le 2e calcul compte aussi.
    compterEnCours(copie, EN_COURS.calculs, premier ? premier.calculs : 1, source);
    if (premier) compterEnCours(copie, EN_COURS.justes, Math.max(0, premier.calculs - premier.faux), source);
    else if (juste) compterEnCours(copie, EN_COURS.justes, 1, source);
    const deuxieme = premier ? premier.faux > 0 : Boolean(ligne.x[index] & X_SECOND);
    // (Étude des profils du 07/12 : le calcul du jour qui REJOUE une sorte
    // ratée — la veille, ou plus tôt — ne prend pas la carte suivante du
    // tour : la sorte de cette carte serait sautée, et le tour ne serait
    // jamais complet. Le compteur ne bouge pas, comme pour le 2e calcul.)
    const rejoue = !premier && !deuxieme && Boolean(sorteDe(ligne, index));
    const type = retour.type === "F" || retour.type === "P" ? retour.type : carte ? typeDe(carte, id, index + 1) : "P";
    const mouvement = {module: id, niveau: index + 1, avant: boite, apres: boite, regle: true, secondAVenir: false, deuxieme,
      accident: false, rate: false, perdue: false, lent: false, monte: false, sens: "reste", aVoir: false, jours: 0};
    // Lot P1 : la sorte du calcul posé (numérotée par la page), gardée quand
    // il est faux — le 2e calcul sera de la même sorte, et le retour suivant
    // de l'étoile commencera par elle.
    const sorte = entier(retour.sorte, 0, SEUILS.sortes);
    if (!juste && !deuxieme) {
      // Le premier calcul est faux : le 2e est attendu, rien d'autre ne bouge.
      ligne.x[index] |= X_SECOND;
      ligne.q[index] = aujourdhui;
      if (sorte) poserSorte(ligne, index, sorte);
      poserW(ligne, index, aujourdhui, RANG.attend);
      if (!rejoue) marquer(id, ligne, index);
      if (retour.cause) ajouterCauses(ligne, {[retour.cause]: 1}, id);
      Object.assign(mouvement, {regle: false, secondAVenir: true, premierLe: aujourdhui, jours: ecartJours(aujourdhui, ligne.e[index])});
      decompterPaquet(copie, prix);
      marquerSeanceOuverte(copie);
      return {parcours: copie, mouvement, evenements};
    }
    // Le retour est réglé. Lot P1 : `tests` compte les PREMIERS RETOURS À
    // 7 JOURS des étoiles gagnées du premier coup à « Je tente » (boîte 4,
    // sans leçon, jamais revenue : seul ce chemin y mène), `testsRates` ceux
    // qui sont ratés — c'est ce qui dit au professeur si la règle « une
    // semaine après » tient (à regarder dès la 2e semaine d'ouverture).
    // Même place au journal qu'avant (les premiers retours après « Tente
    // toute la ceinture », qui entraient aussi en boîte 4).
    const duTest = !ligne.a[index] && boite === SEUILS.revision.duPremierCoup;
    if (duTest) compterEnCours(copie, EN_COURS.tests, 1, source);
    ligne.x[index] &= ~X_SECOND;
    ligne.q[index] = null;
    // Correctif P1 (relecture de Codex du 27/11) : un retour RETROUVÉ — juste
    // au 2e calcul, ou juste mais lent — n'est pas raté : le raté d'avant
    // (règle B) ne compte plus, « deux fois de suite » repart de zéro. La
    // sorte ratée reste (le retour suivant commence par elle). Avant, le
    // raté d'avant restait : deux faux au retour suivant, et l'étoile
    // partait après raté, retrouvé, raté.
    if (juste && deuxieme) {
      ligne.e[index] = ajouterJours(aujourdhui, 1);
      // (Lot « les retours » : X_RATE — une autre sorte ratée, l'étoile a
      // déjà sa place — reste : demain, cette sorte revient sans faire
      // monter l'étoile.)
      // (Premier retour à un faux : la sorte ratée, que la page envoie, ouvre
      // le retour du lendemain.)
      if (premier && sorte) poserSorte(ligne, index, sorte);
      mouvement.accident = true;
      // (Lot « journal des étoiles » : un calcul faux à son retour, puis
      // juste — ou un faux au premier retour : « ratée au retour », elle
      // revient demain. Deux faux : elle part, plus bas.)
      noterGeste(copie, id, index, aujourdhui, GESTES.rateRetour);
    } else if (juste) {
      // (2e relecture de Codex, point 6 : pas de lenteur au premier retour —
      // il se décide au nombre de faux.)
      // (Règle du 19/12 : seulement les étoiles de `SEUILS.jour.lentes`.)
      const lent = !premier && type === "F" && SEUILS.jour.lentes.includes(`${id}-${index + 1}`) && Number(retour.ms) > SEUILS.jour.lentMs;
      if (lent) {
        ligne.e[index] = ajouterJours(aujourdhui, 1);
        mouvement.lent = true;
      } else if (ligne.x[index] & X_RATE) {
        // Lot « les retours » (règle 4) : la sorte ratée d'une étoile qui
        // avait déjà sa place revient et est juste — l'étoile ne monte pas,
        // elle reprend sa place (sa boîte, son délai, comptés d'aujourd'hui).
        ligne.e[index] = echeanceDeBoite(boite, aujourdhui);
        ligne.x[index] = 0;
        mouvement.tient = true;
      } else {
        ligne.b[index] = Math.min(SEUILS.revision.boites, boite + 1);
        ligne.e[index] = echeanceDeBoite(ligne.b[index], aujourdhui);
        ligne.x[index] = 0;
        if (ligne.b[index] >= SEUILS.revision.su && !ligne.s[index]) ligne.s[index] = aujourdhui;
        mouvement.monte = true;
      }
    } else {
      // Les deux calculs faux : le retour est raté.
      if (retour.cause) ajouterCauses(ligne, {[retour.cause]: 1}, id);
      if (duTest) compterEnCours(copie, EN_COURS.testsRates, 1, source);
      mouvement.rate = true;
      const rates = (ligne.x[index] & X_RATE) + 1;
      if (rates >= SEUILS.retour.ratesDeSuite) {
        ligne.a[index] = 1;
        perdre(id, ligne, index, aujourdhui);
        noterGeste(copie, id, index, aujourdhui, GESTES.partie);
        mouvement.perdue = true;
        compterEnCours(copie, EN_COURS.rouges, 1, source);
        evenements.push({type: "perdue", module: id, niveau: index + 1, aVoir: ligne.pe[index] >= SEUILS.retour.perdues});
      } else {
        // La règle B : elle reste, descend d'une boîte, revient demain.
        noterGeste(copie, id, index, aujourdhui, GESTES.rateRetour);
        ligne.b[index] = Math.max(1, boite - 1);
        ligne.e[index] = ajouterJours(aujourdhui, 1);
        const gardee = sorteDe(ligne, index);
        ligne.x[index] = X_RATE;
        poserSorte(ligne, index, sorte || gardee);
      }
    }
    // Elle est revenue une fois : plus d'exemple résolu à son retour.
    ligne.a[index] = 1;
    if (!mouvement.perdue) {
      // (Version 16 : retrouvé au 2e calcul, ou raté sans partir — la règle
      // B, quand `ratesDeSuite` vaut 2 —, au-dessus du premier calcul faux.)
      poserW(ligne, index, aujourdhui, mouvement.accident ? RANG.retrouve : mouvement.rate ? RANG.perdue : RANG.regle);
      // (Lot « les retours » : le 2e calcul est la même sorte que le premier,
      // sa carte est déjà passée — le compteur ne bouge pas. Après le premier
      // retour, le tour des retours repart au début.)
      if ((!deuxieme && !rejoue) || premier) marquer(id, ligne, index);
      if (premier) alignerTour(ligne, index, tour);
    }
    if (!deuxieme || premier) decompterPaquet(copie, prix);
    marquerSeanceOuverte(copie);
    const apres = ligne.b[index];
    // (Lot « l'étoile qui a tenu » : `tenu`, les jours qu'elle vient de
    // tenir — 7, 14, 30, 60 — quand ce retour l'a fait monter en boîte 5 ou
    // plus ; 0 sinon.)
    Object.assign(mouvement, {apres, tenu: mouvement.monte ? dureeTenue(apres) : 0, sens: apres > boite ? "monte" : apres < boite ? "descend" : "reste", aVoir: aVoirEnClasse(ligne, index),
      jours: apres && ligne.e[index] ? ecartJours(aujourdhui, ligne.e[index]) : 0, sorte: sorteDe(ligne, index)});
    return {parcours: copie, mouvement, evenements};
  }

  // Lot « l'étoile qui a tenu » (15/12/2026) : combien de jours une étoile
  // de cette boîte a tenu à son dernier retour réussi — le délai de la boîte
  // d'en dessous (boîte 5 : 7 jours ; 6 : 14 ; 7 : 30, puis 60). 0 sous la
  // boîte 5 : elle n'a pas encore été retrouvée une semaine après.
  function dureeTenue(boite) {
    const b = Number.isInteger(boite) ? Math.min(boite, SEUILS.revision.boites) : 0;
    return b >= SEUILS.revision.tenue ? SEUILS.revision.delais[b - 2] : 0;
  }
  // L'étoile d'une ligne a-t-elle tenu (ses jours, ou 0) ? Pas une étoile
  // partie (boîte 0), ni une étoile dont une sorte ratée attend (X_RATE :
  // elle doit encore la retrouver).
  function aTenu(ligne, index) {
    if (!ligne || !Array.isArray(ligne.b) || !ligne.b[index]) return 0;
    if (Array.isArray(ligne.x) && (ligne.x[index] & X_RATE)) return 0;
    return dureeTenue(ligne.b[index]);
  }
  // Lot « l'étoile qui a tenu » (planche T-2) : la moitié de la séance
  // est-elle passée ? `enPlus` : les secondes actives que la page n'a pas
  // encore versées. Sans séance ouverte : non (rien ne s'arrête).
  function moitieDeSeancePassee(parcours, {aujourdhui = jourLocal(), enPlus = 0} = {}) {
    const p = normaliserParcours(parcours, {aujourdhui});
    if (!seanceOuverte(p, aujourdhui)) return false;
    return p.seance.j[EN_COURS.secondes] + Math.max(0, Number(enPlus) || 0) >= secondesDuPaquet(p.seance.p[PLAN.minutes]);
  }
  // Le temps que peut prendre le paquet d'une séance de `minutes` minutes
  // (réglage du professeur : 10 ou 15), en secondes : 300 ou 450.
  function secondesDuPaquet(minutes) {
    return Math.round(minutesDeSeance(minutes) * 60 * SEUILS.jour.partSeance);
  }

  // Lot « les retours » : le paquet en cours perd les points du calcul joué.
  function decompterPaquet(copie, prix) {
    if (copie.seance.p[PLAN.ouverte] === 1 && copie.seance.p[PLAN.paquet] > 0) copie.seance.p[PLAN.paquet] = Math.max(0, copie.seance.p[PLAN.paquet] - prix);
  }

  // Lot « les retours » (règle 4) — une AUTRE SORTE d'une étoile tenue, posée
  // après les calculs qui comptent (composerPaquet, role "autre") : elle ne
  // fait jamais monter l'étoile. Juste : le tour avance (le compteur), rien
  // d'autre. Fausse : comme un premier calcul faux — un 2e calcul pareil est
  // attendu (X_SECOND, l'étoile revient aujourd'hui : la page le pose tout de
  // suite, ou après un rechargement), et il se remet à appliquerRetour
  // (`deuxieme`). Juste, l'étoile garde sa place et cette sorte revient
  // demain ; fausse aussi, l'étoile part. Si l'étoile avait déjà sa place au
  // delà de demain, X_RATE : le retour de demain ne la fera pas monter.
  // `autre` : {module, niveau, juste, sorte, cause}.
  function appliquerAutre(parcours, autre, {aujourdhui = jourLocal(), carte = null, source = 0} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    const id = autre && autre.module;
    const evenements = [];
    if (!Object.prototype.hasOwnProperty.call(NIVEAUX, id)) return {parcours: copie, mouvement: null, evenements, refuse: "inconnue"};
    const index = entier(autre.niveau, 1, NIVEAUX[id], 1) - 1;
    const avant = ligneDe(copie, id);
    if (!avant.b[index]) return {parcours: copie, mouvement: null, evenements, refuse: "pasGagnee"};
    // (Un 2e calcul attend déjà — sur un autre appareil : celui-ci est périmé.)
    if (avant.x[index] & X_SECOND) return {parcours: copie, mouvement: null, evenements, refuse: "perime"};
    // (Relecture Codex, point 2 : la carte posée n'est plus la suivante — un
    // autre appareil l'a jouée : périmée, sinon une carte serait sautée.)
    if (Number.isInteger(autre.carte) && autre.carte !== avant.g[index]) return {parcours: copie, mouvement: null, evenements, refuse: "perime"};
    const ligne = ligneAChanger(copie, id, aujourdhui);
    noterJour(copie, aujourdhui);
    const juste = autre.juste === true;
    const etoileCarte = carte ? planDeCarte(carte).etoiles.get(`${id}-${index + 1}`) : null;
    compterEnCours(copie, EN_COURS.calculs, 1, source);
    if (juste) compterEnCours(copie, EN_COURS.justes, 1, source);
    const boite = ligne.b[index];
    const mouvement = {module: id, niveau: index + 1, autre: true, avant: boite, apres: boite, regle: juste, secondAVenir: !juste, deuxieme: false,
      accident: false, rate: false, perdue: false, lent: false, monte: false, sens: "reste", aVoir: false, jours: ligne.e[index] ? ecartJours(aujourdhui, ligne.e[index]) : 0};
    if (!juste) {
      // (Relecture Codex, gênant 1 : toujours X_RATE — même due demain, la
      // sorte ratée qui revient ne fait pas monter l'étoile.)
      ligne.x[index] = X_SECOND | X_RATE;
      poserSorte(ligne, index, entier(autre.sorte, 0, SEUILS.sortes));
      ligne.q[index] = aujourdhui;
      ligne.e[index] = aujourdhui;
      // (Le même jour, un geste plus haut déjà posé — une étoile retrouvée
      // ce matin — reste : `w` ne redescend pas.)
      if (!(jourDeW(ligne.w[index]) === indexDuJour(aujourdhui) && rangDeW(ligne.w[index]) >= RANG.attend)) poserW(ligne, index, aujourdhui, RANG.attend);
      if (autre.cause) ajouterCauses(ligne, {[autre.cause]: 1}, id);
      Object.assign(mouvement, {premierLe: aujourdhui, jours: 0});
    }
    marquer(id, ligne, index);
    decompterPaquet(copie, pointsDe(etoileCarte));
    marquerSeanceOuverte(copie);
    return {parcours: copie, mouvement, evenements};
  }

  function marquerSeanceOuverte(copie) {
    if (copie.seance.p[PLAN.ouverte] === 1) marquerSeance(copie);
  }

  // Le 2e calcul qui attend (la page rechargée entre le faux et lui) : la
  // première étoile due dont le premier calcul était faux, {module, niveau},
  // ou null.
  function deuxiemeEnAttente(parcours, carte, {aujourdhui = jourLocal(), palier = SEUILS.seance.paliers} = {}) {
    const p = normaliserParcours(parcours, {aujourdhui});
    const premiere = etoilesDues(p, planDeCarte(carte), aujourdhui, palierDeSeance(palier)).find(c => c.second);
    return premiere ? {module: premiere.etoile.module, niveau: premiere.etoile.niveau} : null;
  }

  // La séance s'arrête sur un J'apprends en cours : un dernier calcul pris
  // dans ce que l'élève sait la clôt (arbitrage du 21/11). L'étoile tenue la
  // plus solide (la boîte la plus haute, puis l'ordre de la carte), {module,
  // niveau}, ou null ; ce calcul ne compte pas (aucun effet sur les boîtes).
  function etoileDeCloture(parcours, carte, {aujourdhui = jourLocal(), palier = SEUILS.seance.paliers} = {}) {
    const p = normaliserParcours(parcours, {aujourdhui});
    const reglage = palierDeSeance(palier);
    let choisie = null;
    planDeCarte(carte).ordre.forEach(etoile => {
      const ligne = p.modules[etoile.module];
      if (etoile.etage > reglage || !ligne || !tenue(ligne, etoile.index)) return;
      if (!choisie || ligne.b[etoile.index] > choisie.boite) choisie = {module: etoile.module, niveau: etoile.niveau, boite: ligne.b[etoile.index]};
    });
    return choisie ? {module: choisie.module, niveau: choisie.niveau} : null;
  }

  // « N fois cette semaine » : les séances finies depuis lundi.
  function bilanSeances(parcours, aujourdhui = jourLocal()) {
    const lundi = lundiDe(aujourdhui);
    return {
      semaine: parcours.seances.filter(jour => jour >= lundi && jour <= aujourdhui).length,
      aujourdhui: parcours.seances.filter(jour => jour === aujourdhui).length
    };
  }

  // Les séances finies des 4 dernières semaines, du lundi au dimanche, la
  // semaine en cours en dernier (jusqu'à aujourd'hui) — le calcul de Défi
  // tables (seancesParSemaine, lot 5g). Les 60 séances gardées peuvent ne
  // plus couvrir une vieille semaine : `seances` vaut null (« ? ») pour une
  // semaine finie avant la plus ancienne gardée, et `plus` dit « au moins »
  // (« 16+ ») pour la semaine où elle tombe.
  const SEMAINES_AFFICHEES = 4;
  function seancesParSemaine(parcours, aujourdhui = jourLocal()) {
    const liste = parcours.seances.filter(jour => jour <= aujourdhui);
    const lundi = lundiDe(aujourdhui);
    const plusAncienne = parcours.seances.length >= SEUILS.seance.garder ? parcours.seances[0] : null;
    const semaines = [];
    for (let recul = SEMAINES_AFFICHEES - 1; recul >= 0; recul -= 1) {
      const debut = ajouterJours(lundi, -7 * recul);
      const fin = recul === 0 ? aujourdhui : ajouterJours(debut, 6);
      if (plusAncienne && plusAncienne > fin) semaines.push({lundi: debut, seances: null, plus: false});
      else semaines.push({lundi: debut, seances: liste.filter(jour => jour >= debut && jour <= fin).length, plus: Boolean(plusAncienne && plusAncienne >= debut)});
    }
    return semaines;
  }

  // « 3 », « 16+ » (au moins), « ? » (plus connu).
  function texteSemaine(semaine) {
    if (!semaine || semaine.seances === null) return "?";
    return semaine.plus ? `${semaine.seances}+` : String(semaine.seances);
  }

  // Ce que l'élève pourra voir de sa semaine (lot G1, planche 1 du
  // 07/11/2026 ; l'accueil est à refaire, en discussion à part — il garde
  // « N fois cette semaine » en attendant), et ce que lira la page prof :
  //   montrer   faux tant qu'il n'y a aucune séance dans les 4 dernières
  //             semaines (une ligne de zéros ressemble à un reproche) ;
  //   jours     les 7 jours, du lundi au dimanche : fait (une séance finie),
  //             aujourdhui, apres (pas encore venu) ;
  //   soirs     les jours de cette semaine avec une séance finie ;
  //   semaines  les 4 dernières semaines (seancesParSemaine) ;
  //   sues      les compétences devenues sues depuis lundi, et toujours
  //             sues (une compétence redescendue ne compte plus) ;
  //   avancees  les compétences entrées ou devenues sues depuis lundi
  //             [{module, niveau}] — leurs modules ont « avancé ».
  // Seulement les modules de la carte (un module réservé n'a pas de palier).
  function semaineEleve(parcours, carte, aujourdhui = jourLocal()) {
    const p = normaliserParcours(parcours, {aujourdhui});
    const lundi = lundiDe(aujourdhui);
    const jours = Array.from({length: 7}, (_, i) => {
      const jour = ajouterJours(lundi, i);
      // Un jour pas encore venu n'est jamais « fait », même avec une séance
      // datée de lui (l'horloge d'un autre appareil) — correctif G1.
      // Correctif F4 (point 13, choix de Gwenaël du 18/11 : « une case
      // cochée par jour travaillé ») : coché, tout jour où l'élève a fait au
      // moins un calcul (`jours`), séance finie ou non.
      return {jour, fait: jour <= aujourdhui && (p.seances.includes(jour) || p.jours.includes(jour)), aujourdhui: jour === aujourdhui, apres: jour > aujourdhui};
    });
    const semaines = seancesParSemaine(p, aujourdhui);
    const cetteSemaine = jour => Boolean(jour) && jour >= lundi && jour <= aujourdhui;
    let sues = 0;
    const avancees = [];
    normaliserCarte(carte).modules.filter(fiche => Object.prototype.hasOwnProperty.call(NIVEAUX, fiche.id)).forEach(fiche => {
      const ligne = p.modules[fiche.id];
      if (!ligne) return;
      ligne.b.forEach((boite, index) => {
        if (!boite || !palierDe(carte, fiche.id, index + 1)) return;
        if (cetteSemaine(ligne.s[index]) && boite >= SEUILS.revision.su) sues += 1;
        if (cetteSemaine(ligne.d[index]) || cetteSemaine(ligne.s[index])) avancees.push({module: fiche.id, niveau: index + 1});
      });
    });
    return {
      montrer: semaines.some(semaine => semaine.seances) || jours.some(jour => jour.fait),
      jours,
      soirs: jours.filter(jour => jour.fait && !jour.apres).length,
      semaines,
      sues,
      avancees
    };
  }

  // ---------------------------------------------------- le rangement par code
  //
  // Repris de Défi tables à l'identique (lot A1, lot 8) : une case par code sur
  // l'appareil, la clé porte une EMPREINTE du code (SHA-256 salé, répété), jamais
  // le code ; sous un code, la case ne contient pas de prénom.
  const CLE_SEL = "mathsgo-defi-calcul-sel";
  const ITERATIONS_EMPREINTE = 10000;
  const LONGUEUR_EMPREINTE = 16;
  const memoEmpreintes = new Map();

  // SHA-256 (FIPS 180-4) sur un texte, encodé en UTF-8 ; résultat en hexadécimal.
  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function octetsUtf8(texte) {
    const chaine = String(texte);
    const octets = [];
    for (let i = 0; i < chaine.length; i += 1) {
      let point = chaine.charCodeAt(i);
      if (point >= 0xd800 && point <= 0xdbff && i + 1 < chaine.length) {
        const suivant = chaine.charCodeAt(i + 1);
        if (suivant >= 0xdc00 && suivant <= 0xdfff) {
          point = 0x10000 + ((point - 0xd800) << 10) + (suivant - 0xdc00);
          i += 1;
        }
      }
      if (point < 0x80) octets.push(point);
      else if (point < 0x800) octets.push(0xc0 | (point >> 6), 0x80 | (point & 63));
      else if (point < 0x10000) octets.push(0xe0 | (point >> 12), 0x80 | ((point >> 6) & 63), 0x80 | (point & 63));
      else octets.push(0xf0 | (point >> 18), 0x80 | ((point >> 12) & 63), 0x80 | ((point >> 6) & 63), 0x80 | (point & 63));
    }
    return octets;
  }

  function sha256Octets(source) {
    const octets = source.slice();
    const longueurBits = octets.length * 8;
    octets.push(0x80);
    while (octets.length % 64 !== 56) octets.push(0);
    for (let i = 7; i >= 0; i -= 1) octets.push(Math.floor(longueurBits / Math.pow(2, i * 8)) & 255);
    const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const w = new Array(64);
    for (let debut = 0; debut < octets.length; debut += 64) {
      for (let t = 0; t < 16; t += 1) {
        const o = debut + t * 4;
        w[t] = ((octets[o] << 24) | (octets[o + 1] << 16) | (octets[o + 2] << 8) | octets[o + 3]) >>> 0;
      }
      for (let t = 16; t < 64; t += 1) {
        const x = w[t - 15];
        const y = w[t - 2];
        const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (let t = 0; t < 64; t += 1) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (hh + S1 + ch + SHA256_K[t] + w[t]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }
    const resultat = [];
    h.forEach(mot => resultat.push((mot >>> 24) & 255, (mot >>> 16) & 255, (mot >>> 8) & 255, mot & 255));
    return resultat;
  }

  function enHex(octets) {
    return octets.map(o => o.toString(16).padStart(2, "0")).join("");
  }

  function sha256Hex(texte) {
    return enHex(sha256Octets(octetsUtf8(texte)));
  }

  // Le sel de l'appareil : 32 caractères hexadécimaux tirés au hasard la
  // première fois, puis relus. Sans stockage (ou stockage cassé), sel vide :
  // les clés restent calculables, il n'y a de toute façon rien à lire.
  function selAppareil(stockage) {
    try {
      if (!stockage) return "";
      const existant = stockage.getItem(CLE_SEL);
      if (typeof existant === "string" && /^[0-9a-f]{32}$/.test(existant)) return existant;
      const octets = new Array(16);
      let tire = false;
      try {
        const alea = typeof globalThis !== "undefined" && globalThis.crypto && globalThis.crypto.getRandomValues;
        if (alea) {
          const tampon = new Uint8Array(16);
          globalThis.crypto.getRandomValues(tampon);
          for (let i = 0; i < 16; i += 1) octets[i] = tampon[i];
          tire = true;
        }
      } catch (_) {}
      if (!tire) for (let i = 0; i < 16; i += 1) octets[i] = Math.floor(Math.random() * 256);
      const sel = octets.map(o => o.toString(16).padStart(2, "0")).join("");
      stockage.setItem(CLE_SEL, sel);
      return sel;
    } catch (_) {
      return "";
    }
  }

  function empreinteCode(code, sel) {
    const memo = sel + ":" + code;
    const connue = memoEmpreintes.get(memo);
    if (connue) return connue;
    let h = sha256Octets(octetsUtf8(memo));
    for (let i = 1; i < ITERATIONS_EMPREINTE; i += 1) h = sha256Octets(h);
    const empreinte = enHex(h).slice(0, LONGUEUR_EMPREINTE);
    memoEmpreintes.set(memo, empreinte);
    return empreinte;
  }

  function estEmpreinte(valeur) {
    return typeof valeur === "string" && valeur.length === LONGUEUR_EMPREINTE && /^[0-9a-f]+$/.test(valeur);
  }

  // La clé de la case d'un code (ou de l'appareil, sans code). `base` : la
  // clé neuve (par défaut) ou une ancienne — celle de la version 19
  // (CLE_STOCKAGE_19), celle des versions 12 à 18 (CLE_STOCKAGE_18).
  function cleStockage(code, stockage, base) {
    const racine = base || CLE_STOCKAGE;
    const propre = normaliserCode(code || "");
    return codeValide(propre) ? racine + ":" + empreinteCode(propre, selAppareil(stockage)) : racine;
  }

  // Correctif 5e-A : l'ancienne case (versions 12 à 18), relue et réunie à
  // `parcours` (la case neuve, ou ce que la page a en mémoire) — la fusion
  // de deux appareils : rien de ce que l'une ou l'autre avait ne disparaît.
  // Une époque PLUS HAUTE dans l'ancienne case n'a pas de sens (après le FTP,
  // une page de version 18 ne lit plus rien du serveur : elle n'apprend
  // aucune restauration) : ramenée à celle de `parcours`, ses étoiles
  // rejoignent les autres (le choix de Flash Anzan, 29/11). Plus BASSE : la
  // case date d'avant un « Recommencer à zéro » ou un « Effacer mon
  // historique », elle perd en bloc. `parcours` absent : l'ancienne case
  // seule (le premier démarrage en version 19).
  // On retient ce qui a été réuni (le texte de la case) : tant qu'il ne
  // change pas, rien n'est à refaire (caseAncienne) ; une page de version 18
  // écrit toujours toute sa progression, une réunion plus tard rattrape
  // donc tout ce qu'une écriture glissée entre deux aurait apporté.
  // Lot « Jusqu'à 20 » (version 20) : les DEUX anciennes cases, celle de la
  // version 19 puis celle des versions 12 à 18, chacune réunie de la même
  // façon (rattacherUneAncienne).
  const anciennesReunies = new Map();
  function rattacherAncienne(stockage, code, parcours, options = {}) {
    return CLES_ANCIENNES.reduce((p, base) => rattacherUneAncienne(stockage, code, p, base, options), parcours);
  }
  function rattacherUneAncienne(stockage, code, parcours, base, {aujourdhui = jourLocal(), carte = null, palier = SEUILS.seance.paliers} = {}) {
    const cle = cleStockage(code, stockage, base);
    let brut = null;
    try {
      brut = stockage ? stockage.getItem(cle) : null;
    } catch (_) {
      brut = null;
    }
    anciennesReunies.set(cle, brut || "");
    if (!brut) return parcours;
    let lu = null;
    try {
      lu = JSON.parse(brut);
    } catch (_) {
      lu = null;
    }
    if (!lu || typeof lu !== "object" || Array.isArray(lu) || tropRecente(lu)) return parcours;
    const ancienne = sansPrenomSousCode(normaliserParcours(lu, {aujourdhui}), code);
    if (!parcours) return ancienne;
    const ici = normaliserParcours(parcours, {aujourdhui});
    if (ancienne.epoque > ici.epoque) ancienne.epoque = ici.epoque;
    return fusionner(ici, ancienne, {aujourdhui, carte, palier});
  }

  // Sous un code, jamais de prénom dans la case durable.
  function sansPrenomSousCode(parcours, code) {
    return codeValide(code) ? definirPrenom(parcours, "") : parcours;
  }

  // Une copie écrite par une page plus récente (versionEnAvance) n'est pas
  // interprétée : le parcours rendu est vide, et rien ne s'écrira par-dessus
  // (sauver le refuse). Une copie d'une version d'avant la 12 repart de zéro.
  // Correctif 5e-A : la case neuve, et l'ancienne réunie (rattacherAncienne).
  function charger(stockage, code) {
    let neuve = null;
    try {
      const brut = stockage && stockage.getItem(cleStockage(code, stockage));
      neuve = brut ? sansPrenomSousCode(normaliserParcours(JSON.parse(brut)), code) : null;
    } catch (_) {
      neuve = null;
    }
    try {
      if (neuve && tropRecente(neuve)) return neuve;
      return rattacherAncienne(stockage, code, neuve) || creerParcours();
    } catch (_) {
      return neuve || creerParcours();
    }
  }

  // Correctif V2 (relecture de Codex du 30/11, point 4) : la version de la
  // carte du noyau chargé dans la page (MATHSGO_DEFI_CALCUL_CORE,
  // VERSION_CARTE). Un noyau sans cette marque est celui de la version 16 ;
  // sans noyau chargé du tout (Node, une page qui ne s'en sert pas), rien à
  // comparer. La version ANNONCÉE au serveur (`VERSION`, plus bas) est la
  // plus petite des deux : une page mélangée dit 16, le serveur la refuse
  // (« version_min » 17) et elle retombe sur « Page ancienne : recharge la
  // page. », sans rien enregistrer.
  const VERSION_CARTE_SANS_MARQUE = 16;
  function versionDuNoyau() {
    try {
      const noyau = typeof globalThis !== "undefined" ? globalThis.MATHSGO_DEFI_CALCUL_CORE : undefined;
      if (!noyau || typeof noyau !== "object") return VERSION;
      return Number.isInteger(noyau.VERSION_CARTE) ? noyau.VERSION_CARTE : VERSION_CARTE_SANS_MARQUE;
    } catch (_) {
      return VERSION;
    }
  }
  function versionAnnoncee() {
    return Math.min(VERSION, versionDuNoyau());
  }
  function noyauEnRetard() {
    return versionAnnoncee() < VERSION;
  }

  // Correctif F4 (point 5, relecture de Codex) : la copie de l'appareil
  // a-t-elle été écrite par une page PLUS RÉCENTE que ce moteur (sa version
  // est plus haute, 1500 compris) ? Une page restée ouverte sur l'ancienne
  // version effacerait, en la réécrivant, ce qu'elle ne connaît pas (le
  // serveur la refuse déjà : « version_min ») : elle passe en lecture seule
  // (« Page ancienne : recharge la page. »). Une copie absente ou illisible
  // n'est pas « plus récente ».
  // Correctif V2 (relecture de Codex du 30/11, point 4) : aussi quand la
  // page a démarré avec des scripts MÉLANGÉS — une page et son noyau de
  // version 16 restés en cache, servis avec ce moteur de version 17 (ou
  // l'inverse) : elle jouerait la carte de 16 et rangerait ses sortes dans
  // une progression de 17. Elle passe en lecture seule, comme une page
  // ancienne : la page de version 16 appelle déjà cette fonction à son
  // démarrage et avant chaque écriture, chaque envoi.
  function versionEnAvance(stockage, code) {
    if (noyauEnRetard()) return true;
    try {
      const brut = stockage && stockage.getItem(cleStockage(code, stockage));
      if (!brut) return false;
      return tropRecente(JSON.parse(brut));
    } catch (_) {
      return false;
    }
  }

  // Rend false sans rien écrire quand la copie de l'appareil est plus
  // récente que ce moteur (versionEnAvance).
  // Correctif V3 après Codex (B1) : deux onglets de cette version, sur le
  // même appareil. Chacun récrivait la case avec SES calculs ratés : ceux de
  // l'autre étaient perdus (un calcul raté jamais envoyé ne revient pas du
  // serveur). La case est donc relue avant d'être écrite : de la même version
  // et de la même époque, ses calculs ratés sont réunis aux nôtres
  // (fusionnerRates — une réunion ne perd jamais rien). Rien d'autre n'est
  // réuni ici. Une case effacée (« Effacer mon historique » : la clé est
  // retirée) n'a rien à relire ; une case d'une autre époque (« Recommencer
  // à zéro ») non plus.
  function sauver(stockage, parcours, code) {
    try {
      if (!stockage) return false;
      if (versionEnAvance(stockage, code)) return false;
      const propre = normaliserParcours(parcours);
      const cle = cleStockage(code, stockage);
      let lu = null;
      try {
        const brut = stockage.getItem(cle);
        lu = brut ? JSON.parse(brut) : null;
      } catch (_) {
        lu = null;
      }
      if (lu && typeof lu === "object" && versionDe(lu) >= VERSION_18 && versionDe(lu) <= VERSION && entier(lu.epoque, 0, 1000000) === propre.epoque) {
        propre.rates = fusionnerRates(propre.rates, lu.rates);
        // (Lot « journal des étoiles » : les gestes aussi, d'une case de la
        // même version.)
        if (versionDe(lu) >= VERSION) propre.gestes = fusionnerGestes(propre.gestes, lu.gestes);
        // (Lot « le carnet de l'année » : le carnet aussi.)
        if (versionDe(lu) >= VERSION_CARNET) propre.carnet = fusionnerCarnets(propre.carnet, lu.carnet);
        // (Lot « Je fais le point » : les points aussi.)
        if (versionDe(lu) >= VERSION_POINTS) propre.points = fusionnerPoints(propre.points, lu.points);
      }
      stockage.setItem(cle, JSON.stringify(sansPrenomSousCode(propre, code)));
      return true;
    } catch (_) {
      return false;
    }
  }

  // Relecture de Codex du 14/12 (lot « journal des étoiles », point 3) :
  // deux onglets du même appareil, chacun gagne une étoile, chacun range sa
  // case — la seconde écriture effaçait l'étoile de la première (seuls ses
  // calculs ratés et son journal étaient réunis : le journal disait « gagnée »
  // et l'étoile n'y était plus). La page range donc sa case PAR ICI : la case
  // du moment est relue et réunie en entier (avecLaCaseDuMoment : le plus
  // avancé gagne, l'époque la plus haute gagne), puis écrite. Rend le
  // parcours réuni — celui que la page garde en mémoire et envoie —, ou
  // null quand rien n'a été écrit (une case plus récente : « Page
  // ancienne » ; pas de stockage).
  // 2e relecture de Codex du 14/12, point 4 : la réunion complète coûtait
  // à chaque réponse (40 à 80 ms sur un ordinateur pour un gros parcours),
  // même quand personne d'autre n'avait touché la case. La page retient le
  // texte qu'ELLE a écrit dans chaque case : tant que la case le contient
  // encore (et qu'aucune ancienne case n'a changé), son parcours en mémoire
  // contient déjà tout — il est écrit tel quel, sans relecture.
  // `memoire` : un objet que la PAGE garde ({} au démarrage) — chaque onglet
  // a le sien ; sans lui, la case est toujours relue.
  function sauverReuni(stockage, parcours, code, options = {}, memoire = null) {
    const ECRITES = memoire && typeof memoire === "object" ? (memoire.ecrites = memoire.ecrites instanceof Map ? memoire.ecrites : new Map()) : new Map();
    if (!stockage) return null;
    const aujourdhui = options.aujourdhui || jourLocal();
    let cle = null;
    let brut = null;
    try {
      cle = cleStockage(code, stockage);
      brut = stockage.getItem(cle);
    } catch (_) {
      return null;
    }
    if (brut !== null && ECRITES.get(cle) === brut && !noyauEnRetard() && !caseAncienne(stockage, code)) {
      try {
        const propre = normaliserParcours(parcours, {aujourdhui});
        const texte = JSON.stringify(sansPrenomSousCode(propre, code));
        if (texte !== brut) stockage.setItem(cle, texte);
        ECRITES.set(cle, texte);
        return propre;
      } catch (_) {
        return null;
      }
    }
    const relue = avecLaCaseDuMoment(stockage, code, parcours, options);
    if (relue.lectureSeule) return null;
    if (!sauver(stockage, relue.parcours, code)) return null;
    // Un autre onglet peut avoir complété la case juste après notre écriture.
    // Seul le texte du parcours rendu à la page permet de sauter la fusion
    // suivante. Toute différence avec le stockage imposera une relecture.
    const propre = normaliserParcours(relue.parcours, {aujourdhui});
    ECRITES.set(cle, JSON.stringify(sansPrenomSousCode(propre, code)));
    return propre;
  }

  // Correctif V2 (relecture de Codex du 30/11, point bloquant) : deux
  // onglets du même appareil. Une fusion faite APRÈS une attente (la réponse
  // du serveur au démarrage, la réponse d'un envoi) partait du parcours que
  // la page avait en mémoire AVANT l'attente : une étoile rangée pendant ce
  // temps par l'autre onglet (une page de version 16 restée ouverte, par
  // exemple) était récrite sans elle, et perdue. La page reprend donc ici la
  // copie de l'appareil DU MOMENT et la fusionne avec la sienne (le plus
  // avancé gagne, fusionner) avant de l'interpréter et de l'écrire.
  // Rend {parcours, lectureSeule} : `lectureSeule` quand la copie a été
  // écrite par une page plus récente (versionEnAvance) — rien n'est
  // fusionné, la page passe en « Page ancienne ». Une copie absente ou
  // illisible : le parcours de la page, tel quel.
  function avecLaCaseDuMoment(stockage, code, parcours, {aujourdhui = jourLocal(), carte = null, palier = SEUILS.seance.paliers} = {}) {
    if (versionEnAvance(stockage, code)) return {parcours, lectureSeule: true};
    let lu = null;
    try {
      const brut = stockage && stockage.getItem(cleStockage(code, stockage));
      lu = brut ? JSON.parse(brut) : null;
    } catch (_) {
      lu = null;
    }
    const options = {aujourdhui, carte, palier};
    const avecNeuve = lu && typeof lu === "object" ? fusionner(parcours, sansPrenomSousCode(normaliserParcours(lu, {aujourdhui}), code), options) : parcours;
    // (Correctif 5e-A : et l'ancienne case, qu'une page de version 18 a pu
    // écrire entre-temps.)
    return {parcours: rattacherAncienne(stockage, code, avecNeuve, options), lectureSeule: false};
  }

  // Correctif V2 : la copie de l'appareil a-t-elle été écrite par une page
  // d'une version d'AVANT celle-ci (un onglet de version 16 resté ouvert) ?
  // La page la fusionne alors avant de la récrire (avecLaCaseDuMoment) — ce
  // qui n'arrive qu'une fois : récrite, elle est de cette version.
  // Correctif 5e-A : aussi quand l'ancienne case (la clé des versions 12 à
  // 18) a changé depuis la dernière réunion — une page de version 18 restée
  // ouverte y a rangé quelque chose.
  // (Lot « Jusqu'à 20 » : les deux anciennes cases, celle de la version 19
  // et celle des versions 12 à 18.)
  function caseAncienne(stockage, code) {
    try {
      const changee = CLES_ANCIENNES.some(base => {
        const cle = cleStockage(code, stockage, base);
        const brut = stockage ? stockage.getItem(cle) || "" : "";
        return Boolean(brut) && anciennesReunies.get(cle) !== brut;
      });
      if (changee) return true;
    } catch (_) {}
    try {
      const brut = stockage && stockage.getItem(cleStockage(code, stockage));
      if (!brut) return false;
      const lue = versionDe(JSON.parse(brut));
      return lue > 0 && lue < VERSION;
    } catch (_) {
      return false;
    }
  }

  // Correctif 5e-A : les deux cases. Pour la case du visiteur (« Effacer
  // mon historique »), la case neuve n'est pas retirée mais remplacée par une
  // case vide d'une époque PLUS HAUTE : une page de version 18 restée ouverte
  // récrirait sinon son ancienne case au calcul suivant, et les étoiles
  // effacées reviendraient ; d'une époque plus basse, elle perd en bloc
  // (rattacherAncienne). Une case à code est retirée : son époque est celle
  // du serveur.
  function effacer(stockage, code) {
    try {
      if (stockage) {
        const cle = cleStockage(code, stockage);
        // (Lot « Jusqu'à 20 » : les deux anciennes cases.)
        const anciennes = CLES_ANCIENNES.map(base => cleStockage(code, stockage, base));
        if (codeValide(normaliserCode(code || ""))) {
          stockage.removeItem(cle);
        } else {
          const epoqueDe = brut => {
            try {
              const lu = brut ? JSON.parse(brut) : null;
              return lu && typeof lu === "object" ? entier(lu.epoque, 0, 1000000) : 0;
            } catch (_) {
              return 0;
            }
          };
          const epoque = Math.max(epoqueDe(stockage.getItem(cle)), ...anciennes.map(ancienne => epoqueDe(stockage.getItem(ancienne))));
          stockage.setItem(cle, JSON.stringify(Object.assign(creerParcours(), {epoque: Math.min(1000000, epoque + 1)})));
        }
        anciennes.forEach(ancienne => {
          stockage.removeItem(ancienne);
          anciennesReunies.delete(ancienne);
        });
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  // L'état de synchronisation d'une case : la dernière révision connue du
  // serveur, si du travail attend d'être envoyé (« dirty »), si le code a été
  // refusé (détaché), et quand la case a bougé pour la dernière fois. Rangé À
  // CÔTÉ de la case, pas dedans : normaliserParcours ignorerait ces champs.
  const CLE_SYNC = "mathsgo-defi-calcul-sync";

  function cleSync(code, stockage) {
    const propre = normaliserCode(code || "");
    return codeValide(propre) ? CLE_SYNC + ":" + empreinteCode(propre, selAppareil(stockage)) : CLE_SYNC;
  }

  function syncNeutre() {
    return {revision: 0, dirty: false, detache: false, maj: 0};
  }

  function normaliserSync(lu) {
    const sync = syncNeutre();
    if (!lu || typeof lu !== "object") return sync;
    sync.revision = entier(lu.revision, 0, 1000000000);
    sync.dirty = Boolean(lu.dirty);
    sync.detache = Boolean(lu.detache);
    sync.maj = entier(lu.maj, 0, Number.MAX_SAFE_INTEGER);
    return sync;
  }

  function lireSyncBrut(stockage, cle) {
    try {
      const brut = stockage && stockage.getItem(cle);
      return brut ? normaliserSync(JSON.parse(brut)) : syncNeutre();
    } catch (_) {
      return syncNeutre();
    }
  }

  function chargerSync(stockage, code) {
    try {
      return lireSyncBrut(stockage, cleSync(code, stockage));
    } catch (_) {
      return syncNeutre();
    }
  }

  function sauverSync(stockage, code, sync) {
    try {
      if (!stockage) return false;
      const propre = Object.assign(syncNeutre(), sync || {});
      stockage.setItem(cleSync(code, stockage), JSON.stringify(propre));
      return true;
    } catch (_) {
      return false;
    }
  }

  function effacerSync(stockage, code) {
    try {
      if (stockage) stockage.removeItem(cleSync(code, stockage));
      return true;
    } catch (_) {
      return false;
    }
  }

  function clesDuStockage(stockage) {
    const cles = [];
    try {
      if (!stockage || typeof stockage.length !== "number" || typeof stockage.key !== "function") return cles;
      for (let i = 0; i < stockage.length; i += 1) {
        const cle = stockage.key(i);
        if (typeof cle === "string") cles.push(cle);
      }
    } catch (_) {}
    return cles;
  }

  // La purge (lot 8) : une case à code que personne n'a ouverte depuis
  // DUREE_CONSERVATION_MS (90 jours) est retirée de l'appareil — élève parti,
  // classe de l'an dernier, tablette de CDI. Le serveur, lui, garde tout : un
  // élève qui revient retrouve sa progression par son code. La case active
  // (« garder ») n'est jamais touchée, ni la case sans code, ni une case dont
  // la date est inconnue (maj à 0). Rend le nombre de cases retirées.
  const DUREE_CONSERVATION_MS = 90 * 24 * 60 * 60 * 1000;

  function purger(stockage, {maintenant = Date.now(), garder = "", duree = DUREE_CONSERVATION_MS} = {}) {
    let retirees = 0;
    try {
      if (!stockage) return 0;
      const gardee = codeValide(garder) ? cleSync(garder, stockage) : null;
      clesDuStockage(stockage).forEach(cle => {
        if (!cle.startsWith(CLE_SYNC + ":") || cle === gardee) return;
        const empreinte = cle.slice(CLE_SYNC.length + 1);
        if (!estEmpreinte(empreinte)) return;
        const sync = lireSyncBrut(stockage, cle);
        if (!sync.maj || maintenant - sync.maj <= duree) return;
        stockage.removeItem(cle);
        stockage.removeItem(CLE_STOCKAGE + ":" + empreinte);
        CLES_ANCIENNES.forEach(base => stockage.removeItem(base + ":" + empreinte));
        retirees += 1;
      });
    } catch (_) {}
    return retirees;
  }

  // Vrai si une clé du stockage durable laisse lire un code élève : c'est ce
  // que le lot 8 interdit, et ce que les tests vérifient après une séance.
  function clesRevelentUnCode(stockage) {
    return clesDuStockage(stockage).some(cle => {
      return cle.split(":").slice(1).some(morceau => morceau.length === LONGUEUR_CODE && codeValide(morceau));
    });
  }

  // --------------------------------------------------------------- le code élève

  function normaliserCode(brut) {
    if (typeof brut !== "string") return "";
    return brut.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, LONGUEUR_CODE);
  }

  function codeValide(brut) {
    const code = normaliserCode(brut);
    if (code.length !== LONGUEUR_CODE) return false;
    return [...code].every(caractere => ALPHABET_CODE.includes(caractere));
  }

  function chargerCode(stockage) {
    try {
      const code = stockage && stockage.getItem(CLE_CODE);
      return codeValide(code) ? normaliserCode(code) : "";
    } catch (_) {
      return "";
    }
  }

  function sauverCode(stockage, brut) {
    try {
      if (!stockage || !codeValide(brut)) return false;
      stockage.setItem(CLE_CODE, normaliserCode(brut));
      return true;
    } catch (_) {
      return false;
    }
  }

  function effacerCode(stockage) {
    try {
      if (stockage) {
        stockage.removeItem(CLE_CODE);
        stockage.removeItem(CLE_IDENTITE);
        stockage.removeItem(CLE_REGLAGES);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  // L'identité que le serveur a donnée pour le code (prénom saisi par le
  // professeur, classe) : rangée dans l'ONGLET, avec le code, jamais dans le
  // stockage durable (lot 8). Elle ne vaut que pour ce code : un autre code
  // dans le même onglet ne la lit pas.
  const CLE_IDENTITE = "mathsgo-suivi-identite";

  function chargerIdentiteOnglet(stockage, code) {
    try {
      const propre = normaliserCode(code || "");
      const brut = stockage && codeValide(propre) ? stockage.getItem(CLE_IDENTITE) : null;
      if (!brut) return null;
      const lu = JSON.parse(brut);
      if (!lu || typeof lu !== "object" || lu.code !== propre) return null;
      return {prenom: nettoyerPrenom(lu.prenom), classe: typeof lu.classe === "string" ? lu.classe.slice(0, 40) : ""};
    } catch (_) {
      return null;
    }
  }

  function sauverIdentiteOnglet(stockage, code, identite) {
    try {
      const propre = normaliserCode(code || "");
      if (!stockage || !codeValide(propre) || !identite || typeof identite !== "object") return false;
      stockage.setItem(CLE_IDENTITE, JSON.stringify({
        code: propre,
        prenom: nettoyerPrenom(identite.prenom),
        classe: typeof identite.classe === "string" ? identite.classe.slice(0, 40) : ""
      }));
      return true;
    } catch (_) {
      return false;
    }
  }

  // La SOURCE de cet onglet (correctif K1) : un nombre de 1 à 9 999 tiré
  // une fois, gardé dans l'onglet seulement (il survit au rechargement, pas
  // à la fermeture). Il dit seulement « ce que cet onglet a fait dans la
  // séance ouverte » (voir `seance.parts`) : ni l'élève, ni l'appareil, et
  // il disparaît du parcours quand la séance finit. Sans stockage : un
  // nombre pour la durée de la page.
  const CLE_SOURCE = "mathsgo-defi-calcul-source";

  function chargerSourceOnglet(stockage, alea = null) {
    try {
      const lue = stockage ? Number(stockage.getItem(CLE_SOURCE)) : 0;
      if (Number.isInteger(lue) && lue >= 1 && lue <= SOURCE_MAX) return lue;
    } catch (_) {}
    const tirage = typeof alea === "number" && alea >= 0 && alea < 1 ? alea : Math.random();
    const source = 1 + Math.floor(tirage * SOURCE_MAX);
    try { if (stockage) stockage.setItem(CLE_SOURCE, String(source)); } catch (_) {}
    return source;
  }

  // Les réglages de la séance (lot 1 « la séance », 12/11/2026 ; lot F1 avant
  // pour les nouveautés) : les minutes (10 ou 15) et jusqu'à quel étage va
  // l'appli (1 à 6), que le serveur rend avec l'identité (api/eleve.php,
  // « reglages » : {"defi-calcul": {"minutes": 15, "etage": 2}}, ceux de
  // la classe et ceux de l'élève déjà réunis — l'élève l'emporte ; rien =
  // 10 minutes, tout). Rangés dans l'ONGLET, liés au code, comme
  // l'identité ; sans code, ou illisibles : les défauts.
  // Lot K1b : le réglage rendu aux écrans garde son nom, `palier` (c'est le
  // numéro de l'étage, 1 à 6) ; ce qui est ENREGISTRÉ — au serveur et dans
  // l'onglet — s'appelle `etage`, et l'ancien `palier` se relit dans sa
  // numérotation d'avant (etageRegle).
  const CLE_REGLAGES = "mathsgo-defi-calcul-reglages";

  function reglagesParDefaut() {
    return {minutes: SEUILS.seance.defaut, palier: SEUILS.seance.paliers};
  }

  // Lot « ceinture de départ » : `depart` n'est là que s'il n'est pas le CP
  // (le défaut ne s'écrit pas, ici comme au serveur).
  function reglagesLus(lu) {
    const depart = departDeSeance(lu.depart);
    return Object.assign({minutes: minutesDeSeance(lu.minutes), palier: etageRegle(lu)}, depart > 1 ? {depart} : {});
  }

  function reglagesDeSeance(reglages) {
    const r = reglages && typeof reglages === "object" && !Array.isArray(reglages) ? reglages["defi-calcul"] : null;
    const lu = r && typeof r === "object" && !Array.isArray(r) ? r : {};
    return reglagesLus(lu);
  }

  function chargerReglagesOnglet(stockage, code) {
    try {
      const propre = normaliserCode(code || "");
      const brut = stockage && codeValide(propre) ? stockage.getItem(CLE_REGLAGES) : null;
      if (!brut) return reglagesParDefaut();
      const lu = JSON.parse(brut);
      if (!lu || typeof lu !== "object" || lu.code !== propre) return reglagesParDefaut();
      return reglagesLus(lu);
    } catch (_) {
      return reglagesParDefaut();
    }
  }

  // `reglages` : ce que le serveur a rendu. Rien de lisible (une réponse
  // sans « reglages ») : on ne touche à rien.
  function sauverReglagesOnglet(stockage, code, reglages) {
    try {
      const propre = normaliserCode(code || "");
      if (!stockage || !codeValide(propre) || !reglages || typeof reglages !== "object" || Array.isArray(reglages)) return false;
      const lus = reglagesDeSeance(reglages);
      const defaut = reglagesParDefaut();
      if (lus.minutes === defaut.minutes && lus.palier === defaut.palier && !lus.depart) stockage.removeItem(CLE_REGLAGES);
      else stockage.setItem(CLE_REGLAGES, JSON.stringify(Object.assign({code: propre, minutes: lus.minutes, etage: lus.palier}, lus.depart ? {depart: lus.depart} : {})));
      return true;
    } catch (_) {
      return false;
    }
  }

  function effacerReglagesOnglet(stockage) {
    try {
      if (stockage) stockage.removeItem(CLE_REGLAGES);
      return true;
    } catch (_) {
      return false;
    }
  }

  // ------------------------------------------------------------------ la fusion
  //
  // Deux états du même élève (cet appareil et le serveur, ou deux
  // appareils). Version 12, après la relecture de Codex du 22/11 (B2) : la
  // décision se prend ÉTOILE PAR ÉTOILE, avec ce que cette étoile garde, et
  // plus jamais sur la date ou la somme des boîtes de son module.
  //  - Une étoile a un COMPTEUR `g`, qui monte à chaque fois qu'elle change.
  //    Des deux côtés, on garde EN BLOC l'état de celui dont le compteur est
  //    le plus haut (sa boîte, son échéance, son retour en cours, ses
  //    arrêts, ses « Je tente » ratés) : c'est celui qui en sait le plus sur
  //    elle. À compteur égal et états différents (chaque appareil a fait UN
  //    geste sur la même étoile sans voir l'autre), le plus prudent — la
  //    boîte la plus basse, puis un choix fixe qui ne dépend pas du sens.
  //  - Ce qui ne se défait jamais se réunit à part : gagnée un jour (`d`) et
  //    solide un jour (`s`), le jour le plus ancien ; perdue (`pe`) et
  //    « leçon faite ou déjà revenue » (`a`), le plus grand.
  // D'où les trois égalités, vérifiées par les tests sur des milliers
  // d'états : fusion(A, B) = fusion(B, A) ; fusion(A, A) = A ;
  // fusion(fusion(A, B), A) = fusion(A, B) — une vieille copie qui revient
  // ne change rien. Et un appareil qui a continué à partir d'un état garde
  // tout son travail en fusionnant avec cet état : une réponse juste n'est
  // jamais annulée par une copie plus ancienne.
  // Version 16 (lot « deux appareils », 29/11/2026 ; vieux code B4 et G2,
  // rapport C) : la décision sur une étoile ne se prend plus sur son
  // compteur, mais sur l'ORDRE DE SES GESTES — son dernier geste réglé `w`
  // (fusionnerEtoile, fusionnerEssais). Avant, deux
  // « Je tente » ratés chacun de son côté n'en faisaient qu'un, daté du
  // plus ancien ; et un retour raté au collège effaçait deux retours réussis
  // depuis au téléphone (une perte compte deux crans au compteur, une
  // réussite un seul). Les trois égalités tiennent toujours.
  // Limites connues (lot simplifié du 30/11, choisi par Gwenaël) : deux
  // essais joués sans connexion sur deux appareils comptent pour un (le plus
  // grand des deux comptes) ; trois pertes réparties sur deux appareils
  // peuvent n'en faire que deux (`pe` : le plus grand) ; un compte d'erreurs
  // par cause monté des deux côtés garde le plus grand, pas la somme. Ce
  // sont des « au moins ».

  function dateLaPlusRecente(premiere, seconde) {
    if (!premiere) return seconde || null;
    if (!seconde) return premiere;
    return premiere >= seconde ? premiere : seconde;
  }

  function dateLaPlusAncienne(premiere, seconde) {
    if (!premiere) return seconde || null;
    if (!seconde) return premiere;
    return premiere <= seconde ? premiere : seconde;
  }

  // Ce qu'une étoile garde en bloc, et l'ordre fixe entre deux blocs de
  // même compteur : la boîte la plus basse d'abord, puis le texte.
  const BLOC = Object.freeze(["b", "e", "x", "ar", "r", "q"]);
  const blocDe = (ligne, i) => BLOC.map(cle => ligne[cle][i]);
  // Jamais tenue : ni dans les boîtes, ni perdue (voir normaliserModule).
  const jamaisTenue = (ligne, i) => !ligne.b[i] && !ligne.pe[i];
  // La règle de la version 15, gardée pour ce qu'on sait d'avant la version
  // 16 (aucun geste réglé connu : `w` vaut 0 des deux côtés, sur une étoile
  // tenue d'un côté au moins).
  function blocGarde15(a, b, i) {
    // Correctif K1 : une étoile gagnée d'un côté n'est jamais défaite par des
    // essais ratés de l'autre (des « Je tente », des arrêts de J'apprends
    // faits sans la voir gagnée) — une étoile ne quitte ses boîtes qu'en se
    // perdant. Le côté qui l'a tenue passe devant, quel que soit le compteur.
    if (jamaisTenue(a, i) !== jamaisTenue(b, i)) return jamaisTenue(a, i) ? b : a;
    if (a.g[i] !== b.g[i]) return a.g[i] > b.g[i] ? a : b;
    if (a.b[i] !== b.b[i]) return a.b[i] < b.b[i] ? a : b;
    // Correctif P1 (relecture de Codex du 27/11) : deux blocs pareils sauf la
    // sorte rangée dans `x` (une page de version 13 ne la connaît pas, ou
    // l'a perdue) : celui qui la connaît.
    const sansSorte = ligne => blocDe(ligne, i).map((valeur, rang) => BLOC[rang] === "x" ? valeur % X_SORTE : valeur);
    if (a.x[i] !== b.x[i] && JSON.stringify(sansSorte(a)) === JSON.stringify(sansSorte(b))) return a.x[i] > b.x[i] ? a : b;
    return JSON.stringify(blocDe(a, i)) <= JSON.stringify(blocDe(b, i)) ? a : b;
  }

  function copierBloc(ligne, source, i) {
    BLOC.forEach(cle => { ligne[cle][i] = source[cle][i]; });
  }

  // Version 16 (lot « deux appareils ») — une étoile, des deux côtés :
  //  1. le dernier geste réglé `w` le plus haut l'emporte, en bloc (sa boîte,
  //     son échéance, son retour en cours, ses essais) : c'est le plus
  //     récent — le même jour, une perte passe devant une réussite, un
  //     regain devant les deux. Un appareil qui a continué à partir d'une
  //     copie est toujours au-dessus d'elle ;
  //  2. `w` égal à 0 et l'étoile tenue d'un côté au moins : rien de réglé
  //     n'est connu depuis la version 16 — la règle de la version 15 ;
  //  3. `w` égal, tenue des deux côtés : le même dernier geste. Deux boîtes
  //     différentes (deux gestes réglés le même jour, un de chaque côté) :
  //     la plus basse, la prudence. La même boîte : un 2e calcul attendu d'un
  //     côté l'est des deux ;
  //  4. `w` égal, pas tenue des deux côtés : les essais (fusionnerEssais).
  // Le reste se réunit à part (fusionnerModule) : le compteur, `w`, `pe`
  // et `a` le plus grand ; `d` et `s` le jour le plus ancien.
  function fusionnerEtoile(ligne, a, b, i) {
    if (a.w[i] !== b.w[i]) return copierBloc(ligne, a.w[i] > b.w[i] ? a : b, i);
    const tenues = (a.b[i] ? 1 : 0) + (b.b[i] ? 1 : 0);
    if (tenues === 1 || (tenues === 2 && !a.w[i])) return copierBloc(ligne, blocGarde15(a, b, i), i);
    if (tenues === 2) {
      if (a.b[i] !== b.b[i]) return copierBloc(ligne, a.b[i] < b.b[i] ? a : b, i);
      if (a.e[i] !== b.e[i]) return copierBloc(ligne, (a.e[i] || "") < (b.e[i] || "") ? a : b, i);
      copierBloc(ligne, a, i);
      const attendA = Boolean(a.x[i] & X_SECOND);
      const attendB = Boolean(b.x[i] & X_SECOND);
      const drapeaux = (a.x[i] | b.x[i]) & (X_RATE | X_SECOND);
      const sorte = attendA !== attendB ? sorteDe(attendA ? a : b, i) : Math.max(sorteDe(a, i), sorteDe(b, i));
      ligne.x[i] = drapeaux + X_SORTE * sorte;
      ligne.q[i] = drapeaux & X_SECOND ? dateLaPlusRecente(attendA ? a.q[i] : null, attendB ? b.q[i] : null) : null;
      return undefined;
    }
    return fusionnerEssais(ligne, a, b, i);
  }

  // Les essais d'une étoile pas tenue des deux côtés (correctif du 30/11, lot
  // simplifié) : chaque compte se réunit à part — les « Je tente » ratés, le
  // plus grand ; J'apprends, le plus grand nombre d'arrêts et, à arrêts
  // égaux, la reprise la plus avancée (`ar` le plus grand : il ne redescend
  // jamais) ; le jour du dernier raté, le plus récent. Deux essais joués
  // chacun de son côté sans connexion comptent pour un ; rien ne disparaît.
  // (Seulement à `w` égal : à `w` différent, la règle 1 garde les essais du
  // côté le plus récent. Réunis « quel que soit `w` », un « Je tente » raté
  // d'avant un regain ressortait après une nouvelle perte, et un appareil ne
  // gardait plus son état face à sa propre copie d'avant.)
  function fusionnerEssais(ligne, a, b, i) {
    ligne.b[i] = 0;
    ligne.e[i] = null;
    ligne.x[i] = 0;
    ligne.r[i] = Math.max(a.r[i], b.r[i]);
    ligne.ar[i] = Math.max(a.ar[i], b.ar[i]);
    ligne.q[i] = ligne.r[i] ? dateLaPlusRecente(a.r[i] ? a.q[i] : null, b.r[i] ? b.q[i] : null) : null;
    // Lot « parcours d'une étoile » (2e relecture de Codex, bloquant 2) : le
    // nombre d'arrêts et la reprise se réunissent CHACUN à part (le plus
    // grand de chaque) — un arrêt fait sur un autre appareil n'efface plus
    // « prêt » (tous les cas vus). Et un côté prêt face à un côté qui ne
    // l'est pas : ses « Je tente » ratés valent (la leçon a repris ceux
    // d'avant ; l'autre côté ne les a jamais vus repris).
    const pretA = repriseDe(a, i) === REPRISE.seul;
    const pretB = repriseDe(b, i) === REPRISE.seul;
    ligne.ar[i] = Math.max(arretsDe(a, i), arretsDe(b, i)) * 3 + Math.max(repriseDe(a, i), repriseDe(b, i));
    if (pretA !== pretB) {
      const pret = pretA ? a : b;
      ligne.r[i] = pret.r[i];
      ligne.q[i] = pret.r[i] ? pret.q[i] : null;
    }
    return undefined;
  }

  // Les marques des types (règle 5) : la copie qui a vu le plus de pertes ; à
  // pertes égales, le plus grand compteur, type par type.
  function fusionnerMarques(a, b, i) {
    const [pa, pb] = [pertesDe(a.m[i]), pertesDe(b.m[i])];
    if (pa !== pb) return (pa > pb ? a : b).m[i];
    const autres = compteursDe(b.m[i]);
    return nombreDe(pa, compteursDe(a.m[i]).map((c, t) => Math.max(c, autres[t])));
  }

  function fusionnerModule(id, a, b) {
    if (!a) return cloner(b);
    if (!b) return cloner(a);
    const k = NIVEAUX[id];
    const ligne = moduleVide(id);
    ligne.vu = dateLaPlusRecente(a.vu, b.vu);
    for (let i = 0; i < k; i += 1) {
      fusionnerEtoile(ligne, a, b, i);
      ligne.g[i] = Math.max(a.g[i], b.g[i]);
      ligne.w[i] = Math.max(a.w[i], b.w[i]);
      ligne.m[i] = fusionnerMarques(a, b, i);
      if (ligne.v) {
        const autres = cartesDe(b.v[i]);
        ligne.v[i] = nombreDesCartes(cartesDe(a.v[i]).map((c, t) => Math.max(c, autres[t])));
      }
      ligne.a[i] = Math.max(a.a[i], b.a[i]);
      ligne.pe[i] = Math.max(a.pe[i], b.pe[i]);
      ligne.d[i] = dateLaPlusAncienne(a.d[i], b.d[i]);
      ligne.s[i] = dateLaPlusAncienne(a.s[i], b.s[i]);
    }
    [...new Set([...Object.keys(a.c), ...Object.keys(b.c)])].sort((x, y) => Number(x) - Number(y)).slice(0, causesMax(id)).forEach(cause => {
      ligne.c[cause] = Math.max(a.c[cause] || 0, b.c[cause] || 0);
    });
    return ligne;
  }

  // La séance gardée des deux : celle du jour le plus récent, puis
  // l'OUVERTE, puis le plus de séances finies et le compteur ; à égalité
  // complète, un choix fixe sur le texte.
  // Correctif K1 (relecture de Codex du 26/11) : une séance ouverte ne
  // disparaît plus parce que l'autre appareil a fini plus de séances. Elle
  // se referme seulement si le journal de l'autre côté dit qu'ELLE est finie
  // (seanceSaufFinie), ou si l'autre côté est déjà passé à un jour suivant —
  // elle est alors comptée au journal de son jour, comme quand l'élève
  // rouvre l'appli le lendemain (fusionner). Et deux séances OUVERTES le
  // même jour (la même, continuée sur deux appareils ; ou deux séances
  // ouvertes chacune de son côté) n'en font qu'une, où rien ne se perd —
  // leurs parts sont réunies (voir `seance.parts` : le temps commun compté
  // une fois, ce que chaque appareil a ajouté gardé), l'étape et le compteur
  // les plus hauts, le plan de la plus avancée (à compteur égal, le plus
  // grand de chaque nombre), la plus petite identité. Avant : la séance d'un
  // seul des deux, en bloc — deux séances de 120 et 180 secondes en
  // donnaient une de 120.
  function seanceGardee(a, b) {
    if (a.p[PLAN.ouverte] === 1 && b.p[PLAN.ouverte] === 1 && a.jour === b.jour) {
      const plan = a.g !== b.g ? (a.g > b.g ? a.p : b.p).slice() : a.p.map((valeur, index) => Math.max(valeur, b.p[index]));
      plan[PLAN.commences] = Math.max(a.p[PLAN.commences], b.p[PLAN.commences]);
      const seance = {jour: a.jour, etape: Math.max(a.etape, b.etape), n: Math.max(a.n, b.n), i: Math.min(a.i, b.i), g: Math.max(a.g, b.g), p: plan, j: enCoursVide(), parts: []};
      poserParts(seance, reunirParts(lireParts(a.parts), lireParts(b.parts)));
      return seance;
    }
    const rang = s => [s.jour || "", s.p[PLAN.ouverte], s.n, s.g];
    const [ra, rb] = [rang(a), rang(b)];
    for (let i = 0; i < ra.length; i += 1) if (ra[i] !== rb[i]) return ra[i] > rb[i] ? a : b;
    return JSON.stringify(a) <= JSON.stringify(b) ? a : b;
  }

  // Une séance ouverte dont le journal de l'autre côté dit qu'elle est finie
  // (le même jour, la même identité) : elle l'est. Rend la séance refermée.
  function seanceSaufFinie(parcours, finies) {
    const s = parcours.seance;
    if (s.p[PLAN.ouverte] !== 1 || !finies.has(`${s.jour} ${s.i}`)) return s;
    return {jour: s.jour, etape: 0, n: s.n, i: 0, g: 0, p: planVide(), j: enCoursVide(), parts: []};
  }

  // `aujourdhui` : le jour de la fusion (les bornes des dates se calculent
  // sur lui, d'où qu'elles viennent).
  // Une copie d'une version PLUS RÉCENTE que ce moteur n'est jamais
  // fusionnée (B1) : l'autre côté est rendu tel quel. La page ne doit pas
  // enregistrer par-dessus : voir recevoir.
  // `carte` et `palier` (correctif K1) : avec eux, une ceinture que la
  // fusion complète est donnée tout de suite (chaque appareil a gagné une
  // des deux dernières étoiles : 44 sur 44, et la ceinture manquait jusqu'au
  // geste suivant). Son jour ne dépend que des données : le plus récent des
  // jours où ses étoiles ont été gagnées.
  function fusionner(premier, second, {aujourdhui = jourLocal(), carte = null, palier = SEUILS.seance.paliers} = {}) {
    const a = normaliserParcours(premier, {aujourdhui});
    const b = normaliserParcours(second, {aujourdhui});
    if (tropRecente(second)) return a;
    if (tropRecente(premier)) return b;
    // L'époque la plus haute gagne en bloc (« Recommencer à zéro », une
    // version restaurée par le professeur).
    if (a.epoque !== b.epoque) return a.epoque > b.epoque ? a : b;
    const fusion = creerParcours();
    fusion.epoque = a.epoque;
    // Le prénom (un visiteur sans code ; il ne part jamais au serveur) :
    // celui qui existe ; deux prénoms, un choix fixe.
    fusion.prenom = !a.prenom || !b.prenom ? a.prenom || b.prenom : a.prenom <= b.prenom ? a.prenom : b.prenom;
    CODES.forEach(id => {
      if (a.modules[id] || b.modules[id]) fusion.modules[id] = fusionnerModule(id, a.modules[id], b.modules[id]);
    });
    // Les séances finies et leur journal : réunies séance par séance, par
    // leur jour et leur identité (reunirSeances) — une copie de la même
    // séance se dédoublonne, même close à deux rangs différents ; deux
    // séances différentes restent deux (G3). Le compte des séances finies
    // suit : celles d'un côté, plus celles que l'autre a finies sans lui.
    // Correctif K1 (relecture de Codex du 26/11) : « en plus » veut dire
    // GARDÉE par la réunion (dans ses 60 plus récentes) et pas connue de
    // l'autre côté. Avant, la date seule décidait à la borne : une vieille
    // copie rapportait une séance aussitôt évincée (la première de deux
    // séances du même jour), et le compte montait à chaque retour, 61 → 62
    // → 63, pour les mêmes 60 séances.
    // Une séance restée ouverte un jour que l'autre côté a dépassé : elle
    // compte pour son jour si elle a fait quelque chose (une étape, un
    // calcul du jour, du temps), exactement comme à l'ouverture d'une séance
    // le lendemain (ouvrir). `a` et `b` sont des copies : rien d'autre ne bouge.
    const clore = (x, y) => {
      if (x.seance.p[PLAN.ouverte] === 1 && y.seance.jour && x.seance.jour < y.seance.jour && seanceAFaitQuelqueChose(x.seance)) fermer(x, x.seance.jour);
    };
    clore(a, b);
    clore(b, a);
    const [pa, pb] = [pairesDe(a), pairesDe(b)];
    const rangees = reunirSeances(pa, pb);
    const gardees = new Set(pairesDe(rangees).map(cleDeSeance));
    const enPlus = (x, y) => {
      const connues = new Set(y.map(cleDeSeance));
      return x.filter(p => numeroDe(p.entree) >= 0 && gardees.has(cleDeSeance(p)) && !connues.has(cleDeSeance(p))).length;
    };
    // Une séance ouverte d'un côté et finie de l'autre est finie.
    const finies = new Set([...pa, ...pb].filter(p => numeroDe(p.entree) >= 0).map(cleDeSeance));
    fusion.seance = cloner(seanceGardee(seanceSaufFinie(a, finies), seanceSaufFinie(b, finies)));
    fusion.seance.n = Math.min(SEUILS.compteur, Math.max(a.seance.n + enPlus(pb, pa), b.seance.n + enPlus(pa, pb)));
    fusion.seances = rangees.seances;
    fusion.journal = rangees.journal;
    fusion.jours = normaliserJours([...a.jours, ...b.jours]);
    // Une ceinture gagnée d'un côté l'est des deux, un test de ceinture joué
    // d'un côté l'est des deux : le jour le plus ancien. Le remplissage à
    // garder : le plus grand.
    fusion.ceintures = ceinturesVides().map((_, index) => dateLaPlusAncienne(a.ceintures[index], b.ceintures[index]));
    fusion.paliers = ceinturesVides().map((_, index) => dateLaPlusAncienne(a.paliers[index], b.paliers[index]));
    fusion.quarts = quartsVides().map((_, index) => Math.max(a.quarts[index], b.quarts[index]));
    // Lot V3 : les calculs ratés des deux côtés, chacun une fois.
    fusion.rates = fusionnerRates(a.rates, b.rates);
    // Lot « journal des étoiles » : les gestes des deux côtés, jour par jour,
    // chacun autant de fois que du côté qui en a le plus.
    fusion.gestes = fusionnerGestes(a.gestes, b.gestes);
    // Lot « le carnet de l'année » : jour par jour, le plus grand de chaque
    // nombre (la relecture le complète par les séances réunies).
    fusion.carnet = fusionnerCarnets(a.carnet, b.carnet);
    // Lot « Je fais le point » : les points des deux côtés, chacun une fois.
    fusion.points = fusionnerPoints(a.points, b.points);
    if (carte) gagnerCeintures(fusion, carte, null, palier);
    return normaliserParcours(fusion, {aujourdhui});
  }

  // Un parcours REÇU (lu au serveur, rendu avec un 409, relu d'une autre
  // case) : avant de l'interpréter, de le fusionner ou de l'enregistrer, sa
  // version est contrôlée (B1).
  //  - plus récente que ce moteur : rien n'est fusionné — `parcours` est le
  //    parcours local, inchangé, et `lectureSeule` vaut true : la page ne
  //    doit plus rien écrire ni envoyer (« Page ancienne : recharge la
  //    page. ») ;
  //  - sinon : la fusion. `apporte` dit si le local apporte quelque chose au
  //    reçu (sinon la page ne renvoie rien : chaque ouverture ne fait pas
  //    monter la révision pour rien).
  //    Correctif K1b (relecture de Codex du 26/11) : une progression reçue en
  //    VERSION 12 est à récrire en version 13, même quand cet appareil
  //    n'apporte aucune étoile — `apporte` vaut alors true, et la page envoie
  //    UNE fois, avec la révision qu'elle vient de lire. Avant, la
  //    comparaison se faisait après la reprise des deux côtés : rien ne
  //    partait, et la ligne du serveur pouvait rester en version 12 (qu'une
  //    page de version 12 restée ouverte relisait encore). Une fois récrite,
  //    elle est lue en version 13 : plus rien ne repart.
  // `carte`, `palier` : voir fusionner (une ceinture que la fusion complète).
  function recevoir(local, recu, {aujourdhui = jourLocal(), carte = null, palier = SEUILS.seance.paliers} = {}) {
    const ici = normaliserParcours(local, {aujourdhui});
    if (tropRecente(recu)) return {parcours: ici, lectureSeule: true, apporte: false};
    const distant = normaliserParcours(recu, {aujourdhui});
    const fusion = fusionner(ici, distant, {aujourdhui, carte, palier});
    const sansPrenom = p => JSON.stringify(Object.assign({}, p, {prenom: ""}));
    return {parcours: fusion, lectureSeule: false, apporte: versionDe(recu) === VERSION_REPRISE || (RELUES.has(versionDe(recu)) && versionDe(recu) < VERSION) || sansPrenom(fusion) !== sansPrenom(distant)};
  }

  // ------------------------------------------ les calculs ratés (lot V3)
  //
  // Lot V3 « les calculs ratés » (30/11/2026, choix de Gwenaël du 29/11 à
  // 22 h 47), version 18 : les 30 derniers calculs FAUX de l'élève — le
  // calcul, la réponse donnée, la bonne, l'étoile (donc le morceau d'une
  // étoile coupée), le jour, l'activité. Le professeur les voit (resumeProf,
  // `rates`) ; l'élève ne voit rien de neuf.
  //
  // Le serveur ne garde AUCUN texte (lib/progression.php) : un calcul raté
  // est une rangée de 23 nombres, mise bout à bout dans la liste `rates`
  // (30 rangées au plus, 690 nombres) :
  //   0      l'étoile : 100 × le rang du module dans CODES + son niveau ;
  //   1      le jour (indexDuJour : 0 le 01/01/2026) ;
  //   2      la minute de la journée (0 à 1 439, l'horloge de l'appareil ;
  //          correctif après Codex, G1) ;
  //   3      l'activité (ACTIVITES : 1 « Je tente », 2 J'apprends avec
  //          l'aide, 3 J'apprends sans aide, 4 « Je m'entraîne encore »,
  //          5 un retour de Mes calculs du jour) ;
  //   4-16   le calcul, en MORCEAUX : trois par nombre, en base 100
  //          (« 12 + □ » : 1, 2, espace, +, espace, □…) ;
  //   17-19  la réponse donnée, en morceaux (rien : « Je ne sais pas ») ;
  //   20-22  la bonne réponse, en morceaux.
  // Correctif après Codex (G1) : la minute range les calculs ratés d'une
  // même journée dans l'ordre où ils ont été faits — le dernier calcul raté
  // d'une étoile est vraiment le dernier, et un calcul qui vient d'être raté
  // n'est jamais évincé par ceux d'avant. Rangés par (jour, minute, puis les
  // autres nombres) : le même ordre sur deux appareils.
  // Un morceau est un caractère (un chiffre, un signe) ou un MOT d'une liste
  // fermée : avec eux, on écrit un calcul de l'appli et rien d'autre — pas
  // un prénom, pas une phrase. Une réponse n'a que des chiffres, la virgule,
  // la barre de fraction et l'espace fine.
  // ON N'AJOUTE QU'AU BOUT de MORCEAUX (99 au plus), et on n'insère jamais un
  // module au milieu de CODES : une rangée déjà enregistrée se relirait
  // autrement. Un calcul que l'alphabet ne sait pas écrire (un mot neuf dans
  // un lot futur) est gardé sans son texte (le professeur voit l'étoile, la
  // réponse et la bonne) ; un test vérifie que tous les calculs d'aujourd'hui
  // s'écrivent (tests/defi-calcul-lot-V3-calculs-rates.test.mjs).
  const MORCEAUX = Object.freeze(["",
    "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
    " ", "\u00a0", "\u202f", "+", "−", "×", "÷", "=", "□", "(", ")", "/", ",", ".", "€", "%", "?", ":", "-",
    "de", "c’est", "moitié", "double", "billes", "cm", "kg", "L", "m", "est", "élèves", "proche", "donc", "g", "œufs", "sur", "entre", "et",
    // Lot V2b (retouche B, 30/11/2026) : « □ < 30/9 < □ », encadrer une
    // fraction entre deux entiers.
    "<",
    // Lot 5e-A2 (02/12/2026) : « l’opposé de −7 = □ » (Passer sous zéro).
    "l’opposé",
    // Lot 5e-B1 (03/12/2026) : les carrés et les cubes (« 6² = □ »,
    // « 125 = □³ », « le carré de 6 = □ »).
    "²", "³", "le", "carré",
    // Lot 5e-C1 (03/12/2026) : remplacer la lettre (« Pour 𝑥 = 4 : 3𝑥 + 2
    // = □ ») — le 𝑥 rond, un seul caractère (deux unités de texte).
    "Pour", "𝑥",
    // Lot 5e-C2a (03/12/2026) : les équations (« 𝑥 + 7 = 12 ; 𝑥 = □ »).
    ";",
    // Lot 4e-A2 (05/12/2026) : l’inverse (« l’inverse de 5/3 = □/□ »).
    "l’inverse",
    // Lot 4e-B1 (05/12/2026) : les puissances et les racines — les exposants
    // écrits en exposant (« 2⁵ », « 2¹⁰ »), la case en exposant (« 3^□ »),
    // la racine (« √81 »).
    "^", "√", "⁰", "¹", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹",
    // Lot 4e-B2 (06/12/2026) : augmenter, diminuer, le coefficient
    // (« 60 augmenté de 25 % = □ », « Hausse de 15 % : × □ », « × 0,92 :
    // baisse de □ % »).
    "augmenté", "diminué", "Hausse", "Baisse", "hausse", "baisse",
    // Lot 3e-A (08/12/2026) : l'exposant négatif écrit en exposant
    // (« 10⁻³ », « 2⁻³ = 1/□ »).
    "⁻",
    // Lot 3e-B (09/12/2026) : les équations à deux solutions (« 𝑥² = 49 ;
    // 𝑥 = □ ou 𝑥 = □ »), le taux d'évolution (« De 80 à 68, c’est une
    // baisse de □ %. »), le ratio (« 60 partagé en 1 : 2 : 3 → □, □ et □ »,
    // « En 2 : 3, la 1re part vaut 12. La 2e vaut □. », « Le total vaut □. »).
    "ou", "De", "à", "une", "partagé", "en", "→", "En", "la", "re", "e", "part", "vaut", "La", "Le", "total",
    // Lot « ajouts de la 3e » (09/12/2026, version 22) : les ratios plus durs
    // (« En 2 : 5, la 2e part a 21 de plus. La 1re vaut □. », « En 3 : 5,
    // la 1re part = □/□ du total. »).
    "a", "plus", "du",
    // Lot « les mots et le choix de l'opération » (23/12/2026) : « La
    // différence entre 12 et 3 = □ », « Le quotient de 12 par 3 = □ »,
    // « 12 ÷ 3 est □ ». (« somme », « produit » : dans MORCEAUX_2.) 
    "différence", "quotient",
    // Lot « les étoiles qui manquent » (même version) : estimer (« à la
    // centaine : 398 + 204 ≈ □ », « à la dizaine : … »). Il reste UNE place (98).
    "centaine", "dizaine"]);
  // Lot « la seconde » (09-10/12/2026, version 23) : LA DEUXIÈME TABLE. Le
  // morceau 99 (ECHAPPE, jamais dans MORCEAUX) dit « le suivant est dans
  // MORCEAUX_2 » : un mot de la seconde prend deux morceaux. Les cinq places
  // qui restaient dans MORCEAUX (94 à 98) étaient gardées pour plus tard. Même
  // règle : on n'ajoute qu'au bout, 99 au plus.
  //   « |𝑥 − 3| ⩽ 2 ⟺ 𝑥 ∈ [□ ; □] », « +20 % puis −20 % → □ % », « Hausse
  //   de 25 %, pour revenir : baisse de □ % », « U = R × I ; U = 12, I = 3 ;
  //   R = □ », « −3𝑥 > 12 ⟺ 𝑥 □ □ ».
  const ECHAPPE = 99;
  const MORCEAUX_2 = Object.freeze(["",
    "|", "⟺", "⩽", "⩾", ">", "[", "]", "∈", "puis", "pour", "revenir",
    "U", "R", "I", "A", "b", "h", "v", "d", "t", "P", "ℓ",
    // Lot « les manques du collège » (10/12/2026, version 24) : arrondir
    // (« Arrondi au dixième : 3,147 ≈ □ », « Arrondi à l’unité : 4,6 ≈ □ »),
    // les multiples communs (« Le plus petit multiple commun de 6 et 8 : □ »).
    "≈", "Arrondi", "au", "l’unité", "dixième", "centième", "petit", "multiple", "commun",
    // Lot « la seconde complète » (15/12/2026, version 26) : le repère
    // (« A(1 ; 2), B(3 ; 8) ; pente de (AB) : m = □ », « AB⃗ : (□ ; □) »,
    // « det(u⃗, v⃗) = □ », « ‖u⃗‖ = □ », « 𝑦 = 3𝑥 + p passe par A(1 ; 2) »).
    // Un vecteur est UN mot, « u⃗ » (la lettre et sa flèche).
    "B", "M", "AB", "milieu", "u\u20d7", "v\u20d7", "AB\u20d7", "k", "colinéaires", "det", "pente", "p", "passe", "par", "𝑦", "‖",
    // Lot « la première » (16/12/2026, version 27) : les suites (« u₀ = 7 ;
    // r = 3 ; u₁₀ = □ », « uₙ₊₁ = 3uₙ − 1 », « 1 + 2 + … + 20 = □ »), le
    // second degré (« 𝑥² − 5𝑥 + 6 : Δ = □ », « une racine 2 ; l’autre : □ »,
    // « somme 7, produit 12 : □ et □ », « sommet (□ ; □) ») ; puis, pour les
    // lignes à venir sans montée de version, la dérivation (« f ′ »), e, la
    // trigonométrie (cos, sin, π, °), le produit scalaire (« · »), les cercles.
    "u", "r", "q", "₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉", "ₙ", "₊", "…", "Δ",
    "n", "uₙ₊₁", "uₙ", "racine", "racines", "l’autre", "somme", "produit", "sommet",
    "f", "′", "cos", "sin", "π", "°", "·", "centre", "rayon", "C", "H", "tangente",
    // Lot « les mots des programmes » (17/12/2026, version 29) : les mots des
    // programmes de seconde et de première (« f(𝑥) = 𝑥² ; taux de variation
    // entre 1 et 3 = □ », « … ; coefficient directeur de (AB) : m = □ »,
    // « +20 % puis −20 % ; taux global : □ % », « deux racines de somme 7 et
    // de produit 12 : □ et □ », « parabole 𝑦 = (𝑥 − 4)² + 7 : sommet (□ ; □) »).
    "taux", "variation", "coefficient", "directeur", "global", "deux", "parabole",
    // Lot « les mots du programme » (20/12/2026, version 33, choix de
    // Gwenaël) : « Le cube de 5 = □ », « 5 au cube = □ », « Le quart de 20
    // billes, c’est □ billes. », « Le tiers de 12 €… », « Le quart de 340 =
    // □ », « La racine carrée de 81 = □ », « f(𝑥) = 𝑥² − 𝑥 ; image de −2 :
    // □ », « f(𝑥) = −3𝑥 + 5 ; antécédent de −13 : □ ». Six mots : il reste
    // une place (98) dans cette table, et cinq (94-98) dans la première.
    "cube", "quart", "tiers", "carrée", "image", "antécédent"]);
  const INDEX_MORCEAU_2 = new Map(MORCEAUX_2.map((m, i) => [m, i]));
  const MOTS_LONGS = Object.freeze(["uₙ₊₁", "uₙ"]);
  const RATES = Object.freeze({garder: 100, taille: 23, calcul: 13, reponse: 3, base: 100, parNombre: 3,
    etoile: 0, jour: 1, minute: 2, activite: 3, texte: 4, donnee: 17, attendue: 20});
  const MINUTE_MAX = 24 * 60 - 1;
  const ACTIVITES = Object.freeze({tente: 1, apprendsAide: 2, apprends: 3, encore: 4, retour: 5});
  const ETOILE_RATE_MAX = 100 * 999 + 99;
  const NOMBRE_RATE_MAX = 999999;
  const INDEX_MORCEAU = new Map(MORCEAUX.map((m, i) => [m, i]));
  const MOTS_MORCEAUX = MORCEAUX.filter(m => m.length > 1).sort((a, b) => b.length - a.length);
  // Les morceaux permis dans une réponse.
  const MORCEAUX_REPONSE = new Set(["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "/", "−", "\u202f", "\u00a0", " "].map(m => INDEX_MORCEAU.get(m)));
  // Lot « les étoiles qui manquent » (23/12/2026) : les lettres rondes 𝑎, 𝑏
  // et 𝑛 s'écrivent « a », « b », « n » dans le journal (elles y sont déjà),
  // la majuscule d'« À la centaine : », d'« Au dixième : » se perd, et « Le
  // plus grand diviseur commun de 12 et 18 » se garde « commun de 12 et 18 »
  // (deux places de moins dans MORCEAUX). Elles
  // reviennent à la lecture, dans les seules étoiles qui changent de lettre.
  const LETTRES_RONDES = Object.freeze({"𝑎": "a", "𝑏": "b", "𝑛": "n"});
  const pourJournal = texte => String(texte == null ? "" : texte).replace(/[𝑎𝑏𝑛]/gu, l => LETTRES_RONDES[l]).replace(/^À la /, "à la ").replace(/^Au dixième([ \u00a0]?):/, "au dixième$1:").replace(/^Le plus grand diviseur commun(?= de )/, "commun");
  const LETTRES_QUI_CHANGENT = new Set(["L1-3", "E1-2", "E1-3", "L2-6", "L2-4", "L2-5", "E1-4", "E3-1", "E1-6", "E1-5", "L1-4", "L2-9", "L2-7", "L4-1", "L2-8", "L2-10",
    "E2-1", "E2-2", "E2-3", "E2-5", "L3-1", "L3-2", "L3-3", "E4-1", "E4-2", "E4-3", "L5-1", "L5-2", "L5-3"]);
  const duJournal = (texte, etoile) => (LETTRES_QUI_CHANGENT.has(etoile)
    ? texte.replace(/(?<![\p{L}’'])[abn](?![\p{L}’'])/gu, l => Object.keys(LETTRES_RONDES).find(k => LETTRES_RONDES[k] === l)) : texte)
    .replace(/^à la (centaine|dizaine)/, "À la $1").replace(/^au dixième/, "Au dixième").replace(/^commun(?= de )/, "Le plus grand diviseur commun");
  // (Les espaces d'une factorisation gardée serrée.)
  const espacer = (texte, etoile) => (etoile === "L2-9" && !/[ \u00a0]/.test(texte) ? texte.replace(/([^(=+−×])([+−×=])/gu, "$1 $2 ").replace(/([^(\s])□/gu, "$1 □") : texte);
  // Lot « les cas du brevet » (30/12/2026) : les deux tables sont presque
  // pleines. Quatre écritures neuves se gardent avec les mots qui y sont
  // déjà ; elles se relisent telles que l'élève les a vues.
  const ECRITURES_DU_BREVET = Object.freeze([
    [/ ?[ \u00a0]; nombre de solutions([ \u00a0]): □$/, "\u00a0; total : □", /^E1-5$/, /[ \u00a0]; total : □$/, "\u00a0; nombre de solutions\u00a0: □"],
    [/^Le triple de (\S+) = □$/u, "Le double de $1 plus $1 = □", /^L5-1$/, /^Le double de (\S+) plus \1 = □$/u, "Le triple de $1 = □"],
    [/^Le nombre qui suit (\S+) = □$/u, "$1 plus 1 = □", /^L5-1$/, /^(\S+) plus 1 = □$/u, "Le nombre qui suit $1 = □"],
    [/^Le nombre qui précède (\S+) = □$/u, "la différence de $1 et 1 = □", /^L5-1$/, /^la différence de (\S+) et 1 = □$/u, "Le nombre qui précède $1 = □"]]);
  const enCourt = texte => ECRITURES_DU_BREVET.reduce((t, [long, court]) => t.replace(long, court), texte);
  const enLong = (texte, etoile) => ECRITURES_DU_BREVET.reduce((t, [, , ou, court, long]) => (ou.test(etoile) ? t.replace(court, long) : t), texte);
  const LETTRE = /[A-Za-zÀ-ÖØ-öø-ÿœŒ’']/;

  // Un petit problème (« Choisir l'opération ») : son énoncé est trop long
  // pour une rangée. Le journal garde son numéro et ses deux nombres,
  // « P12;24;6 » ; le noyau récrit l'énoncé (problemeCourt, problemeEntier).
  // Sans noyau (Node, une page qui ne le charge pas), le texte reste tel quel.
  function duNoyau(nom, texte) {
    let noyau = typeof globalThis !== "undefined" ? globalThis.MATHSGO_DEFI_CALCUL_CORE : undefined;
    if (!noyau && typeof require === "function") { try { noyau = require("./defi_calcul_core.js"); } catch (_) { noyau = null; } }
    return noyau && typeof noyau[nom] === "function" ? noyau[nom](texte) : null;
  }

  // Un texte en morceaux : la liste de leurs numéros, ou null si un
  // caractère n'est pas dans l'alphabet. Les mots d'abord (le plus long qui
  // tient), puis les caractères seuls.
  function enMorceaux(texte) {
    const source = String(texte == null ? "" : texte);
    const morceaux = [];
    for (let i = 0; i < source.length;) {
      // (Lot « la première » : « uₙ₊₁ » et « uₙ », un mot chacun — un
      // indice seul coûte deux morceaux.)
      const long = MOTS_LONGS.find(mot => source.startsWith(mot, i));
      if (long) {
        morceaux.push(ECHAPPE, INDEX_MORCEAU_2.get(long));
        i += long.length;
        continue;
      }
      if (LETTRE.test(source[i])) {
        let fin = i;
        while (fin < source.length && LETTRE.test(source[fin])) fin += 1;
        // (Lot « la seconde complète » : « u⃗ », la lettre et sa flèche, un mot.)
        if (source[fin] === "\u20d7" && INDEX_MORCEAU_2.has(source.slice(i, fin + 1))) {
          morceaux.push(ECHAPPE, INDEX_MORCEAU_2.get(source.slice(i, fin + 1)));
          i = fin + 1;
          continue;
        }
        const mot = source.slice(i, fin);
        if (INDEX_MORCEAU.has(mot)) morceaux.push(INDEX_MORCEAU.get(mot));
        else if (INDEX_MORCEAU_2.has(mot) && mot) morceaux.push(ECHAPPE, INDEX_MORCEAU_2.get(mot));
        else return null;
        i = fin;
        continue;
      }
      // (Lot 5e-C1 : un caractère entier, même en deux unités — le 𝑥 rond.)
      const caractere = String.fromCodePoint(source.codePointAt(i));
      if (INDEX_MORCEAU.has(caractere) && caractere !== "") morceaux.push(INDEX_MORCEAU.get(caractere));
      else if (INDEX_MORCEAU_2.has(caractere) && caractere !== "") morceaux.push(ECHAPPE, INDEX_MORCEAU_2.get(caractere));
      else return null;
      i += caractere.length;
    }
    return morceaux;
  }

  // Des morceaux en `places` nombres (trois par nombre, base 100), ou null
  // s'ils n'y tiennent pas.
  function emballer(morceaux, places) {
    if (!morceaux || morceaux.length > places * RATES.parNombre) return null;
    const nombres = listeDe(places);
    morceaux.forEach((m, i) => {
      const k = Math.floor(i / RATES.parNombre);
      nombres[k] = nombres[k] * RATES.base + m;
    });
    // Le dernier nombre entamé est complété à droite (des zéros : « fin »).
    const reste = morceaux.length % RATES.parNombre;
    if (reste) nombres[Math.floor(morceaux.length / RATES.parNombre)] *= RATES.base ** (RATES.parNombre - reste);
    return nombres;
  }

  // Les morceaux de `nombres` (des numéros de 1 à 99, puis rien) ; null si
  // un nombre sort de ses bornes, si un morceau n'existe pas, ou s'il en
  // vient un après la fin. (Lot « la seconde » : un morceau de la deuxième
  // table, après ECHAPPE, se rend 100 + son numéro.)
  function deballer(nombres) {
    const morceaux = [];
    let fini = false;
    let echappe = false;
    for (const n of nombres) {
      if (!Number.isInteger(n) || n < 0 || n > NOMBRE_RATE_MAX) return null;
      for (let p = RATES.parNombre - 1; p >= 0; p -= 1) {
        const m = Math.floor(n / RATES.base ** p) % RATES.base;
        if (m === 0) { if (echappe) return null; fini = true; continue; }
        if (fini) return null;
        if (echappe) {
          if (m >= MORCEAUX_2.length) return null;
          morceaux.push(RATES.base + m);
          echappe = false;
          continue;
        }
        if (m === ECHAPPE) { echappe = true; continue; }
        if (m >= MORCEAUX.length) return null;
        morceaux.push(m);
      }
    }
    return echappe ? null : morceaux;
  }

  const ecrireMorceaux = morceaux => morceaux.map(m => (m >= RATES.base ? MORCEAUX_2[m - RATES.base] : MORCEAUX[m])).join("");

  // Ce que l'élève a tapé, ramené à l'alphabet des réponses : des chiffres,
  // la virgule (« . » en devient une), la barre de fraction, le signe moins
  // (« - » en devient un, pour les relatifs à venir) ; le reste (espaces
  // comprises) est retiré.
  function reponseTapee(ecrit) {
    return String(ecrit == null ? "" : ecrit).replace(/\./g, ",").replace(/-/g, "−").replace(/[^0-9,/−]/g, "");
  }

  // La minute de la journée, à l'horloge de l'appareil (0 à 1 439).
  function minuteLocale(instant = new Date()) {
    const d = instant instanceof Date && !Number.isNaN(instant.getTime()) ? instant : new Date();
    return d.getHours() * 60 + d.getMinutes();
  }

  // La rangée d'un calcul raté (23 nombres), ou null. `calcul` : {module,
  // niveau, texte} ; `ecrit` : la réponse tapée ("" ou null : « Je ne sais
  // pas ») ; `attendue` : la bonne réponse, déjà écrite (CORE.ecrireReponse) ;
  // `minute` : la minute de la journée.
  function rangeeDe({module, niveau, texte, ecrit = "", attendue = "", activite}, aujourdhui, minute) {
    const rangModule = CODES.indexOf(module);
    const n = Number(niveau);
    if (rangModule < 0 || !Number.isInteger(n) || n < 1 || n > NIVEAUX[module]) return null;
    if (!Object.values(ACTIVITES).includes(activite)) return null;
    if (module === "O2" || aUnPaquet(module)) texte = duNoyau("problemeCourt", texte) || "";
    // (Lot « heures et durées » : « De 8 h 52 à 11 h 37 : □ h □ min » ne tient
    // pas dans une rangée ; le journal garde « H6;532;697 ».)
    if (module === "H1") texte = duNoyau("dureeCourte", texte) || "";
    const jour = dateOuNull(aujourdhui);
    if (!jour) return null;
    if (!Number.isInteger(minute) || minute < 0 || minute > MINUTE_MAX) return null;
    texte = enCourt(pourJournal(texte));
    // (Lot « la seconde » : une formule, « U = R × I ; U = 12, I = 3 ; R =
    // □ », est souvent trop longue — elle se garde sans la formule, « U =
    // 12, I = 3 ; R = □ ».)
    const court = /^[A-Za-zℓ] = [^;]+[ \u00a0]; [^;]+[ \u00a0]; [^;]+$/u.test(String(texte)) ? String(texte).replace(/^[^;]+[ \u00a0]; /, "") : null;
    // (Lot « la seconde complète » : un calcul du repère trop long s'écrit
    // serré, « A(−2;5),B(4;−1);milieu de [AB]:(□;□) ».)
    const serre = String(texte).replace(/\((−?[\d□k]+)[ \u00a0]; (−?[\d□k]+)\)/g, "($1;$2)").replace(/, /g, ",").replace(/[ \u00a0]; /g, ";").replace(/[ \u00a0]: /g, ":");
    // (Lot « la première », partie C : le produit scalaire, « ‖u⃗‖ = 4, ‖v⃗‖
    // = 5, (u⃗, v⃗) = π/3 : u⃗ · v⃗ = □ », se garde sans aucune espace ; lui
    // seul — un autre calcul trop long reste gardé sans texte, comme avant.)
    const avecX = t => t.replace(/𝑦|(?<![\p{L}’'])[an](?![\p{L}’'])/gu, "𝑥");
    const colle = serre.replace(/[ \u00a0\u202f]/g, "");
    const calcul = emballer(enMorceaux(texte), RATES.calcul) || (court && emballer(enMorceaux(court), RATES.calcul)) || emballer(enMorceaux(serre), RATES.calcul)
      || (/[‖·]/u.test(texte) && emballer(enMorceaux(colle), RATES.calcul))
      // (L2-9 : « (𝑥 + 3)(𝑥 + 4) + (𝑥 + 3)(𝑥 + 1) = (𝑥 + 3)(□𝑥 □) » se garde
      // sans espaces ; elles reviennent à la lecture.)
      || (`${module}-${n}` === "L2-9" && emballer(enMorceaux(colle), RATES.calcul))
      // (La lettre qui change : « 6/𝑦 − 2/(𝑦 + 2) = … » prend plus de place
      // qu'avec 𝑥 ; trop long, le calcul se garde avec 𝑥 plutôt que sans texte.)
      || (LETTRES_QUI_CHANGENT.has(`${module}-${n}`) && !/[𝑥b]/u.test(texte) && (emballer(enMorceaux(avecX(texte)), RATES.calcul)
        || (`${module}-${n}` === "L2-9" && emballer(enMorceaux(avecX(colle)), RATES.calcul)))) || listeDe(RATES.calcul);
    const donnee = emballer(enMorceaux(reponseTapee(ecrit)), RATES.reponse);
    const bonne = emballer(enMorceaux(String(attendue == null ? "" : attendue)), RATES.reponse) || listeDe(RATES.reponse);
    if (!donnee) return null;
    return [100 * rangModule + n, indexDuJour(jour), minute, activite, ...calcul, ...donnee, ...bonne];
  }

  // Une rangée lue (23 nombres) : valide, ou null. Rien n'est réparé : une
  // rangée abîmée est écartée entière.
  function rangeeValide(rangee) {
    if (!Array.isArray(rangee) || rangee.length !== RATES.taille || !rangee.every(v => Number.isInteger(v) && v >= 0 && v <= NOMBRE_RATE_MAX)) return null;
    const rangModule = Math.floor(rangee[RATES.etoile] / 100);
    const niveau = rangee[RATES.etoile] % 100;
    const id = CODES[rangModule];
    if (!id || niveau < 1 || niveau > NIVEAUX[id]) return null;
    if (rangee[RATES.jour] > JOURS_MAX) return null;
    if (rangee[RATES.minute] > MINUTE_MAX) return null;
    if (!Object.values(ACTIVITES).includes(rangee[RATES.activite])) return null;
    if (!deballer(rangee.slice(RATES.texte, RATES.donnee))) return null;
    const donnee = deballer(rangee.slice(RATES.donnee, RATES.attendue));
    const bonne = deballer(rangee.slice(RATES.attendue));
    if (!donnee || !bonne || ![...donnee, ...bonne].every(m => MORCEAUX_REPONSE.has(m))) return null;
    return rangee.slice();
  }

  // L'ordre des calculs ratés : par jour, par minute (l'ordre où ils ont
  // été faits), puis par leurs nombres (l'étoile d'abord) — le même sur tous
  // les appareils.
  function comparerRangees(x, y) {
    if (x[RATES.jour] !== y[RATES.jour]) return x[RATES.jour] - y[RATES.jour];
    if (x[RATES.minute] !== y[RATES.minute]) return x[RATES.minute] - y[RATES.minute];
    for (let i = 0; i < RATES.taille; i += 1) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  }

  // `rates` relu : des rangées valides, dans l'ordre, les 30 plus récentes.
  // Une liste qui n'est pas faite de rangées entières (un bout coupé) perd
  // sa dernière rangée incomplète.
  function rangeesDe(brut) {
    if (!Array.isArray(brut)) return [];
    const rangees = [];
    for (let i = 0; i + RATES.taille <= Math.min(brut.length, RATES.garder * RATES.taille * 4); i += RATES.taille) {
      const rangee = rangeeValide(brut.slice(i, i + RATES.taille));
      if (rangee) rangees.push(rangee);
    }
    return rangees.sort(comparerRangees).slice(-RATES.garder);
  }
  const aplatir = rangees => [].concat(...rangees);
  function normaliserRates(brut) {
    return aplatir(rangeesDe(brut));
  }

  // Deux appareils : chaque calcul raté de l'un ou de l'autre, une fois (deux
  // rangées identiques sont le même calcul, copié d'un appareil à l'autre ;
  // le même calcul raté deux fois le même jour, de la même façon, compte
  // autant de fois que sur l'appareil qui en a le plus).
  function fusionnerRates(a, b) {
    const compte = new Map();
    const tenir = rangees => {
      const ici = new Map();
      rangees.forEach(r => { const cle = r.join(","); ici.set(cle, (ici.get(cle) || 0) + 1); });
      ici.forEach((n, cle) => compte.set(cle, Math.max(compte.get(cle) || 0, n)));
    };
    tenir(rangeesDe(a));
    tenir(rangeesDe(b));
    const rangees = [];
    compte.forEach((n, cle) => { for (let k = 0; k < n; k += 1) rangees.push(cle.split(",").map(Number)); });
    return aplatir(rangees.sort(comparerRangees).slice(-RATES.garder));
  }

  // Un calcul raté : la page l'appelle à la PREMIÈRE réponse fausse à un
  // calcul (« Je ne sais pas » compris), dans « Je tente », J'apprends (hors
  // On te montre et J'écris), « Je m'entraîne encore » et Mes calculs du
  // jour. `rate` : {module, niveau, texte, ecrit, attendue, activite} ;
  // `minute` : la minute de la journée (l'horloge de l'appareil par défaut).
  // Rend le parcours (une copie), le calcul ajouté au bout ; rien ne change
  // s'il ne s'écrit pas. Rien d'autre ne bouge : ni étoile, ni séance.
  function noterRate(parcours, rate, {aujourdhui = jourLocal(), minute = minuteLocale()} = {}) {
    const copie = normaliserParcours(parcours, {aujourdhui});
    const rangee = rate && typeof rate === "object" ? rangeeDe(rate, aujourdhui, minute) : null;
    if (!rangee) return copie;
    copie.rates = aplatir(rangeesDe([...copie.rates, ...rangee]));
    return copie;
  }

  // Les calculs ratés, à lire : du plus récent au plus ancien, {module,
  // niveau, jour, minute, activite, texte, donnee, attendue}. `texte` vaut "" quand
  // le calcul n'a pas pu s'écrire, `donnee` "" pour « Je ne sais pas ».
  // (Lot V2b : un encadrement, « □ < 30/9 < □ » — ses deux entiers se
  // lisent « 3 et 4 », pas comme une fraction.)
  // Lot « décomposition en deux cases » (02/12/2026) : tout calcul à
  // plusieurs cases (hors fraction « □/□ ») garde sa réponse case par case,
  // « 7/3 » ; elle se relit dans son écriture — le côté de l'égalité qui
  // porte les cases : « 51/7 = □ + □/7 » → « 7 + 3/7 », « 31 = □ × 4 + □ »
  // → « 7 × 4 + 3 » (plus tard « 56 = □ × □ » → « 7 × 8 ») —, jamais comme
  // la fraction 7/3.
  // (Lot 4e-B1 : « □ < √17 < □ » aussi, « 4 et 5 ».)
  const ENCADREMENT_RATE = /^(?:Au dixième ?: ?)?□ < (?:\d+\/\d+|√\d+|\d+,\d+) < □$/;
  // (Lot 3e-B : « 𝑥² = 49 ; 𝑥 = □ ou 𝑥 = □ » se relit « 𝑥 = −7 ou 𝑥 =
  // 7 », « 60 partagé en 1 : 2 : 3 → □, □ et □ » se relit « 10, 20 et
  // 30 » : ce qui suit le « ; » ou la flèche.)
  function modeleDeCases(texte) {
    const t = String(texte || "").replace(/[\u00a0\u202f]/g, " ");
    const n = (t.match(/□/g) || []).length;
    if (n < 2 || /□\/□/.test(t)) return null;
    if (ENCADREMENT_RATE.test(t)) return "□ et □";
    // (Lot « la seconde complète » : un point ou un vecteur, « … ; AB⃗ : (□ ; □) »,
    // « … ; B(□ ; □) » — serré ou non au journal : se relit « (3 ; −4) ».)
    if (n === 2 && /\(□ ?; ?□\)$/.test(t)) return "(□ ; □)";
    // (Lot « la première », partie C : « … : centre (□ ; □), rayon □ » —
    // serré ou non au journal : se relit « (2 ; −3), rayon 4 ».)
    if (n === 3 && /centre ?\(□ ?; ?□\), ?rayon ?□$/u.test(t)) return "(□ ; □), rayon □";
    // (Lot « la seconde » : « |𝑥 − 3| ⩽ 2 ⟺ 𝑥 ∈ [□ ; □] », « −3𝑥 > 12 ⟺ 𝑥
    // □ □ » : ce qui suit « ⟺ ».)
    const fin = / → (.*)$/.exec(t) || / ?; ?([𝑥𝑎𝑦𝑛] = .* ou [𝑥𝑎𝑦𝑛] = .*|[𝑥𝑎𝑦𝑛] □ □)$/u.exec(t) || / ⟺ (.*)$/u.exec(t);
    if (fin && (fin[1].match(/□/g) || []).length === n) return fin[1];
    // (Lot « la première » : sans « = », ce qui suit le dernier « : » —
    // « somme 7, produit 12 : □ et □ », « racines 2 et 5 : 𝑥² □𝑥 □ ».)
    const apres = !t.includes(" = ") && / : ([^:]*)$/u.exec(t);
    if (apres && (apres[1].match(/□/g) || []).length === n) return apres[1];
    const cotes = t.split(" = ").filter(cote => (cote.match(/□/g) || []).length === n);
    return cotes.length === 1 ? cotes[0] : null;
  }
  function lireCasesRate(texte, reponse) {
    // (Un petit problème : « oui », « non », « 16 h 45 min ».)
    const duProbleme = duNoyau("reponseDuProbleme", {texte, reponse});
    if (duProbleme) return duProbleme;
    // (Lot « les mots et le choix de l'opération » : le code du bouton, 1 à
    // 4, se lit « 24 − 6 » ou « une somme ».)
    if (/^[1-4]$/.test(reponse) && / (est|\?) □$/u.test(String(texte).replace(/[\u00a0\u202f]/g, " "))) {
      const lu = /est □$/.test(texte) ? ["", "une somme", "une différence", "un produit", "un quotient"][Number(reponse)] : duNoyau("operationDe", {texte, code: Number(reponse)});
      if (lu) return lu;
    }
    // (Lot « les manques du collège » : comparer, « 3,5 □ 3,45 » — le code,
    // 1, 5 ou 3, se lit < = >, comme CORE.SENS_DE_CASE.)
    // (« 3,4 < □ < 3,5 » : la case reçoit un nombre, pas un signe.)
    if (/^[^□=≈⟺;:→𝑥<>⩽⩾]+ □ [^□=≈⟺;:→𝑥<>⩽⩾]+$/u.test(String(texte)) && !/ de /.test(String(texte)) && /^[135]$/.test(reponse)) return ["", "<", "⩽", ">", "⩾", "="][Number(reponse)];
    // (Lot « la première », partie C : « cos(π/3) = □ » — le code, 1 à 5,
    // se lit 0, 1/2, √2/2, √3/2, 1, avec « − » s'il est négatif, comme
    // CORE.trigoLu.)
    if (/^(cos|sin)\([^()]*\) = □$/u.test(String(texte).replace(/[\u00a0\u202f]/g, " ")) && /^[−-]?[1-5]$/.test(reponse)) {
      const n = Number(reponse.replace("−", "-"));
      return `${n < 0 ? "−" : ""}${["", "0", "1/2", "√2/2", "√3/2", "1"][Math.abs(n)]}`;
    }
    // (Lot « les étoiles qui manquent » : « 𝑥 + 𝑥 = □ » — le code, 6 et
    // plus, se lit 𝑥, 2𝑥, 3𝑥, 4𝑥, 𝑥², 𝑥³, comme CORE.trigoLu.)
    if (/^(?=[^=]*[𝑥𝑎𝑦𝑛])(?:(?:L[ea] (?:double|carré|triple|moitié) de|Le nombre qui (?:suit|précède)) [𝑥𝑎𝑦𝑛]|(?:\d?[𝑥𝑎𝑦𝑛]²?|\d)(?: [+−×] (?:\d?[𝑥𝑎𝑦𝑛]²?|\d))+) = □$/u.test(String(texte).replace(/[\u00a0\u202f]/g, " ")) && /^\d+$/.test(reponse)) {
      const n = Number(reponse) - 6;
      // (Lot « les cas du brevet » : après « + » et « − », la moitié, le
      // suivant, le précédent.)
      if (n >= 26) { const q = ["𝑥", "𝑎", "𝑦", "𝑛"][Math.floor((n - 26) / 3)]; return q ? [`${q}/2`, `${q} + 1`, `${q} − 1`][(n - 26) % 3] : reponse; }
      const l = ["𝑥", "𝑎", "𝑦", "𝑛"][Math.floor(n / 6)];
      return n >= 0 && l ? [l, `2${l}`, `3${l}`, `4${l}`, `${l}²`, `${l}³`][n % 6] : reponse;
    }
    const modele = modeleDeCases(texte);
    if (!modele || !/^[\d,−]*(\/[\d,−]*)+$/.test(reponse) || /^\/*$/.test(reponse)) return reponse;
    const morceaux = reponse.split("/");
    let i = 0;
    // (Lot « plages de tête » : le signe dans la case — « □𝑥 □ » se lit
    // « −9𝑥 − 2 », « 12 − 8𝑥 », « −6𝑥 + 6 ». Une case collée à un terme,
    // sans opérateur devant, comme CORE.caseSignee.)
    // (Lot « la seconde » : la case du sens, « 𝑥 □ □ » — son code, 1 à 4,
    // se lit < ⩽ > ⩾, comme CORE.SENS_DE_CASE ; le nombre, sans « + ».)
    const sens = /^[𝑥𝑎𝑦𝑛] □ □$/u.test(modele);
    return modele.replace(/□/g, (tout, place) => {
      const rang = i;
      const m = String(morceaux[i++] || "").replace(/^-/, "−");
      if (!m) return "?";
      // (Lot « heures et durées » : « 9 h 05 », les minutes à deux chiffres.)
      if (rang === 1 && modele.replace(/\u00a0/g, " ") === "□ h □") return m.padStart(2, "0");
      if (sens) return rang === 0 ? (["", "<", "⩽", ">", "⩾"][Number(m)] || "?") : m;
      if (!/[\d𝑥𝑎𝑦𝑛²³□)]\s+$/u.test(modele.slice(0, place))) return m;
      return m.startsWith("−") ? `− ${m.slice(1)}` : `+ ${m}`;
    });
  }
  function ratesDe(brut) {
    return rangeesDe(brut).reverse().map(r => {
      const etoileLue = `${CODES[Math.floor(r[RATES.etoile] / 100)]}-${r[RATES.etoile] % 100}`;
      const garde = enLong(duJournal(ecrireMorceaux(deballer(r.slice(RATES.texte, RATES.donnee))), etoileLue), etoileLue);
      const texte = /^P\d+;/.test(garde) ? duNoyau("problemeEntier", garde) || "" : /^H\d+;/.test(garde) ? duNoyau("dureeEntiere", garde) || "" : espacer(garde, `${CODES[Math.floor(r[RATES.etoile] / 100)]}-${r[RATES.etoile] % 100}`);
      return {
        module: CODES[Math.floor(r[RATES.etoile] / 100)],
        niveau: r[RATES.etoile] % 100,
        jour: ajouterJours(JOUR_ZERO, r[RATES.jour]),
        minute: r[RATES.minute],
        activite: r[RATES.activite],
        texte,
        donnee: lireCasesRate(texte, ecrireMorceaux(deballer(r.slice(RATES.donnee, RATES.attendue)))),
        attendue: lireCasesRate(texte, ecrireMorceaux(deballer(r.slice(RATES.attendue))))
      };
    });
  }

  // -------------------------------------------------- le journal des étoiles
  //
  // Lot « journal des étoiles » (13/12/2026, version 25 ; lot 1 de la vue
  // prof, ordre choisi par Gwenaël le 13/12 : « on suit Fable ») : ce qui
  // est arrivé à chaque étoile, jour par jour, toute l'année — pour que la
  // fiche du professeur dise QUELLES étoiles ont été gagnées, perdues ou
  // ratées tel jour (avant : `w` ne gardait que le DERNIER geste, une perte
  // s'effaçait au regain). Les retours RÉUSSIS ne sont pas notés (3 gestes
  // sur 5, rien à en dire ; la séance les compte déjà).
  // `gestes` : une liste d'entiers. Un JOUR s'écrit une fois, devant ses
  // gestes : GESTES.jour + son numéro (celui de `w` : 0 le 01/01/2026, 7 810
  // au plus) ; un GESTE : l'étoile × 8 + son code, l'étoile numérotée comme
  // dans les calculs ratés (100 × le rang du module + le niveau). Un geste
  // vaut au plus 599 999, une marque de 600 000 à 807 810, un jour au moins
  // 900 000 : rien ne se confond, et
  // tout reste sous le million que le serveur accepte.
  // Dans un jour, les gestes sont rangés par code, puis par étoile : l'ordre
  // est le même sur tous les appareils (la fusion ne fait jamais d'aller-
  // retour), et il se lit dans le bon sens (un « Je tente » raté avant le
  // gain, une perte avant le regain). 2 000 nombres au plus : au-delà, les
  // jours les plus anciens partent, un jour entier à la fois.
  // Relecture de Codex du 14/12, point 4 : le dernier jour PARTI est retenu,
  // en tête de la liste (GESTES.coupe + son numéro, 800 000 à 807 810 : ni
  // un geste, ni un jour). Un jour parti ne revient plus, même d'une vieille
  // copie qui l'avait encore en entier ou en partie : sans cette marque, la
  // réunion de trois copies dépendait de leur ordre (un jour coupé d'un côté,
  // revenu avec un seul de ses gestes de l'autre).
  // Point 7 : un jour ILLISIBLE (900 000 et plus, mais au-delà du dernier
  // jour possible — le serveur le laisse passer tel quel) interrompt la
  // lecture jusqu'au jour lisible suivant : ses gestes ne glissent jamais
  // sur le jour d'avant.
  // 2e relecture de Codex (14/12), point 5 : la marque ne se lit qu'en TÊTE
  // de la liste, une fois. Ailleurs, c'est une valeur isolée : écartée seule,
  // elle n'efface rien. (De 600 000 à 799 999 : rien — écarté seul.)
  // Point 6 : un nombre d'un million ou plus se lit comme un jour illisible
  // (le serveur en fait 907 811, un jour illisible lui aussi, au lieu de 0) :
  // la lecture directe et celle qui passe par le serveur donnent la même
  // chose. 0 (un geste abîmé) reste écarté seul.
  const GESTES = Object.freeze({garder: 2000, jour: 900000, coupe: 800000, base: 8,
    tenteRate: 1, arrete: 2, rateRetour: 3, partie: 4, gagneeTente: 5, gagneeApprends: 6, regagnee: 7});
  const NOMS_GESTES = Object.freeze(["", "tenteRate", "arrete", "rateRetour", "partie", "gagneeTente", "gagneeApprends", "regagnee"]);
  // (Sous la marque : 95 modules aujourd'hui, un geste reste sous 80 000.)
  const GESTE_MAX = Math.min((ETOILE_RATE_MAX + 1) * GESTES.base - 1, 599999);
  function etoileDeGeste(nombre) {
    const etoile = Math.floor(nombre / GESTES.base);
    const id = CODES[Math.floor(etoile / 100)];
    const niveau = etoile % 100;
    return id && niveau >= 1 && niveau <= NIVEAUX[id] ? {module: id, niveau} : null;
  }
  // Les jours d'une liste `gestes` : [{jour (numéro), gestes: [nombres]}],
  // dans l'ordre des jours, chaque jour une fois, ses gestes rangés. Ce qui
  // ne se lit pas (un geste avant tout jour, une étoile inconnue, un code
  // hors de 1 à 7, une valeur qui n'est pas un entier) est écarté seul.
  function joursDeGestes(brut) {
    return lireGestes(brut).jours;
  }
  // {jours, coupe} — `coupe`, le dernier jour parti (-1 : aucun ; les jours
  // jusqu'à lui, compris, ne sont pas lus).
  function marqueDe(v) {
    if (!Number.isInteger(v) || v < GESTES.coupe || v >= GESTES.jour) return null;
    const jour = v - GESTES.coupe;
    return {jour: jour <= JOURS_MAX ? jour : -1};
  }
  function lireGestes(brut) {
    const parJour = new Map();
    let jour = null;
    let coupe = -1;
    const liste = Array.isArray(brut) ? brut.slice(0, GESTES.garder * 4) : [];
    let debut = 0;
    while (debut < liste.length && marqueDe(liste[debut])) {
      if (coupe < 0) coupe = marqueDe(liste[debut]).jour;
      debut += 1;
    }
    liste.slice(debut).forEach(v => {
      if (marqueDe(v)) return;
      if (!Number.isInteger(v) || v < 0) return;
      if (v >= GESTES.jour) {
        jour = v - GESTES.jour <= JOURS_MAX ? v - GESTES.jour : null;
        return;
      }
      const code = v % GESTES.base;
      if (jour === null || jour <= coupe || v > GESTE_MAX || code < 1 || code >= NOMS_GESTES.length || !etoileDeGeste(v)) return;
      if (!parJour.has(jour)) parJour.set(jour, []);
      parJour.get(jour).push(v);
    });
    return {jours: [...parJour.keys()].sort((x, y) => x - y).map(j => ({jour: j, gestes: rangerGestes(parJour.get(j))})), coupe};
  }
  function rangerGestes(liste) {
    return liste.slice().sort((x, y) => (x % GESTES.base) - (y % GESTES.base) || x - y);
  }
  // Les jours, remis en liste : les plus anciens partent (entiers) tant que
  // la liste dépasse `garder` — la marque du dernier jour parti comprise, en
  // tête ; chaque jour qui part avance la marque. Un jour seul trop long
  // (près de 2 000 gestes en un jour : jamais en jouant) garde ses derniers
  // gestes rangés, sans avancer la marque.
  function ecrireGestes(jours, coupe = -1) {
    const morceaux = jours.filter(j => j.gestes.length && j.jour > coupe).map(j => ({jour: j.jour, liste: [GESTES.jour + j.jour, ...j.gestes]}));
    let total = morceaux.reduce((n, m) => n + m.liste.length, 0);
    const marque = () => (coupe >= 0 ? 1 : 0);
    while (morceaux.length > 1 && total + marque() > GESTES.garder) {
      const parti = morceaux.shift();
      total -= parti.liste.length;
      coupe = Math.max(coupe, parti.jour);
    }
    if (morceaux.length && total + marque() > GESTES.garder) morceaux[0].liste = [morceaux[0].liste[0], ...morceaux[0].liste.slice(1).slice(-(GESTES.garder - 1 - marque()))];
    return [].concat(coupe >= 0 ? [GESTES.coupe + coupe] : [], ...morceaux.map(m => m.liste));
  }
  function normaliserGestes(brut) {
    const {jours, coupe} = lireGestes(brut);
    return ecrireGestes(jours, coupe);
  }
  // Un geste de plus, sur l'étoile `index` (0 = le niveau 1) du module `id`.
  function noterGeste(copie, id, index, aujourdhui, code) {
    const rang = CODES.indexOf(id);
    if (rang < 0 || !Number.isInteger(code) || code < 1 || code >= NOMS_GESTES.length) return;
    const jour = indexDuJour(aujourdhui);
    const {jours, coupe} = lireGestes(copie.gestes);
    // (Un jour déjà parti — une horloge revenue en arrière de plusieurs
    // mois : rien n'est noté.)
    if (jour <= coupe) return;
    let ici = jours.find(j => j.jour === jour);
    if (!ici) { ici = {jour, gestes: []}; jours.push(ici); jours.sort((x, y) => x.jour - y.jour); }
    ici.gestes = rangerGestes([...ici.gestes, (rang * 100 + index + 1) * GESTES.base + code]);
    copie.gestes = ecrireGestes(jours, coupe);
  }
  // Deux appareils : jour par jour, chaque geste autant de fois que sur
  // l'appareil qui en a le plus (le même geste sur les deux n'est pas
  // doublé ; deux « Je tente » ratés le même jour SUR LE MÊME APPAREIL
  // restent deux). Le résultat ne dépend pas de l'ordre des deux appareils,
  // ni (marque du dernier jour parti : la plus récente des deux) de l'ordre
  // dans lequel trois copies se réunissent.
  // Limite connue (relecture de Codex, point 9) : le même « Je tente » raté
  // une fois sur CHACUN de deux appareils hors ligne, le même jour, ne compte
  // qu'une fois — on ne distingue pas « la même copie reçue deux fois » de
  // « la même chose faite deux fois ». La fiche lit donc des gestes VUS, pas
  // un compte exact ; le lot 2 en tient compte.
  function fusionnerGestes(a, b) {
    const jours = new Map();
    const la = lireGestes(a);
    const lb = lireGestes(b);
    const coupe = Math.max(la.coupe, lb.coupe);
    [la.jours, lb.jours].forEach(liste => liste.forEach(({jour, gestes}) => {
      const ici = new Map();
      gestes.forEach(g => ici.set(g, (ici.get(g) || 0) + 1));
      const compte = jours.get(jour) || new Map();
      ici.forEach((n, g) => compte.set(g, Math.max(compte.get(g) || 0, n)));
      jours.set(jour, compte);
    }));
    return ecrireGestes([...jours.keys()].sort((x, y) => x - y).map(jour => {
      const gestes = [];
      jours.get(jour).forEach((n, g) => { for (let k = 0; k < n; k += 1) gestes.push(g); });
      return {jour, gestes: rangerGestes(gestes)};
    }), coupe);
  }
  // Le journal des étoiles, à lire : du jour le plus récent au plus ancien ;
  // dans un jour, l'ordre rangé. {jour, module, niveau, quoi} — `quoi` :
  // tenteRate, arrete, rateRetour, partie, gagneeTente, gagneeApprends,
  // regagnee.
  function gestesDe(brut) {
    const lus = [];
    joursDeGestes(brut).reverse().forEach(({jour, gestes}) => gestes.forEach(g => {
      lus.push({jour: ajouterJours(JOUR_ZERO, jour), ...etoileDeGeste(g), quoi: NOMS_GESTES[g % GESTES.base]});
    }));
    return lus;
  }

  // ------------------------------------------------- le carnet de l'année
  //
  // Lot « le carnet de l'année » (17/12/2026 ; lot 2 du suivi sur l'année,
  // proposition validée par Gwenaël le 15/12), version 30. Les séances ne
  // gardent que les 60 dernières, les jours de travail les 60 derniers :
  // chez un élève qui vient tous les jours, novembre sortait en janvier. Le
  // carnet garde, pour chacun des 300 derniers jours de travail, ce que la
  // fiche du professeur montre d'un jour : ses minutes, ses calculs du jour
  // faits, et justes. Quatre nombres par jour, à plat, dans l'ordre des
  // jours : [le numéro du jour + 1 (1 le 01/01/2026, comme RATES.jour, plus
  // un : une rangée de zéros n'est pas un jour), les minutes (-1 : pas
  // connues), les calculs, les justes].
  //
  // Il ne se note pas : il se RECOPIE. À chaque relecture (normaliserParcours),
  // chaque jour prend le plus grand de ce qu'il avait et de ce que disent les
  // séances gardées (la somme des séances finies de ce jour, plus la séance
  // ouverte si elle a fait quelque chose) ; un jour de `jours` sans séance y
  // entre sans minutes. Rien ne compte deux fois, rien ne se perd quand une
  // séance sort des 60 : le jour reste au carnet. Réunir deux carnets : jour
  // par jour, le plus grand de chaque nombre ; puis les 300 jours les plus
  // récents (l'oubli par la date seule : le même résultat dans tous les
  // ordres). Le carnet ne touche pas aux séances (la règle des séances,
  // mise de côté le 14/12) : deux appareils le même jour, chacun sa séance
  // que l'autre n'a pas encore vue, comptent pour le plus grand des deux
  // tant que leurs séances ne sont pas réunies — le prix de la simplicité.
  const CARNET = Object.freeze({taille: 4, jour: 0, minutes: 1, calculs: 2, justes: 3});

  // Une liste reçue → une Map numéro du jour (+ 1) → [minutes, calculs,
  // justes]. Une rangée abîmée (un nombre hors bornes, une rangée coupée
  // en bout de liste) est écartée seule.
  function lireCarnet(liste, dans = new Map()) {
    if (!Array.isArray(liste)) return dans;
    const S = SEUILS.carnet;
    for (let k = 0; k + CARNET.taille <= liste.length; k += CARNET.taille) {
      const [jour, minutes, calculs, justes] = liste.slice(k, k + CARNET.taille);
      const ok = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
      if (!ok(jour, 1, JOURS_MAX + 1) || !ok(minutes, -1, S.minutes) || !ok(calculs, 0, S.calculs) || !ok(justes, 0, S.calculs)) continue;
      garderAuCarnet(dans, jour, minutes, calculs, justes);
    }
    return dans;
  }
  function garderAuCarnet(carnet, jour, minutes, calculs, justes) {
    const avant = carnet.get(jour);
    carnet.set(jour, avant ? [Math.max(avant[0], minutes), Math.max(avant[1], calculs), Math.max(avant[2], justes)] : [minutes, calculs, justes]);
  }
  // La Map → la liste rangée : les 300 jours les plus récents, du plus
  // ancien au plus récent ; jamais plus de justes que de calculs.
  function ecrireCarnet(carnet) {
    const liste = [];
    [...carnet.keys()].sort((x, y) => x - y).slice(-SEUILS.carnet.garder).forEach(jour => {
      const [minutes, calculs, justes] = carnet.get(jour);
      liste.push(jour, minutes, calculs, Math.min(justes, calculs));
    });
    return liste;
  }
  function normaliserCarnet(liste) {
    return ecrireCarnet(lireCarnet(liste));
  }
  function fusionnerCarnets(a, b) {
    return ecrireCarnet(lireCarnet(b, lireCarnet(a)));
  }

  // Le carnet `liste`, complété par ce que `parcours` (normalisé, sauf le
  // carnet) garde des séances et des jours.
  function completerCarnet(parcours, liste) {
    const carnet = lireCarnet(liste);
    const S = SEUILS.carnet;
    const duJour = new Map(); // date → {minutes (-1 : aucune connue), calculs, justes}
    const ajouter = (date, minutes, calculs, justes) => {
      const d = duJour.get(date) || {minutes: -1, calculs: 0, justes: 0};
      if (minutes >= 0) d.minutes = Math.max(0, d.minutes) + minutes;
      if (calculs >= 0) d.calculs += calculs;
      if (justes >= 0) d.justes += justes;
      duJour.set(date, d);
    };
    const [iCalculs, iJustes, iMinutes] = ["calculs", "justes", "minutes"].map(champ => JOURNAL.indexOf(champ));
    pairesDe(parcours).forEach(({jour, entree}) => ajouter(jour, entree[iMinutes], entree[iCalculs], entree[iJustes]));
    // La séance ouverte, si elle a fait quelque chose (ses minutes comme à
    // sa fermeture, fermer).
    const ouverte = parcours.seance;
    if (ouverte.jour && ouverte.p[PLAN.ouverte] === 1 && seanceAFaitQuelqueChose(ouverte)) {
      const secondes = ouverte.j[EN_COURS.secondes];
      ajouter(ouverte.jour, secondes ? Math.max(1, Math.min(SEUILS.journal.minutes, Math.round(secondes / 60))) : 0,
        ouverte.j[EN_COURS.calculs], ouverte.j[EN_COURS.justes]);
    }
    parcours.jours.forEach(date => { if (!duJour.has(date)) ajouter(date, -1, 0, 0); });
    duJour.forEach((d, date) => {
      const jour = ecartJours(JOUR_ZERO, date) + 1;
      if (jour < 1 || jour > JOURS_MAX + 1) return;
      garderAuCarnet(carnet, jour, Math.min(S.minutes, d.minutes), Math.min(S.calculs, d.calculs), Math.min(S.calculs, d.justes));
    });
    return ecrireCarnet(carnet);
  }

  // Le carnet, à lire : {jour, minutes (null : pas connues), calculs,
  // justes}, du jour le plus ancien au plus récent.
  function carnetDe(liste) {
    const lus = [];
    lireCarnet(liste).forEach(([minutes, calculs, justes], jour) => lus.push({jour: ajouterJours(JOUR_ZERO, jour - 1), minutes: minutes >= 0 ? minutes : null, calculs, justes: Math.min(justes, calculs)}));
    return lus.sort((x, y) => (x.jour < y.jour ? -1 : x.jour > y.jour ? 1 : 0)).slice(-SEUILS.carnet.garder);
  }

  // ------------------------------------------------------ Je fais le point
  //
  // Lot « Je fais le point » (19/12/2026 ; planches O-1 et P-2, validées par
  // Gwenaël le 19/12), version 32. L'élève se lance lui-même un point : 10,
  // 20 ou 30 calculs sans aide, tirés dans toutes ses étoiles gagnées ou
  // dans ses étoiles d'une ceinture. Rien ne se gagne ni ne se perd ; on
  // garde seulement le point lui-même, pour ses derniers scores et pour la
  // fiche du professeur. Six nombres par point, à plat, suivant le modèle
  // commun de fusion (AGENTS.md, « Fusion des données ») : [son identifiant
  // (tiré au début, 1 à 999 999), son ordre (le plus grand connu + 1), le
  // numéro de son jour + 1 (1 le 01/01/2026, comme le carnet), sur quoi (0 :
  // toutes ses étoiles ; 1 à 11 : ses étoiles de cet étage), ses justes, ses
  // calculs]. L'ordre du temps : l'ordre, puis l'identifiant — jamais le
  // jour. Réunir : union par identifiant (deux vues du même point : le plus
  // de calculs, puis le plus de justes, puis le plus petit ordre) ; puis les
  // 20 derniers dans l'ordre du temps. On NE resserre PAS les ordres à la
  // borne des entiers, sinon une vieille copie ferait revenir, et passer
  // devant, un point déjà chassé (relecture Codex du 19/12) : arrivé à la
  // borne, on ne note plus de point (debutPoint). Un million de points ne
  // se fait pas : seule une donnée abîmée y mène.
  const POINTS = Object.freeze({taille: 6, id: 0, ordre: 1, jour: 2, sur: 3, justes: 4, calculs: 5, max: 999999, etages: 11});

  // Une liste reçue → une Map identifiant → rangée. Une rangée abîmée est
  // écartée seule.
  function lirePoints(liste, dans = new Map()) {
    if (!Array.isArray(liste)) return dans;
    const P = POINTS;
    const ok = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
    for (let k = 0; k + P.taille <= liste.length; k += P.taille) {
      const r = liste.slice(k, k + P.taille);
      if (!ok(r[P.id], 1, P.max) || !ok(r[P.ordre], 1, P.max) || !ok(r[P.jour], 1, JOURS_MAX + 1) || !ok(r[P.sur], 0, P.etages)
        || !SEUILS.points.calculs.includes(r[P.calculs]) || !ok(r[P.justes], 0, r[P.calculs])) continue;
      const avant = dans.get(r[P.id]);
      if (!avant || meilleurPoint(r, avant) === r) dans.set(r[P.id], r);
    }
    return dans;
  }
  // Deux vues du même point : la plus avancée, puis un choix fixe (le même
  // dans les deux sens).
  function meilleurPoint(x, y) {
    const P = POINTS;
    if (x[P.calculs] !== y[P.calculs]) return x[P.calculs] > y[P.calculs] ? x : y;
    if (x[P.justes] !== y[P.justes]) return x[P.justes] > y[P.justes] ? x : y;
    if (x[P.ordre] !== y[P.ordre]) return x[P.ordre] < y[P.ordre] ? x : y;
    return x.join(",") <= y.join(",") ? x : y;
  }
  const avantPoint = (x, y) => x[POINTS.ordre] - y[POINTS.ordre] || x[POINTS.id] - y[POINTS.id];
  // La Map → la liste rangée : dans l'ordre du temps, les 20 derniers.
  function ecrirePoints(points) {
    const rangees = [...points.values()].sort(avantPoint).slice(-SEUILS.points.garder);
    return [].concat(...rangees.map(r => [...r]));
  }
  function normaliserPoints(liste) {
    return ecrirePoints(lirePoints(liste));
  }
  function fusionnerPoints(a, b) {
    return ecrirePoints(lirePoints(b, lirePoints(a)));
  }

  // Un point qui COMMENCE : son identifiant, son ordre et son jour, tirés au
  // lancement (modèle commun : un point commencé avant minuit reste de son
  // jour ; une fusion pendant le jeu ne le fait pas passer devant un point
  // venu d'ailleurs). `alea` (entre 0 et 1) tire l'identifiant. Null si le
  // jour est illisible.
  function debutPoint(parcours, {aujourdhui = jourLocal(), alea = null} = {}) {
    const jour = dateOuNull(aujourdhui);
    const numero = jour ? ecartJours(JOUR_ZERO, jour) + 1 : 0;
    if (!Number.isInteger(numero) || numero < 1 || numero > JOURS_MAX + 1) return null;
    const lus = lirePoints(parcours && parcours.points);
    const tirage = typeof alea === "number" && alea >= 0 && alea < 1 ? alea : Math.random();
    // (À la borne des entiers, plus de point : un nouveau ne pourrait pas
    // passer après les autres — 3e relecture Codex du 19/12. Un million de
    // points ne se fait pas : seule une donnée abîmée y mène.)
    const ordre = 1 + [...lus.values()].reduce((haut, r) => Math.max(haut, r[POINTS.ordre]), 0);
    if (ordre > POINTS.max) return null;
    let id = 1 + Math.floor(tirage * POINTS.max);
    while (lus.has(id)) id = id % POINTS.max + 1;
    return {id, ordre, jour: numero};
  }

  // Un point fini, noté dans une copie du parcours, avec ce que `debutPoint`
  // a tiré au lancement (`debut` ; sans lui, tiré maintenant). `sur` : 0
  // (toutes ses étoiles) ou l'étage. Un point illisible ne change rien.
  function noterPoint(parcours, {sur = 0, justes = 0, calculs = 0, debut = null} = {}, {aujourdhui = jourLocal(), alea = null} = {}) {
    const ok = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
    const d = debut || debutPoint(parcours, {aujourdhui, alea});
    if (!d || !ok(d.id, 1, POINTS.max) || !ok(d.ordre, 1, POINTS.max) || !ok(d.jour, 1, JOURS_MAX + 1)
      || !ok(sur, 0, POINTS.etages) || !SEUILS.points.calculs.includes(calculs) || !ok(justes, 0, calculs)) return parcours;
    const copie = cloner(parcours);
    const lus = lirePoints(copie.points);
    const rangee = [d.id, d.ordre, d.jour, sur, justes, calculs];
    const avant = lus.get(d.id);
    lus.set(d.id, avant ? meilleurPoint(rangee, avant) : rangee);
    copie.points = ecrirePoints(lus);
    return copie;
  }

  // Les points, à lire : {jour, sur (0 : toutes ses étoiles ; sinon
  // l'étage), justes, calculs}, du plus ancien au plus récent.
  function pointsFaits(liste) {
    const P = POINTS;
    return [...lirePoints(liste).values()].sort(avantPoint).slice(-SEUILS.points.garder)
      .map(r => ({jour: ajouterJours(JOUR_ZERO, r[P.jour] - 1), sur: r[P.sur], justes: r[P.justes], calculs: r[P.calculs]}));
  }

  // ---------------------------------------------- ce que lit le professeur
  //
  // Lot 2b (31/10/2026) : la page « Ma classe » de suivi.mathsgo.re et la
  // tuile de Mon espace lisent un parcours par cette fonction, et par elle
  // seule. Elle rend ce qu'on affiche, jamais un texte : les noms viennent
  // de defi_calcul_core.js, côté page. Lot K1 : la FORME de la réponse ne
  // change pas (le nouvel affichage du professeur est le lot K2) ; ce
  // qu'elle dit suit la carte.
  //
  // L'état d'une étoile, tel que le professeur le voit :
  //   gris    pas gagnée (à gagner, ou fermée) ;
  //   route   gagnée, en route (boîtes 1 à 3) ;
  //   su      solide (boîtes 4 à 7) ;
  //   revoir  à regagner (gagnée un jour, perdue à un retour), ou gagnée
  //           avec un retour raté ;
  //   classe  « à voir en classe » : J'apprends arrêté 3 fois, ou perdue 3
  //           fois (tant qu'elle n'est pas redevenue solide).
  function etatCompetence(ligne, index) {
    if (aVoirEnClasse(ligne, index)) return "classe";
    if (!ligne.b[index]) return ligne.d[index] ? "revoir" : "gris";
    if (ligne.x[index] & X_RATE) return "revoir";
    return ligne.b[index] >= SEUILS.revision.su ? "su" : "route";
  }

  // Lot K2 « le professeur » (28/11/2026) — l'état d'une étoile dans la
  // GRILLE de la page du professeur (« Où en est chacun »), en sept cases :
  //   tenu    gagnée, et elle a réussi un retour (retourReussi) ;
  //   gagnee  gagnée, pas encore de retour réussi ;
  //   rate    gagnée, ratée à son dernier retour (elle revient le lendemain) ;
  //   perdue  gagnée un jour, partie au 2e retour raté de suite : à regagner ;
  //   essai   essayée (« Je tente » raté, ou J'apprends arrêté), pas gagnée ;
  //   classe  « à voir en classe » (aVoirEnClasse) ;
  //   vide    rien de fait.
  // Les états d'avant (etatCompetence : su, route…) restent ceux de la tuile
  // de Mon espace et de resumeSuivi.
  function etatGrille(ligne, index) {
    if (aVoirEnClasse(ligne, index)) return "classe";
    if (ligne.b[index]) {
      if (ligne.x[index] & X_RATE) return "rate";
      return retourReussi(ligne, index) ? "tenu" : "gagnee";
    }
    if (ligne.d[index]) return "perdue";
    if (ligne.r[index] || ligne.ar[index]) return "essai";
    return "vide";
  }

  // « A réussi un retour » : l'étoile est montée au-dessus de sa boîte
  // d'entrée. Gagnée du premier coup à « Je tente », elle est entrée en
  // boîte 4 (SEUILS.revision.duPremierCoup) et sa date « solide » `s` est
  // celle du gain `d` : il faut la boîte 5. Sinon (J'apprends, « Je tente »
  // après un raté, regagnée après une perte) elle est entrée en boîte 2
  // (SEUILS.revision.entree) : il faut la boîte 3. (La passe 1 de K2 disait
  // « dès la boîte 2 » : c'est la boîte d'entrée elle-même, corrigé.) Une
  // étoile perdue puis regagnée (`pe`) est rentrée en boîte 2, même si sa
  // première fois était du premier coup. Un retour raté la fait descendre
  // d'une boîte : un retour réussi après un raté la ramène à sa boîte
  // d'entrée, sans compter comme « tenu » — c'est voulu, elle n'a pas encore
  // tenu dans le temps.
  function retourReussi(ligne, index) {
    const boite = ligne.b[index];
    if (!boite) return false;
    const duPremierCoup = Boolean(ligne.s[index]) && ligne.s[index] === ligne.d[index] && !ligne.pe[index];
    return boite > (duPremierCoup ? SEUILS.revision.duPremierCoup : SEUILS.revision.entree);
  }

  function resumeProf(brut, carte, aujourdhui = jourLocal(), {depart = 1, palier = SEUILS.seance.paliers} = {}) {
    const parcours = normaliserParcours(brut, {aujourdhui});
    const lisible = Boolean(brut && typeof brut === "object") && !tropRecente(brut);
    const compte = compter(parcours, carte);
    // Le même compte sur les seuls modules construits : ce que l'appli
    // propose aujourd'hui (la page du professeur compte là-dessus ; la tuile
    // et l'accueil de l'élève, sur toute la carte).
    const carteOuverte = normaliserCarte(carte);
    const ouvert = compter(parcours, {modules: carteOuverte.modules.filter(fiche => fiche.construit), ordre: carteOuverte.ordre});
    const modules = [];
    const revoir = [];
    normaliserCarte(carte).modules.filter(fiche => Object.prototype.hasOwnProperty.call(NIVEAUX, fiche.id)).forEach(fiche => {
      const ligne = ligneDe(parcours, fiche.id);
      const etats = ligne.b.map((_, index) => etatCompetence(ligne, index));
      const paliers = ligne.b.map((_, index) => palierDe(carte, fiche.id, index + 1));
      modules.push({
        id: fiche.id,
        construit: Boolean(fiche.construit),
        niveaux: NIVEAUX[fiche.id],
        etats,
        paliers,
        boites: ligne.b.slice(),
        // Toutes les étoiles du module sont solides.
        su: paliers.some(Boolean) && ligne.b.every((boite, index) => !paliers[index] || boite >= SEUILS.revision.su),
        vu: ligne.vu,
        // Le jour où chaque étoile a été gagnée pour la première fois, et
        // celui où elle est devenue solide (null : pas connu).
        entrees: ligne.d.slice(),
        sues: ligne.s.slice(),
        // Lot K1 (pour la page du professeur du lot K2) : combien de fois
        // chaque étoile a été perdue.
        perdues: ligne.pe.slice(),
        // Lot K2 « le professeur » : ce que la page lit, étoile par étoile.
        // `tentes` : les « Je tente » ratés (0 à 2) ; `tenteLe` : le jour du
        // dernier, tant que l'étoile n'est pas gagnée (null sinon) ;
        // `arrets` : les J'apprends arrêtés (0 à 9) ; `rate` : 1 si le
        // dernier retour est raté ; `retours` : 1 si elle a réussi un retour
        // (retourReussi) ; `grille` : son état dans la grille (etatGrille) ;
        // `echeances` : le jour où elle revient (null : pas dans les boîtes,
        // ou pas d'attente).
        tentes: ligne.r.slice(),
        tenteLe: ligne.r.map((r, index) => (r && !ligne.b[index] ? ligne.q[index] : null)),
        arrets: ligne.ar.map((_, index) => arretsDe(ligne, index)),
        // `types` : les marques de ses types ("ok", "revoir", null).
        types: ligne.m.map(nombre => compteursDe(nombre).map(lireMarque)),
        rate: ligne.x.map(x => (x & X_RATE ? 1 : 0)),
        retours: ligne.b.map((_, index) => (retourReussi(ligne, index) ? 1 : 0)),
        grille: ligne.b.map((_, index) => etatGrille(ligne, index)),
        echeances: ligne.e.slice()
      });
      etats.forEach((etat, index) => {
        if (etat !== "revoir" && etat !== "classe") return;
        const attend = enAttente(ligne, index, aujourdhui);
        revoir.push({
          module: fiche.id, niveau: index + 1, etat,
          deCote: attend,
          echeance: ligne.e[index],
          // À regagner ou à apprendre : l'étoile n'est pas tenue.
          apprends: !ligne.b[index],
          echecs: ligne.pe[index],
          entrainee: false,
          // Jamais gagnée — J'apprends arrêté 3 fois ; le jour où elle se
          // rejoue (null : elle se joue déjà).
          pasApprise: !ligne.b[index] && !ligne.d[index],
          retour: attend ? ligne.e[index] : null
        });
      });
    });
    // Les causes d'erreur, par module, les plus fréquentes d'abord (c est un
    // compte depuis le début : le serveur n'a pas de semaine).
    const causes = [];
    Object.keys(parcours.modules).forEach(id => {
      Object.keys(parcours.modules[id].c).forEach(cause => causes.push({module: id, cause: Number(cause), n: parcours.modules[id].c[cause]}));
    });
    causes.sort((p, q) => q.n - p.n || p.module.localeCompare(q.module) || p.cause - q.cause);
    // Les séances : cette semaine (depuis lundi), les 4 dernières semaines
    // (28 jours), et les jours de cette semaine où il y en a eu.
    const lundi = lundiDe(aujourdhui);
    const depuis = ajouterJours(aujourdhui, -27);
    const seances = parcours.seances.filter(jour => jour <= aujourdhui);
    const joursSemaine = [...new Set(seances.filter(jour => jour >= lundi))];
    const dernier = seances.length ? seances[seances.length - 1] : null;
    const vus = Object.keys(parcours.modules).map(id => parcours.modules[id].vu).filter(Boolean).sort();
    const rates = ratesDe(parcours.rates);
    const finies = pairesDe(parcours).map(({jour, entree}) => {
      const ligne = {jour};
      JOURNAL.forEach((champ, index) => { if (champ !== "numero") ligne[champ] = entree[index] >= 0 ? entree[index] : null; });
      return ligne;
    });
    return {
      lisible,
      // (Correctif V3 après Codex, G2 : des calculs ratés seuls, c'est
      // commencé — la fiche les montre, et son impression.)
      commence: Object.keys(parcours.modules).length > 0 || parcours.seances.length > 0 || parcours.rates.length > 0 || parcours.gestes.length > 0, // (lot « journal des étoiles » : comme estVide)
      sues: compte.sues, entrees: compte.entrees, total: compte.total, paliers: compte.paliers,
      ouvert: {sues: ouvert.sues, entrees: ouvert.entrees, total: ouvert.total, paliers: ouvert.paliers},
      modules,
      revoir,
      aVoir: revoir.filter(c => c.etat === "classe").length,
      rouges: revoir.filter(c => c.etat === "revoir").length,
      causes,
      seances: {semaine: seances.filter(jour => jour >= lundi).length, quatreSemaines: seances.filter(jour => jour >= depuis).length,
        total: parcours.seances.length, jours: joursSemaine},
      // Les 4 dernières semaines, et le journal, une séance finie par ligne,
      // de la plus ancienne à la plus récente — null : pas connu.
      semaines: seancesParSemaine(parcours, aujourdhui),
      journal: finies,
      // Lot K2 « le professeur » : les 5 dernières séances finies (les mêmes
      // lignes), pour « À aider » (rien gagné depuis 5 séances ; calculs du
      // jour sur les 3 dernières).
      recentes: finies.slice(-5),
      // La ceinture portée, les jours où chacune a été gagnée, le
      // remplissage de la suivante (tous les étages : la page du professeur
      // ne lit pas le réglage de l'élève ici).
      ceintures: (() => {
        // (Lot « ceinture de départ » : la suivante est celle d'où il part,
        // jamais au-delà de « Jusqu'à quelle ceinture » ; sans départ réglé,
        // rien ne change. La ceinture portée, elle, reste lue en entier.)
        const tout = etatCeintures(parcours, carte);
        const etat = departDeSeance(depart) > 1 ? etatCeintures(parcours, carte, palier, depart) : tout;
        return {porte: tout.porte, dates: tout.dates, barrettes: etat.barrettes, prochaine: etat.prochaine, solides: etat.solides, total: etat.total,
          etoiles: etat.etoiles, quarts: etat.quarts};
      })(),
      // (Correctif V3 après Codex, G2 : un calcul raté est une activité — le
      // jour du dernier, s'il est plus récent ; jamais un jour à venir.)
      dernier: [dernier && vus.length ? (dernier >= vus[vus.length - 1] ? dernier : vus[vus.length - 1]) : dernier || (vus.length ? vus[vus.length - 1] : null),
        rates.map(r => r.jour).find(jour => jour <= aujourdhui) || null].filter(Boolean).sort().pop() || null,
      // Lot V3 : ses calculs ratés, du plus récent au plus ancien (ratesDe).
      rates,
      // Lot « journal des étoiles » : ce qui est arrivé à chaque étoile, du
      // jour le plus récent au plus ancien (gestesDe). La page ne s'en sert
      // pas encore (lot 2 de la vue prof).
      gestes: gestesDe(parcours.gestes),
      // Lot « le carnet de l'année » : ses jours de travail, du plus ancien
      // au plus récent (300 au plus) — {jour, minutes (null : pas connues),
      // calculs, justes}.
      carnet: carnetDe(parcours.carnet),
      // Lot « Je fais le point » : ses points, du plus ancien au plus récent
      // (20 au plus) — {jour, sur, justes, calculs}.
      points: pointsFaits(parcours.points)
    };
  }

  // --------------------------------------- pour « Suivre ses élèves » (S2)
  //
  // Lot S1 « les journaux » (07/11/2026) : la même fonction, avec la même
  // forme de réponse, dans les cinq moteurs suivis (Défi tables, Coffres
  // magiques, Anzan, Défi calcul, SPLAT! ; la forme complète est écrite dans
  // defi_tables_mon_parcours.js, resumeSuivi). La page du professeur
  // l'appellera au lot S2 ; rien ne l'affiche encore. Des nombres, des dates
  // et des codes, jamais une phrase.
  // Défi calcul : un jour de travail = une séance finie ; une ligne par
  // séance {calculs, justes, nouveautes, prouvees, rouges} (lot « le jour
  // vert », 11/11/2026, choix de Gwenaël : la DERNIÈRE ligne d'un jour porte
  // aussi `modules`, les codes des modules où une compétence a été réussie
  // pour la première fois ou est devenue sue ce jour-là — lus dans ce que le
  // parcours garde déjà, dans l'ordre de la carte ; la page écrit leur nom)
  // — les minutes
  // gardées au journal ne sont PAS rendues (décision de Gwenaël, 07/11/2026 :
  // aider l'élève, pas le fliquer ; la page prof ne montre aucun temps) ; à
  // aider : des compétences à reprendre en classe (mises de côté, {type:
  // "a-reprendre", competences}) et des compétences rouges ({type: "rouges",
  // competences}) ; à féliciter : beaucoup de compétences devenues sues
  // cette semaine (FELICITER_COMPETENCES ou plus : {type: "competences",
  // competences}) ; lot 6-0 (18/11/2026, choix de Gwenaël avant l'essai en
  // classe, livré avec le lot F4) : une ceinture gagnée cette semaine
  // ({type: "ceinture", ceinture}, 1 jaune … 4 bleue — la date déjà gardée
  // dans `ceintures`), comme le grade d'Anzan.
  const FELICITER_COMPETENCES = 5;
  function resumeSuivi(brut, options) {
    const o = typeof options === "string" ? {aujourdhui: options} : (options || {});
    const aujourdhui = dateOuNull(o.aujourdhui) || jourLocal();
    const parcours = normaliserParcours(brut, {aujourdhui});
    const lundi = lundiDe(aujourdhui);
    const debut = ajouterJours(lundi, -21);
    const nombre = valeur => (valeur >= 0 ? valeur : null);
    const passees = pairesDe(parcours).filter(paire => paire.jour <= aujourdhui);
    // Lot « un jour de travail dès le premier geste » (choix de Gwenaël,
    // 08/11/2026, « l'élève a fait quelque chose ») : la séance ouverte (pas
    // finie) compte aussi son jour dès un calcul du jour ou une étape faite —
    // sans rien changer aux données (« seance » garde déjà son jour et ce
    // qu'elle a fait) ; sa ligne se lit comme celle d'une séance finie.
    const ouverte = parcours.seance;
    if (ouverte.jour && ouverte.jour <= aujourdhui && ouverte.p[PLAN.ouverte] === 1
      && (ouverte.etape > 0 || ouverte.j[EN_COURS.calculs] > 0)
      && !passees.some(paire => paire.jour === ouverte.jour)) {
      const entree = JOURNAL.map(() => -1);
      entree[JOURNAL.indexOf("calculs")] = ouverte.j[EN_COURS.calculs];
      entree[JOURNAL.indexOf("justes")] = ouverte.j[EN_COURS.justes];
      entree[JOURNAL.indexOf("nouveautes")] = ouverte.j[EN_COURS.nouveautes];
      entree[JOURNAL.indexOf("prouvees")] = ouverte.j[EN_COURS.prouvees];
      entree[JOURNAL.indexOf("rouges")] = ouverte.j[EN_COURS.rouges];
      passees.push({jour: ouverte.jour, entree});
      passees.sort((x, y) => (x.jour < y.jour ? -1 : x.jour > y.jour ? 1 : 0));
    }
    // Lot « le jour validé » (choix de Gwenaël du 04/12/2026, remarque d'une
    // élève : « ma journée n'est pas validée ») : TOUT travail compte, comme
    // dans Défi tables. Un jour où l'élève a fait au moins un calcul
    // (`jours` : « Je tente », même raté, J'apprends, Mes calculs du jour —
    // depuis la carte ou par « Continuer ») est un jour de travail, même sans
    // séance. Sans rien changer aux données : `jours` est noté depuis le
    // correctif F4 (18/11), seule la semaine de l'appli le lisait. Sa ligne,
    // `hors: 1`, n'a pas de comptes (null : pas connus) ; le nombre de
    // séances ne change pas.
    const avecSeance = new Set(passees.map(paire => paire.jour));
    parcours.jours.filter(jour => jour <= aujourdhui && !avecSeance.has(jour)).forEach(jour => {
      passees.push({jour, entree: JOURNAL.map(() => -1), hors: true});
    });
    passees.sort((x, y) => (x.jour < y.jour ? -1 : x.jour > y.jour ? 1 : 0));
    const jours = [];
    passees.filter(paire => paire.jour >= debut).forEach(({jour, entree, hors}) => {
      const ligne = hors ? {hors: 1} : {};
      // (Les cinq comptes du lot S1, pas plus : la page « Suivre ses
      // élèves » lit la même forme pour les cinq applis.)
      ["calculs", "justes", "nouveautes", "prouvees", "rouges"].forEach(champ => { ligne[champ] = nombre(entree[JOURNAL.indexOf(champ)]); });
      const dernierJour = jours[jours.length - 1];
      if (dernierJour && dernierJour.jour === jour) dernierJour.lignes.push(ligne);
      else jours.push({jour, lignes: [ligne]});
    });
    jours.forEach(j => {
      const derniere = j.lignes[j.lignes.length - 1];
      const modules = Object.keys(parcours.modules).sort().filter(id => {
        if (!Object.prototype.hasOwnProperty.call(NIVEAUX, id)) return false;
        const ligne = ligneDe(parcours, id);
        // (Un jour sans séance : aussi le module joué ce jour-là pour la
        // dernière fois, `vu` — un « Je tente » raté n'a pas d'autre trace.)
        return ligne.d.includes(j.jour) || ligne.s.includes(j.jour) || (derniere.hors === 1 && ligne.vu === j.jour);
      });
      derniere.modules = modules;
    });
    let classe = 0;
    let rougesVues = 0;
    let sues = 0;
    Object.keys(parcours.modules).sort().forEach(id => {
      if (!Object.prototype.hasOwnProperty.call(NIVEAUX, id)) return;
      const ligne = ligneDe(parcours, id);
      ligne.b.forEach((_, index) => {
        const etat = etatCompetence(ligne, index, aujourdhui);
        if (etat === "classe") classe += 1;
        if (etat === "revoir") rougesVues += 1;
        const sue = ligne.s[index];
        if (sue && sue >= lundi && sue <= aujourdhui) sues += 1;
      });
    });
    const aider = [];
    if (classe) aider.push({type: "a-reprendre", competences: classe});
    if (rougesVues) aider.push({type: "rouges", competences: rougesVues});
    return {
      appli: "defi-calcul",
      aujourdhui,
      debut,
      connuDepuis: parcours.seances.length >= SEUILS.seance.garder ? parcours.seances[0] : null,
      dernier: passees.length ? passees[passees.length - 1].jour : null,
      jours,
      aider,
      feliciter: parcours.ceintures
        .map((jour, index) => (jour && jour >= lundi && jour <= aujourdhui ? {type: "ceinture", ceinture: index + 1} : null))
        .filter(Boolean)
        .concat(sues >= FELICITER_COMPETENCES ? [{type: "competences", competences: sues}] : [])
    };
  }

  // Le nombre de clés à toute profondeur (ce que compte le serveur) et la
  // taille en octets du JSON enregistré.
  function mesurer(parcours) {
    let cles = 0;
    const compter = valeur => {
      if (Array.isArray(valeur)) valeur.forEach(compter);
      else if (valeur && typeof valeur === "object") Object.keys(valeur).forEach(cle => { cles += 1; compter(valeur[cle]); });
    };
    compter(parcours);
    const json = JSON.stringify(parcours);
    let octets = 0;
    for (let i = 0; i < json.length; i += 1) {
      const code = json.charCodeAt(i);
      octets += code < 0x80 ? 1 : code < 0x800 ? 2 : 3;
    }
    return {cles, octets};
  }

  return Object.freeze({
    // Correctif V2 (point 4) : la version ANNONCÉE (versionAnnoncee) — 17,
    // ou 16 quand le noyau chargé n'est pas de la version 17. La page la lit
    // pour lire au serveur ; une page de version 16 aussi.
    get VERSION() { return versionAnnoncee(); },
    versionAnnoncee,
    VERSION_REPRISE,
    VERSION_13,
    VERSION_14,
    VERSION_15,
    VERSION_16,
    VERSION_17,
    VERSION_18,
    NIVEAUX_18,
    VERSION_19,
    VERSION_20,
    VERSION_21,
    VERSION_22,
    VERSION_23,
    VERSION_24,
    VERSION_GESTES,
    NIVEAUX_19,
    NIVEAUX_23,
    ETAGES_23,
    ETAGES_25,
    NIVEAUX_25,
    NIVEAUX_26,
    VERSION_27,
    NIVEAUX_27,
    ETAGES_27,
    VERSION_28,
    VERSION_29,
    CLE_STOCKAGE_29,
    VERSION_31,
    ETAGES_30,
    CLE_STOCKAGE_30,
    CLE_STOCKAGE_31,
    CLE_STOCKAGE_32,
    CLE_STOCKAGE_33,
    CLE_STOCKAGE_34,
    CLE_STOCKAGE_35,
    VERSION_MOTS,
    VERSION_PROBLEMES,
    NIVEAUX_35,
    ETAGES_35,
    PAQUETS,
    paquetDe,
    appliquerPaquet,
    NIVEAUX_34,
    ETAGES_34,
    // Lot V2 : les places neuves de la version 17.
    NEUVES_16,
    COUPE_K1B,
    // Correctif K1b : les deux étages du compteur d'une moitié du haut.
    COMPTEURS_K1B: Object.freeze({heriteMax: COMPTEUR_HERITE_MAX, joue: COMPTEUR_JOUE}),
    CLE_STOCKAGE,
    CLE_STOCKAGE_18,
    CLE_STOCKAGE_19,
    CLE_STOCKAGE_20,
    CLE_STOCKAGE_21,
    CLE_STOCKAGE_22,
    CLE_STOCKAGE_23,
    CLE_STOCKAGE_24,
    CLE_STOCKAGE_25,
    CLE_STOCKAGE_26,
    CLE_STOCKAGE_27,
    CLE_STOCKAGE_28,
    NIVEAUX,
    // Lot « deux appareils » (version 16) : la forme de `w`.
    W_MAX,
    W_RANGS,
    indexDuJour,
    CODES,
    SEUILS,
    PLAN,
    REPRISE,
    MARQUES,
    marquesDe,
    appliquerMarques,
    noterLeconFaite,
    typesAppris,
    JOURNAL,
    creerParcours,
    normaliserParcours,
    // B1 : la version d'une progression brute, et « écrite par une page plus
    // récente que ce moteur ».
    versionDe,
    tropRecente,
    nettoyerPrenom,
    definirPrenom,
    remettreAZero,
    estVide,
    jourLocal,
    ajouterJours,
    ecartJours,
    lundiDe,
    delaiDeBoite,
    echeanceDeBoite,
    couleurDeBoite,
    rangDe,
    competenceDeRang,
    arretsDe,
    repriseDe,
    parcoursConstruit,
    palierDe,
    typeDe,
    // Lot K1 : la carte de l'élève et l'état de ses étoiles.
    carteEleve,
    etatGrille,
    retourReussi,
    etatEtoile,
    premierRetourSansLecon,
    aVoirEnClasse,
    enAttente,
    compter,
    competencesDuPalier,
    etatCeintures,
    garderRemplissage,
    // J'apprends, « Je m'entraîne encore ».
    suivreEntrainement,
    toursRates,
    verdictEntrainement,
    appliquerSerie,
    // « Je tente », « Tente toute la ceinture ».
    appliquerTentative,
    calculsDeTentative,
    compteDeTentative,
    noterLeconCommencee,
    plusFacile,
    // Lot P1 : l'ordre de « Continuer » (du bas vers le haut).
    ordreDesEtages,
    // Mes calculs du jour.
    tirerCalculsDuJour,
    appliquerAutre,
    pointsDe,
    appliquerRetour,
    estPremierRetour,
    deuxiemeEnAttente,
    commencerPaquet,
    compterJourSansRien,
    validerJour,
    noterPaquetFini,
    terminerCalculsDuJour,
    // La séance.
    ouvrirSeance,
    seanceOuverte,
    etatSeance,
    continuer,
    peutCommencer,
    fermerSeance,
    etoileDeCloture,
    noterTemps,
    bilanSeances,
    seancesParSemaine,
    texteSemaine,
    semaineEleve,
    etatCompetence,
    resumeProf,
    resumeSuivi,
    mesurer,
    // Lot V3 : les calculs ratés.
    MORCEAUX, MORCEAUX_2, ECHAPPE, enCourt,
    RATES,
    ACTIVITES,
    enMorceaux,
    noterRate,
    minuteLocale,
    ratesDe,
    // Lot « journal des étoiles ».
    GESTES,
    GESTE_MAX,
    gestesDe,
    normaliserGestes,
    fusionnerGestes,
    // Lot « le carnet de l'année ».
    CARNET,
    VERSION_CARNET,
    carnetDe,
    normaliserCarnet,
    fusionnerCarnets,
    completerCarnet,
    // Lot « Je fais le point ».
    POINTS,
    VERSION_POINTS,
    pointsFaits,
    normaliserPoints,
    fusionnerPoints,
    debutPoint,
    noterPoint,
    CLE_SEL,
    ITERATIONS_EMPREINTE,
    LONGUEUR_EMPREINTE,
    DUREE_CONSERVATION_MS,
    sha256Hex,
    selAppareil,
    empreinteCode,
    cleStockage,
    charger,
    sauver,
    // Correctif V2 (point bloquant) : la case du moment, fusionnée.
    avecLaCaseDuMoment,
    sauverReuni,
    caseAncienne,
    versionEnAvance,
    effacer,
    purger,
    clesRevelentUnCode,
    CLE_SYNC,
    cleSync,
    chargerSync,
    sauverSync,
    effacerSync,
    CLE_CODE,
    CLE_IDENTITE,
    LONGUEUR_CODE,
    normaliserCode,
    codeValide,
    chargerCode,
    sauverCode,
    effacerCode,
    chargerIdentiteOnglet,
    sauverIdentiteOnglet,
    CLE_SOURCE,
    chargerSourceOnglet,
    CLE_REGLAGES,
    minutesDeSeance,
    dureeTenue,
    moitieDeSeancePassee,
    secondesDuPaquet,
    palierDeSeance,
    departDeSeance,
    reglagesParDefaut,
    reglagesDeSeance,
    chargerReglagesOnglet,
    sauverReglagesOnglet,
    effacerReglagesOnglet,
    fusionner,
    recevoir
  });
});
