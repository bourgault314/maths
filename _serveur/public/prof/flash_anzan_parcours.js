(function initMathsGoFlashAnzanParcours(root, factory) {
  // Les marches du Flash, correctif de la relecture Codex (29/11/2026) : une
  // page d'AVANT les marches (l'adresse de ce fichier dit « ?v=AAAAMMJJ-n »
  // plus ancien que 20261226, les dan de la Colonne) peut recevoir ce fichier-ci au lieu de l'ancien
  // (le site sert le fichier du jour, quelle que soit l'adresse) et mélanger
  // deux grilles d'étapes — une étape réussie en 20 s comptée comme celle en
  // 15 s. Il refuse alors de se charger : la page ne marche pas, rien n'est
  // enregistré ; rechargée, elle prend tout du jour. Sans document (Node, les
  // tests) ou sans adresse datée (la page prof : une empreinte), rien.
  const pageAncienne = (() => {
    try {
      const script = typeof document !== "undefined" && document.currentScript;
      const v = script && /[?&]v=(\d{8})-\d+(?:[&#]|$)/.exec(script.src || "");
      return Boolean(v && v[1] < "20261226");
    } catch (_) {
      return false;
    }
  })();
  if (pageAncienne) throw new Error("Anzan : une page d'avant les dan de la Colonne — recharge la page.");
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MathsGoFlashAnzanParcours = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // Le moteur du parcours élève d'Anzan (lot « Qui voit quoi », lot 4a,
  // 23/10/2026), sur le modèle de celui de Coffres magiques
  // (assets/js/coffres-parcours.js) : chargé par l'appli
  // (outils/calcul_mental/flash_anzan.html) et copié octet pour octet dans
  // _serveur/public/prof/ pour l'espace élève (la tuile) et « Ma classe ». Il
  // porte trois choses, et rien d'autre :
  //
  //  1. LE FORMAT du parcours (ce que le serveur enregistre, une ligne par
  //     élève) — rien que des nombres, des dates et des mots d'une liste
  //     fermée :
  //       { version, epoque,
  //         reglages: { mode, flash: {operations, chiffresMin, chiffresMax,
  //                     nombres, temps, calculs, son}, colonne: {operations,
  //                     chiffresMin, chiffresMax, nombres, limite, calculs} }
  //                     — les derniers réglages de l'élève, par mode, et le
  //                     mode choisi : ils le suivent d'un appareil à l'autre
  //                     (sans code, ils restent dans le localStorage de la
  //                     page, comme au lot 1) ;
  //         seances:  { "1": [jour, mode, operations, chiffresMin, chiffresMax,
  //                     nombres, temps, calculs, faits, score, id, ordre], "2": … }
  //                     — une SÉANCE = une liste de douze scalaires dans un
  //                     ordre fixe (SEANCE_CHAMPS) : le jour (« AAAA-MM-JJ »),
  //                     le mode, les réglages joués (« temps » est le temps par
  //                     nombre en dixièmes de seconde en Flash, la limite en
  //                     secondes en Colonne), le nombre de calculs PRÉVUS, le
  //                     nombre de calculs FAITS, le score (réponses justes) et
  //                     un IDENTIFIANT (un entier tiré au hasard par la page
  //                     quand la séance commence) : c'est lui qui dit « c'est
  //                     la même séance » — pas les réglages, puisqu'une élève
  //                     fait souvent plusieurs séances de suite aux mêmes
  //                     réglages (relecture de Code, 23/10/2026) — et son
  //                     ORDRE : le plus grand ordre que le parcours connaît,
  //                     plus un, donné quand la séance y entre et qui ne change
  //                     plus (ni son jour : celui où elle a commencé). C'est lui
  //                     qui range les séances, sur tous les appareils de la même
  //                     façon (relectures Codex du 24/10/2026) — sans heure et
  //                     sans l'horloge : une tablette à la mauvaise date ou une
  //                     séance qui passe minuit ne dérangent rien.
  //                     Une séance arrêtée en route (la flèche, l'onglet fermé)
  //                     a moins de calculs faits que prévus : c'est ce que
  //                     l'historique écrit « 6/7 · arrêtée » — pas de booléen
  //                     à part (choix du 23/10 : on compte des CALCULS, pas des
  //                     séances, puisqu'une séance fait 5, 10 ou 20 calculs).
  //                     Pourquoi une liste et pas un objet : le serveur compte
  //                     les CLÉS (2 000 au plus par progression) ; un objet par
  //                     séance en coûterait dix, une liste une seule. Rien
  //                     d'autre n'est envoyé : ni heure, ni calculs posés, ni
  //                     réponses, ni temps de réponse. }
  //     LES GRADES ET LEURS ÉTAPES (barème révisé, 22/11/2026) : un grade
  //     se gagne en réussissant ses étapes, dans l'ordre. Un passage est une
  //     séance de mode « grade », un entraînement une séance de mode
  //     « entrainement » ; pour elles, le champ « temps » porte le NUMÉRO DE
  //     L'ÉTAPE (101 … 179 en Flash, 201 … 266 en Colonne : ETAPES, recopiée
  //     de flash_anzan_core.js) et les réglages sont exactement ceux de
  //     l'étape (opérations, chiffres de … à, nombre de nombres ; 10 calculs
  //     pour un passage — 30 à la feuille japonaise des dan —, 5 pour un entraînement) — sinon la séance est jetée.
  //     Une étape est réussie au seuil de son mode (7 sur 10 en Flash, 8 en
  //     Colonne), les 10 calculs faits. À côté des séances, « etapeFlash » et
  //     « etapeColonne » gardent le RANG de la plus haute étape réussie (1 …
  //     79, 1 … 66 ; absent : aucune) : les cadenas restent ouverts quand les
  //     vieilles séances sortent des 500 gardées. Ils ne font que monter : en
  //     fusion, le plus haut des deux.
  //     VERSION 2 : « LES MARCHES DU FLASH » (28/11/2026). 14 étapes ont été
  //     glissées AVANT des étapes existantes (le Flash passe de 65 à 79
  //     étapes) : les rangs et les numéros des étapes suivantes ont bougé.
  //     Un parcours de version 1 (l'entier 1, que l'ancien moteur a
  //     toujours écrit ; voir estVersion1) est CONVERTI à la lecture
  //     (normaliser) : son « etapeFlash » et le numéro de chacune de ses
  //     séances d'étape du Flash passent par RANGS_VERSION_1 (l'ancien rang →
  //     le nouveau). La table ne fait que monter : une étape ajoutée AVANT
  //     une étape réussie compte comme réussie (règle de Gwenaël : on
  //     n'enlève rien de ce qui est validé), une étape ajoutée APRÈS la plus
  //     haute réussie reste à faire, et un grade qui n'était pas gagné ne
  //     l'est pas davantage (son épreuve japonaise reste sa dernière étape).
  //     La Colonne n'a pas bougé. Un parcours de version 2 n'est jamais
  //     converti deux fois. Un appareil resté sur l'ancien moteur (onglet
  //     jamais rechargé) ne lit ni n'écrit rien de la version 2 : le serveur
  //     lui refuse la lecture et l'écriture (lib/applis.php, « version_min »
  //     et « version_sans_declaration »), et sa case locale est l'ANCIENNE
  //     clé (mathsgo-anzan-parcours), que ce moteur relit, convertit et
  //     fusionne dans la nouvelle (mathsgo-anzan-parcours_v2) sans jamais la
  //     retirer — voir charger et sauver.
  //     Correctif de la relecture Codex (29/11/2026) : la version vient de la
  //     CLÉ sur l'appareil (lireCase) ; une époque plus haute dans l'ancienne
  //     case est abîmée, ramenée (rattacher) ; « Effacer » laisse une case
  //     vide d'une époque plus haute ; rien ne part tant qu'une lecture n'a
  //     pas montré un serveur qui protège la version 2 (« version_min ») ;
  //     chacun des trois fichiers d'Anzan refuse de se charger dans une page
  //     d'avant les marches (cache mixte).
  //     VERSION 3 : « LES DAN DE LA COLONNE » (26/12/2026). La Colonne passe de
  //     26 à 66 étapes : les 10 dan à la suite, et quatre étapes glissées à la
  //     FIN de quatre kyu (6e, 5e, 3e, 2e) — les rangs suivants bougent. Même
  //     recette que la version 2 : un parcours de version 1 ou 2 est converti
  //     à la lecture (RANGS_VERSION_2, la Colonne seulement ; le Flash n'a pas
  //     bougé depuis la version 2). Un grade déjà gagné le reste : le rang de
  //     sa dernière étape devient celui de sa NOUVELLE dernière étape. Ce
  //     lot règle aussi le vieux moteur qui ramenait à 26 un rang plus grand :
  //     il ne lit ni n'écrit plus rien (« version_min » 3). Une case locale
  //     de plus (mathsgo-anzan-parcours_v3) ; les deux d'avant sont relues et
  //     fusionnées, jamais retirées par charger ni sauver.
  //     L'ANCIENNE GRILLE (lots « grades » et « grades-colonne » du
  //     07/11/2026) portait dans « temps » un numéro de GRADE, 1 … 53, et
  //     gardait « gradeReussi » et « gradeColonne ». Aucun élève n'avait
  //     commencé : ces séances et ces deux clés sont IGNORÉES à la lecture
  //     (une séance de grade dont le numéro n'est pas une étape n'est pas une
  //     séance), sans erreur, et ne sont plus jamais écrites. Les numéros
  //     d'étape commencent à 101 pour qu'aucune ne soit prise pour une autre.
  //     Les SEANCES_MAX dernières séances sont gardées (≈ deux années de
  //     classe à une séance par jour) ; au-delà, la plus ancienne part.
  //     UN SEUL ORDRE pour tout (historique, borne, numéros, fusion) :
  //     l'ordre, puis l'identifiant — jamais le jour. Les numéros ne sont que des
  //     places, toujours 1, 2, 3… dans cet ordre : deux appareils qui ont les
  //     mêmes séances ont exactement le même parcours, octet pour octet.
  //     Fusion entre deux appareils (et avec le serveur) : à époque différente
  //     la plus haute gagne en bloc (restauration par le professeur, lib/
  //     progression.php) ; sinon union des séances par IDENTIFIANT — la même
  //     séance vue deux fois garde le plus de calculs faits — et réglages =
  //     ceux du rang le plus haut (voir fusionner).
  //
  //  2. LE RANGEMENT LOCAL PAR CODE, repris de Coffres, SPLAT! et Défi tables :
  //     la clé sans code « mathsgo-anzan-parcours » est celle de l'appareil ;
  //     sous un code, une case par empreinte du code (sel de l'appareil +
  //     SHA-256, jamais le code en clair dans une clé) et un état d'envoi à
  //     côté (mathsgo-anzan-sync). L'identité (code, prénom, classe) vit dans
  //     l'ONGLET, sous les MÊMES clés que Défi tables, SPLAT! et Coffres : un
  //     élève identifié l'est pour toutes les applis.
  //
  //  3. LE CLIENT DU SUIVI (creerClient), celui de Coffres avec appli:
  //     "flash-anzan" : échange de billet, lecture du parcours du serveur,
  //     envoi groupé 700 ms, sendBeacon à la fermeture (« dirty » gardé pendant
  //     un envoi en vol), 200/409/404/429/400/413/5xx, relances 2 s / 10 s /
  //     60 s, « Se déconnecter » → ?oublier=1, garde d'inactivité 10 min. Une
  //     promesse `pret` dit quand le serveur a été lu : l'appli attend de
  //     connaître les réglages du compte avant de les dessiner.
  //
  // Anzan n'a pas de réglage de classe (ni mondes, ni niveaux) : rien de la
  // partie « réglages de la classe » de Coffres n'est repris.
  //
  // Logique pure : ni DOM ni réseau en dehors de creerClient, qui reçoit tout
  // (window, document, navigator, fetch, stockages, horloge) en paramètre —
  // c'est ainsi que les tests l'exécutent dans node avec un faux monde.

  // 3 : les dan de la Colonne (26/12/2026) ; 2 : les marches du Flash (28/11/2026) ; 1 : du lot 4a au barème révisé.
  const VERSION = 3;
  const APPLI = "flash-anzan";
  const SUIVI_URL = "https://suivi.mathsgo.re";

  // La case de la version 2. L'ancienne clé est celle d'un moteur de
  // version 1 : ce moteur-ci ne l'écrit jamais ; il la relit et la fusionne
  // (charger, sauver), et seuls « Effacer » et la purge la retirent — un
  // onglet resté sur l'ancien moteur peut encore y écrire, il n'écrit jamais
  // dans la nouvelle. Le TRAIT BAS de « _v2 » est voulu (relecture Codex du
  // 29/11/2026) : l'ancien flash_anzan_suivi.js retire toute clé
  // « mathsgo-anzan-<lettres, chiffres, tirets>:<empreinte> » sans case ni
  // état d'envoi de son nom — une case « …-v2:… » aurait été prise pour une
  // mémoire orpheline et effacée par une page d'avant restée en cache.
  // La version 3 a la sienne ; celle de la version 2 est relue comme celle de
  // la version 1.
  const CLE_STOCKAGE = "mathsgo-anzan-parcours_v3";
  const CLE_STOCKAGE_VERSION_2 = "mathsgo-anzan-parcours_v2";
  const CLE_STOCKAGE_VERSION_1 = "mathsgo-anzan-parcours";
  const CLE_SYNC = "mathsgo-anzan-sync";
  const CLE_SEL = "mathsgo-anzan-sel";
  // Les clés d'onglet de Défi tables, de SPLAT! et de Coffres, volontairement les mêmes.
  const CLE_CODE = "mathsgo-suivi-code";
  const CLE_IDENTITE = "mathsgo-suivi-identite";
  const CLE_DERNIER_GESTE = "mathsgo-suivi-dernier-geste";

  // Les bornes des réglages : celles de flash_anzan_core.js, recopiées (la
  // page prof charge ce moteur seul) ; tests/flash-anzan-parcours.test.mjs
  // vérifie qu'elles sont les mêmes.
  const MODES = Object.freeze(["flash", "colonne"]);
  // Les modes d'une SÉANCE : ceux des réglages, plus le passage d'un grade et
  // l'entraînement à un grade (lot « grades », 07/11/2026).
  const MODES_SEANCE = Object.freeze(["flash", "colonne", "grade", "entrainement"]);
  const OPERATIONS = Object.freeze(["plus", "plusmoins"]);
  const SONS = Object.freeze(["aucun", "bip"]);
  const CALCULS = Object.freeze([5, 10, 20]);
  const CHIFFRES = Object.freeze({min: 1, max: 5});
  const CHIFFRES_ETAPE_MAX = 8;
  const NOMBRES = Object.freeze({min: 2, max: 30});
  const TEMPS = Object.freeze([...Array.from({length: 20}, (_, i) => i + 1), 25, 30, 35, 40, 45, 50]);
  const LIMITES = Object.freeze([0, 10, 15, 20, 30, 45, 60]);
  const DEFAUTS = Object.freeze({
    flash: Object.freeze({operations: "plus", chiffresMin: 2, chiffresMax: 3, nombres: 10, temps: 8, calculs: 10, son: "bip"}),
    colonne: Object.freeze({operations: "plusmoins", chiffresMin: 3, chiffresMax: 3, nombres: 8, limite: 0, calculs: 10})
  });

  // Les étapes des grades : celles de flash_anzan_core.js (ETAPES), recopiées
  // — la page prof charge ce moteur seul ; tests/flash-anzan-parcours.test.mjs
  // vérifie qu'elles sont les mêmes. Une ligne par étape, dans l'ordre :
  // [grade, chiffresMin, chiffresMax, nombres, opérations]. Les grades : 1
  // (20e kyu) … 40 (20e dan) en Flash ; 41 (10e kyu) … 50 (1er kyu),
  // puis 51 (1er dan) … 60 (10e dan) en Colonne. Une 6e case : la feuille
  // japonaise des dan — ses justes à atteindre, sur 30 colonnes.
  const NB_GRADES = 40;
  const NB_KYU_COLONNE = 10;
  const NB_GRADES_COLONNE = 20;
  const PREMIER_COLONNE = NB_GRADES + 1;
  const DERNIER_GRADE = NB_GRADES + NB_GRADES_COLONNE;
  const ETAPE_FLASH = 100;
  const ETAPE_COLONNE = 200;
  const GRADE_CALCULS = 10;
  // « 🎯 M'entraîner » en 5 calculs (ENTRAINEMENT_CALCULS de
  // flash_anzan_core.js, recopié ; un test vérifie qu'il est le même).
  const ENTRAINEMENT_CALCULS = Object.freeze([5]);
  const GRADE_REUSSI = 7;
  const SEUIL_COLONNE = 8;
  const FEUILLE_COLONNES = 30;
  const P = "plus";
  const M = "plusmoins";
  const lignesEtapes = (lignes, base) => Object.freeze(lignes.map(([grade, chiffresMin, chiffresMax, nombres, operations, justes], i) =>
    Object.freeze({numero: base + i + 1, grade, chiffresMin, chiffresMax, nombres, operations,
      calculs: justes ? FEUILLE_COLONNES : GRADE_CALCULS, seuil: justes || (base === ETAPE_COLONNE ? SEUIL_COLONNE : GRADE_REUSSI), feuille: Boolean(justes)})));
  const ETAPES_FLASH = lignesEtapes([
    [1, 1, 1, 2, P], [1, 1, 1, 3, P], [2, 1, 1, 2, P], [2, 1, 1, 3, P], [3, 1, 1, 2, P], [3, 1, 1, 3, P],
    [4, 1, 1, 2, P], [4, 1, 1, 3, P], [5, 1, 1, 4, P], [5, 1, 1, 5, P], [6, 1, 1, 6, P], [6, 1, 1, 7, P],
    [7, 1, 1, 8, P], [7, 1, 1, 10, P], [7, 1, 1, 10, P], [8, 1, 1, 10, P], [8, 1, 1, 10, P], [9, 1, 2, 2, P],
    [9, 1, 2, 2, P], [9, 1, 2, 3, P], [10, 2, 2, 2, P], [10, 2, 2, 2, P], [11, 2, 2, 2, P], [11, 2, 2, 2, P],
    [11, 2, 2, 2, P], [12, 2, 2, 3, P], [12, 2, 2, 3, P], [13, 2, 2, 4, P], [13, 2, 2, 4, P], [14, 2, 2, 5, P],
    [14, 2, 2, 5, P], [15, 2, 2, 6, P], [15, 2, 2, 6, P], [16, 2, 2, 7, P], [16, 2, 2, 7, P], [17, 2, 2, 8, P],
    [17, 2, 2, 8, P], [18, 2, 2, 9, P], [18, 2, 2, 10, P], [18, 2, 2, 10, P], [19, 2, 2, 12, P], [19, 2, 2, 12, P],
    [20, 2, 2, 15, P], [20, 2, 2, 15, P], [21, 2, 2, 15, P], [21, 2, 2, 15, P], [22, 3, 3, 2, P], [22, 3, 3, 2, P],
    [22, 3, 3, 3, P], [22, 3, 3, 4, P], [22, 3, 3, 4, P], [23, 3, 3, 6, P], [23, 3, 3, 6, P], [24, 3, 3, 8, P],
    [24, 3, 3, 8, P], [25, 3, 3, 10, P], [25, 3, 3, 10, P], [26, 3, 3, 12, P], [26, 3, 3, 12, P],
    [27, 3, 3, 15, P], [27, 3, 3, 15, P], [27, 3, 3, 15, P],
    [28, 3, 3, 15, P], [28, 3, 3, 15, P], [29, 3, 3, 15, P], [29, 3, 3, 15, P], [30, 3, 3, 15, P], [30, 3, 3, 15, P],
    [30, 3, 3, 15, P], [31, 3, 3, 15, P], [32, 3, 3, 15, P], [33, 3, 3, 15, P], [34, 3, 3, 15, P], [35, 3, 3, 15, P],
    [36, 3, 3, 15, P], [37, 3, 3, 15, P], [38, 3, 3, 15, P], [39, 3, 3, 15, P], [40, 3, 3, 15, P]
  ], ETAPE_FLASH);
  const ETAPES_COLONNE = lignesEtapes([
    [41, 1, 1, 3, M], [41, 1, 1, 3, M], [42, 1, 1, 5, M], [42, 1, 1, 3, P], [43, 1, 1, 3, M], [43, 1, 1, 3, M],
    [44, 1, 1, 5, M], [44, 1, 1, 7, M], [44, 1, 1, 7, M], [45, 2, 2, 2, M], [45, 2, 2, 2, M], [45, 1, 2, 5, P],
    [46, 2, 2, 3, P], [46, 2, 2, 3, M], [46, 1, 2, 5, P], [47, 2, 2, 5, P], [47, 2, 2, 5, M], [47, 2, 2, 5, M],
    [48, 3, 3, 2, M], [48, 3, 3, 2, M], [48, 3, 3, 3, M], [48, 3, 3, 5, P], [48, 3, 3, 5, M], [48, 3, 3, 5, M],
    [49, 3, 3, 7, P], [49, 3, 3, 7, M], [49, 3, 3, 7, M], [50, 3, 3, 10, P], [50, 3, 3, 10, M], [50, 3, 3, 10, M],
    [51, 3, 3, 10, M], [51, 3, 4, 10, M], [51, 4, 4, 10, M], [51, 4, 8, 10, M, 10], [52, 3, 3, 10, M],
    [52, 4, 4, 10, M], [52, 4, 5, 10, M], [52, 5, 5, 10, M], [52, 4, 8, 10, M, 12], [53, 3, 3, 10, M],
    [53, 5, 6, 10, M], [53, 4, 4, 10, M], [53, 6, 6, 10, M], [53, 4, 8, 10, M, 14], [54, 3, 3, 10, M],
    [54, 4, 4, 10, M], [54, 6, 6, 10, M], [54, 4, 8, 10, M, 16], [55, 4, 4, 10, M], [55, 6, 6, 10, M],
    [55, 4, 8, 10, M, 18], [56, 6, 7, 10, M], [56, 7, 7, 10, M], [56, 6, 6, 10, M], [56, 4, 8, 10, M, 20],
    [57, 7, 8, 10, M], [57, 8, 8, 10, M], [57, 8, 8, 10, M], [57, 6, 6, 10, M], [57, 4, 8, 10, M, 22],
    [58, 8, 8, 10, M], [58, 4, 8, 10, M, 24], [59, 8, 8, 10, M], [59, 4, 8, 10, M, 26], [60, 8, 8, 10, M],
    [60, 4, 8, 10, M, 29]
  ], ETAPE_COLONNE);
  const NB_ETAPES_FLASH = ETAPES_FLASH.length;
  const NB_ETAPES_COLONNE = ETAPES_COLONNE.length;
  // La conversion d'un parcours de VERSION 1 (les marches du Flash,
  // 28/11/2026) : pour chaque ancien rang du Flash (1 … 65), le nouveau. Les
  // 14 rangs absents de la table sont les étapes ajoutées, chacune AVANT
  // l'étape qui la suit dans la table. tests/flash-anzan-parcours-etapes
  // .test.mjs vérifie, étape par étape, que l'étape d'arrivée est la même que
  // l'ancienne (grade, chiffres, nombres, temps, épreuve japonaise) et que
  // l'ancienne grille ainsi relue redonne l'empreinte d'avant ce lot.
  const RANGS_VERSION_1 = Object.freeze([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
    27, 29, 31, 33, 35, 37, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 53, 55, 57, 59,
    60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79
  ]);
  const NB_ETAPES_FLASH_VERSION_1 = RANGS_VERSION_1.length;
  // La conversion d'un parcours de VERSION 2 (ou 1 : la Colonne y est la même)
  // vers la version 3 : pour chaque ancien rang de la Colonne (1 … 26), le
  // nouveau. Quatre étapes ont été ajoutées à la FIN d'un kyu (les anciens
  // rangs 11, 13, 21 et 23 le finissaient) : qui avait gagné ce kyu le garde —
  // son rang devient celui de l'étape ajoutée. NUMEROS_VERSION_2, lui, donne
  // l'étape jouée telle quelle (une séance de l'ancienne étape 211 reste une
  // séance de cette étape-là).
  const NUMEROS_VERSION_2 = Object.freeze([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23, 25, 26, 28, 29, 30
  ]);
  const RANGS_VERSION_2 = Object.freeze(NUMEROS_VERSION_2.map((rang, i) =>
    (i + 1 < NUMEROS_VERSION_2.length ? NUMEROS_VERSION_2[i + 1] - 1 : rang)));
  const NB_ETAPES_COLONNE_VERSION_2 = RANGS_VERSION_2.length;
  function rangColonneDepuisVersion2(rang) {
    return Number.isInteger(rang) && rang >= 1 && rang <= NB_ETAPES_COLONNE_VERSION_2 ? RANGS_VERSION_2[rang - 1] : 0;
  }
  // L'ancien numéro d'une étape de Colonne → le nouveau ; 227 et au-delà
  // n'existaient pas : 0, la séance est ignorée. Le Flash ne bouge pas.
  function numeroDepuisVersion2(numero) {
    if (!Number.isInteger(numero) || numero <= ETAPE_COLONNE) return numero;
    const rang = NUMEROS_VERSION_2[numero - ETAPE_COLONNE - 1];
    return rang ? ETAPE_COLONNE + rang : 0;
  }
  // L'ancien rang → le nouveau (0 → 0 ; hors de 1 … 65 : 0, rien).
  function rangDepuisVersion1(rang) {
    return Number.isInteger(rang) && rang >= 1 && rang <= NB_ETAPES_FLASH_VERSION_1 ? RANGS_VERSION_1[rang - 1] : 0;
  }
  // L'ancien numéro d'une étape → le nouveau. Une étape du Flash (101 …
  // 165) change de numéro ; une étape de la Colonne (201 … 226) garde le
  // sien ; tout autre nombre est rendu tel quel (la séance sera jugée par
  // normaliserSeance) — sauf 166 … 200, qui n'existaient pas en version 1 et
  // seraient sinon pris pour des étapes neuves : 0, la séance est ignorée.
  function numeroDepuisVersion1(numero) {
    if (!Number.isInteger(numero) || numero <= ETAPE_FLASH || numero > ETAPE_COLONNE) return numero;
    const rang = rangDepuisVersion1(numero - ETAPE_FLASH);
    return rang ? ETAPE_FLASH + rang : 0;
  }
  const estGradeColonne = n => Number.isInteger(n) && n >= PREMIER_COLONNE && n <= DERNIER_GRADE;
  function gradeValide(n) {
    return Number.isInteger(n) && n >= 1 && n <= NB_GRADES;
  }
  // L'étape de ce numéro, ou null (un numéro de l'ancienne grille : null).
  function etape(numero) {
    if (!Number.isInteger(numero)) return null;
    if (numero > ETAPE_COLONNE) return ETAPES_COLONNE[numero - ETAPE_COLONNE - 1] || null;
    return numero > ETAPE_FLASH ? ETAPES_FLASH[numero - ETAPE_FLASH - 1] || null : null;
  }
  const etapeColonne = numero => Boolean(etape(numero)) && numero > ETAPE_COLONNE;
  // Le rang d'une étape dans sa liste (1 … 79, 1 … 66), et l'inverse.
  const rangEtape = numero => (etape(numero) ? numero - (numero > ETAPE_COLONNE ? ETAPE_COLONNE : ETAPE_FLASH) : 0);
  const numeroEtape = (rang, colonne) => (colonne ? ETAPE_COLONNE : ETAPE_FLASH) + rang;
  // Les étapes d'un grade, dans l'ordre.
  function etapesDuGrade(n) {
    return (estGradeColonne(n) ? ETAPES_COLONNE : ETAPES_FLASH).filter(e => e.grade === n);
  }
  // Les bonnes réponses sur 10 pour réussir une étape du grade n.
  function seuilGrade(n) {
    return estGradeColonne(n) ? SEUIL_COLONNE : GRADE_REUSSI;
  }
  const seuilEtape = numero => { const e = etape(numero); return e ? e.seuil : GRADE_REUSSI; };
  // Un rang d'étape de la liste (Flash, ou Colonne).
  function rangValide(rang, colonne) {
    return Number.isInteger(rang) && rang >= 1 && rang <= (colonne ? NB_ETAPES_COLONNE : NB_ETAPES_FLASH);
  }
  const estModeGrade = mode => mode === "grade" || mode === "entrainement";
  // « 20e kyu », « 1er kyu », « 1er dan », « 20e dan » ; en Colonne, du 10e
  // kyu (41) au 1er kyu (50), du 1er dan (51) au 10e dan (60) — les mots du noyau.
  const ordinal = k => `${k}${k === 1 ? "er" : "e"}`;
  function nomGrade(n) {
    if (estGradeColonne(n)) {
      const k = n - NB_GRADES;
      return k > NB_KYU_COLONNE ? `${ordinal(k - NB_KYU_COLONNE)} dan` : `${ordinal(NB_KYU_COLONNE + 1 - k)} kyu`;
    }
    if (!gradeValide(n)) return "";
    return n <= 20 ? `${ordinal(21 - n)} kyu` : `${ordinal(n - 20)} dan`;
  }

  // Une séance : les douze champs, dans cet ordre, et rien d'autre.
  const SEANCE_CHAMPS = Object.freeze(["jour", "mode", "operations", "chiffresMin", "chiffresMax", "nombres", "temps", "calculs", "faits", "score", "id", "ordre"]);
  // L'identifiant d'une séance : un entier de 1 à ID_MAX (sous la borne des
  // entiers du serveur), tiré par la page au début de la séance.
  const ID_MAX = 999999;
  // L'ordre d'une séance : un entier de 1 à ORDRE_MAX (la borne des entiers du
  // serveur, lib/progression.php) — un million de séances, jamais atteint.
  const ORDRE_MAX = 1000000;
  // D8 (conception du 22/10/2026) : 500 séances ≈ 30 ko, sous la borne du serveur.
  const SEANCES_MAX = 500;
  const NUMERO_MAX = 9999;

  // Ce que lib/applis.php doit déclarer pour « flash-anzan » : les clés (à
  // toute profondeur), les mots et le motif des numéros de séance. Un test
  // compare le texte du catalogue à ces trois listes.
  const CLES_SERVEUR = Object.freeze(["version", "epoque", "reglages", "rang", "mode", "flash", "colonne",
    "operations", "chiffresMin", "chiffresMax", "nombres", "temps", "limite", "calculs", "son", "seances", "etapeFlash", "etapeColonne"]);
  const MOTS_SERVEUR = Object.freeze(["flash", "colonne", "plus", "plusmoins", "aucun", "bip", "grade", "entrainement"]);
  const MOTIF_SEANCES_PHP = "/^[1-9]\\d{0,3}$/";
  const COMPTE_MAX = 1000000;

  // ------------------------------------------------------------- utilitaires

  function cloner(valeur) {
    return JSON.parse(JSON.stringify(valeur));
  }

  function entier(valeur, minimum, maximum, defaut) {
    const nombre = typeof valeur === "string" && /^-?\d+$/.test(valeur) ? Number(valeur) : valeur;
    if (!Number.isInteger(nombre)) return defaut;
    return Math.min(maximum, Math.max(minimum, nombre));
  }

  function dateOuNull(valeur) {
    if (typeof valeur !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return null;
    const [annee, mois, jour] = valeur.split("-").map(Number);
    // L'année 0000 n'existe pas pour le serveur (checkdate) : il retirerait la
    // date, et la séance disparaîtrait au retour (3e relecture Codex, 24/10/2026).
    if (annee < 1 || mois < 1 || mois > 12 || jour < 1) return null;
    const dernier = new Date(Date.UTC(annee, mois, 0)).getUTCDate();
    return jour <= dernier ? valeur : null;
  }

  // Le jour LOCAL de l'appareil (à la Réunion, le jour UTC bascule à 4 h du
  // matin) — la même règle que Défi tables, SPLAT! et Coffres.
  function jourLocal(instant) {
    const d = instant instanceof Date ? instant : new Date(typeof instant === "number" ? instant : Date.now());
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function dans(liste, valeur, defaut) {
    return liste.indexOf(valeur) >= 0 ? valeur : defaut;
  }

  // ------------------------------------------------------------- le format

  function creer() {
    return {version: VERSION, epoque: 0, reglages: {}, seances: {}};
  }

  // Les réglages d'un mode, propres : la même règle que flash_anzan_core.js
  // (normaliser) — rien d'inconnu ne passe, les bornes tiennent, « de » reste
  // sous « à ».
  function normaliserReglagesMode(mode, brut) {
    const m = dans(MODES, mode, "flash");
    const d = DEFAUTS[m];
    const b = brut && typeof brut === "object" && !Array.isArray(brut) ? brut : {};
    const chiffresMin = entier(b.chiffresMin, CHIFFRES.min, CHIFFRES.max, d.chiffresMin);
    let chiffresMax = entier(b.chiffresMax, CHIFFRES.min, CHIFFRES.max, d.chiffresMax);
    if (chiffresMin > chiffresMax) chiffresMax = chiffresMin;
    const r = {
      operations: dans(OPERATIONS, b.operations, d.operations),
      chiffresMin,
      chiffresMax,
      nombres: entier(b.nombres, NOMBRES.min, NOMBRES.max, d.nombres),
      calculs: dans(CALCULS, b.calculs, d.calculs)
    };
    if (m === "flash") {
      r.temps = dans(TEMPS, b.temps, d.temps);
      r.son = dans(SONS, b.son, d.son);
    } else {
      r.limite = dans(LIMITES, b.limite, d.limite);
    }
    return r;
  }

  // Les réglages du parcours : {} tant que l'élève n'en a pas choisi (la page
  // prend alors ses valeurs de départ) ; sinon le mode et les deux modes, et
  // leur RANG : +1 à chaque changement (sauverReglages). En fusion, le rang le
  // plus haut gagne — sans lui, un appareil resté sur d'anciens réglages les
  // réécrivait sur le compte à sa réouverture (relecture Codex, 23/10/2026).
  function normaliserReglages(brut) {
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) return {};
    const r = {};
    if (MODES.indexOf(brut.mode) >= 0) r.mode = brut.mode;
    MODES.forEach(mode => {
      if (brut[mode] && typeof brut[mode] === "object") r[mode] = normaliserReglagesMode(mode, brut[mode]);
    });
    if (!Object.keys(r).length) return {};
    const rang = entier(brut.rang, 0, COMPTE_MAX, 0);
    if (rang) r.rang = rang;
    return r;
  }

  function rangDesReglages(reglages) {
    return reglages && Number.isInteger(reglages.rang) ? reglages.rang : 0;
  }

  function numeroValide(valeur) {
    return Number.isInteger(valeur) && valeur >= 1 && valeur <= NUMERO_MAX;
  }

  // Une séance lisible, dans l'objet {jour, mode, operations, …} ; null sinon.
  // Une séance sans calcul fait n'en est pas une.
  function normaliserSeance(brut) {
    const liste = Array.isArray(brut) ? brut : (brut && typeof brut === "object" ? SEANCE_CHAMPS.map(champ => brut[champ]) : null);
    if (!liste || liste.length < SEANCE_CHAMPS.length) return null;
    const s = {};
    SEANCE_CHAMPS.forEach((champ, i) => { s[champ] = liste[i]; });
    s.jour = dateOuNull(s.jour);
    if (!s.jour || MODES_SEANCE.indexOf(s.mode) < 0 || OPERATIONS.indexOf(s.operations) < 0) return null;
    // Les réglages libres vont jusqu'à 5 chiffres ; une étape, jusqu'à 8.
    const chiffresPlafond = estModeGrade(s.mode) ? CHIFFRES_ETAPE_MAX : CHIFFRES.max;
    s.chiffresMin = entier(s.chiffresMin, 0, chiffresPlafond + 1, 0);
    s.chiffresMax = entier(s.chiffresMax, 0, chiffresPlafond + 1, 0);
    if (s.chiffresMin < CHIFFRES.min || s.chiffresMax > chiffresPlafond || s.chiffresMin > s.chiffresMax) return null;
    s.nombres = entier(s.nombres, 0, NOMBRES.max + 1, 0);
    if (s.nombres < NOMBRES.min || s.nombres > NOMBRES.max) return null;
    s.temps = entier(s.temps, -1, COMPTE_MAX, -1);
    if (estModeGrade(s.mode)) {
      // Une étape d'un grade : exactement sa ligne, rien d'approché ; 10
      // calculs pour un passage, 5 pour un entraînement. Un numéro de
      // l'ancienne grille (1 … 53) n'est pas une étape : la séance est
      // ignorée, sans erreur.
      const e = etape(s.temps);
      const calculsDeLEtape = s.mode === "entrainement" ? ENTRAINEMENT_CALCULS : [e ? e.calculs : GRADE_CALCULS];
      if (!e || s.operations !== e.operations || s.chiffresMin !== e.chiffresMin || s.chiffresMax !== e.chiffresMax
        || s.nombres !== e.nombres || calculsDeLEtape.indexOf(s.calculs) < 0) return null;
    } else if ((s.mode === "flash" ? TEMPS : LIMITES).indexOf(s.temps) < 0) return null;
    if (!estModeGrade(s.mode) && CALCULS.indexOf(s.calculs) < 0) return null;
    s.faits = entier(s.faits, 0, s.calculs, 0);
    if (!s.faits) return null;
    s.score = entier(s.score, 0, s.faits, 0);
    if (!Number.isInteger(s.id) || s.id < 1 || s.id > ID_MAX) return null;
    if (!Number.isInteger(s.ordre) || s.ordre < 1 || s.ordre > ORDRE_MAX) return null;
    return s;
  }

  // La séance telle qu'elle part au serveur : la liste.
  function seanceEnListe(s) {
    return SEANCE_CHAMPS.map(champ => s[champ]);
  }

  // Les réglages d'une séance, au format de la page (temps ou limite).
  function reglagesDeSeance(s) {
    const r = {operations: s.operations, chiffresMin: s.chiffresMin, chiffresMax: s.chiffresMax, nombres: s.nombres, calculs: s.calculs};
    if (estModeGrade(s.mode)) { r.etape = s.temps; r.grade = etape(s.temps).grade; }
    else if (s.mode === "flash") r.temps = s.temps; else r.limite = s.temps;
    return r;
  }

  // Un PASSAGE réussi : 10 calculs faits, le seuil de l'étape atteint (7 en
  // Flash, 8 en Colonne). La feuille japonaise des dan se juge au score seul :
  // au 1er dan, 10 colonnes justes suffisent, on n'a pas à finir les 30.
  function passageValable(numero, faits, score) {
    const e = etape(numero);
    return Boolean(e) && score >= e.seuil && (e.feuille || faits >= e.calculs);
  }
  function passageReussi(s) {
    return s.mode === "grade" && passageValable(s.temps, s.faits, s.score);
  }

  const I_JOUR = SEANCE_CHAMPS.indexOf("jour");
  const I_MODE = SEANCE_CHAMPS.indexOf("mode");
  const I_TEMPS = SEANCE_CHAMPS.indexOf("temps");
  const I_FAITS = SEANCE_CHAMPS.indexOf("faits");
  const I_SCORE = SEANCE_CHAMPS.indexOf("score");
  const I_ID = SEANCE_CHAMPS.indexOf("id");
  const I_ORDRE = SEANCE_CHAMPS.indexOf("ordre");

  // Les numéros d'un parcours, en ordre croissant.
  function numeros(p) {
    return Object.keys(p.seances).map(Number).filter(numeroValide).sort((a, b) => a - b);
  }

  // L'ORDRE DU TEMPS, le seul du moteur : l'ordre de la séance, puis son
  // identifiant (deux appareils hors ligne qui ont pris le même ordre). Le
  // JOUR n'y entre pas : il vient de l'horloge de l'appareil, et une tablette
  // à la mauvaise date faisait sortir une séance neuve des 500 dès son entrée
  // (4e relecture Codex, 24/10/2026). Le numéro non plus : une place, qui ne
  // se compare pas d'un appareil à l'autre (3e relecture). L'ordre, lui,
  // voyage avec la séance et ne change jamais.
  function avant(x, y) {
    if (x[I_ORDRE] !== y[I_ORDRE]) return x[I_ORDRE] - y[I_ORDRE];
    return x[I_ID] - y[I_ID];
  }

  // La plus avancée de deux vues d'une même séance : le plus de calculs
  // faits, puis le meilleur score ; à égalité, le plus PETIT ordre (une copie
  // dont les ordres ont été resserrés, voir ordreSuivant, l'emporte sur une
  // copie ancienne), puis un choix FIXE sur le texte — le même dans les deux
  // sens de la fusion.
  function plusAvancee(a, b) {
    if (a[I_FAITS] !== b[I_FAITS]) return b[I_FAITS] > a[I_FAITS] ? b : a;
    if (a[I_SCORE] !== b[I_SCORE]) return b[I_SCORE] > a[I_SCORE] ? b : a;
    if (a[I_ORDRE] !== b[I_ORDRE]) return b[I_ORDRE] < a[I_ORDRE] ? b : a;
    return JSON.stringify(b) > JSON.stringify(a) ? b : a;
  }

  // Deux appareils hors ligne ont pu tirer le même identifiant pour deux
  // séances différentes (I3) : ce qu'elles SONT les distingue, et la seconde
  // reçoit un autre identifiant, toujours le même quel que soit l'appareil.
  const empreinteSeance = s => JSON.stringify(s.filter((_, i) => i !== I_FAITS && i !== I_SCORE && i !== I_ID && i !== I_ORDRE));
  function autreId(texte) {
    let h = 2166136261;
    for (let i = 0; i < texte.length; i += 1) h = Math.imul(h ^ texte.charCodeAt(i), 16777619) >>> 0;
    return 1 + h % ID_MAX;
  }
  function uneParSeance(seances) {
    const parId = new Map();
    seances.map(s => [s, empreinteSeance(s)]).sort((x, y) => (x[0][I_ID] - y[0][I_ID]) || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0)).forEach(([s, texte]) => {
      let id = s[I_ID];
      for (let saut = 0; parId.has(id) && parId.get(id).texte !== texte; saut += 1) id = autreId(`${s[I_ID]}:${saut}:${texte}`);
      const deja = parId.get(id);
      const garde = deja ? plusAvancee(deja.seance, s).slice() : s.slice();
      garde[I_ID] = id;
      parId.set(id, {texte, seance: garde});
    });
    return [...parId.values()].map(x => x.seance);
  }
  // Les 500 gardées : une séance reste si elle est récente par son ORDRE ou par
  // son JOUR (I4). L'ordre seul jetait la séance du jour d'un appareil qui ne
  // connaissait pas les autres ; le jour seul croirait une horloge fausse.
  function lesPlusRecentes(triees) {
    if (triees.length <= SEANCES_MAX) return triees;
    const rang = new Map(triees.map((s, i) => [s, i]));
    [...triees].sort((x, y) => (x[I_JOUR] < y[I_JOUR] ? -1 : x[I_JOUR] > y[I_JOUR] ? 1 : avant(x, y))).forEach((s, i) => { if (i > rang.get(s)) rang.set(s, i); });
    const gardees = new Set([...triees].sort((x, y) => (rang.get(y) - rang.get(x)) || avant(y, x)).slice(0, SEANCES_MAX));
    return triees.filter(s => gardees.has(s));
  }

  // Range des séances (des listes propres) dans p : une seule par
  // identifiant (la plus avancée), dans l'ordre du temps, les SEANCES_MAX
  // plus récentes, aux places 1, 2, 3… Les numéros ne sont que des places :
  // les mêmes séances donnent toujours le même parcours, sur tous les
  // appareils — rien à renvoyer au serveur quand rien n'a changé (3e
  // relecture Codex, 24/10/2026). Modifie p, le rend.
  function ranger(p, listes) {
    const triees = uneParSeance(listes).sort(avant);
    // La plus haute étape réussie de chaque mode : celle que p connaissait,
    // ou celle d'un passage réussi — comptée AVANT que la borne fasse sortir
    // les plus vieilles séances.
    let flash = rangValide(p.etapeFlash, false) ? p.etapeFlash : 0;
    let colonne = rangValide(p.etapeColonne, true) ? p.etapeColonne : 0;
    triees.forEach(s => {
      if (s[I_MODE] !== "grade" || !passageValable(s[I_TEMPS], s[I_FAITS], s[I_SCORE])) return;
      const rang = rangEtape(s[I_TEMPS]);
      if (etapeColonne(s[I_TEMPS])) { if (rang > colonne) colonne = rang; } else if (rang > flash) flash = rang;
    });
    p.seances = {};
    lesPlusRecentes(triees).forEach((s, i) => { p.seances[String(i + 1)] = s.slice(); });
    // Absent tant qu'aucune étape n'est réussie : le parcours d'une élève
    // qui ne passe pas de grade reste octet pour octet celui d'avant.
    if (flash) p.etapeFlash = flash; else delete p.etapeFlash;
    if (colonne) p.etapeColonne = colonne; else delete p.etapeColonne;
    return p;
  }

  function listes(p) {
    return numeros(p).map(n => p.seances[String(n)]);
  }

  // Une version 1 : un parcours écrit avant les marches du Flash. Le moteur
  // de la version 1 a TOUJOURS écrit « version: 1 » (creer, puis normaliser) et
  // le serveur garde cet entier : c'est le seul cas converti (relecture Codex
  // du 29/11/2026 : « 2 » en texte, une version absente, 0, 1,5 … pris pour
  // une version 1 auraient donné une étape de plus à une copie de la version
  // 2). Tout autre parcours se lit sur la grille d'aujourd'hui, jamais
  // converti. Sur l'appareil, c'est la CLÉ qui décide (lireCase) : la case de
  // la version 2 n'est jamais convertie, l'ancienne l'est toujours.
  function estVersion1(brut) {
    return brut.version === 1;
  }
  // Une version 2 (26/12/2026) : l'entier 2, que le moteur des marches du
  // Flash a toujours écrit — même règle.
  function estVersion2(brut) {
    return brut.version === 2;
  }

  // Une séance de version 2, son numéro d'étape de Colonne converti.
  function seanceDepuisVersion2(brut) {
    return convertirNumero(brut, numeroDepuisVersion2);
  }

  // Une séance de version 1 (liste ou objet), son numéro d'étape converti
  // (numeroDepuisVersion1) ; une séance de Flash ou de Colonne libre, ou
  // illisible, est rendue telle quelle : normaliserSeance la juge ensuite.
  function seanceDepuisVersion1(brut) {
    return convertirNumero(brut, numeroDepuisVersion1);
  }
  function convertirNumero(brut, conversion) {
    const numero = valeur => conversion(typeof valeur === "string" && /^-?\d+$/.test(valeur) ? Number(valeur) : valeur);
    if (Array.isArray(brut)) {
      if (!estModeGrade(brut[I_MODE])) return brut;
      const copie = brut.slice();
      copie[I_TEMPS] = numero(copie[I_TEMPS]);
      return copie;
    }
    if (!brut || typeof brut !== "object" || !estModeGrade(brut.mode)) return brut;
    return Object.assign({}, brut, {temps: numero(brut.temps)});
  }

  function normaliser(brut) {
    const p = creer();
    // Une copie dont la liste des séances est illisible ne vaut rien, son époque
    // non plus (I6) ; sans la clé « seances », c'est une remise à zéro : valable.
    if (!brut || typeof brut !== "object" || Array.isArray(brut)
      || (brut.seances !== undefined && (brut.seances === null || typeof brut.seances !== "object"))) return p;
    // Versions 1 et 2 : la Colonne passe par RANGS_VERSION_2.
    // Version 1 : la plus haute étape réussie du Flash et les numéros des
    // séances d'étape passent par RANGS_VERSION_1 ; le résultat est de
    // version 3 (creer), il ne sera plus jamais converti.
    const ancienne = estVersion1(brut);
    const avantV3 = ancienne || estVersion2(brut);
    p.epoque = entier(brut.epoque, 0, COMPTE_MAX, 0);
    p.reglages = normaliserReglages(brut.reglages);
    // « gradeReussi » et « gradeColonne » de l'ancienne grille ne sont pas
    // lus : remis à zéro (décision du 22/11/2026).
    const flashLu = entier(brut.etapeFlash, 0, ancienne ? NB_ETAPES_FLASH_VERSION_1 : NB_ETAPES_FLASH, 0);
    const flash = ancienne ? rangDepuisVersion1(flashLu) : flashLu;
    if (flash) p.etapeFlash = flash;
    const colonneLue = entier(brut.etapeColonne, 0, avantV3 ? NB_ETAPES_COLONNE_VERSION_2 : NB_ETAPES_COLONNE, 0);
    const colonne = avantV3 ? rangColonneDepuisVersion2(colonneLue) : colonneLue;
    if (colonne) p.etapeColonne = colonne;
    const seances = brut.seances && typeof brut.seances === "object" && !Array.isArray(brut.seances) ? brut.seances : {};
    const propres = [];
    Object.keys(seances).forEach(cle => {
      if (!/^[1-9]\d{0,3}$/.test(cle)) return;
      const enV2 = ancienne ? seanceDepuisVersion1(seances[cle]) : seances[cle];
      const s = normaliserSeance(avantV3 ? seanceDepuisVersion2(enV2) : enV2);
      if (s) propres.push(seanceEnListe(s));
    });
    return ranger(p, propres);
  }

  // Vide : aucune séance et aucun réglage choisi.
  function estVide(parcours) {
    const p = normaliser(parcours);
    return !Object.keys(p.seances).length && !Object.keys(p.reglages).length;
  }

  // Le numéro de la séance qui porte cet identifiant, ou null.
  function numeroDeId(p, id) {
    const trouve = numeros(p).find(n => p.seances[String(n)][I_ID] === id);
    return trouve === undefined ? null : trouve;
  }

  // Un identifiant libre dans ce parcours : le tirage, ou le suivant s'il est
  // déjà pris (deux tirages égaux, ou une page de test au hasard figé).
  function idLibre(parcours, tirage) {
    const p = normaliser(parcours);
    const pris = {};
    numeros(p).forEach(n => { pris[p.seances[String(n)][I_ID]] = true; });
    let id = Number.isInteger(tirage) && tirage >= 1 && tirage <= ID_MAX ? tirage : 1 + Math.floor(Math.random() * ID_MAX);
    while (pris[id]) id = id >= ID_MAX ? 1 : id + 1;
    return id;
  }

  // L'ordre d'une séance qui entre dans ce parcours : le plus grand qu'il
  // connaît, plus un. Après une fusion, le parcours connaît les séances des
  // deux appareils : la suivante passe après toutes. Si la borne ORDRE_MAX est
  // atteinte (une seule séance trafiquée à 1 000 000 suffisait : toutes les
  // suivantes prenaient le même ordre et la borne les jetait à l'entrée — 4e
  // relecture Codex), les ordres sont d'abord RESSERRÉS 1, 2, 3… dans le même
  // ordre : la suivante a de nouveau sa place, après toutes. Modifie p.
  function ordreSuivant(p) {
    let plusGrand = 0;
    listes(p).forEach(s => { if (s[I_ORDRE] > plusGrand) plusGrand = s[I_ORDRE]; });
    if (plusGrand < ORDRE_MAX) return plusGrand + 1;
    const rangees = listes(p).slice().sort(avant);
    rangees.forEach((s, i) => { s[I_ORDRE] = i + 1; });
    ranger(p, rangees);
    return rangees.length + 1;
  }

  // L'ordre de la séance qui porte cet identifiant, ou null (la page le garde
  // pour le redonner à la note suivante, voir noterSeance).
  function ordreDeId(parcours, id) {
    const p = normaliser(parcours);
    const n = numeroDeId(p, id);
    return n === null ? null : p.seances[String(n)][I_ORDRE];
  }

  // La séance la plus récente d'un parcours (la dernière place), ou null.
  function derniereSeance(p) {
    const liste = listes(p);
    return liste.length ? liste[liste.length - 1] : null;
  }

  // Deux parcours du même élève (deux appareils, ou le serveur et la case).
  function fusionner(premier, second) {
    const a = normaliser(premier);
    const b = normaliser(second);
    if (a.epoque !== b.epoque) return a.epoque > b.epoque ? a : b;
    const fusion = creer();
    fusion.epoque = a.epoque;
    // La plus haute étape réussie ne fait que monter : la plus haute des deux.
    const flash = Math.max(a.etapeFlash || 0, b.etapeFlash || 0);
    if (flash) fusion.etapeFlash = flash;
    const colonne = Math.max(a.etapeColonne || 0, b.etapeColonne || 0);
    if (colonne) fusion.etapeColonne = colonne;
    // L'union par identifiant, rangée dans l'ordre du temps : aucune séance
    // ne dépend de la place qu'elle avait dans l'une ou l'autre copie.
    ranger(fusion, listes(a).concat(listes(b)));
    // Les réglages : ceux du rang le plus haut (le dernier changement) ; à
    // rang égal, ceux du parcours dont la séance est la plus récente ; à
    // égalité encore, un ordre FIXE sur le texte des réglages — le même
    // résultat dans les deux sens, pour que deux appareils qui ont chacun
    // changé une fois depuis le même rang tombent d'accord au lieu de se
    // réécrire l'un l'autre à chaque ouverture (2e relecture Codex, 24/10/2026).
    const ra = rangDesReglages(a.reglages);
    const rb = rangDesReglages(b.reglages);
    const da = derniereSeance(a);
    const db = derniereSeance(b);
    const ta = JSON.stringify(a.reglages);
    const tb = JSON.stringify(b.reglages);
    let bGagne;
    if (rb !== ra) bGagne = rb > ra;
    else if (da && db && avant(da, db) !== 0) bGagne = avant(db, da) > 0;
    else if (!da !== !db) bGagne = Boolean(db);
    else bGagne = tb > ta;
    const prioritaire = bGagne ? b : a;
    const autre = bGagne ? a : b;
    fusion.reglages = Object.keys(prioritaire.reglages).length ? cloner(prioritaire.reglages) : cloner(autre.reglages);
    return normaliser(fusion);
  }

  // --------------------------------------------------- les gestes de l'appli
  //
  // Chacun rend un parcours NEUF (le reçu n'est pas modifié).

  // Le numéro que prendrait une séance nouvelle du jour le plus récent : la
  // place après la dernière (la dernière, quand la borne est atteinte).
  function numeroSuivant(parcours) {
    return Math.min(SEANCES_MAX, Object.keys(normaliser(parcours).seances).length + 1);
  }

  // La séance en cours (ou finie) est notée : `seance` = {id, mode, reglages,
  // faits, score}, `jour` le jour local de la page (les tests le donnent).
  // `id` : l'identifiant tiré par la page au début de la séance (idLibre) ;
  // si une séance du parcours le porte déjà — à n'importe quel numéro, une
  // fusion a pu la déplacer —, elle est mise à jour et garde son ORDRE et son
  // JOUR (celui où elle a commencé : une séance qui passe minuit ne change pas
  // de jour). Sinon, `seance.ordre` et `seance.jour` — l'ordre et le jour que
  // la page a gardés depuis la première note — s'il y en a : une séance sortie du parcours (une fusion
  // a apporté 500 séances pendant qu'elle se jouait) revient avec SON ordre,
  // quel que soit le chemin (4e relecture Codex) ; sinon l'ordre suivant
  // (ordreSuivant), après toutes les séances que le parcours connaît. Rend
  // {parcours, numero} — numero null si la séance n'y est pas (rien noté, ou
  // plus ancienne que les 500 gardées). Une séance sans calcul fait, ou sans
  // identifiant, n'est pas notée.
  function noterSeance(parcours, seance, jour) {
    const p = normaliser(parcours);
    const s = seance && typeof seance === "object" ? seance : {};
    const r = s.reglages && typeof s.reglages === "object" ? s.reglages : {};
    const mode = dans(MODES_SEANCE, s.mode, "flash");
    const propre = normaliserSeance({
      jour: dateOuNull(jour) || jourLocal(),
      mode,
      operations: r.operations,
      chiffresMin: r.chiffresMin,
      chiffresMax: r.chiffresMax,
      nombres: r.nombres,
      temps: estModeGrade(mode) ? r.etape : (mode === "flash" ? r.temps : r.limite),
      calculs: r.calculs,
      faits: s.faits,
      score: s.score,
      id: s.id,
      ordre: 1
    });
    if (!propre) return {parcours: p, numero: null};
    let deja = numeroDeId(p, propre.id);
    // Le même identifiant, mais une autre séance (celle d'un autre appareil) :
    // elle reste, ranger() donne un autre identifiant à l'une des deux.
    const memes = ["mode", "operations", "chiffresMin", "chiffresMax", "nombres", "temps", "calculs"];
    if (deja !== null && memes.some(c => p.seances[String(deja)][SEANCE_CHAMPS.indexOf(c)] !== propre[c])) deja = null;
    if (deja !== null) {
      propre.ordre = p.seances[String(deja)][I_ORDRE];
      propre.jour = p.seances[String(deja)][I_JOUR];
    } else if (Number.isInteger(s.ordre) && s.ordre >= 1 && s.ordre <= ORDRE_MAX) {
      propre.ordre = s.ordre;
      if (dateOuNull(s.jour)) propre.jour = s.jour;
    } else {
      propre.ordre = ordreSuivant(p);
    }
    ranger(p, listes(p).concat([seanceEnListe(propre)]));
    return {parcours: p, numero: numeroDeId(p, propre.id)};
  }

  // Les réglages de l'élève changent (un mode, un pas, un choix) : le parcours
  // garde les derniers, par mode, et le mode choisi — au rang suivant, pour
  // que la fusion sache lesquels sont les plus récents.
  function sauverReglages(parcours, reglages) {
    const p = normaliser(parcours);
    const r = normaliserReglages(reglages);
    if (Object.keys(r).length) r.rang = Math.min(COMPTE_MAX, rangDesReglages(p.reglages) + 1);
    p.reglages = r;
    return p;
  }

  // Ce qui part au serveur : exactement le format, rien de plus.
  function pourServeur(parcours) {
    return normaliser(parcours);
  }

  // ------------------------------------------------------- ce qu'on en lit
  //
  // Tout ce que la page, la tuile de Mon espace et « Ma classe » affichent
  // d'un parcours, lu ici et nulle part ailleurs.

  // Les séances, de la plus récente à la plus ancienne (l'ordre du temps :
  // l'ordre, puis l'identifiant), chacune dans l'objet de la page :
  // {numero, jour, mode, reglages,
  // calculs (prévus), faits, score, arretee}.
  function historique(parcours) {
    const p = normaliser(parcours);
    return numeros(p)
      .sort((x, y) => avant(p.seances[String(y)], p.seances[String(x)]))
      .map(n => {
        const s = normaliserSeance(p.seances[String(n)]);
        const vue = {numero: n, id: s.id, jour: s.jour, mode: s.mode, reglages: reglagesDeSeance(s),
          calculs: s.calculs, faits: s.faits, score: s.score, feuille: s.mode === "grade" && Boolean(etape(s.temps).feuille),
          arretee: s.faits < s.calculs && !(s.mode === "grade" && etape(s.temps).feuille)};
        if (estModeGrade(s.mode)) {
          vue.etape = s.temps;
          vue.grade = etape(s.temps).grade;
          if (s.mode === "grade") vue.reussi = passageReussi(s);
        }
        return vue;
      });
  }

  // Le compte : les calculs faits, les jours d'entraînement (des jours
  // distincts), les séances, le premier et le dernier jour.
  function resume(parcours) {
    const liste = historique(parcours);
    const jours = {};
    let calculs = 0;
    let justes = 0;
    liste.forEach(s => { jours[s.jour] = true; calculs += s.faits; justes += s.score; });
    return {
      calculs,
      justes,
      jours: Object.keys(jours).length,
      seances: liste.length,
      premier: Object.keys(jours).sort()[0] || null,
      dernier: Object.keys(jours).sort().pop() || null
    };
  }

  // Les mots du compte, partout les mêmes (tuile, « Mon historique », Ma
  // classe) : « 230 calculs · 5 jours d'entraînement » ; rien sans calcul.
  function texteResume(resumeOuParcours) {
    const r = resumeOuParcours && typeof resumeOuParcours.calculs === "number" && typeof resumeOuParcours.jours === "number"
      ? resumeOuParcours : resume(resumeOuParcours);
    if (!r.calculs) return "";
    return `${r.calculs} calcul${r.calculs > 1 ? "s" : ""} · ${r.jours} jour${r.jours > 1 ? "s" : ""} d’entraînement`;
  }

  // Ce que « Ma classe » montre d'un élève : le compte, le dernier jour, les
  // dix dernières séances, et où il en est des grades — `grade` et
  // `gradeColonne` : le NUMÉRO du plus haut grade gagné dans chaque mode (0 :
  // aucun), pour que nomGrade le nomme ; `enCours` et `enCoursColonne` : le
  // grade et l'étape à tenter (« 12e kyu · étape 2 sur 3 » ; rien avant la
  // première étape réussie, rien quand tout est gagné).
  function resumeProf(parcours) {
    const r = resume(parcours);
    const grade = gradeReussi(parcours);
    const rang = gradeColonneReussi(parcours);
    const gradeColonne = rang ? NB_GRADES + rang : 0;
    const enCours = texteEnCours(parcours, false);
    const enCoursColonne = texteEnCours(parcours, true);
    // « etapesReussies » (relecture Codex du 29/11/2026) : la plus haute
    // étape réussie dans chaque mode, même quand ses séances sont sorties des
    // 500 gardées — Ma classe montre alors le grade, sans compte de calculs.
    return Object.assign(r, {texte: texteResume(r), dernieres: historique(parcours).slice(0, 10), commence: r.calculs > 0,
      grade, gradeColonne, enCours, enCoursColonne, texteGrade: texteGradesReussis(grade, gradeColonne, enCours, enCoursColonne),
      etapesReussies: {flash: etapeReussie(parcours, false), colonne: etapeReussie(parcours, true)}});
  }

  // ------------------------------------------------- les grades et les étapes
  //
  // Barème révisé (22/11/2026). Les cadenas : l'étape qui suit la plus haute
  // réussie est ouverte, celles d'avant aussi (on peut retenter une étape
  // réussie), les autres sont fermées. Un grade est GAGNÉ quand sa dernière
  // étape est réussie : c'est là que se gagne sa carte (ou son estampe).

  // Le rang de la plus haute étape réussie (0 : aucune), en Flash ou en Colonne.
  function etapeReussie(parcours, colonne) {
    const p = normaliser(parcours);
    const rang = colonne ? p.etapeColonne : p.etapeFlash;
    return rangValide(rang, Boolean(colonne)) ? rang : 0;
  }

  // Le plus haut grade gagné d'une liste d'étapes dont `rang` sont réussies
  // (0 : aucun) : le grade de la dernière étape réussie si c'est la dernière
  // de son grade, sinon le grade d'avant.
  function gradeGagne(etapes, rang, premier) {
    if (!rang) return 0;
    const e = etapes[rang - 1];
    const suivante = etapes[rang];
    return !suivante || suivante.grade !== e.grade ? e.grade : (e.grade > premier ? e.grade - 1 : 0);
  }

  // Le plus haut grade gagné en Flash (0 : aucun ; 1 = 20e kyu … 40 = 20e dan).
  function gradeReussi(parcours) {
    return gradeGagne(ETAPES_FLASH, etapeReussie(parcours, false), 1);
  }

  // « 🥋 Grade réussi : 13e kyu » ; rien sans grade gagné.
  function texteGradeReussi(grade) {
    return gradeValide(grade) ? `🥋 Grade réussi\u00a0: ${nomGrade(grade)}` : "";
  }

  // Le plus haut grade gagné en Colonne, en RANG (0 : aucun ; 1 = 10e kyu).
  function gradeColonneReussi(parcours) {
    const n = gradeGagne(ETAPES_COLONNE, etapeReussie(parcours, true), PREMIER_COLONNE);
    return n ? n - NB_GRADES : 0;
  }

  // L'étape à tenter d'un mode : {numero, grade, rang, sur}, ou null quand
  // toutes les étapes sont réussies.
  function etapeATenter(parcours, colonne) {
    const etapes = colonne ? ETAPES_COLONNE : ETAPES_FLASH;
    const e = etapes[etapeReussie(parcours, colonne)];
    if (!e) return null;
    const duGrade = etapesDuGrade(e.grade);
    return {numero: e.numero, grade: e.grade, rang: duGrade.indexOf(e) + 1, sur: duGrade.length};
  }

  // « 12e kyu · étape 2 sur 3 », « 9e kyu » (un grade à une seule étape) :
  // le grade et l'étape à tenter. Rien tant qu'aucune étape n'est réussie
  // (l'élève n'a pas commencé les grades), rien quand tout est gagné.
  function texteEnCours(parcours, colonne) {
    if (!etapeReussie(parcours, colonne)) return "";
    const e = etapeATenter(parcours, colonne);
    if (!e) return "";
    return e.sur > 1 ? `${nomGrade(e.grade)} · étape ${e.rang} sur ${e.sur}` : nomGrade(e.grade);
  }

  // Ce que « Ma classe » écrit des grades, une phrase par mode :
  // « 🥋 Flash : 13e kyu réussi, 12e kyu · étape 2 sur 3 en cours » ; un
  // mode sans étape réussie ne dit rien.
  function texteGradesReussis(grade, gradeColonne, enCours, enCoursColonne) {
    const phrase = (mode, n, cours) => {
      const morceaux = [];
      if (n) morceaux.push(`${nomGrade(n)} réussi`);
      if (cours) morceaux.push(`${cours} en cours`);
      return morceaux.length ? `${mode}\u00a0: ${morceaux.join(", ")}` : "";
    };
    const phrases = [phrase("Flash", gradeValide(grade) ? grade : 0, enCours || ""), phrase("Colonne", estGradeColonne(gradeColonne) ? gradeColonne : 0, enCoursColonne || "")].filter(Boolean);
    return phrases.length ? `🥋 ${phrases.join(" — ")}` : "";
  }

  // Les grades d'un mode, pour l'écran des grades : {numero, nom, reussi
  // (gagné), ouvert, actuel (celui de l'étape à tenter), meilleur (le
  // meilleur score d'un passage complet de sa DERNIÈRE étape encore dans
  // l'historique, ou null), etape (le rang de son étape à tenter : 1 … ;
  // 0 s'il est gagné ou fermé), etapes : [{numero, rang, reussie, ouverte,
  // actuelle, meilleur}]}.
  function etatDesGrades(parcours, colonne) {
    const etapes = colonne ? ETAPES_COLONNE : ETAPES_FLASH;
    const faites = etapeReussie(parcours, colonne);
    const meilleurs = {};
    historique(parcours).forEach(s => {
      if (s.mode !== "grade" || (s.faits < s.calculs && !s.reussi)) return;
      if (!(s.etape in meilleurs) || s.score > meilleurs[s.etape]) meilleurs[s.etape] = s.score;
    });
    const premier = colonne ? PREMIER_COLONNE : 1;
    const combien = colonne ? NB_GRADES_COLONNE : NB_GRADES;
    return Array.from({length: combien}, (_, i) => {
      const n = premier + i;
      const duGrade = etapes.filter(e => e.grade === n).map((e, k) => {
        const rang = rangEtape(e.numero);
        return {numero: e.numero, rang: k + 1, reussie: rang <= faites, ouverte: rang <= faites + 1, actuelle: rang === faites + 1,
          meilleur: e.numero in meilleurs ? meilleurs[e.numero] : null};
      });
      const derniere = duGrade[duGrade.length - 1];
      const actuelle = duGrade.find(e => e.actuelle);
      return {numero: n, rang: i + 1, nom: nomGrade(n), seuil: seuilGrade(n),
        reussi: derniere.reussie, ouvert: duGrade[0].ouverte, actuel: Boolean(actuelle), meilleur: derniere.meilleur,
        etape: actuelle ? actuelle.rang : 0, etapes: duGrade};
    });
  }
  const etatGrades = parcours => etatDesGrades(parcours, false);
  const etatGradesColonne = parcours => etatDesGrades(parcours, true);

  // Ce que l'historique écrit d'une séance de grade (la page et « Ma
  // classe ») : {mode: « 🥋 12e kyu », details: « Étape 2 sur 3 · réussie »}
  // (« Passage · réussi » pour un grade à une seule étape), ou {mode:
  // « 🎯 12e kyu », details: « Entraînement · étape 2 sur 3 »} ; null pour
  // une séance de Flash ou de Colonne. En Colonne : « 🥋 7e kyu · Colonne ».
  function libelleGrade(s) {
    const e = s && estModeGrade(s.mode) ? etape(s.etape) : null;
    if (!e) return null;
    const duGrade = etapesDuGrade(e.grade);
    const rang = duGrade.indexOf(e) + 1;
    const nom = `${nomGrade(e.grade)}${etapeColonne(e.numero) ? " · Colonne" : ""}`;
    const plusieurs = duGrade.length > 1;
    if (s.mode === "entrainement") return {mode: `🎯 ${nom}`, details: plusieurs ? `Entraînement · étape ${rang} sur ${duGrade.length}` : "Entraînement au grade"};
    const seuil = seuilEtape(e.numero);
    let verdict;
    if (e.feuille && s.score >= seuil) verdict = "réussie";
    else if (!e.feuille && s.faits < e.calculs) verdict = plusieurs ? "arrêtée" : "arrêté";
    else if (s.score >= seuil) verdict = plusieurs ? "réussie" : "réussi";
    else if (s.score >= seuil - 2) verdict = "presque";
    else verdict = "pas encore";
    return {mode: `🥋 ${nom}`, details: `${plusieurs ? `Étape ${rang} sur ${duGrade.length}` : "Passage"} · ${verdict}`};
  }

  // La tuile de l'espace élève : une ligne, « 230 calculs · 5 jours
  // d'entraînement » ; rien tant qu'aucun calcul n'est fait.
  function resumeTuile(parcours) {
    const texte = texteResume(parcours);
    return {texte, vide: !texte};
  }

  // --------------------------------------- pour « Suivre ses élèves » (S2)
  //
  // Lot S1 « les journaux » (07/11/2026) : la même fonction, avec la même
  // forme de réponse, dans les cinq moteurs suivis (Défi tables, Coffres
  // magiques, Anzan, Défi calcul, SPLAT! ; la forme complète est écrite dans
  // defi_tables_mon_parcours.js, resumeSuivi). La page du professeur
  // l'appellera au lot S2 ; rien ne l'affiche encore. Anzan garde déjà chaque
  // séance : rien de nouveau n'est enregistré.
  // Anzan : un jour de travail = une séance avec au moins un calcul fait ;
  // une ligne par séance, dans l'ordre {mode (le code : flash, colonne,
  // grade, entrainement), calculs (faits), justes, prevus, grade (le numéro
  // du grade, 0 hors des grades), etape et sur (barème révisé du
  // 22/11/2026 : le rang de l'étape dans son grade et le nombre d'étapes du
  // grade ; 0 hors des grades), reussi (lot « le jour vert » : 1 ou 0 pour
  // un passage, null sinon)} ; à aider : rien (aucune règle décidée) ; à
  // féliciter : un grade GAGNÉ cette semaine — sa dernière étape réussie
  // ({type: "grade", grade}, le plus haut de chaque mode ; celui du Flash
  // d'abord).
  function jourPlus(jour, nombre) {
    const d = new Date(`${jour}T12:00:00`);
    if (Number.isNaN(d.getTime())) return jour;
    d.setDate(d.getDate() + nombre);
    return jourLocal(d);
  }

  function lundiDu(jour) {
    const d = new Date(`${jour}T12:00:00`);
    if (Number.isNaN(d.getTime())) return jour;
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return jourLocal(d);
  }

  function resumeSuivi(parcours, options) {
    const o = typeof options === "string" ? {aujourdhui: options} : (options || {});
    const aujourdhui = dateOuNull(o.aujourdhui) || jourLocal();
    const lundi = lundiDu(aujourdhui);
    const debut = jourPlus(lundi, -21);
    // L'historique va du plus récent au plus ancien : on le retourne, puis on
    // range par jour (tri stable : une horloge d'appareil fausse ne coupe pas
    // un jour en deux).
    const toutes = historique(parcours).slice().reverse();
    const faites = toutes.filter(s => s.faits > 0 && s.jour <= aujourdhui)
      .sort((x, y) => (x.jour < y.jour ? -1 : x.jour > y.jour ? 1 : 0));
    const jours = [];
    faites.filter(s => s.jour >= debut).forEach(s => {
      // Lot « le jour vert » (11/11/2026) : un passage de grade dit aussi
      // s'il est réussi (1) ou pas encore (0) ; null hors des grades.
      const duGrade = s.grade ? etapesDuGrade(s.grade) : [];
      // Barème révisé (22/11/2026) : une séance de grade dit aussi son étape
      // (« étape 2 sur 3 ») ; les autres lignes gardent leur forme d'avant.
      const ligne = {mode: s.mode, calculs: s.faits, justes: s.score, prevus: s.calculs, grade: s.grade || 0,
        reussi: s.mode === "grade" ? (s.reussi ? 1 : 0) : null};
      if (s.grade) { ligne.etape = duGrade.findIndex(e => e.numero === s.etape) + 1; ligne.sur = duGrade.length; }
      const dernierJour = jours[jours.length - 1];
      if (dernierJour && dernierJour.jour === s.jour) dernierJour.lignes.push(ligne);
      else jours.push({jour: s.jour, lignes: [ligne]});
    });
    // Un grade est gagné par le passage réussi de sa DERNIÈRE étape.
    const gagnes = faites.filter(s => s.reussi && s.jour >= lundi)
      .filter(s => { const duGrade = etapesDuGrade(s.grade); return duGrade[duGrade.length - 1].numero === s.etape; }).map(s => s.grade);
    const flash = gagnes.filter(gradeValide);
    const colonne = gagnes.filter(estGradeColonne);
    const grades = (flash.length ? [Math.max(...flash)] : []).concat(colonne.length ? [Math.max(...colonne)] : []);
    // La borne des 500 séances atteinte : les jours d'avant la plus ancienne
    // gardée ne sont plus connus (« ordre » range les séances, pas le jour :
    // la plus ancienne date gardée).
    const dates = toutes.map(s => s.jour).sort();
    return {
      appli: APPLI,
      aujourdhui,
      debut,
      connuDepuis: toutes.length >= SEANCES_MAX && dates.length ? dates[0] : null,
      dernier: faites.length ? faites.map(s => s.jour).sort().pop() : null,
      jours,
      aider: [],
      feliciter: grades.map(grade => ({type: "grade", grade}))
    };
  }

  // ------------------------------------------------------------- empreintes
  //
  // Le même rangement que Défi tables (lot 8) et Coffres : la clé d'une case à code porte
  // l'EMPREINTE du code, pas le code — SHA-256 répété ITERATIONS_EMPREINTE fois
  // de « sel:code », tronqué à 16 caractères, le sel étant tiré une fois par
  // appareil. Qui lit le stockage d'une tablette n'en tire aucun code.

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
  const ITERATIONS_EMPREINTE = 10000;
  const LONGUEUR_EMPREINTE = 16;
  const memoEmpreintes = new Map();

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

  // Le sel est-il déjà sur l'appareil ? (charger ne le crée pas.)
  function selPresent(stockage) {
    try {
      const sel = stockage.getItem(CLE_SEL);
      return typeof sel === "string" && /^[0-9a-f]{32}$/.test(sel);
    } catch (_) {
      return false;
    }
  }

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

  // ------------------------------------------------------------- le code élève

  const ALPHABET_CODE = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const LONGUEUR_CODE = 6;

  function normaliserCode(brut) {
    if (typeof brut !== "string") return "";
    return brut.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, LONGUEUR_CODE);
  }

  function codeValide(brut) {
    const code = normaliserCode(brut);
    if (code.length !== LONGUEUR_CODE) return false;
    for (let i = 0; i < code.length; i += 1) if (ALPHABET_CODE.indexOf(code[i]) < 0) return false;
    return true;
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
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  const PRENOM_MAX = 24;

  function nettoyerPrenom(valeur) {
    if (typeof valeur !== "string") return "";
    return valeur.replace(/\s+/g, " ").trim().slice(0, PRENOM_MAX);
  }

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

  // ------------------------------------------------------- les cases locales

  // La clé de la case d'un code (ou de l'appareil, sans code). `base` : la
  // clé de la version 2 (par défaut) ou celle de la version 1.
  function cleStockage(code, stockage, base) {
    const racine = base || CLE_STOCKAGE;
    const propre = normaliserCode(code || "");
    return codeValide(propre) ? racine + ":" + empreinteCode(propre, selAppareil(stockage)) : racine;
  }

  // Une case lue, sa version imposée par sa CLÉ (relecture Codex du
  // 29/11/2026) : la case de la version 2 n'est écrite que par ce moteur, la
  // case de la version 1 que par l'ancien — ce qu'elles disent de leur
  // version ne compte pas.
  function lireCase(stockage, cle, version) {
    try {
      const brut = stockage && stockage.getItem(cle);
      if (!brut) return null;
      const objet = JSON.parse(brut);
      if (!objet || typeof objet !== "object" || Array.isArray(objet)) return null;
      return normaliser(Object.assign({}, objet, {version}));
    } catch (_) {
      return null;
    }
  }

  // Les cases d'avant (26/12/2026) : celle de la version 2, à laquelle celle de
  // la version 1 est d'abord rattachée, comme le faisait la version 2. Null
  // s'il n'y en a aucune.
  function lireCasesAnciennes(stockage, code) {
    const v2 = lireCase(stockage, cleStockage(code, stockage, CLE_STOCKAGE_VERSION_2), 2);
    const v1 = lireCase(stockage, cleStockage(code, stockage, CLE_STOCKAGE_VERSION_1), 1);
    return rattacher(v2, v1);
  }

  // La case de la version 1 rattachée à celle de la version 2. Une époque plus
  // HAUTE dans l'ancienne case n'a pas de sens (après le FTP, l'ancien moteur
  // ne lit plus rien du serveur : il n'apprend aucune restauration) — c'est
  // une époque abîmée (relecture Codex : 1 000 001 ramené à 1 000 000 aurait
  // gagné en bloc et vidé la progression saine) : ramenée à celle de la case
  // neuve, ses séances rejoignent les autres. Une époque plus BASSE : la case
  // date d'avant une restauration par le professeur, elle perd en bloc, comme
  // entre deux appareils.
  function rattacher(neuve, ancienne) {
    if (!ancienne) return neuve || null;
    if (!neuve) return ancienne;
    const alignee = ancienne.epoque > neuve.epoque ? Object.assign({}, ancienne, {epoque: neuve.epoque}) : ancienne;
    return fusionner(neuve, alignee);
  }

  // La case d'un code, ou de l'appareil. Les marches du Flash (28/11/2026) :
  // s'il reste une case de la version 1 (l'ancienne clé, qu'un onglet resté
  // sur l'ancien moteur peut encore écrire), elle est relue, convertie et
  // fusionnée avec la case de la version 2 — la fusion de deux appareils :
  // rien de ce que l'une ou l'autre avait ne disparaît, rien n'est compté
  // deux fois (union par identifiant, la plus haute étape des deux).
  // Lire n'écrit RIEN — pas même le sel de l'appareil : sans sel, aucune case
  // à code ne peut exister (relecture Codex).
  function charger(stockage, code) {
    try {
      if (!stockage) return creer();
      if (codeValide(normaliserCode(code || "")) && !selPresent(stockage)) return creer();
      const neuve = lireCase(stockage, cleStockage(code, stockage), VERSION);
      const ancienne = lireCasesAnciennes(stockage, code);
      return rattacher(neuve, ancienne) || creer();
    } catch (_) {
      return creer();
    }
  }

  // Ranger une case. L'ancienne case (version 1), si elle est là, est relue
  // AU MOMENT d'écrire et fusionnée dans ce qui est rangé. Elle n'est PAS
  // retirée (relecture Codex du 29/11/2026) : entre la dernière lecture et
  // un retrait, un onglet resté sur l'ancien moteur peut l'écrire encore (le
  // stockage de l'appareil n'a pas de verrou) — la garder, c'est ne jamais
  // perdre ce qu'il y met ; la relire à chaque fois ne compte rien deux fois.
  // Rend ce qui a été rangé (ou null) : la page reprend cette fusion, sinon
  // elle réécrirait plus tard ce qu'elle avait en mémoire, sans l'ancienne
  // case.
  function sauver(stockage, parcours, code) {
    try {
      if (!stockage) return null;
      const ancienne = lireCasesAnciennes(stockage, code);
      const aRanger = rattacher(normaliser(parcours), ancienne);
      stockage.setItem(cleStockage(code, stockage), JSON.stringify(aRanger));
      return aRanger;
    } catch (_) {
      return null;
    }
  }

  // Les deux cases : celle de la version 2 et celle de la version 1. Pour la
  // case du visiteur (le seul « Effacer mon historique »), la case neuve
  // n'est pas retirée mais remplacée par une case vide d'une époque PLUS
  // HAUTE (relecture Codex du 29/11/2026) : un onglet resté sur l'ancien
  // moteur, au milieu d'une étape, réécrirait sinon toute son ancienne case au
  // calcul suivant, et les grades effacés reviendraient ; d'une époque plus
  // basse, elle perd en bloc (rattacher). Une case à code est retirée : son
  // époque est celle du serveur.
  function effacer(stockage, code) {
    try {
      if (stockage) {
        const cle = cleStockage(code, stockage);
        const clesAnciennes = [CLE_STOCKAGE_VERSION_2, CLE_STOCKAGE_VERSION_1].map(base => cleStockage(code, stockage, base));
        if (codeValide(normaliserCode(code || ""))) {
          stockage.removeItem(cle);
        } else {
          const neuve = lireCase(stockage, cle, VERSION);
          const ancienne = lireCase(stockage, clesAnciennes[0], 2);
          const premiere = lireCase(stockage, clesAnciennes[1], 1);
          const epoque = Math.max(neuve ? neuve.epoque : 0, ancienne ? ancienne.epoque : 0, premiere ? premiere.epoque : 0);
          stockage.setItem(cle, JSON.stringify(Object.assign(creer(), {epoque: Math.min(COMPTE_MAX, epoque + 1)})));
        }
        clesAnciennes.forEach(ancienneCle => stockage.removeItem(ancienneCle));
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  // L'état de synchronisation d'une case, rangé À CÔTÉ d'elle : la dernière
  // révision connue du serveur, si du travail attend d'être envoyé (dirty), si
  // le code a été refusé (detache), quand la case a bougé (maj).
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
    sync.revision = entier(lu.revision, 0, 1000000000, 0);
    sync.dirty = Boolean(lu.dirty);
    sync.detache = Boolean(lu.detache);
    sync.maj = entier(lu.maj, 0, Number.MAX_SAFE_INTEGER, 0);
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
      stockage.setItem(cleSync(code, stockage), JSON.stringify(normaliserSync(Object.assign(syncNeutre(), sync || {}))));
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

  // Vrai si une clé du stockage laisse lire un code élève : ce que le lot 8 de
  // Défi tables interdit, et ce que les tests vérifient après une séance.
  function clesRevelentUnCode(stockage) {
    return clesDuStockage(stockage).some(cle => {
      return cle.split(":").slice(1).some(morceau => morceau.length === LONGUEUR_CODE && codeValide(morceau));
    });
  }

  // La purge : une case à code que personne n'a ouverte depuis 90 jours quitte
  // l'appareil (élève parti, tablette de CDI). Le serveur garde tout. La case
  // active (« garder »), la case sans code et une case sans date ne bougent pas.
  const DUREE_CONSERVATION_MS = 90 * 24 * 60 * 60 * 1000;

  function purger(stockage, options) {
    const o = options || {};
    const maintenant = typeof o.maintenant === "number" ? o.maintenant : Date.now();
    const duree = typeof o.duree === "number" ? o.duree : DUREE_CONSERVATION_MS;
    let retirees = 0;
    try {
      if (!stockage) return 0;
      const gardee = codeValide(o.garder || "") ? cleSync(o.garder, stockage) : null;
      clesDuStockage(stockage).forEach(cle => {
        if (cle.indexOf(CLE_SYNC + ":") !== 0 || cle === gardee) return;
        const empreinte = cle.slice(CLE_SYNC.length + 1);
        if (!estEmpreinte(empreinte)) return;
        const sync = lireSyncBrut(stockage, cle);
        // Du travail jamais reçu par le professeur attend un an, pas trois mois
        // (I2) ; un code qui ne marche plus n'attend plus rien.
        const delai = sync.dirty && !sync.detache ? 4 * duree : duree;
        if (!sync.maj || maintenant - sync.maj <= delai) return;
        stockage.removeItem(cle);
        stockage.removeItem(CLE_STOCKAGE + ":" + empreinte);
        stockage.removeItem(CLE_STOCKAGE_VERSION_2 + ":" + empreinte);
        stockage.removeItem(CLE_STOCKAGE_VERSION_1 + ":" + empreinte);
        retirees += 1;
      });
    } catch (_) {}
    return retirees;
  }

  // ------------------------------------------------------------- le client
  //
  // Ce que porte l'adresse d'entrée : le billet (#b=…) que l'espace élève a mis
  // dans le fragment. Lu par le petit script du <head> de la page (qui le range
  // dans window.MATHSGO_ENTREE et nettoie l'adresse) ; repli ici. Une ancre
  // ordinaire (#enq-bonus) n'est pas une entrée.
  function lireEntree(fenetre) {
    const e = fenetre && fenetre.MATHSGO_ENTREE;
    if (e && typeof e === "object") return {billet: String(e.billet || "")};
    let adresse = "";
    try { adresse = (fenetre && fenetre.location && fenetre.location.hash) || ""; } catch (_) { adresse = ""; }
    const fragment = adresse.replace(/^#/, "");
    if (!/(^|&)b=/.test(fragment)) return {billet: ""};
    try {
      return {billet: new URLSearchParams(fragment).get("b") || ""};
    } catch (_) {
      return {billet: ""};
    }
  }
  const GARDE_INACTIVITE_MS = 10 * 60 * 1000;
  const GARDE_ESSAIS_MAX = 3;
  const ENVOI_GROUPE_MS = 700;
  const PALIERS_RELANCE_MS = [2000, 10000, 60000];

  // Les textes du repère de suivi, les mêmes que Défi tables ; chaque page les
  // dessine à sa façon (bandeau sur la carte, pastille dans les outils).
  const TEXTES = Object.freeze({
    detache: "Ton code ne marche plus · demande le nouveau à ton professeur",
    erreur: "Suivi par ton professeur · impossible d’envoyer ce travail",
    horsLigne: "Suivi par ton professeur · travail gardé ici, pas encore envoyé",
    pasGarde: "Suivi par ton professeur · pas encore envoyé, laisse cette page ouverte",
    suivi: "Suivi par ton professeur",
    expire: "Ce lien a expiré, repasse par ton espace",
    injoignable: "Le serveur ne répond pas, repasse par ton espace",
    sortie: "Se déconnecter",
    espace: "Mon espace"
  });

  // env : { fenetre, document, navigator, fetch, stockage(), stockageSession(),
  //         horloge (Date), rendre: {parcours(), repere(), garde()}, enJeu() }
  // Tout est facultatif : sans fenêtre ni réseau, le client reste muet et la
  // case sans code fonctionne comme aujourd'hui.
  function creerClient(env) {
    const o = env || {};
    const fenetre = o.fenetre || (typeof window !== "undefined" ? window : null);
    const doc = o.document || (typeof document !== "undefined" ? document : null);
    const nav = o.navigator || (typeof navigator !== "undefined" ? navigator : null);
    const horloge = o.horloge || Date;
    const appelReseau = o.fetch || (typeof fetch === "function" ? fetch : null);
    const stockage = typeof o.stockage === "function" ? o.stockage : () => {
      try { return fenetre ? fenetre.localStorage : null; } catch (_) { return null; }
    };
    const stockageSession = typeof o.stockageSession === "function" ? o.stockageSession : () => {
      try { return fenetre ? fenetre.sessionStorage : null; } catch (_) { return null; }
    };
    const rendre = Object.assign({parcours() {}, repere() {}, garde() {}}, o.rendre || {});
    const enJeu = typeof o.enJeu === "function" ? o.enJeu : () => false;
    const minuteur = (fn, ms) => (fenetre && typeof fenetre.setTimeout === "function" ? fenetre.setTimeout(fn, ms) : setTimeout(fn, ms));
    const annuler = id => { if (fenetre && typeof fenetre.clearTimeout === "function") fenetre.clearTimeout(id); else clearTimeout(id); };
    const maintenant = () => horloge.now();

    const ENTREE = lireEntree(fenetre);

    // Le code actif : celui de l'onglet, et rien d'autre. Un billet est une
    // entrée NEUVE : l'identité que l'onglet gardait ne compte plus, et le code
    // n'arrive qu'après l'échange avec le serveur.
    if (ENTREE.billet) effacerCode(stockageSession());
    let codeSuivi = ENTREE.billet ? "" : chargerCode(stockageSession());
    purger(stockage(), {maintenant: maintenant(), garder: codeSuivi});
    let parcours = charger(stockage(), codeSuivi);
    let sync = chargerSync(stockage(), codeSuivi);
    let suiviIdentite = chargerIdentiteOnglet(stockageSession(), codeSuivi);
    // « Prêt » : le serveur a été lu (ou n'a pas pu l'être, ou personne n'est
    // suivi) — l'appli attend ce moment pour connaître les réglages du compte
    // et l'historique. Résolu une seule fois, avec {actif, lu}.
    let resoudrePret = null;
    let pretResolu = false;
    const pret = new Promise(resoudre => { resoudrePret = resoudre; });
    function direPret(lu) {
      if (pretResolu) return;
      pretResolu = true;
      resoudrePret({actif: suiviActif(), lu: Boolean(lu)});
    }
    let suiviHorsLigne = false;
    let caseRefusee = false; // l'appareil n'a pas pu ranger la case
    let derniereRelance = 0;
    // Les marches du Flash, relecture Codex du 29/11/2026 : rien ne part au
    // serveur tant qu'une lecture n'a pas montré qu'il protège la version 2
    // (« version_min » dans sa réponse, lib/applis.php). Un serveur d'avant le
    // FTP accepterait une ligne de version 2 puis la servirait à un onglet
    // resté sur l'ancien moteur, qui la réécrirait avec les anciens numéros
    // (une étape de plus, des séances perdues). Le site mis en ligne AVANT le
    // FTP reste donc sur l'appareil, comme hors ligne, jusqu'au rechargement.
    let serveurPret = false;
    let serveurAncien = false;
    let lectureEnVol = false;
    let envoiEnAttente = null;
    // Vrai tant qu'un envoi groupé est programmé et n'est pas encore parti.
    // Tenu à part de l'identifiant du minuteur : un minuteur qui s'exécute
    // avant de rendre son identifiant (les tests) laisserait l'identifiant
    // debout après le départ.
    let envoiGroupe = false;
    let envoiEnVol = false;
    let renvoiDemande = false;
    let relance = null;
    let echecsSuccessifs = 0;
    let fusionsSuccessives = 0;
    let erreurDefinitive = false;
    let entreeRefusee = null; // "expire" | "injoignable" | null
    let billetEnCours = false;

    function suiviActif() { return Boolean(codeSuivi); }

    function ecrireSync() {
      if (!sync.maj) sync.maj = maintenant();
      sauverSync(stockage(), codeSuivi, sync);
    }

    // Ce qui est rangé peut contenir plus que la mémoire de la page : la case
    // de la version 1, qu'un onglet resté sur l'ancien moteur a écrite (les
    // marches du Flash, relecture Codex du 29/11/2026). La page le reprend —
    // ce qui part au serveur et ce qu'elle rangera ensuite en tiennent compte.
    // Relecture GPT du 26/12/2026 (B1, B2) : la case est relue et fusionnée au
    // moment d'écrire — un autre onglet a pu y ranger une séance pendant qu'on
    // attendait le serveur. Si l'appareil refuse d'écrire (mémoire pleine), la
    // page garde tout en mémoire et `caseRefusee` le dit.
    function sauverCase() {
      parcours = fusionner(parcours, charger(stockage(), codeSuivi));
      const range = sauver(stockage(), parcours, codeSuivi);
      caseRefusee = !range;
      if (range) parcours = range;
    }

    function prenomAffiche() {
      return suiviActif() && suiviIdentite && suiviIdentite.prenom ? suiviIdentite.prenom : "";
    }

    // Un seul point de contact avec le serveur : il n'échoue jamais, il renvoie
    // un statut 0 quand rien n'a répondu.
    async function appelSuivi(chemin, options) {
      if (!appelReseau) return {statut: 0, donnees: null};
      try {
        const controle = typeof AbortController === "function" ? new AbortController() : null;
        const garde = controle ? minuteur(() => controle.abort(), 8000) : null;
        try {
          const reponse = await appelReseau(SUIVI_URL + chemin, Object.assign(
            {cache: "no-store"}, controle ? {signal: controle.signal} : {}, options || {}));
          const donnees = await reponse.json().catch(() => null);
          let reessai = null;
          try {
            const valeur = reponse.headers && reponse.headers.get ? reponse.headers.get("Retry-After") : null;
            if (valeur && /^\d+$/.test(valeur)) reessai = parseInt(valeur, 10);
          } catch (_) {}
          return {statut: reponse.status, donnees, reessai};
        } finally {
          if (garde !== null) annuler(garde);
        }
      } catch (_) {
        return {statut: 0, donnees: null};
      }
    }

    const corpsTexte = objet => ({
      method: "POST",
      headers: {"Content-Type": "text/plain;charset=UTF-8"},
      body: JSON.stringify(objet)
    });

    // Le code ne voyage JAMAIS dans l'adresse d'une requête (journaux de
    // l'hébergeur) : il part dans le corps, comme l'enregistrement.
    // La version du moteur part avec la lecture (les marches du Flash,
    // 28/11/2026) : le serveur ne sert pas une progression à une page plus
    // ancienne qu'elle, et une page qui ne dit rien vaut la version 1 —
    // refusée (lib/applis.php, « version_sans_declaration »).
    function lireParcoursDuServeur(code) {
      return appelSuivi("/api/parcours.php", corpsTexte({code, appli: APPLI, lire: true, version: VERSION}));
    }

    function lireIdentiteDuServeur(code) {
      return appelSuivi("/api/eleve.php", corpsTexte({code}));
    }

    function echangerBillet(billet) {
      return appelSuivi("/api/eleve.php", corpsTexte({billet, appli: APPLI}));
    }

    // base_revision : la révision que cet appareil a lue en dernier. Le serveur
    // refuse (409) d'écrire par-dessus un état qu'on n'a pas vu, et le renvoie :
    // on fusionne, on renvoie.
    function paquetParcours(code, source, baseRevision) {
      const paquet = {code, appli: APPLI, parcours: pourServeur(source)};
      if (Number.isInteger(baseRevision)) paquet.base_revision = baseRevision;
      return JSON.stringify(paquet);
    }

    function envoiPossible() {
      // Lot « code en cases » (exigence de l'audit GPT, F01) : pendant que
      // « C'est toujours toi ? » est posée — ou dès que l'absence a assez duré
      // pour qu'elle le soit —, RIEN ne part : ni envoi groupé, ni relance, ni
      // envoi de fermeture d'onglet. Le travail reste rangé ici et part quand
      // l'élève a retapé son code (ou à sa prochaine entrée sur cet appareil).
      return suiviActif() && !sync.detache && !erreurDefinitive && !envoisRetenus();
    }

    // try : appelée avant que la garde soit déclarée plus bas, elle répond « non ».
    function envoisRetenus() {
      try { return gardeVisible || absenceTropLongue(); } catch (_) { return false; }
    }

    // Envoi groupé : jamais plus d'une fois par 700 ms, jamais deux en même temps.
    function envoyerParcours() {
      if (!envoiPossible()) return;
      annulerEnvoiGroupe();
      envoiGroupe = true;
      envoiEnAttente = minuteur(() => {
        envoiEnAttente = null;
        envoiGroupe = false;
        envoyerMaintenant();
      }, ENVOI_GROUPE_MS);
    }

    function annulerEnvoiGroupe() {
      if (envoiEnAttente !== null) annuler(envoiEnAttente);
      envoiEnAttente = null;
      envoiGroupe = false;
    }

    function envoyerMaintenant() {
      if (!envoiPossible()) return;
      // Pas encore de lecture qui montre un serveur prêt (hors ligne au
      // démarrage) : on relit d'abord ; la lecture fusionne et envoie.
      if (!serveurPret) { if (!serveurAncien && !lectureEnVol) lireEtFusionner(codeSuivi, true); return; }
      if (envoiEnVol) { renvoiDemande = true; return; }
      envoiEnVol = true;
      renvoiDemande = false;
      const code = codeSuivi;
      const base = sync.revision;
      const paquet = paquetParcours(code, parcours, base);
      const parti = JSON.stringify(pourServeur(parcours));
      appelSuivi("/api/parcours.php", {
        method: "POST",
        headers: {"Content-Type": "text/plain;charset=UTF-8"},
        body: paquet
      }).then(reponse => {
        envoiEnVol = false;
        // Réponse tardive d'un élève qui n'est plus là : elle ne touche à rien.
        if (code !== codeSuivi) return;
        traiterReponseEnvoi(reponse, base, parti);
      });
    }

    function planifierRelance(delai) {
      if (relance !== null) annuler(relance);
      relance = minuteur(() => {
        relance = null;
        if (sync.dirty) envoyerMaintenant();
      }, delai);
    }

    //  200  parti — on note la révision ; du nouveau pendant le vol repart aussitôt ;
    //  409  l'état a bougé ailleurs — fusion avec ce que le serveur renvoie, sa
    //       révision, renvoi (deux fois de suite au plus, puis 10 s) ;
    //  404  le code ne vaut plus rien — détaché, tout est gardé ici ;
    //  400/413  refusé pour de bon — pas de relance ;
    //  429  trop de demandes — on attend ce que le serveur demande (Retry-After) ;
    //  5xx/0  panne ou coupure — relances à 2 s, 10 s, 60 s, puis au retour du
    //       réseau et au prochain démarrage.
    function traiterReponseEnvoi(reponse, base, parti) {
      const donnees = reponse.donnees;
      if (reponse.statut === 200 && donnees && donnees.ok) {
        sync.revision = Number.isInteger(donnees.revision) ? donnees.revision : base + 1;
        // Du nouveau pendant le vol : soit un envoi direct demandé (renvoiDemande),
        // soit un envoi GROUPÉ encore en attente (relecture de Code, lot 1 SPLAT!, repris ici) —
        // dans les deux cas la case n'est pas à jour sur le serveur, « dirty »
        // reste levé, sinon une fermeture d'onglet avant les 700 ms perdrait la
        // dernière série (sendBeacon ne part que si dirty).
        // Un autre onglet a pu ranger du travail entre-temps : la case en a alors
        // plus que ce qui vient de partir, et cela repart aussi.
        sauverCase();
        const reste = parti !== undefined && JSON.stringify(pourServeur(parcours)) !== parti;
        sync.dirty = renvoiDemande || envoiGroupe || reste;
        echecsSuccessifs = 0;
        fusionsSuccessives = 0;
        suiviHorsLigne = false;
        ecrireSync();
        rendre.repere();
        if (suiviIdentite === null) chargerIdentite(codeSuivi);
        if (renvoiDemande) envoyerMaintenant();
        else if (reste && !envoiGroupe) envoyerParcours();
        return;
      }
      if (reponse.statut === 409 && donnees && donnees.parcours !== undefined) {
        parcours = fusionner(parcours, normaliser(donnees.parcours));
        sync.revision = Number.isInteger(donnees.revision) ? donnees.revision : base;
        sync.dirty = true;
        sauverCase();
        ecrireSync();
        if (!enJeu()) rendre.parcours();
        fusionsSuccessives += 1;
        if (fusionsSuccessives <= 2) envoyerMaintenant();
        else planifierRelance(10000);
        return;
      }
      if (reponse.statut === 404) {
        detacher();
        return;
      }
      if (reponse.statut === 400 || reponse.statut === 413) {
        erreurDefinitive = true;
        suiviHorsLigne = true;
        rendre.repere();
        try { console.warn("Anzan : envoi refusé par le serveur (" + reponse.statut + ")", donnees); } catch (_) {}
        return;
      }
      suiviHorsLigne = true;
      rendre.repere();
      if (reponse.statut === 429) {
        planifierRelance((reponse.reessai || 60) * 1000);
        return;
      }
      if (echecsSuccessifs < PALIERS_RELANCE_MS.length) planifierRelance(PALIERS_RELANCE_MS[echecsSuccessifs]);
      echecsSuccessifs += 1;
    }

    // À la fermeture de la page, le navigateur se charge de l'envoi tout seul ;
    // sa réponse ne se lit pas : « dirty » reste levé, le prochain démarrage
    // confirmera (au pire par un 409 sans conséquence).
    function envoyerAvantDeFermer() {
      if (!envoiPossible() || !sync.dirty || !serveurPret) return;
      annulerEnvoiGroupe();
      const paquet = paquetParcours(codeSuivi, parcours, sync.revision);
      try {
        if (nav && typeof nav.sendBeacon === "function") {
          nav.sendBeacon(SUIVI_URL + "/api/parcours.php", new Blob([paquet], {type: "text/plain;charset=UTF-8"}));
          return;
        }
      } catch (_) {}
      appelSuivi("/api/parcours.php", {method: "POST", headers: {"Content-Type": "text/plain;charset=UTF-8"}, body: paquet});
    }

    // Le parcours a bougé sur cet appareil : on range la case, et sous un code
    // on marque « à envoyer » puis on envoie (groupé).
    function noterChangement() {
      sauverCase();
      if (suiviActif()) {
        sync.dirty = true;
        sync.maj = maintenant();
        ecrireSync();
      }
      envoyerParcours();
    }

    function sauverParcours(nouveau) {
      if (nouveau) parcours = normaliser(nouveau);
      noterChangement();
    }

    // Les gestes de l'appli, par le moteur : la case locale d'abord, le
    // serveur ensuite. Le jour est celui de l'horloge de la page.
    // noterUneSeance rend le NUMÉRO de la séance ; c'est son identifiant
    // (seance.id, tiré par la page au départ) qui la retrouve d'un calcul au
    // suivant (voir noterSeance).
    function noterUneSeance(seance) {
      const avantNote = JSON.stringify(parcours);
      const resultat = noterSeance(parcours, seance, jourLocal(maintenant()));
      parcours = resultat.parcours;
      // Rien de nouveau (la séance finie sans autre calcul) : rien à envoyer
      // (4e relecture Codex : le même parcours partait deux fois).
      if (JSON.stringify(parcours) !== avantNote) noterChangement();
      return resultat.numero;
    }
    function sauverLesReglages(reglages) {
      parcours = sauverReglages(parcours, reglages);
      noterChangement();
      return parcours;
    }

    // Le code a été refusé pour de bon : plus d'envoi, l'élève reste dans SA
    // case, son travail continue de s'y ranger.
    function detacher() {
      sync.detache = true;
      ecrireSync();
      suiviIdentite = null;
      suiviHorsLigne = false;
      if (relance !== null) { annuler(relance); relance = null; }
      rendre.repere();
    }

    function reprendreLesEnvois() {
      if (envoiPossible() && sync.dirty) envoyerMaintenant();
    }
    // Du travail attend encore (serveur en panne, ou pas encore à jour) : on
    // réessaie au retour sur la page, puis toutes les cinq minutes (I7).
    function relancerDeTempsEnTemps(retour) {
      if (!sync.dirty || !envoiPossible() || envoiEnVol || lectureEnVol) return;
      if (maintenant() - derniereRelance < (retour ? 10000 : 5 * 60 * 1000)) return;
      derniereRelance = maintenant();
      serveurAncien = false;
      envoyerMaintenant();
    }

    async function chargerIdentite(code) {
      const reponse = await lireIdentiteDuServeur(code);
      if (code !== codeSuivi) return;
      if (reponse.statut === 200 && reponse.donnees && reponse.donnees.ok) {
        suiviIdentite = {prenom: reponse.donnees.prenom || "", classe: reponse.donnees.classe || ""};
        sauverIdentiteOnglet(stockageSession(), code, suiviIdentite);
      } else if (reponse.statut === 404) {
        suiviIdentite = null;
      }
      rendre.repere();
      if (!enJeu()) rendre.parcours();
    }

    // L'état du repère, pour que chaque page le dessine : etat ∈ cache
    // (personne n'est suivi), refuse (billet refusé), detache, erreur,
    // hors-ligne, ok ; le texte à lire ; prénom et classe à part.
    function etatRepere() {
      if (!suiviActif() && entreeRefusee) {
        return {etat: "refuse", texte: entreeRefusee === "expire" ? TEXTES.expire : TEXTES.injoignable, prenom: "", classe: ""};
      }
      if (!suiviActif()) return {etat: "cache", texte: "", prenom: "", classe: ""};
      const prenom = prenomAffiche();
      const classe = suiviIdentite && suiviIdentite.classe ? suiviIdentite.classe : "";
      if (sync.detache) return {etat: "detache", texte: TEXTES.detache, prenom, classe};
      if (erreurDefinitive) return {etat: "erreur", texte: TEXTES.erreur, prenom, classe};
      if (suiviHorsLigne) return {etat: "hors-ligne", texte: caseRefusee ? TEXTES.pasGarde : TEXTES.horsLigne, prenom, classe};
      return {etat: "ok", texte: TEXTES.suivi + (prenom ? " · " + prenom : "") + (classe ? " · " + classe : ""), prenom, classe};
    }

    // Adopter un code en cours de route (après l'échange d'un billet) : la case
    // de ce code, son état d'envoi, et rien de l'état d'avant.
    function adopterCode(code) {
      codeSuivi = code;
      noterDernierGeste(maintenant());
      entreeRefusee = null;
      suiviIdentite = null;
      suiviHorsLigne = false;
      erreurDefinitive = false;
      echecsSuccessifs = 0;
      fusionsSuccessives = 0;
      parcours = charger(stockage(), codeSuivi);
      sync = chargerSync(stockage(), codeSuivi);
      rendre.repere();
      rendre.parcours();
    }

    // L'entrée par un billet : l'échange d'abord, puis tout se passe comme si le
    // code était dans l'onglet. Un billet refusé laisse la page sans code et le dit.
    async function entrerParBillet(billet) {
      billetEnCours = true;
      rendre.parcours();
      const reponse = await echangerBillet(billet);
      billetEnCours = false;
      const donnees = reponse.statut === 200 && reponse.donnees && reponse.donnees.ok ? reponse.donnees : null;
      const code = donnees && donnees.type === "entree" ? normaliserCode(donnees.code || "") : "";
      if (!codeValide(code)) {
        entreeRefusee = reponse.statut === 404 || donnees ? "expire" : "injoignable";
        rendre.repere();
        if (!enJeu()) rendre.parcours();
        direPret(false);
        return false;
      }
      adopterCode(code);
      suiviIdentite = {prenom: donnees.prenom || "", classe: donnees.classe || ""};
      sauverIdentiteOnglet(stockageSession(), code, suiviIdentite);
      demarrerSuivi();
      return true;
    }

    // « Se déconnecter » : on envoie ce qui restait, on oublie le code, on
    // revient à la case sans code (celle de l'élève reste sur l'appareil), puis
    // l'espace élève oublie lui aussi ce code dans cet onglet (?oublier=1).
    function quitterSuivi() {
      envoyerAvantDeFermer();
      if (relance !== null) { annuler(relance); relance = null; }
      annulerEnvoiGroupe();
      codeSuivi = "";
      entreeRefusee = null;
      suiviIdentite = null;
      suiviHorsLigne = false;
      erreurDefinitive = false;
      echecsSuccessifs = 0;
      fusionsSuccessives = 0;
      gardeVisible = false;
      gardeErreur = "";
      gardeEssais = 0;
      noterDernierGeste(maintenant());
      effacerCode(stockageSession());
      parcours = charger(stockage(), "");
      sync = chargerSync(stockage(), "");
      rendre.repere();
      rendre.garde();
      rendre.parcours();
      try { fenetre.location.assign(SUIVI_URL + "/?oublier=1"); } catch (_) {}
    }

    // Le garde-fou de temps (Défi tables, lot « appareil partagé ») : après dix
    // minutes sans un geste, ou quand la page redevient visible après une aussi
    // longue absence, on redemande « C'est toujours toi ? » — et il faut RETAPER
    // le code (comparaison locale, aucun appel) ; trois erreurs rendent l'onglet
    // au camarade suivant. L'instant du dernier geste vit dans l'ONGLET (un F5 ne
    // remet pas le compteur à zéro), sous la clé de Défi tables.
    function lireDernierGeste() {
      try {
        const onglet = stockageSession();
        const brut = onglet ? onglet.getItem(CLE_DERNIER_GESTE) : null;
        if (brut !== null && brut !== "") {
          const lu = Number(brut);
          if (Number.isFinite(lu) && lu >= 0 && lu <= maintenant()) return lu;
        }
      } catch (_) {}
      return maintenant();
    }

    function noterDernierGeste(instant) {
      derniereActivite = instant;
      try {
        const onglet = stockageSession();
        if (onglet) onglet.setItem(CLE_DERNIER_GESTE, String(instant));
      } catch (_) {}
    }

    let derniereActivite = lireDernierGeste();
    let gardeVisible = false;
    let gardeEssais = 0;
    let gardeErreur = "";

    function absenceTropLongue() {
      return suiviActif() && maintenant() - derniereActivite >= GARDE_INACTIVITE_MS;
    }

    function verifierGarde() {
      if (gardeVisible || !absenceTropLongue()) return false;
      gardeVisible = true;
      gardeEssais = 0;
      gardeErreur = "";
      rendre.garde();
      return true;
    }

    function retenir(evenement) {
      if (!evenement || typeof evenement.preventDefault !== "function") return;
      evenement.preventDefault();
      if (typeof evenement.stopPropagation === "function") evenement.stopPropagation();
    }

    // À brancher sur pointerdown / keydown / touchstart (capture). `dansLaGarde`
    // dit si le geste vise la question elle-même : tant qu'elle est posée, seuls
    // ses boutons répondent.
    function noterActivite(evenement, dansLaGarde) {
      if (gardeVisible) {
        if (!dansLaGarde) retenir(evenement);
        return;
      }
      if (absenceTropLongue()) {
        retenir(evenement);
        verifierGarde();
        return;
      }
      noterDernierGeste(maintenant());
    }

    function nettoyerCodeSaisi(brut) {
      let propre = "";
      const base = normaliserCode(brut);
      for (let i = 0; i < base.length; i += 1) if (ALPHABET_CODE.indexOf(base[i]) >= 0) propre += base[i];
      return propre;
    }

    function repondreGarde(cestMoi, codeTape) {
      if (!cestMoi) {
        gardeErreur = "";
        gardeEssais = 0;
        quitterSuivi();
        return false;
      }
      if (nettoyerCodeSaisi(codeTape) === codeSuivi && suiviActif()) {
        gardeVisible = false;
        gardeErreur = "";
        gardeEssais = 0;
        noterDernierGeste(maintenant());
        rendre.garde();
        // Ce qui attendait pendant la question part maintenant (le démarrage
        // remis à après la question relit le serveur et envoie lui-même).
        if (demarrageEnAttente) demarrerSuivi();
        else if (sync.dirty) envoyerParcours();
        return true;
      }
      gardeEssais += 1;
      if (gardeEssais >= GARDE_ESSAIS_MAX) {
        gardeErreur = "";
        gardeEssais = 0;
        quitterSuivi();
        return false;
      }
      gardeErreur = "Ce n’est pas le bon code.";
      rendre.garde();
      return false;
    }

    // Les écouteurs de la page : retour du réseau et retour du cache arrière-
    // avant (ce qui attendait part), fermeture (sendBeacon), gestes et
    // visibilité (la garde), un contrôle par minute.
    let branche = false;
    function brancher() {
      if (branche) return;
      branche = true;
      try {
        if (fenetre && typeof fenetre.addEventListener === "function") {
          fenetre.addEventListener("online", reprendreLesEnvois);
          fenetre.addEventListener("pageshow", evenement => { if (evenement && evenement.persisted) reprendreLesEnvois(); });
          fenetre.addEventListener("pagehide", envoyerAvantDeFermer);
        }
        if (doc && typeof doc.addEventListener === "function") {
          doc.addEventListener("visibilitychange", () => {
            if (doc.visibilityState === "hidden") envoyerAvantDeFermer();
            if (doc.visibilityState === "visible") { verifierGarde(); relancerDeTempsEnTemps(true); }
          });
          // Lot « code en cases » : le clic et le clic du milieu aussi (un lien
      // s'ouvre parfois sans « pointerdown » ; repris de l'audit GPT).
      ["pointerdown", "keydown", "touchstart", "click", "auxclick"].forEach(type => {
            doc.addEventListener(type, evenement => {
              const cible = evenement && evenement.target;
              const dansLaGarde = Boolean(cible && typeof cible.closest === "function" && cible.closest("[data-suivi-garde]"));
              noterActivite(evenement, dansLaGarde);
            }, true);
          });
        }
        if (fenetre && typeof fenetre.setInterval === "function") fenetre.setInterval(() => { verifierGarde(); relancerDeTempsEnTemps(false); }, 60000);
      } catch (_) {}
      verifierGarde();
      rendre.garde();
    }

    // Au démarrage sous un code : le serveur fait foi, fusion avec la case du
    // code, renvoi seulement si cet appareil apporte quelque chose.
    // Démarrage remis à après la question (relecture GPT, D01) ; var : lue
    // avant que cette ligne ne soit passée, elle vaut « non ».
    var demarrageEnAttente = false;
    function demarrerSuivi() {
      if (!suiviActif()) { direPret(false); return; }
      sauverCode(stockageSession(), codeSuivi);
      // Du travail dans la case et aucune révision confirmée : à envoyer.
      if (!sync.detache && sync.revision === 0 && !sync.dirty && !estVide(parcours)) {
        sync.dirty = true;
        ecrireSync();
      }
      rendre.repere();
      if (sync.detache) { direPret(false); return; }
      // Lot « code en cases », relecture GPT (D01) : rouverte (F5, adresse
      // retapée) alors que la question est due, l'appli ne relit RIEN au serveur
      // — ni l'identité, ni le parcours, ni l'évaluation : le démarrage attend le
      // bon code (repondreGarde le relance).
      if (envoisRetenus()) { demarrageEnAttente = true; direPret(false); return; }
      demarrageEnAttente = false;
      chargerIdentite(codeSuivi);
      lireEtFusionner(codeSuivi, false);
    }

    // Lire le parcours au serveur, fusionner, renvoyer si cet appareil apporte
    // quelque chose. `relance` : une lecture refaite avant un envoi (le
    // démarrage avait trouvé le serveur injoignable) — en cas d'échec, les
    // mêmes paliers que les envois (2 s, 10 s, 60 s), puis plus rien jusqu'au
    // retour du réseau.
    function lireEtFusionner(code, relance) {
      // Après une lecture refaite avant un envoi, l'envoi part tout de suite.
      const partir = () => (relance ? envoyerMaintenant() : envoyerParcours());
      lectureEnVol = true;
      lireParcoursDuServeur(code).then(reponse => {
        lectureEnVol = false;
        if (code !== codeSuivi) { direPret(false); return; }
        if (reponse.statut === 404) {
          detacher();
          if (!enJeu()) rendre.parcours();
          direPret(false);
          return;
        }
        suiviHorsLigne = reponse.statut !== 200 || !reponse.donnees || !reponse.donnees.ok;
        // Un serveur qui ne dit pas protéger la version 2 : d'avant le FTP.
        if (!suiviHorsLigne && !(Number.isInteger(reponse.donnees.version_min) && reponse.donnees.version_min >= VERSION)) {
          serveurAncien = true;
          suiviHorsLigne = true;
          try { console.warn("Anzan : le serveur de suivi n'est pas encore à jour, rien n'est envoyé."); } catch (_) {}
        }
        if (!suiviHorsLigne) serveurPret = true;
        if (!suiviHorsLigne && reponse.donnees.existe) {
          const distant = normaliser(reponse.donnees.parcours);
          const fusion = fusionner(parcours, distant);
          sync.revision = Number.isInteger(reponse.donnees.revision) ? reponse.donnees.revision : 0;
          // Relecture Codex du 29/11/2026 : on renvoie seulement si la fusion
          // diffère de ce que le serveur a. « dirty » seul ne suffit plus : un
          // onglet resté sur l'ancien moteur le lève (son envoi refusé) sans
          // rien avoir de neuf pour ce compte — la fusion le montre.
          // (Comparée APRÈS sauverCase : la case de la version 1 rangée avec
          // elle peut y ajouter ce qu'un onglet d'avant a fait.)
          parcours = fusion;
          sauverCase();
          sync.dirty = JSON.stringify(pourServeur(parcours)) !== JSON.stringify(pourServeur(distant));
          ecrireSync();
          if (sync.dirty) partir();
        } else if (!suiviHorsLigne) {
          sauverCase();
          sync.revision = 0;
          ecrireSync();
          if (!estVide(parcours)) { sync.dirty = true; ecrireSync(); partir(); }
        } else if (sync.dirty && !serveurAncien) {
          if (!relance) planifierRelance(2000);
          else {
            if (echecsSuccessifs < PALIERS_RELANCE_MS.length) planifierRelance(PALIERS_RELANCE_MS[echecsSuccessifs]);
            echecsSuccessifs += 1;
          }
        }
        rendre.repere();
        if (!enJeu()) rendre.parcours();
        direPret(!suiviHorsLigne);
      });
    }

    // Tout en un, pour une page : brancher les écouteurs, puis entrer (billet
    // ou code d'onglet). Rend une promesse qui se résout quand on sait qui joue.
    async function demarrer() {
      brancher();
      if (ENTREE.billet) return entrerParBillet(ENTREE.billet);
      demarrerSuivi();
      return suiviActif();
    }

    // Les réglages du compte tels qu'on les connaît ({} tant que l'élève n'en
    // a pas choisi), pour que l'appli les dessine.
    function reglagesDuCompte() { return parcours && parcours.reglages ? cloner(parcours.reglages) : {}; }

    return {
      get codeSuivi() { return codeSuivi; },
      get parcours() { return parcours; },
      get sync() { return sync; },
      get suiviHorsLigne() { return suiviHorsLigne; },
      get suiviIdentite() { return suiviIdentite; },
      get erreurDefinitive() { return erreurDefinitive; },
      get entreeRefusee() { return entreeRefusee; },
      get billetEnCours() { return billetEnCours; },
      pret: () => pret,
      get gardeVisible() { return gardeVisible; },
      get gardeErreur() { return gardeErreur; },
      ENTREE, TEXTES, GARDE_INACTIVITE_MS, GARDE_ESSAIS_MAX,
      suiviActif, prenomAffiche, etatRepere,
      appelSuivi, echangerBillet, lireParcoursDuServeur, paquetParcours,
      envoyerParcours, envoyerMaintenant, envoyerAvantDeFermer,
      sauverParcours, noterUneSeance, sauverLesReglages,
      demarrer, demarrerSuivi, entrerParBillet, adopterCode, quitterSuivi, brancher, reglagesDuCompte,
      verifierGarde, noterActivite, repondreGarde
    };
  }

  return Object.freeze({
    MODES_SEANCE,
    ETAPES_FLASH,
    ETAPES_COLONNE,
    NB_ETAPES_FLASH,
    NB_ETAPES_COLONNE,
    ETAPE_FLASH,
    ETAPE_COLONNE,
    etape,
    etapesDuGrade,
    rangEtape,
    numeroEtape,
    RANGS_VERSION_1,
    NB_ETAPES_FLASH_VERSION_1,
    rangDepuisVersion1,
    numeroDepuisVersion1,
    RANGS_VERSION_2,
    NUMEROS_VERSION_2,
    NB_ETAPES_COLONNE_VERSION_2,
    rangColonneDepuisVersion2,
    numeroDepuisVersion2,
    NB_KYU_COLONNE,
    FEUILLE_COLONNES,
    etapeReussie,
    etapeATenter,
    texteEnCours,
    NB_GRADES,
    NB_GRADES_COLONNE,
    PREMIER_COLONNE,
    DERNIER_GRADE,
    estGradeColonne,
    seuilGrade,
    SEUIL_COLONNE,
    gradeColonneReussi,
    etatGradesColonne,
    texteGradesReussis,
    GRADE_CALCULS,
    ENTRAINEMENT_CALCULS,
    GRADE_REUSSI,
    nomGrade,
    gradeReussi,
    texteGradeReussi,
    etatGrades,
    libelleGrade,
    VERSION,
    APPLI,
    SUIVI_URL,
    CLE_STOCKAGE,
    CLE_STOCKAGE_VERSION_2,
    CLE_STOCKAGE_VERSION_1,
    CLE_SYNC,
    CLE_SEL,
    CLE_CODE,
    CLE_IDENTITE,
    CLE_DERNIER_GESTE,
    MODES,
    OPERATIONS,
    SONS,
    CALCULS,
    CHIFFRES,
    NOMBRES,
    TEMPS,
    LIMITES,
    DEFAUTS,
    SEANCE_CHAMPS,
    SEANCES_MAX,
    NUMERO_MAX,
    ID_MAX,
    ORDRE_MAX,
    CLES_SERVEUR,
    MOTS_SERVEUR,
    MOTIF_SEANCES_PHP,
    TEXTES,
    GARDE_INACTIVITE_MS,
    GARDE_ESSAIS_MAX,
    ENVOI_GROUPE_MS,
    ITERATIONS_EMPREINTE,
    LONGUEUR_EMPREINTE,
    LONGUEUR_CODE,
    DUREE_CONSERVATION_MS,
    jourLocal,
    creer,
    normaliser,
    normaliserReglages,
    normaliserReglagesMode,
    normaliserSeance,
    estVide,
    fusionner,
    numeroSuivant,
    idLibre,
    ordreDeId,
    noterSeance,
    sauverReglages,
    pourServeur,
    historique,
    resume,
    texteResume,
    resumeProf,
    resumeSuivi,
    resumeTuile,
    sha256Hex,
    selAppareil,
    empreinteCode,
    cleStockage,
    charger,
    sauver,
    effacer,
    cleSync,
    chargerSync,
    sauverSync,
    effacerSync,
    purger,
    clesRevelentUnCode,
    normaliserCode,
    codeValide,
    chargerCode,
    sauverCode,
    effacerCode,
    nettoyerPrenom,
    chargerIdentiteOnglet,
    sauverIdentiteOnglet,
    lireEntree,
    creerClient
  });
});
