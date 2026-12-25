(function initMathsGoSoleyParcours(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MathsGoSoleyParcours = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // Le moteur du parcours élève de Solèy (étape 1 du branchement au serveur de
  // suivi, 18/12/2026 — plan : soley-audit/audit-interface-et-plan-serveur.md,
  // partie B). Il pose le format, la fusion et la carte réduite, éprouvés par
  // tests/soley-parcours.test.mjs ; depuis l'étape 2 (« le jeu sous un code
  // d'élève »), il porte aussi le rangement par code et le client du suivi
  // (5 et 6 ci-dessous), éprouvés par tests/soley-suivi.test.mjs. Seul
  // soley.html le charge (jamais les ateliers) ; le serveur en a une copie
  // octet pour octet depuis l'étape 3 (_serveur/public/prof/soley-parcours.js :
  // la tuile de Mon espace, Ma classe). Il porte six choses, et rien d'autre :
  //
  //  1. LES IDENTIFIANTS FIGÉS. Le jeu range sa sauvegarde par « monde:nom »
  //     (`lvId`, engine.js) : un texte libre, que le filtre du serveur
  //     n'accepte pas, et qui perd la progression d'un niveau renommé. Ici,
  //     chaque niveau a un identifiant court — deux lettres de monde et un
  //     numéro d'ARRIVÉE (« lg01 », « fo07 ») — attribué une fois pour
  //     toutes : jamais réutilisé, jamais renuméroté. Un niveau renommé garde
  //     le sien (son ancien nom passe dans ANCIENS_NOMS) ; un niveau retiré
  //     garde sa ligne, marquée retirée ; une clé « monde:nom » qui a servi
  //     ne sert jamais à un autre identifiant (le script le refuse). Les points de cours ont
  //     le même traitement (« c01 » = demi…).
  //
  //  2. LA CARTE RÉDUITE : par identifiant, le monde, le nom, le nombre de
  //     fruits, le « par » (longueur de la solution de référence), le point de
  //     cours d'un niveau-découverte et la marque « défi ». C'est tout ce qu'il
  //     faut à Mon espace et à Ma classe pour recalculer les petits soleils
  //     sans charger les 1 300 lignes de levels.js. Elle se régénère avec
  //     `node scripts/soley-carte-parcours.mjs --ecrire` (un niveau ajouté
  //     reçoit le numéro suivant de son monde) ; le test la compare à LV.
  //
  //  3. LE FORMAT du parcours (ce que le serveur enregistrera, une ligne par
  //     élève) — rien que des nombres, des booléens et des dates :
  //       { version: 1, epoque: 0,
  //         n: { "lg01": { r: "2026-12-17",  jour de la PREMIÈRE réussite
  //                        f: 2,             meilleur nombre de fruits
  //                        p: 4,             le moins de pièces AVEC tous les fruits
  //                        o: "2026-12-15",  jour de la première ouverture
  //                        d: "2026-12-17",  jour du dernier passage
  //                        j: [dates],       les JOURS joués avant la réussite (les 10
  //                                          premiers : « 10 » se lit « 10 ou plus »)
  //                        i: true },        Coup de pouce ouvert au moins une fois
  //              … },
  //         c: { "c01": "2026-12-15", … },   points de cours vus, jour de la 1re fois
  //         v: "2026-12-18",                  le jour de la DERNIÈRE victoire, tous
  //                                           niveaux (relecture Codex n°4, R3)
  //         jours: [dates], journal: {victoires: [..], nouveaux: [..]},
  //                                           les 60 derniers jours joués, et pour
  //                                           chacun les victoires (au mieux : deux
  //                                           appareils le même jour comptent le
  //                                           plus grand des deux) et les niveaux
  //                                           réussis pour la première fois (exact :
  //                                           recompté sur les dates `r`)
  //         dernier: 403, ordre: 57 }         le dernier niveau ouvert, en nombre
  //                                           (rang du monde × 100 + numéro d'arrivée),
  //                                           et son numéro d'ordre (voir la fusion)
  //     Dans un niveau aussi (23/12/2026) : e = les pièces posées, t = les
  //     secondes de jeu, jusqu'à la PREMIÈRE réussite, puis figés (fusion : le
  //     plus grand). Ils servent à juger les NIVEAUX (mesuresDesNiveaux).
  //     Et la SUITE (24/12/2026) : g = les pièces posées, s = les secondes de
  //     jeu entre la première réussite et le jour où il a TOUS les fruits,
  //     puis figés (même fusion). `s` naît à zéro à la première réussite :
  //     « s: 0 » avec tous les fruits = pris du premier coup ; pas de `s` =
  //     niveau réussi avant cette mesure, ou sans fruits : on ne sait rien.
  //     Ce qu'on NE garde PAS : la position des pièces, les essais un par un,
  //     l'heure, aucun texte. « Où il bloque » se lit avec `j`,
  //     `i`, `o` et `d`. Les petits soleils ne sont pas stockés : ils se
  //     recalculent avec la carte.
  //     Pourquoi `dernier` est un nombre : une chaîne (« fo03 ») ne passerait
  //     le filtre du serveur que dans une liste fermée de mots, qu'il faudrait
  //     redéposer par FTP à chaque niveau ajouté. Les CLÉS, elles, passent par
  //     un motif générique (motifsPhp) : un niveau neuf n'exige aucune
  //     modification du serveur.
  //
  //  4. LA FUSION (deux appareils, le serveur, une vieille copie). C'est un
  //     ÉTAT, pas une liste d'événements : à époque différente, la plus haute
  //     gagne en bloc (restauration par le professeur) ; sinon, niveau par
  //     niveau, r = le jour le plus ANCIEN, f = max, p = min, o = le plus
  //     ancien, d = le plus récent, j = union (jours avant r, les 10 premiers),
  //     i = OU ; f et p n'existent qu'avec r ; c = union (jour le plus
  //     ancien) ; v = le plus récent ; journal = union par jour (max par colonne pour les
  //     victoires, nouveaux recomptés sur r) ; `dernier` = celui du plus grand
  //     `ordre` (un compteur : chaque OUVERTURE prend le plus grand connu plus
  //     un, comme l'« ordre » d'Anzan — jamais le jour ni l'heure ; à ordre
  //     égal, deux appareils hors ligne, le plus grand code). Les identifiants
  //     inconnus de cette version (des niveaux ajoutés depuis) sont TOUS
  //     gardés : une page plus ancienne ne doit rien effacer. La taille, elle,
  //     est bornée par la carte (voir `depasse`, et le test du pire cas).
  //     Commutative, associative et
  //     idempotente : les mêmes données donnent le même parcours sur tous les
  //     appareils, et une réouverture n'a rien à renvoyer.
  //
  //  5. LE RANGEMENT LOCAL PAR CODE (étape 2), repris de Coffres magiques
  //     (assets/js/coffres-parcours.js) : sous un code, une case par empreinte
  //     du code (sel de l'appareil + SHA-256, jamais le code en clair dans une
  //     clé) sous « mathsgo-soley-parcours », et un état d'envoi à côté
  //     (« mathsgo-soley-sync »). Solèy n'a PAS de case sans code : sans code,
  //     la mémoire de l'appareil reste « soley-save-v5 », celle du jeu, que ce
  //     fichier n'écrit jamais. L'identité (code, prénom, classe) vit dans
  //     l'ONGLET, sous les clés communes de toutes les applis suivies.
  //
  //  6. LE CLIENT DU SUIVI (creerClient), celui de Coffres avec appli :
  //     "soley" : échange du billet, lecture du parcours du serveur, envoi
  //     groupé 700 ms, sendBeacon à la fermeture, 200/409/404/429/400/413/5xx,
  //     relances 2 s / 10 s / 60 s, « Se déconnecter » → https://mathsgo.re/?sortie=1
  //     (le circuit commun, qui vide tout l'onglet puis rejoint Mon espace avec
  //     ?oublier=1), garde d'inactivité 10 min, réglages de la classe dans
  //     l'onglet ; depuis
  //     l'étape 3, Solèy FERMÉ à l'élève (403 « ferme » au billet ou à
  //     l'envoi, tuile fermée lue avec l'identité) : la phrase du serveur
  //     (`fermeture`), et rien ne part. En plus :
  //     jamais d'envoi d'un parcours qui dépasse les plafonds du serveur
  //     (`depasse`, traité comme un refus 413), et « prêt » dit si le serveur
  //     n'avait rien pour cet élève (la question de l'import, soley/js/suivi.js).
  //     Relecture Codex n°1 de l'étape 2 (18/12/2026, vingt points) : chaque
  //     écriture de la case relit et fusionne la case de l'appareil (deux
  //     onglets du même élève), les modifications sont NUMÉROTÉES (un accusé
  //     de réception ne lève « dirty » que s'il confirme la dernière),
  //     sendBeacon refusé → fetch keepalive, Retry-After vaut pour tout envoi,
  //     rien d'identique ne repart, un client ressorti du cache est éteint, la
  //     purge attend l'identification, une écriture locale ratée se dit.
  //
  // Logique pure : ni DOM ni réseau en dehors de creerClient, qui reçoit tout
  // (window, document, navigator, fetch, stockages, horloge) en paramètre.

  // Le serveur refusera l'écriture d'une page plus ancienne que « version_min »
  // (lib/applis.php, étape 3 : 1).
  const VERSION = 1;
  const APPLI = "soley";
  const SUIVI_URL = "https://suivi.mathsgo.re";

  const CLE_STOCKAGE = "mathsgo-soley-parcours";
  const CLE_SYNC = "mathsgo-soley-sync";
  const CLE_SEL = "mathsgo-soley-sel";
  // Les clés d'onglet de Défi tables, de SPLAT! et de Coffres, volontairement
  // les mêmes : un élève identifié l'est pour toutes les applis.
  const CLE_CODE = "mathsgo-suivi-code";
  const CLE_IDENTITE = "mathsgo-suivi-identite";
  const CLE_DERNIER_GESTE = "mathsgo-suivi-dernier-geste";
  // Les réglages de la classe de l'élève, dans l'onglet, liés à son code :
  // {code, mondes: [1, 2], progression: false} — absent ou null = rien de réglé.
  const CLE_REGLAGES = "mathsgo-soley-reglages";
  // La marque d'une entrée par billet COMMENCÉE dans cet onglet (posée par
  // soley/js/entree.js, relecture Codex n°1, point 2, 18/12/2026) : rechargé
  // avant l'échange, l'onglet n'est pas celui d'un visiteur. Effacée quand le
  // billet a donné un code.
  const CLE_ENTREE = "mathsgo-soley-entree";
  // « Se déconnecter » : le circuit commun (AGENTS.md, « Applis suivies ») —
  // l'accueil du site vide TOUT l'onglet côté mathsgo.re (sessionStorage,
  // assets/js/eleve-retour-espace.js) puis rejoint Mon espace avec ?oublier=1.
  const ADRESSE_SORTIE = "https://mathsgo.re/?sortie=1";
  // La page du jeu, pour « Voir ce niveau » de Ma classe (étape 5, 19/12/2026 :
  // lienDuNiveau). La même adresse que le catalogue du serveur (lib/applis.php).
  const ADRESSE_JEU = "https://mathsgo.re/outils/club_maths/soley.html";

  // ---------------------------------------------------------------- Les mondes
  // L'ordre est celui de WORLDS (levels.js) ; le code de deux lettres préfixe
  // les identifiants de niveau. Le RANG (1 à 10) sert à `dernier`. Un monde
  // ajouté prend le rang suivant, jamais celui d'un autre.
  const MONDES = Object.freeze([
    Object.freeze({id: "lagon", code: "lg", rang: 1, nom: "Le lagon"}),
    Object.freeze({id: "canne", code: "cn", rang: 2, nom: "Les champs de canne"}),
    Object.freeze({id: "pitons", code: "pi", rang: 3, nom: "Les pitons"}),
    Object.freeze({id: "foret", code: "fo", rang: 4, nom: "La forêt"}),
    Object.freeze({id: "volcan", code: "vo", rang: 5, nom: "Le volcan"}),
    Object.freeze({id: "soleils", code: "so", rang: 6, nom: "Les soleils"}),
    Object.freeze({id: "marche", code: "ma", rang: 7, nom: "Le marché"}),
    Object.freeze({id: "tunnels", code: "tu", rang: 8, nom: "Les tunnels de lave"}),
    Object.freeze({id: "mafate", code: "mf", rang: 9, nom: "Mafate"}),
    // à côté du chemin (levels.js, `aCote`) : facultatif, il n'ouvre aucun monde
    Object.freeze({id: "usine", code: "us", rang: 10, nom: "La vieille usine"})
  ]);

  // ------------------------------------------------------------ Les points de cours
  // Identifiant figé → clé de COURS (levels.js). Même règle que les niveaux.
  const COURS = Object.freeze([
    // <cours> — généré par scripts/soley-carte-parcours.mjs, ne pas retoucher à la main
    ["c01", "demi"],
    ["c02", "tiers"],
    ["c03", "quart"],
    ["c04", "sixieme"],
    ["c05", "recouper"],
    ["c06", "porte"],
    ["c07", "neuvieme"],
    ["c08", "douzieme"],
    ["c09", "equivalence"],
    ["c10", "ecritures"],
    ["c11", "comparaison"],
    ["c12", "somme"],
    ["c13", "denominateur"],
    ["c14", "moities"],
    ["c15", "loupe"],
    ["c16", "decimales"],
    ["c17", "cent-pour-cent"],
    ["c18", "depasse-un"],
    ["c19", "quantite"],
    ["c20", "quotient"],
    ["c21", "pourcentages"],
    ["c22", "petit-soleil"],
    ["c23", "pourcentage-tout"],
    ["c24", "avant-apres"],
    ["c25", "demi-et-tiers"]
    // </cours>
  ]);

  // ------------------------------------------------------------ La carte réduite
  // Une ligne par niveau, dans l'ordre de LV (les retirés à la fin) :
  //   [identifiant, monde, nom, fruits, par, cours de découverte (ou ""), défi (0/1), retiré (0/1)]
  // Pour RENOMMER un niveau : le renommer d'abord dans levels.js, PUIS lancer
  // `node scripts/soley-carte-parcours.mjs --renommer lg01 "Nouveau nom" --ecrire` :
  // la carte prend le nouveau nom et l'ancien entre dans ANCIENS_NOMS (une
  // vieille sauvegarde de l'appareil le retrouve). Sans --renommer, le script
  // verrait un retiré et un neuf.
  const CARTE_NIVEAUX = Object.freeze([
    // <carte> — généré par scripts/soley-carte-parcours.mjs, ne pas retoucher à la main
    ["lg01", "lagon", "Premier rayon", 0, 1, "", 0, 0],
    ["lg02", "lagon", "Zigzag dans le corail", 1, 3, "", 0, 0],
    ["lg03", "lagon", "Moitié-moitié", 0, 1, "demi", 0, 0],
    ["lg04", "lagon", "Le tour du lagon", 2, 5, "", 0, 0],
    ["lg05", "lagon", "La part perdue", 1, 4, "", 0, 0],
    ["lg06", "lagon", "Partage en tiers", 0, 1, "tiers", 0, 0],
    ["lg07", "lagon", "Les quatre quarts", 0, 3, "quart", 0, 0],
    ["lg08", "lagon", "La moitié de la moitié", 1, 3, "", 0, 0],
    ["lg09", "lagon", "Les six sixièmes", 0, 3, "sixieme", 0, 0],
    ["lg10", "lagon", "Le tiers de la moitié", 1, 6, "", 0, 0],
    ["lg11", "lagon", "La moitié du quart", 1, 5, "recouper", 0, 0],
    ["lg12", "lagon", "Le détour du corail", 1, 5, "", 1, 0],
    ["lg13", "lagon", "Le cœur", 1, 7, "", 1, 0],
    ["cn01", "canne", "Premier coup de sabre", 1, 5, "", 0, 0],
    ["cn02", "canne", "Le letchi difficile", 1, 3, "", 0, 0],
    ["cn03", "canne", "La part perdue devient le trésor", 1, 5, "", 0, 0],
    ["cn04", "canne", "La case qui tourne le dos", 0, 4, "", 0, 0],
    ["cn05", "canne", "La croisée des rayons", 1, 6, "", 0, 0],
    ["cn06", "canne", "Le tour du champ", 1, 6, "", 0, 0],
    ["cn07", "canne", "Le grand tri", 1, 5, "", 0, 0],
    ["cn08", "canne", "La chambre close", 1, 4, "", 0, 0],
    ["cn09", "canne", "Les deux chemins du sixième", 1, 7, "", 0, 0],
    ["pi01", "pitons", "C'est pareil !", 1, 1, "", 0, 0],
    ["pi02", "pitons", "Trois écritures", 1, 2, "", 0, 0],
    ["pi08", "pitons", "Quarts ou sixièmes ?", 1, 5, "", 0, 0],
    ["pi09", "pitons", "Huitièmes ou douzièmes ?", 1, 5, "", 0, 0],
    ["pi03", "pitons", "Quel rayon passe ?", 2, 2, "", 0, 0],
    ["pi04", "pitons", "Le sentier des écritures", 1, 4, "", 0, 0],
    ["pi05", "pitons", "Le col des comparaisons", 1, 7, "", 0, 0],
    ["pi06", "pitons", "La crête des passes", 1, 7, "", 0, 0],
    ["pi07", "pitons", "Égal ou pas ?", 1, 6, "", 0, 0],
    ["pi10", "pitons", "Le piton des Neiges", 1, 6, "", 1, 0],
    ["pi11", "pitons", "Tout en douzièmes", 1, 7, "", 1, 0],
    ["fo01", "foret", "Recoller les morceaux", 2, 6, "", 0, 0],
    ["fo02", "foret", "Deux tiers", 1, 4, "somme", 0, 0],
    ["fo09", "foret", "La clairière", 3, 7, "", 0, 0],
    ["fo03", "foret", "La passe étroite", 1, 7, "", 0, 0],
    ["fo04", "foret", "Trois quarts", 1, 6, "denominateur", 0, 0],
    ["fo05", "foret", "Les huitièmes", 1, 8, "", 0, 0],
    ["fo08", "foret", "Le champ de fougères", 1, 7, "", 0, 0],
    ["fo10", "foret", "Le tamis", 2, 7, "", 0, 0],
    ["fo11", "foret", "La forêt de Bélouve", 1, 10, "", 1, 0],
    ["fo06", "foret", "Cinq sixièmes", 1, 7, "", 1, 0],
    ["fo07", "foret", "Les douzièmes", 1, 10, "", 1, 0],
    ["vo01", "volcan", "La loupe", 1, 2, "", 0, 0],
    ["vo02", "volcan", "Trois demis", 2, 4, "", 0, 0],
    ["vo03", "volcan", "Bouquet de neuvièmes", 3, 5, "", 0, 0],
    ["vo04", "volcan", "Deux neuvièmes", 3, 6, "", 0, 0],
    ["vo05", "volcan", "Le grand labyrinthe", 1, 8, "", 0, 0],
    ["vo06", "volcan", "L'éruption", 2, 8, "", 0, 0],
    ["vo07", "volcan", "La Plaine des Sables", 3, 7, "", 0, 0],
    ["vo08", "volcan", "Le Piton de la Fournaise", 1, 10, "", 1, 0],
    ["vo09", "volcan", "Le labyrinthe de lave", 1, 10, "", 1, 0],
    ["vo10", "volcan", "Le cœur du volcan", 1, 11, "", 1, 0],
    ["so01", "soleils", "Un soleil qui vaut 2", 1, 1, "", 0, 0],
    ["so02", "soleils", "Deux tiers d'un coup", 1, 1, "", 0, 0],
    ["so03", "soleils", "Deux soleils", 2, 3, "", 0, 0],
    ["so04", "soleils", "Un et demi", 2, 5, "", 0, 0],
    ["so05", "soleils", "Trois petits soleils", 3, 4, "", 0, 0],
    ["so09", "soleils", "Le demi et le tiers", 1, 6, "", 0, 0],
    ["so06", "soleils", "Quatre tiers", 1, 8, "", 0, 0],
    ["so07", "soleils", "Les soleils jumeaux", 1, 9, "", 1, 0],
    ["so08", "soleils", "La passe des soleils", 1, 7, "", 1, 0],
    ["so10", "soleils", "L'éclipse", 2, 10, "", 1, 0],
    ["so11", "soleils", "Le rayon vert", 1, 9, "", 1, 0],
    ["ma01", "marche", "Écritures décimales", 1, 5, "", 0, 0],
    ["ma02", "marche", "Les pourcentages", 1, 5, "", 0, 0],
    ["ma11", "marche", "Rendre la monnaie", 1, 8, "", 0, 0],
    ["ma04", "marche", "Remise de 25 %", 1, 6, "", 0, 0],
    ["ma05", "marche", "L'addition du marché", 1, 7, "", 0, 0],
    ["ma06", "marche", "Le grand marché", 1, 7, "", 0, 0],
    ["ma07", "marche", "La balance", 1, 6, "", 0, 0],
    ["ma08", "marche", "Le marché rusé", 1, 7, "", 0, 0],
    ["ma09", "marche", "Le marché de nuit", 1, 9, "", 1, 0],
    ["ma10", "marche", "Le compte juste", 2, 8, "", 1, 0],
    ["tu09", "tunnels", "Le tiers et le sixième", 1, 6, "", 0, 0],
    ["tu10", "tunnels", "Le tiers oublié", 1, 7, "", 0, 0],
    ["tu19", "tunnels", "Droit au but", 1, 6, "", 0, 0],
    ["tu11", "tunnels", "Trop gros pour passer", 1, 7, "", 0, 0],
    ["tu12", "tunnels", "Deux façons de faire 2/3", 1, 8, "", 0, 0],
    ["tu13", "tunnels", "La loupe au bon moment", 1, 8, "", 0, 0],
    ["tu14", "tunnels", "À chacun son soleil", 1, 6, "", 0, 0],
    ["tu15", "tunnels", "La virgule sous la roche", 1, 6, "", 0, 0],
    ["tu16", "tunnels", "La galerie des sixièmes", 1, 6, "", 0, 0],
    ["tu20", "tunnels", "L'escargot", 1, 5, "", 1, 0],
    ["tu21", "tunnels", "Le chat", 1, 7, "", 1, 0],
    ["tu17", "tunnels", "Le prisme pris dans la lave", 1, 10, "", 1, 0],
    ["tu18", "tunnels", "Il manque un prisme", 1, 8, "", 1, 0],
    ["mf08", "mafate", "Le rempart carré", 1, 9, "", 1, 0],
    ["mf09", "mafate", "Aurère", 1, 8, "", 1, 0],
    ["mf10", "mafate", "La Nouvelle", 1, 8, "", 1, 0],
    ["mf11", "mafate", "Îlet à Bourse", 1, 9, "", 1, 0],
    ["mf12", "mafate", "Les seizièmes", 1, 7, "", 1, 0],
    ["mf13", "mafate", "Roche Plate", 1, 9, "", 1, 0],
    ["mf14", "mafate", "Les deux versants", 1, 10, "", 1, 0],
    ["mf15", "mafate", "Le tour du cirque", 2, 12, "", 1, 0],
    ["us01", "usine", "Allume l'usine", 1, 5, "", 0, 0],
    ["us02", "usine", "La première panne", 1, 4, "", 0, 0],
    ["us03", "usine", "La case du fond", 1, 4, "", 0, 0],
    ["us04", "usine", "Les fils croisés", 1, 5, "", 0, 0],
    ["us05", "usine", "Le court-circuit", 1, 5, "", 0, 0],
    ["us06", "usine", "Les quatre coins", 1, 5, "", 1, 0],
    ["us07", "usine", "Deux pannes", 1, 4, "", 1, 0],
    ["us08", "usine", "Le peigne", 1, 5, "", 1, 0],
    ["us09", "usine", "La grande cheminée", 1, 5, "", 1, 0],
    ["ma03", "marche", "L'étiquette 0,75", 1, 6, "", 0, 1],
    ["tu01", "tunnels", "Le serpent", 3, 4, "", 0, 1],
    ["tu02", "tunnels", "La fourche", 3, 5, "", 0, 1],
    ["tu03", "tunnels", "Le tourbillon", 4, 6, "", 0, 1],
    ["tu04", "tunnels", "Le prisme scellé", 2, 2, "", 0, 1],
    ["tu05", "tunnels", "La galerie scellée", 3, 2, "", 0, 1],
    ["tu06", "tunnels", "Les demi-tunnels", 3, 6, "", 0, 1],
    ["tu07", "tunnels", "L'impasse aux letchis", 3, 4, "", 0, 1],
    ["tu08", "tunnels", "Le grand réseau", 4, 7, "", 1, 1],
    ["mf01", "mafate", "L'entrée du cirque", 3, 5, "", 0, 1],
    ["mf02", "mafate", "Deux soleils sur les îlets", 3, 4, "", 0, 1],
    ["mf03", "mafate", "La passe de la Rivière", 3, 4, "", 0, 1],
    ["mf04", "mafate", "Les trois cheminées", 3, 5, "", 0, 1],
    ["mf05", "mafate", "Le labyrinthe des remparts", 4, 5, "", 0, 1],
    ["mf06", "mafate", "Les verrous du cirque", 3, 4, "", 0, 1],
    ["mf07", "mafate", "Le sommet", 4, 9, "", 1, 1]
    // </carte>
  ].map(l => Object.freeze(l)));

  // Les anciennes clés du jeu d'un niveau renommé : [identifiant, « monde:ancien
  // nom »], pour relire une sauvegarde de l'appareil d'avant le renommage. Une
  // clé entrée ici ne resservira jamais à un autre niveau (le script le refuse).
  const ANCIENS_NOMS = Object.freeze([
    // <anciens> — généré par scripts/soley-carte-parcours.mjs, ne pas retoucher à la main
    ["vo07", "volcan:Défi du volcan"]
    // </anciens>
  ].map(l => Object.freeze(l)));

  const CODES = MONDES.map(m => m.code).join("|");
  const NUMERO = "(?:0[1-9]|[1-9][0-9])"; // 01 à 99 : jamais 00
  const MOTIF_NIVEAU = new RegExp("^(?:" + CODES + ")" + NUMERO + "$");
  const MOTIF_COURS = new RegExp("^c" + NUMERO + "$");
  const JOURNAL_JOURS = 60;
  const JOURNAL_MAX = 9999;
  const FRUITS_MAX = 20;
  const PIECES_MAX = 99;
  const ESSAIS_JOURS = 10;
  const ESSAIS_MAX = 9999;     // pièces posées sur un niveau avant de le réussir
  const SECONDES_MAX = 86400;  // 24 heures de jeu sur un seul niveau
  const EPOQUE_MAX = 1000000;
  // Un million d'ouvertures : des dizaines d'années de jeu quotidien. À la
  // borne, le compteur reste en place (le dernier niveau ne suit plus, rien ne
  // se perd) : accepté, comme les plafonds des autres compteurs.
  const ORDRE_MAX = 1000000;

  // Les intitulés des points de cours pour le PROFESSEUR (relecture Codex n°2,
  // point C6, 18/12/2026) : la fiche de Ma classe disait « sixieme »,
  // « equivalence »… Ce sont les titres que l'élève lit dans le jeu (COURS de
  // levels.js, champ `titre`), recopiés ici parce que le serveur ne charge
  // jamais levels.js ; tests/soley-suivi-codex2.test.mjs les compare. Un
  // point de cours ajouté sans intitulé se lit par sa clé (jamais vide).
  const INTITULES_COURS = Object.freeze({
    c01: "Le demi",
    c02: "Le tiers",
    c03: "Le quart",
    c04: "Le sixième",
    c05: "Recouper une part",
    c06: "Les cases à palissade",
    c07: "Le neuvième",
    c08: "Le douzième",
    c09: "La même part, écrite autrement",
    c10: "Qui se cache sous l'écriture ?",
    c11: "Comparer deux parts",
    c12: "Recoller deux parts",
    c13: "Le même dénominateur",
    c14: "Recoller deux moitiés",
    c15: "Multiplier une part",
    c16: "La même part, avec une virgule",
    c17: "Cent pour cent, c'est le tout",
    c18: "Plus grand qu'un rayon entier",
    c19: "La moitié d'une quantité",
    c20: "Une fraction, c'est une division",
    c21: "Les pourcentages",
    c22: "Un soleil plus petit que 1",
    c23: "Un pourcentage de quoi ?",
    c24: "Multiplier avant ou après ?",
    c25: "Un demi et un tiers"
  });

  const PAR_ID = new Map(CARTE_NIVEAUX.map(l => [l[0], l]));
  // Toutes les clés du jeu qui ont servi : celles des niveaux en service, des
  // retirés (une vieille sauvegarde garde sa trace dans le parcours, sans place
  // dans le jeu) et les anciens noms. Le script garantit qu'une clé n'a jamais
  // servi qu'à un seul identifiant.
  const PAR_CLE_JEU = new Map(CARTE_NIVEAUX.map(l => [l[1] + ":" + l[2], l[0]]));
  // L'ordre du JEU : les mondes dans l'ordre, et dans chaque monde les niveaux
  // ordinaires puis les défis (ui.js, carte des niveaux et niveauDuLien). Il
  // donne la place affichée, le lien du professeur, et départage deux niveaux.
  const ORDRE_DU_JEU = MONDES.reduce((liste, m) => {
    const duMonde = CARTE_NIVEAUX.filter(l => l[1] === m.id && !l[7]);
    return liste.concat(duMonde.filter(l => !l[6]), duMonde.filter(l => l[6]));
  }, []);
  const RANG_DU_JEU = new Map(ORDRE_DU_JEU.map((l, k) => [l[0], k]));
  const PLACE = new Map();
  MONDES.forEach(m => ORDRE_DU_JEU.filter(l => l[1] === m.id).forEach((l, k) => PLACE.set(l[0], k + 1)));
  const PAR_ANCIENNE_CLE = new Map(ANCIENS_NOMS.map(a => [a[1], a[0]]));
  const COURS_PAR_ID = new Map(COURS.map(c => [c[0], c[1]]));
  const COURS_PAR_NOM = new Map(COURS.map(c => [c[1], c[0]]));

  function mondeDe(id) {
    const code = String(id).slice(0, 2);
    return MONDES.find(m => m.code === code) || null;
  }

  // Le numéro d'ARRIVÉE (« fo07 » → 7), pas la place dans le monde.
  function numeroDArrivee(id) {
    return Number(String(id).slice(2));
  }

  function codeDernier(id) {
    const monde = mondeDe(id);
    return monde && MOTIF_NIVEAU.test(String(id)) ? monde.rang * 100 + numeroDArrivee(id) : 0;
  }

  function idDeCodeDernier(code) {
    if (!Number.isInteger(code)) return null;
    const monde = MONDES.find(m => m.rang === Math.floor(code / 100));
    const numero = code % 100;
    if (!monde || numero < 1) return null;
    return monde.code + String(numero).padStart(2, "0");
  }

  // ------------------------------------------------------------ Les petites briques
  function estObjet(valeur) {
    return Boolean(valeur) && typeof valeur === "object" && !Array.isArray(valeur);
  }

  function entier(valeur, minimum, maximum) {
    const n = typeof valeur === "number" ? valeur : NaN;
    if (!Number.isInteger(n) || n < minimum || n > maximum) return null;
    return n;
  }

  // Une date « AAAA-MM-JJ » qui existe vraiment (pas de 31 février) — la même
  // règle que checkdate() du serveur, années 1 à 9999.
  function dateOuNull(valeur) {
    if (typeof valeur !== "string") return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valeur);
    if (!m) return null;
    const an = Number(m[1]), mois = Number(m[2]), jour = Number(m[3]);
    if (an < 1) return null;
    const d = new Date(0);
    d.setUTCFullYear(an, mois - 1, jour);
    return d.getUTCFullYear() === an && d.getUTCMonth() === mois - 1 && d.getUTCDate() === jour ? valeur : null;
  }

  // Le jour de l'appareil (pas celui de Greenwich : à La Réunion, 23 h reste le même jour).
  function jourLocal(instant) {
    const d = instant instanceof Date ? instant : new Date(instant === undefined ? Date.now() : instant);
    return String(d.getFullYear()).padStart(4, "0") + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function plusAncien(a, b) {
    if (!a) return b || null;
    if (!b) return a;
    return a <= b ? a : b;
  }

  function plusRecent(a, b) {
    if (!a) return b || null;
    if (!b) return a;
    return a >= b ? a : b;
  }

  // ------------------------------------------------------------ Le format
  function creer() {
    return {version: VERSION, epoque: 0, n: {}, c: {}, jours: [], journal: {victoires: [], nouveaux: []}};
  }

  // Les jours d'essai : dates distinctes, AVANT la réussite, les 10 PREMIÈRES
  // (les plus anciennes : une réussite venue d'une autre copie ne retire que des
  // jours récents, donc le choix reste le même quel que soit l'ordre des fusions).
  function joursDEssai(liste, r) {
    const jours = new Set();
    (Array.isArray(liste) ? liste : []).forEach(brut => {
      const jour = dateOuNull(brut);
      if (jour && (!r || jour < r)) jours.add(jour);
    });
    return Array.from(jours).sort().slice(0, ESSAIS_JOURS);
  }

  // Un niveau relu : chaque champ hors de sa forme est retiré, jamais deviné.
  // L'objet est TOUJOURS construit dans le même ordre (r, f, p, o, d, j, i) :
  // deux lectures des mêmes données s'écrivent pareil, rien à renvoyer.
  function normaliserNiveau(brut, id) {
    if (!estObjet(brut)) return null;
    const r = dateOuNull(brut.r);
    // Les scores ne s'écrivent qu'à une victoire (engine.js) : sans réussite,
    // un score est une donnée abîmée, pas un demi-résultat.
    const f = r ? entier(brut.f, 0, FRUITS_MAX) : null;
    // Le compte de pièces ne vaut qu'avec TOUS les fruits (Gwenael, 25/12/2026 :
    // « on garde le minimum avec fruit ») : sans eux, il n'est pas gardé.
    const p = r && (f || 0) >= fruitsDuNiveau(id) ? entier(brut.p, 1, PIECES_MAX) : null;
    let o = dateOuNull(brut.o);
    let d = dateOuNull(brut.d);
    const j = joursDEssai(brut.j, r);
    // Un niveau réussi a forcément été ouvert, et passé, ce jour-là au plus tard ;
    // de même pour un jour d'essai.
    [r].concat(j).forEach(jour => {
      if (!jour) return;
      o = plusAncien(o, jour);
      d = plusRecent(d, jour);
    });
    if (o && d && d < o) d = o;
    if (!o && d) o = d;
    if (!d && o) d = o;
    const n = {};
    if (r) n.r = r;
    if (f !== null) n.f = f;
    if (p !== null) n.p = p;
    if (o) n.o = o;
    if (d) n.d = d;
    if (j.length) n.j = j;
    if (brut.i === true) n.i = true;
    // Les mesures du niveau (23/12/2026) : pièces posées et secondes de jeu
    // jusqu'à la première réussite. Rien d'écrit tant que c'est zéro.
    const e = entier(brut.e, 1, ESSAIS_MAX);
    const t = entier(brut.t, 1, SECONDES_MAX);
    if (e !== null) n.e = e;
    if (t !== null) n.t = t;
    // Après la réussite, jusqu'à tous les fruits : le zéro de `s` s'écrit.
    const s = r ? entier(brut.s, 0, SECONDES_MAX) : null;
    const g = s !== null ? entier(brut.g, 1, ESSAIS_MAX) : null;
    if (g !== null) n.g = g;
    if (s !== null) n.s = s;
    return Object.keys(n).length ? n : null;
  }

  // Le journal : jours (dates distinctes, triées, les 60 plus récents) et deux
  // colonnes alignées. Une colonne trop courte ou abîmée compte 0 à sa place.
  function lignesDuJournal(joursBruts, journalBrut) {
    const lignes = new Map();
    const jours = Array.isArray(joursBruts) ? joursBruts : [];
    const colonnes = estObjet(journalBrut) ? journalBrut : {};
    jours.forEach((brut, rang) => {
      const jour = dateOuNull(brut);
      if (!jour) return;
      const v = Array.isArray(colonnes.victoires) ? entier(colonnes.victoires[rang], 0, JOURNAL_MAX) : null;
      lignes.set(jour, Math.max(lignes.get(jour) || 0, v === null ? 0 : v));
    });
    return lignes;
  }

  // `nouveaux` n'est jamais lu : il se RECOMPTE sur les dates de première
  // réussite, exact quel que soit le nombre d'appareils ou d'imports. Chaque
  // date de réussite est un jour joué : elle entre dans le journal même si la
  // copie qui l'apporte avait perdu le sien.
  function poserJournal(p, lignes) {
    const nouveaux = new Map();
    Object.keys(p.n).forEach(id => {
      const r = p.n[id].r;
      if (!r) return;
      nouveaux.set(r, (nouveaux.get(r) || 0) + 1);
      if (!lignes.has(r)) lignes.set(r, 0);
    });
    const jours = Array.from(lignes.keys()).sort().slice(-JOURNAL_JOURS);
    p.jours = jours;
    p.journal = {
      victoires: jours.map(j => lignes.get(j)),
      nouveaux: jours.map(j => Math.min(JOURNAL_MAX, nouveaux.get(j) || 0))
    };
  }

  // Ce que le jeu, la tuile ou Ma classe relisent : TOUJOURS ceci, jamais la
  // donnée brute (le serveur, une vieille copie, un appareil bricolé).
  // Les identifiants inconnus de cette version mais bien formés sont GARDÉS :
  // une page plus ancienne ne doit pas effacer un niveau ajouté depuis.
  function normaliser(brut) {
    const p = creer();
    if (!estObjet(brut)) return p;
    p.epoque = entier(brut.epoque, 0, EPOQUE_MAX) || 0;
    if (estObjet(brut.n)) {
      Object.keys(brut.n).sort().forEach(id => {
        if (!MOTIF_NIVEAU.test(id)) return;
        const niveau = normaliserNiveau(brut.n[id], id);
        if (niveau) p.n[id] = niveau;
      });
    }
    if (estObjet(brut.c)) {
      Object.keys(brut.c).sort().forEach(id => {
        if (!MOTIF_COURS.test(id)) return;
        const jour = dateOuNull(brut.c[id]);
        if (jour) p.c[id] = jour;
      });
    }
    poserJournal(p, lignesDuJournal(brut.jours, brut.journal));
    // Relecture Codex n°4 (R3, 19/12/2026) : le jour de la DERNIÈRE victoire,
    // tous niveaux confondus (`r` est la première réussite d'un niveau, et le
    // journal ne garde que 60 jours).
    const v = dateOuNull(brut.v);
    if (v) p.v = v;
    const dernier = entier(brut.dernier, 100, 9999);
    if (dernier !== null && idDeCodeDernier(dernier)) {
      p.dernier = dernier;
      p.ordre = entier(brut.ordre, 0, ORDRE_MAX) || 0;
    }
    return p;
  }

  function estVide(parcours) {
    const p = normaliser(parcours);
    return !Object.keys(p.n).length && !Object.keys(p.c).length && !p.jours.length;
  }

  function fusionnerNiveau(a, b, id) {
    if (!a) return b;
    if (!b) return a;
    const r = plusAncien(a.r, b.r);
    const n = {r};
    if (a.f !== undefined || b.f !== undefined) n.f = Math.max(a.f || 0, b.f || 0);
    if (a.p !== undefined || b.p !== undefined) n.p = Math.min(a.p || PIECES_MAX, b.p || PIECES_MAX);
    n.o = plusAncien(a.o, b.o);
    n.d = plusRecent(a.d, b.d);
    n.j = (a.j || []).concat(b.j || []);
    n.i = Boolean(a.i || b.i);
    // Au mieux, comme les victoires du journal : deux appareils gardent le plus
    // grand des deux (additionner compterait deux fois la même copie).
    n.e = Math.max(a.e || 0, b.e || 0);
    n.t = Math.max(a.t || 0, b.t || 0);
    if (a.s !== undefined || b.s !== undefined) {
      n.g = Math.max(a.g || 0, b.g || 0);
      n.s = Math.max(a.s || 0, b.s || 0);
    }
    // Une réussite plus ancienne venue de l'autre copie : les scores d'une
    // copie sans réussite n'existent pas (normaliserNiveau les a retirés).
    return normaliserNiveau(n, id);
  }

  // Le dernier niveau ouvert : le plus grand ordre, puis le plus grand code.
  // Un maximum sur un ordre total : commutatif, associatif, idempotent.
  function dernierDe(a, b) {
    if (a.dernier === undefined) return b;
    if (b.dernier === undefined) return a;
    if (a.ordre !== b.ordre) return a.ordre > b.ordre ? a : b;
    return a.dernier >= b.dernier ? a : b;
  }

  function fusionner(premier, second) {
    const a = normaliser(premier);
    const b = normaliser(second);
    // Une restauration par le professeur (lib/progression.php) monte l'époque :
    // la copie la plus récente l'emporte EN BLOC, l'ancienne est oubliée.
    if (a.epoque !== b.epoque) return a.epoque > b.epoque ? a : b;
    const p = creer();
    p.epoque = a.epoque;
    Array.from(new Set(Object.keys(a.n).concat(Object.keys(b.n)))).sort().forEach(id => {
      p.n[id] = fusionnerNiveau(a.n[id], b.n[id], id);
    });
    Array.from(new Set(Object.keys(a.c).concat(Object.keys(b.c)))).sort().forEach(id => {
      p.c[id] = plusAncien(a.c[id], b.c[id]);
    });
    const lignes = lignesDuJournal(a.jours, a.journal);
    lignesDuJournal(b.jours, b.journal).forEach((v, jour) => lignes.set(jour, Math.max(lignes.get(jour) || 0, v)));
    // Le journal porte les noms des jours ; `nouveaux` se recompte sur les `r`.
    p.jours = Array.from(lignes.keys());
    p.journal = {victoires: p.jours.map(j => lignes.get(j)), nouveaux: []};
    // La dernière victoire : la plus récente des deux (relecture Codex n°4, R3).
    const v = plusRecent(a.v, b.v);
    if (v) p.v = v;
    const dernier = dernierDe(a, b);
    if (dernier.dernier !== undefined) {
      p.dernier = dernier.dernier;
      p.ordre = dernier.ordre;
    }
    return normaliser(p);
  }

  // Deux parcours disent-ils la même chose ? (rien à renvoyer sinon)
  function egaux(a, b) {
    return JSON.stringify(normaliser(a)) === JSON.stringify(normaliser(b));
  }

  // ------------------------------------------------------------ Ce que le jeu note
  function niveauConnu(id) {
    return MOTIF_NIVEAU.test(String(id));
  }

  // Un geste sur un niveau, un jour donné : le passage (o, d), le jour d'essai
  // s'il n'est pas encore réussi, et la ligne du journal. Commun à
  // l'ouverture, à la victoire et au Coup de pouce.
  function passer(p, id, jour) {
    const n = p.n[id] || {};
    n.o = plusAncien(n.o, jour);
    n.d = plusRecent(n.d, jour);
    if (!n.r || jour < n.r) n.j = (n.j || []).concat([jour]);
    p.n[id] = n;
    const lignes = lignesDuJournal(p.jours, p.journal);
    if (!lignes.has(jour)) lignes.set(jour, 0);
    return lignes;
  }

  // L'élève OUVRE un niveau : il devient le dernier ouvert (ordre + 1).
  function noterOuverture(parcours, id, jour) {
    const p = normaliser(parcours);
    jour = dateOuNull(jour);
    if (!jour || !niveauConnu(id)) return p;
    const lignes = passer(p, id, jour);
    p.dernier = codeDernier(id);
    p.ordre = Math.min(ORDRE_MAX, (p.ordre || 0) + 1);
    poserJournal(p, lignes);
    return normaliser(p);
  }

  // L'élève GAGNE : fruits cueillis et pièces posées par CETTE partie. Les
  // meilleurs se gardent (fruits au plus haut ; pièces au plus bas, seulement
  // si cette partie a pris tous les fruits), comme la sauvegarde du jeu (engine.js, victoire). Le jour de la victoire n'est pas
  // un jour d'essai.
  function noterVictoire(parcours, id, partie, jour) {
    const p = normaliser(parcours);
    jour = dateOuNull(jour);
    if (!jour || !niveauConnu(id)) return p;
    const fruits = Math.max(0, Math.min(FRUITS_MAX, Math.floor(Number(partie && partie.fruits) || 0)));
    const pieces = Math.max(1, Math.min(PIECES_MAX, Math.floor(Number(partie && partie.pieces) || PIECES_MAX)));
    const n = p.n[id] || {};
    // La première réussite ouvre le compte de la suite (noterTravail).
    if (!n.r && fruitsDuNiveau(id)) n.s = 0;
    n.r = plusAncien(n.r, jour);
    n.f = Math.max(n.f || 0, fruits);
    if (fruits >= fruitsDuNiveau(id)) n.p = Math.min(n.p || PIECES_MAX, pieces);
    p.n[id] = n;
    p.v = plusRecent(p.v, jour);
    const lignes = passer(p, id, jour);
    lignes.set(jour, Math.min(JOURNAL_MAX, lignes.get(jour) + 1));
    poserJournal(p, lignes);
    return normaliser(p);
  }

  // Le Coup de pouce ouvert : un passage ce jour-là (la page a pu rester
  // ouverte depuis la veille).
  function noterCoupDePouce(parcours, id, jour) {
    const p = normaliser(parcours);
    jour = dateOuNull(jour);
    if (!jour || !niveauConnu(id)) return p;
    const lignes = passer(p, id, jour);
    p.n[id].i = true;
    poserJournal(p, lignes);
    return normaliser(p);
  }

  // Combien de fruits porte ce niveau ? (0 : aucun, ou niveau inconnu ici)
  function fruitsDuNiveau(id) {
    const ligne = PAR_ID.get(id);
    return ligne ? ligne[3] : 0;
  }

  // Le TRAVAIL sur un niveau (23/12/2026, demande de Gwenael : savoir si les
  // niveaux sont trop durs ou mal placés) : les pièces posées et les secondes
  // de jeu s'ajoutent. À la première réussite, `e` et `t` sont FIGÉS : rejouer
  // un niveau gagné ne change pas ce qu'il a coûté. Ce qui suit va dans `g` et
  // `s` (24/12/2026 : les fruits sont-ils plus durs que finir ?), figés à leur
  // tour quand il a tous les fruits.
  function noterTravail(parcours, id, travail) {
    const p = normaliser(parcours);
    const n = niveauConnu(id) ? p.n[id] : null;
    if (!n || (n.r && (n.s === undefined || n.f >= fruitsDuNiveau(id)))) return p;
    const e = Math.max(0, Math.floor(Number(travail && travail.essais) || 0));
    const t = Math.max(0, Math.floor(Number(travail && travail.secondes) || 0));
    const [poses, secondes] = n.r ? ["g", "s"] : ["e", "t"];
    n[poses] = Math.min(ESSAIS_MAX, (n[poses] || 0) + e);
    n[secondes] = Math.min(SECONDES_MAX, (n[secondes] || 0) + t);
    return normaliser(p);
  }

  // Un point de cours vu, par sa clé de COURS (« demi ») ou son identifiant (« c01 »).
  function noterCours(parcours, cours, jour) {
    const p = normaliser(parcours);
    jour = dateOuNull(jour);
    const id = MOTIF_COURS.test(String(cours)) ? String(cours) : COURS_PAR_NOM.get(cours);
    if (!jour || !id) return p;
    p.c[id] = plusAncien(p.c[id], jour);
    return normaliser(p);
  }

  // ------------------------------------------------------------ Le pont avec le jeu
  // Le jeu garde son format interne (save.done / fruits / pieces / cours,
  // rangé par « monde:nom ») : seuls loadSave() et persist() changeront à
  // l'étape 2. Ces fonctions font la traduction.

  // L'identifiant d'un niveau du jeu (« lagon:Premier rayon » → « lg01 »), ou
  // null. Une ANCIENNE clé (niveau renommé depuis) retrouve aussi le sien.
  function idDuNiveau(cleJeu) {
    const cle = String(cleJeu);
    return PAR_CLE_JEU.get(cle) || PAR_ANCIENNE_CLE.get(cle) || null;
  }

  function cleJeuDe(id) {
    const ligne = PAR_ID.get(id);
    return ligne && !ligne[7] ? ligne[1] + ":" + ligne[2] : null;
  }

  // Parcours → sauvegarde du jeu. Un identifiant inconnu de cette version ou
  // retiré n'a pas de place dans le jeu : il reste dans le parcours, pas ici.
  function versSauvegarde(parcours) {
    const p = normaliser(parcours);
    const save = {done: {}, fruits: {}, pieces: {}, cours: {}};
    Object.keys(p.n).forEach(id => {
      const cle = cleJeuDe(id);
      const n = p.n[id];
      if (!cle || !n.r) return;
      save.done[cle] = true;
      if (n.f !== undefined) save.fruits[cle] = n.f;
      if (n.p !== undefined) save.pieces[cle] = n.p;
    });
    Object.keys(p.c).forEach(id => {
      const nom = COURS_PAR_ID.get(id);
      if (nom) save.cours[nom] = true;
    });
    return save;
  }

  // Sauvegarde du jeu (celle de l'appareil, sans dates) → parcours, daté du
  // jour de l'import. Sert à la question « Ces niveaux sont-ils à toi ? » de
  // l'étape 2 : jamais appelé sans l'accord de l'élève. Si l'ancienne et la
  // nouvelle clé d'un niveau renommé sont là toutes les deux, les meilleurs
  // scores se gardent.
  function depuisSauvegarde(save, jour) {
    let p = creer();
    jour = dateOuNull(jour);
    if (!jour || !estObjet(save)) return p;
    const done = estObjet(save.done) ? save.done : {};
    const fruits = estObjet(save.fruits) ? save.fruits : {};
    const pieces = estObjet(save.pieces) ? save.pieces : {};
    Object.keys(done).forEach(cle => {
      const id = idDuNiveau(cle);
      if (!id || done[cle] !== true) return;
      const n = {r: jour, o: jour, d: jour};
      const f = entier(fruits[cle], 0, FRUITS_MAX);
      if (f !== null) n.f = f;
      const pi = entier(pieces[cle], 1, PIECES_MAX);
      if (pi !== null) n.p = pi;
      const un = creer();
      un.n[id] = n;
      p = fusionner(p, un);
    });
    // Un cours est vu s'il vaut exactement vrai, comme dans le jeu (« false »
    // écrit en texte n'est pas un cours vu ; relecture Codex n°1, point 14).
    const cours = estObjet(save.cours) ? save.cours : {};
    Object.keys(cours).forEach(nom => {
      const id = COURS_PAR_NOM.get(nom);
      if (id && cours[nom] === true) p.c[id] = jour;
    });
    if (Object.keys(p.n).length) poserJournal(p, new Map([[jour, 0]]));
    return normaliser(p);
  }

  // L'intitulé d'un point de cours pour le professeur (« c04 » → « Le
  // sixième »), sa clé interne s'il n'en a pas, null s'il est inconnu.
  function intituleDuCours(id) {
    if (Object.prototype.hasOwnProperty.call(INTITULES_COURS, id)) return INTITULES_COURS[id];
    return COURS_PAR_ID.get(id) || null;
  }

  // ------------------------------------------------------------ Les petits soleils
  // Comme etoiles(i) du jeu (engine.js) : 1 = réussi ; 2 = + tous les fruits ;
  // 3 = tous les fruits et au plus autant de pièces que la solution de
  // référence, dans la même partie (`p` ne compte que ces parties-là).
  function soleils(parcours, id) {
    return soleilsDe(normaliser(parcours), id);
  }

  // La même chose sur un parcours DÉJÀ normalisé (les résumés : une seule
  // normalisation par élève, pas une par niveau).
  function soleilsDe(p, id) {
    const n = p.n[id];
    const ligne = PAR_ID.get(id);
    if (!n || !n.r || !ligne) return 0;
    if (ligne[3] && (n.f || 0) < ligne[3]) return 1;
    return (n.p || Infinity) <= ligne[4] ? 3 : 2;
  }

  // ------------------------------------------------------------ Les résumés
  // Les mondes ouverts à la classe : des identifiants (« lagon ») ou les
  // numéros que rendent les réglages du serveur (1 à 10, le rang). Rien = tous.
  function mondesOuverts(mondes) {
    if (!Array.isArray(mondes) || !mondes.length) return null;
    const ouverts = new Set();
    mondes.forEach(m => {
      const monde = MONDES.find(x => x.id === m || x.rang === m);
      if (monde) ouverts.add(monde.id);
    });
    return ouverts;
  }

  function niveauxActifs(mondes) {
    const ouverts = mondesOuverts(mondes);
    return CARTE_NIVEAUX.filter(l => !l[7] && (!ouverts || ouverts.has(l[1])));
  }

  // Le niveau tel que le jeu le montre : sa PLACE dans la liste de son monde
  // (les niveaux ordinaires, puis les défis — ui.js, carte des niveaux et
  // niveauDuLien) et le lien du professeur (« ?niveau=foret-6 »).
  function nomDuNiveau(id) {
    const ligne = PAR_ID.get(id);
    if (!ligne || ligne[7]) return null;
    const monde = MONDES.find(m => m.id === ligne[1]);
    const place = PLACE.get(id);
    return {id, monde: ligne[1], nomMonde: monde ? monde.nom : "", nom: ligne[2], place, defi: Boolean(ligne[6]), lien: ligne[1] + "-" + place};
  }

  // « Voir ce niveau » de Ma classe (étape 5, 19/12/2026) : l'adresse qui
  // ouvre CE niveau dans le jeu, en MODE CLASSE (« ?niveau=foret-6&classe ») —
  // le lien direct que relit niveauDuLien() d'ui.js, et le mode classe
  // d'engine.js (tout ouvert ; ignoré sous un code d'élève). Aucun code
  // d'élève, aucun billet : le professeur joue ou projette le niveau, rien
  // n'est envoyé au serveur de suivi. null pour un niveau inconnu ou retiré.
  function lienDuNiveau(id) {
    const n = nomDuNiveau(id);
    return n ? ADRESSE_JEU + "?niveau=" + encodeURIComponent(n.lien) + "&classe" : null;
  }

  // « Bloque sur » : parmi les niveaux actifs pas réussis joués au moins deux
  // jours, ou dont le Coup de pouce a été ouvert, celui du passage le plus
  // RÉCENT (c'est là que l'élève en est ; un vieux niveau laissé de côté
  // compte moins). À jour égal, le plus loin dans l'ordre du jeu.
  // Rendu : le niveau (nomDuNiveau), `jours` (jours d'essai, « 10 » se lit
  // « 10 ou plus »), `coupDePouce`, `dernierPassage` et, depuis l'étape 4
  // (19/12/2026, Ma classe), `depuis` : le jour où l'élève l'a ouvert pour la
  // première fois (champ `o` du parcours, déjà gardé).
  function bloqueSur(parcours, options) {
    return bloqueSurDe(normaliser(parcours), options);
  }

  function bloqueSurDe(p, options) {
    let meilleur = null;
    niveauxActifs(options && options.mondes).forEach(l => {
      const n = p.n[l[0]];
      if (!n || n.r) return;
      const jours = (n.j || []).length;
      if (jours < 2 && !n.i) return;
      const plusLoin = meilleur && (n.d || "") === (meilleur.d || "") && RANG_DU_JEU.get(l[0]) > RANG_DU_JEU.get(meilleur.id);
      if (!meilleur || (n.d || "") > (meilleur.d || "") || plusLoin) meilleur = {id: l[0], d: n.d || null, o: n.o || null, jours, i: Boolean(n.i)};
    });
    return meilleur ? Object.assign(nomDuNiveau(meilleur.id), {jours: meilleur.jours, coupDePouce: meilleur.i, dernierPassage: meilleur.d, depuis: meilleur.o}) : null;
  }

  // Ce que la page du professeur affiche pour un élève. options.mondes : les
  // mondes ouverts à la classe (rien = tous).
  function resumeProf(parcours, options) {
    return resumeProfDe(normaliser(parcours), options);
  }

  function resumeProfDe(p, options) {
    const actifs = niveauxActifs(options && options.mondes);
    let reussis = 0, petitsSoleils = 0, dernierReussi = null;
    actifs.forEach(l => {
      const n = p.n[l[0]];
      if (!n || !n.r) return;
      reussis++;
      petitsSoleils += soleilsDe(p, l[0]);
      // À jour égal, le plus loin dans l'ordre du jeu (défis après les niveaux ordinaires).
      const plusLoin = dernierReussi && n.r === dernierReussi.r && RANG_DU_JEU.get(l[0]) > RANG_DU_JEU.get(dernierReussi.id);
      if (!dernierReussi || n.r > dernierReussi.r || plusLoin) dernierReussi = {id: l[0], r: n.r};
    });
    const mondes = MONDES.filter(m => actifs.some(l => l[1] === m.id)).map(m => {
      const niveaux = actifs.filter(l => l[1] === m.id).map(l => {
        const n = p.n[l[0]] || {};
        // Étape 4 (19/12/2026, la fiche de Ma classe) : les fruits cueillis sur
        // ceux du niveau, les pièces posées au mieux sur le « par » (la
        // solution de référence) — les meilleurs scores, déjà gardés (`f`,
        // `p`) ; null tant que le niveau n'est pas réussi.
        return Object.assign(nomDuNiveau(l[0]), {reussi: Boolean(n.r), soleils: soleilsDe(p, l[0]), jours: (n.j || []).length, coupDePouce: Boolean(n.i), dernierPassage: n.d || null,
          fruits: n.f === undefined ? null : n.f, fruitsMax: l[3], pieces: n.p === undefined ? null : n.p, par: l[4]});
      }).sort((x, y) => x.place - y.place);
      return {id: m.id, nom: m.nom, niveaux, reussis: niveaux.filter(n => n.reussi).length};
    });
    // `intitule` (relecture Codex n°2, C6) : le titre que l'élève a lu dans le
    // jeu, pour la fiche du professeur ; `cours`, la clé interne, reste.
    const cours = COURS.filter(c => p.c[c[0]]).map(c => ({id: c[0], cours: c[1], intitule: intituleDuCours(c[0]), vu: p.c[c[0]]}));
    // `joursVictoire` et `derniereVictoire` (relecture Codex n°2, B3 ; n°3,
    // A10) : les jours où l'élève a GAGNÉ un niveau — ce jour-là, il a
    // travaillé : le bilan de Ma classe le compte. Un niveau seulement ouvert
    // n'en est pas un. Le journal ne garde que 60 jours joués : les dates de
    // première réussite des niveaux (`r`, gardées sans limite) comptent
    // aussi, sinon une victoire suivie de 60 jours d'ouvertures seules était
    // oubliée. `derniereVictoire` : la plus récente qui n'est pas APRÈS le
    // jour donné (options.aujourdhui, sinon le jour de l'appareil) — une date
    // future abîmée ne cache pas une vraie victoire.
    const victoires = new Set();
    Object.keys(p.n).forEach(id => { if (p.n[id].r) victoires.add(p.n[id].r); });
    p.jours.forEach((jour, rang) => { if ((p.journal.victoires[rang] || 0) > 0) victoires.add(jour); });
    // Relecture Codex n°4 (R3) : le jour de la dernière victoire (`v`), même
    // quand c'est un niveau DÉJÀ réussi regagné plus de 60 jours de jeu avant.
    if (p.v) victoires.add(p.v);
    const joursVictoire = Array.from(victoires).sort();
    const borne = dateOuNull(options && options.aujourdhui) || jourLocal();
    let derniereVictoire = null;
    joursVictoire.forEach(jour => { if (jour <= borne) derniereVictoire = jour; });
    return {
      reussis,
      total: actifs.length,
      soleils: petitsSoleils,
      soleilsMax: actifs.length * 3,
      dernierReussi: dernierReussi ? Object.assign(nomDuNiveau(dernierReussi.id), {jour: dernierReussi.r}) : null,
      bloqueSur: bloqueSurDe(p, options),
      derniereActivite: p.jours.length ? p.jours[p.jours.length - 1] : null,
      derniereVictoire,
      joursVictoire,
      mondes,
      cours
    };
  }

  // ------------------------------------------------------------ La semaine
  // Pour « Ma semaine » (Mon espace) et le bilan de Ma classe : la même forme
  // que resumeSuivi des autres moteurs. Un jour de travail = au moins une
  // victoire ce jour-là, même sur un niveau déjà réussi ; un niveau seulement
  // ouvert n'en est pas un (la règle de `joursVictoire`, resumeProf).
  //   jours : [{jour, lignes: [{victoires, nouveaux}]}] des 4 dernières
  //   semaines ; connuDepuis : le journal ne garde que 60 jours joués, une
  //   fois plein le plus ancien dit d'où il part (null : rien n'est coupé).
  function resumeSuivi(parcours, options) {
    const p = normaliser(parcours);
    const aujourdhui = dateOuNull(options && options.aujourdhui) || jourLocal();
    const d = new Date(aujourdhui + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) - 21);
    const debut = d.toISOString().slice(0, 10);
    const lignes = new Map();
    const noter = (jour, victoires, nouveaux) => {
      const l = lignes.get(jour) || {victoires: 0, nouveaux: 0};
      l.nouveaux += nouveaux;
      l.victoires = Math.max(l.victoires, victoires, l.nouveaux);
      lignes.set(jour, l);
    };
    Object.keys(p.n).forEach(id => { if (p.n[id].r) noter(p.n[id].r, 1, 1); });
    p.jours.forEach((jour, rang) => { if (p.journal.victoires[rang] > 0) noter(jour, p.journal.victoires[rang], 0); });
    if (p.v) noter(p.v, 1, 0);
    const connus = Array.from(lignes.keys()).filter(jour => jour <= aujourdhui).sort();
    return {
      appli: APPLI, aujourdhui, debut,
      connuDepuis: p.jours.length >= JOURNAL_JOURS ? p.jours[0] : null,
      dernier: connus.length ? connus[connus.length - 1] : null,
      jours: connus.filter(jour => jour >= debut).map(jour => ({jour, lignes: [Object.assign({}, lignes.get(jour))]})),
      aider: [],
      feliciter: []
    };
  }

  // ------------------------------------------------------------ Les niveaux, mesurés
  // Pour la console du professeur : ce que TOUS ses élèves ont vécu sur chaque
  // niveau. Le serveur (lib/soley_niveaux.php, soley_mesures_du_prof) n'envoie
  // que des totaux : ni prénom, ni parcours d'un élève. Ici : les noms, les
  // places, les parts et les avis. `poses` et `secondes` : l'élève du milieu,
  // jusqu'à sa première réussite ; `mesures` : sur combien d'élèves. La suite
  // (« apres », rangée par nombre de fruits) dit les fruits : `suivis` = les
  // réussites suivies jusqu'aux fruits, `duPremierCoup` = la part qui les a eus
  // en réussissant, `ensuite` = ceux qui les ont eus en y revenant, avec
  // l'élève du milieu (`fruitsPoses`, `fruitsSecondes` : EN PLUS de la
  // réussite), `cherchent` = ceux qui y sont revenus sans les avoir tous.
  const MESURES = Object.freeze({elevesMin: 8});
  function mesuresDesNiveaux(totaux, options) {
    const recu = estObjet(totaux) && estObjet(totaux.niveaux) ? totaux.niveaux : {};
    const nombre = x => (typeof x === "number" && isFinite(x) && x >= 0 ? x : 0);
    const liste = x => (Array.isArray(x) ? x : []);
    const actifs = niveauxActifs(options && options.mondes);
    const mondes = MONDES.filter(m => actifs.some(l => l[1] === m.id)).map(m => {
      const niveaux = actifs.filter(l => l[1] === m.id).map(l => {
        const t = estObjet(recu[l[0]]) ? recu[l[0]] : {};
        const eleves = nombre(t.eleves), reussis = nombre(t.reussis);
        const apres = estObjet(t.apres) ? t.apres : {};
        const groupe = f => (estObjet(apres[f]) ? apres[f] : {});
        const tous = groupe(l[3]);
        const suivis = l[3] ? Object.keys(apres).reduce((s, f) => s + nombre(groupe(f).directs) + nombre(groupe(f).revenus), 0) : 0;
        return Object.assign(nomDuNiveau(l[0]), {
          eleves,
          reussis,
          taux: eleves ? reussis / eleves : null,
          mesures: nombre(t.mesures),
          poses: typeof t.poses === "number" ? t.poses : null,
          secondes: typeof t.secondes === "number" ? t.secondes : null,
          aide: eleves ? nombre(t.aide) / eleves : null,
          fruits: l[3] && reussis ? liste(t.fruits).filter(f => f >= l[3]).length / reussis : null,
          suivis,
          duPremierCoup: suivis ? nombre(tous.directs) / suivis : null,
          ensuite: suivis ? nombre(tous.revenus) : 0,
          fruitsPoses: suivis && typeof tous.poses === "number" ? tous.poses : null,
          fruitsSecondes: suivis && typeof tous.secondes === "number" ? tous.secondes : null,
          cherchent: suivis ? Object.keys(apres).filter(f => Number(f) < l[3]).reduce((s, f) => s + nombre(groupe(f).revenus), 0) : 0,
          minimum: reussis ? liste(t.pieces).filter(p => p <= l[4]).length / reussis : null,
          laisses: nombre(t.laisses),
          avis: null
        });
      }).sort((x, y) => x.place - y.place);
      // Les avis : jamais sur une poignée d'élèves. « Trop dur ici » demande
      // que le niveau suivant (pas un défi) passe nettement mieux : c'est la
      // PLACE qui est en cause, pas seulement la difficulté. « Défi trop
      // facile » demande assez de durées vraiment mesurées.
      niveaux.forEach((n, rang) => {
        if (n.eleves < MESURES.elevesMin) return;
        const suivant = niveaux.slice(rang + 1).find(s => !s.defi && s.eleves >= MESURES.elevesMin);
        if (!n.defi && n.taux < 0.6 && suivant && suivant.taux - n.taux > 0.2 - 1e-9) { n.avis = "dur"; n.suivant = suivant.taux; n.suivantNom = suivant.nom; }
        else if (n.defi && n.taux >= 0.85 && n.mesures >= MESURES.elevesMin && n.secondes !== null && n.secondes <= 180) n.avis = "facile";
        else if (!n.defi && n.laisses / n.eleves >= 0.25) n.avis = "laisse";
      });
      return {id: m.id, nom: m.nom, niveaux};
    });
    return {eleves: estObjet(totaux) ? nombre(totaux.eleves) : 0, mondes};
  }

  // La tuile de Mon espace. Règle commune : rien tant qu'aucune réussite. La
  // reprise n'est proposée que sur un niveau actif (monde ouvert, pas retiré).
  function resumeTuile(parcours, options) {
    const p = normaliser(parcours);
    const r = resumeProfDe(p, options);
    if (!r.reussis) return {vide: true, lignes: []};
    const lignes = [r.reussis + (r.reussis > 1 ? " niveaux réussis" : " niveau réussi") + " sur " + r.total, r.soleils + " ☀"];
    const id = p.dernier ? idDeCodeDernier(p.dernier) : null;
    const actif = id && niveauxActifs(options && options.mondes).some(l => l[0] === id);
    return {vide: false, lignes, reussis: r.reussis, total: r.total, soleils: r.soleils, reprendre: actif ? nomDuNiveau(id) : null};
  }

  // ------------------------------------------------------------ Pour le serveur
  // Ce qui part au serveur : la forme normalisée, rien d'autre.
  function pourServeur(parcours) {
    return normaliser(parcours);
  }

  // Les clés que le filtre du serveur doit connaître (lib/applis.php, « cles »).
  // (Relecture Codex n°4, R3, 19/12/2026 : « v », le jour de la dernière victoire.)
  const CLES_SERVEUR = Object.freeze(["version", "epoque", "n", "r", "f", "p", "o", "d", "j", "i", "c",
    "jours", "journal", "victoires", "nouveaux", "dernier", "ordre", "v", "e", "t", "g", "s"]);

  // Les motifs PHP des clés d'identifiant (lib/applis.php, « motifs ») :
  // génériques, pour qu'un niveau ajouté n'exige aucun dépôt sur le serveur.
  // `\z` et pas `$` : en PHP, `$` laisse passer un saut de ligne final.
  function motifsPhp() {
    return ["/^(?:" + CODES + ")" + NUMERO + "\\z/", "/^c" + NUMERO + "\\z/"];
  }

  // Les plafonds du serveur pour une appli qui n'en déclare pas d'autres
  // (lib/progression.php). La carte actuelle en est loin (le test du pire cas
  // le mesure) ; le client du suivi (étape 2) vérifiera `depasse` avant tout
  // envoi plutôt que de se faire refuser en bloc (413).
  const PLAFONDS = Object.freeze({cles: 2000, octets: 40000});

  // Le compte du serveur (lib/progression.php, compter_cles) : une liste ne
  // compte pas, seules les clés des objets comptent.
  function mesurer(parcours) {
    const compter = v => {
      if (Array.isArray(v)) return v.reduce((s, x) => s + compter(x), 0);
      if (estObjet(v)) return Object.keys(v).reduce((s, k) => s + 1 + compter(v[k]), 0);
      return 0;
    };
    const p = pourServeur(parcours);
    const texte = JSON.stringify(p);
    return {cles: compter(p), octets: typeof TextEncoder === "function" ? new TextEncoder().encode(texte).length : texte.length};
  }

  // null si le parcours tient sous les plafonds du serveur, sinon ce qui dépasse.
  function depasse(parcours) {
    const m = mesurer(parcours);
    if (m.octets > PLAFONDS.octets) return "octets";
    if (m.cles > PLAFONDS.cles) return "cles";
    return null;
  }


  // ------------------------------------------------------------ Les réglages de la classe
  // Ce que le serveur rendra avec l'identité (étape 4, plan B4 : « reglages.
  // soley.mondes », numéros 1 à 10 ; « reglages.soley.progression », un
  // booléen) → une liste propre ou null (tout ouvert), un booléen ou null
  // (rien de réglé). Dans le doute, on ouvre. Le jeu ne les applique pas
  // encore : le client les range dans l'onglet, liés au code, comme Coffres.
  function entierBorne(valeur, minimum, maximum, defaut) {
    const nombre = typeof valeur === "string" && /^-?\d+$/.test(valeur) ? Number(valeur) : valeur;
    if (!Number.isInteger(nombre)) return defaut;
    return Math.min(maximum, Math.max(minimum, nombre));
  }

  function listeMondes(brut) {
    if (!Array.isArray(brut)) return null;
    const vus = [];
    brut.forEach(n => {
      const rang = Number.isInteger(n) ? n : 0;
      if (MONDES.some(m => m.rang === rang) && vus.indexOf(rang) < 0) vus.push(rang);
    });
    if (!vus.length || vus.length === MONDES.length) return null;
    return vus.sort((a, b) => a - b);
  }

  function reglagesDeClasse(reglages) {
    const r = estObjet(reglages) && estObjet(reglages.soley) ? reglages.soley : null;
    return {
      mondes: r ? listeMondes(r.mondes) : null,
      progression: r && typeof r.progression === "boolean" ? r.progression : null
    };
  }

  function chargerReglagesOnglet(stockage, code) {
    try {
      const propre = normaliserCode(code || "");
      const brut = stockage && codeValide(propre) ? stockage.getItem(CLE_REGLAGES) : null;
      if (!brut) return reglagesDeClasse(null);
      const lu = JSON.parse(brut);
      if (!estObjet(lu) || lu.code !== propre) return reglagesDeClasse(null);
      return reglagesDeClasse({soley: {mondes: lu.mondes, progression: lu.progression}});
    } catch (_) {
      return reglagesDeClasse(null);
    }
  }

  function sauverReglagesOnglet(stockage, code, reglages) {
    try {
      const propre = normaliserCode(code || "");
      if (!stockage || !codeValide(propre)) return false;
      const r = estObjet(reglages) && "mondes" in reglages ? reglagesDeClasse({soley: reglages}) : reglagesDeClasse(reglages);
      if (r.mondes === null && r.progression === null) stockage.removeItem(CLE_REGLAGES);
      else stockage.setItem(CLE_REGLAGES, JSON.stringify({code: propre, mondes: r.mondes, progression: r.progression}));
      return true;
    } catch (_) {
      return false;
    }
  }

  // ------------------------------------------------------------- empreintes
  //
  // Le même rangement que Défi tables (lot 8) : la clé d'une case à code porte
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

  // Le code et tout ce qui le suit dans l'onglet : identité, réglages, et
  // l'instant du dernier geste (relecture Codex n°1, point 5 : il restait).
  function effacerCode(stockage) {
    try {
      if (stockage) {
        stockage.removeItem(CLE_CODE);
        stockage.removeItem(CLE_IDENTITE);
        stockage.removeItem(CLE_REGLAGES);
        stockage.removeItem(CLE_DERNIER_GESTE);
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

  function cleStockage(code, stockage) {
    const propre = normaliserCode(code || "");
    return codeValide(propre) ? CLE_STOCKAGE + ":" + empreinteCode(propre, selAppareil(stockage)) : CLE_STOCKAGE;
  }

  function charger(stockage, code) {
    try {
      return chargerParCle(stockage, cleStockage(code, stockage));
    } catch (_) {
      return creer();
    }
  }

  function chargerParCle(stockage, cle) {
    try {
      const brut = stockage && stockage.getItem(cle);
      if (!brut) return creer();
      return normaliser(JSON.parse(brut));
    } catch (_) {
      return creer();
    }
  }

  // Relecture Codex n°4 (R1, 19/12/2026) : la case telle qu'elle est — null si
  // elle est absente, ILLISIBLE si sa lecture lève ou si son contenu n'est pas
  // un objet JSON, sinon le parcours relu. (chargerParCle, lui, rend un
  // parcours vide dans les deux premiers cas : bon pour jouer, pas pour
  // décider d'une suppression.)
  const ILLISIBLE = Object.freeze({illisible: true});
  function lireCase(stockage, cle) {
    let brut;
    try {
      brut = stockage ? stockage.getItem(cle) : null;
    } catch (_) {
      return ILLISIBLE;
    }
    if (brut === null || brut === undefined) return null;
    try {
      const lu = JSON.parse(brut);
      return estObjet(lu) ? normaliser(lu) : ILLISIBLE;
    } catch (_) {
      return ILLISIBLE;
    }
  }

  // L'empreinte d'un parcours tel qu'il part au serveur (relecture Codex n°3,
  // A1) : ce que l'état d'envoi retient du dernier parcours confirmé.
  function empreinteParcours(parcours) {
    return sha256Hex(JSON.stringify(pourServeur(parcours)));
  }

  // Solèy n'a PAS de case sans code : sans code, la mémoire de l'appareil est
  // « soley-save-v5 », celle du jeu, que ce fichier n'écrit jamais. Une case
  // ne s'écrit donc que sous un code valide.
  function sauver(stockage, parcours, code) {
    try {
      if (!stockage || !codeValide(normaliserCode(code || ""))) return false;
      stockage.setItem(cleStockage(code, stockage), JSON.stringify(normaliser(parcours)));
      return true;
    } catch (_) {
      return false;
    }
  }

  function effacer(stockage, code) {
    try {
      if (stockage) stockage.removeItem(cleStockage(code, stockage));
      return true;
    } catch (_) {
      return false;
    }
  }

  // L'état de synchronisation d'une case, rangé À CÔTÉ d'elle : la dernière
  // révision connue du serveur, si du travail attend d'être envoyé (dirty), si
  // le code a été refusé (detache), quand la case a bougé (maj) ; propre à
  // Solèy, si la question « Ces niveaux sont-ils à toi ? » a déjà reçu sa
  // réponse sur cet appareil pour ce code (question : on ne la repose pas).
  function cleSync(code, stockage) {
    const propre = normaliserCode(code || "");
    return codeValide(propre) ? CLE_SYNC + ":" + empreinteCode(propre, selAppareil(stockage)) : CLE_SYNC;
  }

  function syncNeutre() {
    return {revision: 0, dirty: false, detache: false, maj: 0, question: false};
  }

  function normaliserSync(lu) {
    const sync = syncNeutre();
    if (!lu || typeof lu !== "object") return sync;
    sync.revision = entierBorne(lu.revision, 0, 1000000000, 0);
    sync.dirty = Boolean(lu.dirty);
    sync.detache = Boolean(lu.detache);
    sync.maj = entierBorne(lu.maj, 0, Number.MAX_SAFE_INTEGER, 0);
    sync.question = Boolean(lu.question);
    // Relecture Codex n°3 (A1) : l'empreinte du dernier parcours que le
    // serveur a CONFIRMÉ (empreinteParcours), absente tant qu'il n'y en a
    // pas. La purge ne retire une case que si elle dit exactement ce que le
    // serveur a confirmé. (Un ancien champ « evenements », le journal des
    // gestes retiré le 18/12/2026, est ignoré : il part à la prochaine
    // écriture.)
    if (typeof lu.confirme === "string" && /^[0-9a-f]{64}$/.test(lu.confirme)) sync.confirme = lu.confirme;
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
      if (!stockage || !codeValide(normaliserCode(code || ""))) return false;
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
  // active (« garder »), la case sans code et une case sans date ne bougent pas,
  // ni une case dont le travail n'est pas encore parti (« dirty » : le serveur
  // ne l'a pas, relecture Codex n°1, point 11). Le client ne la lance que sous
  // un code, après que le serveur l'a reconnu.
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
        if (sync.dirty || !sync.maj || maintenant - sync.maj <= duree) return;
        // Relecture Codex n°3 (A1) : jamais une case dont le contenu n'est pas
        // celui que le serveur a confirmé en dernier (un autre onglet a pu y
        // ranger une victoire juste après l'accusé) — même sans « dirty ».
        // Relecture Codex n°4 (R1, 19/12/2026) : une case ILLISIBLE (la
        // lecture lève, le contenu n'est pas un objet JSON) n'est jamais
        // supprimée — on ne sait pas ce qu'elle contient. Seules partent une
        // case absente, ou lue correctement et vide ou exactement confirmée.
        const lue = lireCase(stockage, CLE_STOCKAGE + ":" + empreinte);
        if (lue === ILLISIBLE) return;
        if (lue && !estVide(lue) && (!sync.confirme || empreinteParcours(lue) !== sync.confirme)) return;
        stockage.removeItem(cle);
        stockage.removeItem(CLE_STOCKAGE + ":" + empreinte);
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
  // `present` : l'adresse portait un paramètre « b », même vide — une entrée
  // a commencé (relecture Codex n°1, point 2) ; un billet vide est une entrée
  // refusée, jamais « pas d'entrée ».
  function lireEntree(fenetre) {
    const e = fenetre && fenetre.MATHSGO_ENTREE;
    if (e && typeof e === "object") {
      const billet = String(e.billet || "");
      return {billet, present: Boolean(e.present || billet)};
    }
    let adresse = "";
    try { adresse = (fenetre && fenetre.location && fenetre.location.hash) || ""; } catch (_) { adresse = ""; }
    const fragment = adresse.replace(/^#/, "");
    if (!/(^|&)b(=|&|$)/.test(fragment)) return {billet: "", present: false};
    try {
      return {billet: new URLSearchParams(fragment).get("b") || "", present: true};
    } catch (_) {
      return {billet: "", present: true};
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
    // Relecture Codex n°1, point 16 : l'appareil a refusé de ranger le travail
    // (mémoire pleine) et le serveur ne l'a pas encore — rien n'est gardé.
    pasGarde: "Suivi par ton professeur · travail pas encore enregistré, ne ferme pas la page",
    suivi: "Suivi par ton professeur",
    expire: "Ce lien a expiré, repasse par ton espace",
    injoignable: "Le serveur ne répond pas, repasse par ton espace",
    // Étape 3 (18/12/2026) : le serveur refuse Solèy à cet élève maintenant
    // (le réglage d'ouverture de sa classe) — billet ou envoi, 403 « ferme ».
    ferme: "Solèy est fermé pour l’instant",
    sortie: "Se déconnecter",
    espace: "Mon espace"
  });

  // env : { fenetre, document, navigator, fetch, stockage(), stockageSession(),
  //         horloge (Date), rendre: {parcours(), repere(), garde(), lu(etat)}, enJeu() }
  // rendre.lu({actif, lu, serveurVide}) : la première lecture EFFECTIVE du
  // serveur sous ce code est faite (après « C'est toujours toi ? » s'il le
  // fallait) — à chaque démarrage du suivi.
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
    const rendre = Object.assign({parcours() {}, repere() {}, garde() {}, lu() {}}, o.rendre || {});
    const enJeu = typeof o.enJeu === "function" ? o.enJeu : () => false;
    const minuteur = (fn, ms) => (fenetre && typeof fenetre.setTimeout === "function" ? fenetre.setTimeout(fn, ms) : setTimeout(fn, ms));
    const annuler = id => { if (fenetre && typeof fenetre.clearTimeout === "function") fenetre.clearTimeout(id); else clearTimeout(id); };
    const maintenant = () => horloge.now();

    const ENTREE = lireEntree(fenetre);

    // Le code actif : celui de l'onglet, et rien d'autre. Un billet est une
    // entrée NEUVE : l'identité que l'onglet gardait ne compte plus, et le code
    // n'arrive qu'après l'échange avec le serveur. soley/js/entree.js l'a déjà
    // effacée avant de nettoyer l'adresse ; on recommence ici (repli).
    if (ENTREE.present) effacerCode(stockageSession());
    let codeSuivi = ENTREE.present ? "" : chargerCode(stockageSession());
    // Une entrée inachevée (relecture Codex n°1, point 2) : un billet vide, ou
    // un onglet rechargé après le début d'une entrée (la marque) sans code.
    // Refusée tout de suite, sans appel : jamais l'ancien code, jamais la
    // mémoire de l'appareil.
    let entreeInachevee = false;
    if (!codeSuivi) {
      if (ENTREE.present) entreeInachevee = !ENTREE.billet;
      else {
        try {
          const onglet = stockageSession();
          entreeInachevee = Boolean(onglet && onglet.getItem(CLE_ENTREE));
        } catch (_) { entreeInachevee = false; }
      }
    }
    // La purge des vieilles cases attend l'identification (point 11) :
    // demarrerSuivi, après une lecture réussie du serveur.
    let parcours = charger(stockage(), codeSuivi);
    let sync = chargerSync(stockage(), codeSuivi);
    let suiviIdentite = chargerIdentiteOnglet(stockageSession(), codeSuivi);
    // Les réglages de la classe (mondes ouverts, progression ; lus à l'étape 4) :
    // ceux que l'onglet a gardés, en attendant la relecture de l'identité (à chaque
    // ouverture de page).
    let reglagesClasse = chargerReglagesOnglet(stockageSession(), codeSuivi);
    // « Prêt » : le serveur a été lu (ou n'a pas pu l'être, ou personne n'est
    // suivi) — le jeu attend ce moment pour montrer la carte de l'élève et,
    // s'il y a lieu, poser la question de l'import. Résolu une seule fois,
    // avec {actif, lu, serveurVide}.
    let resoudrePret = null;
    let pretResolu = false;
    const pret = new Promise(resoudre => { resoudrePret = resoudre; });
    // Propre à Solèy : `serveurVide` dit que le serveur a été lu et n'avait
    // RIEN pour cet élève (la question « Ces niveaux sont-ils à toi ? » ne se
    // pose qu'alors).
    let serveurVide = false;
    function direPret(lu) {
      if (pretResolu) return;
      pretResolu = true;
      resoudrePret({actif: suiviActif(), lu: Boolean(lu), serveurVide: Boolean(lu) && serveurVide});
    }
    let suiviHorsLigne = false;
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
    // Relecture Codex n°4 (R8, 19/12/2026) : chaque lecture a SES paliers et
    // SA minuterie — une réussite du parcours ne remet pas à zéro ceux d'une
    // identité en panne, et deux pannes simultanées ne se mélangent pas.
    let echecsIdentite = 0;
    let echecsParcours = 0;
    let relanceIdentite = null;
    let relanceParcours = null;
    let fusionsSuccessives = 0;
    let erreurDefinitive = false;
    let entreeRefusee = entreeInachevee ? "expire" : null; // "expire" | "injoignable" | "ferme" | null
    let billetEnCours = false;
    // Étape 3 (18/12/2026) : la phrase du serveur quand Solèy est FERMÉ à cet
    // élève (« Solèy s'ouvre après ta séance de Défi calcul. ») — billet
    // refusé, envoi refusé (403, « motif » : « ferme »), ou tuile fermée lue
    // avec l'identité. Tant qu'elle est là, rien ne part ; le travail reste
    // rangé ici (« dirty ») et partira à la prochaine ouverture du jeu.
    let fermeture = null;
    // Relecture Codex n°1 (18/12/2026) :
    // - `eteint` (point 10) : ce client ne sert plus (page ressortie du cache,
    //   rechargée) ; plus rien ne part, aucune réponse tardive n'est lue.
    let eteint = false;
    // - `modif` (point 7) : le numéro de la dernière modification locale de la
    //   case. Un accusé de réception ne lève « dirty » que s'il confirme
    //   l'envoi de CETTE modification.
    let modif = 0;
    // - `confirme` (point 18) : le parcours (format serveur) que le serveur a
    //   confirmé en dernier ; un envoi identique ne part pas.
    let confirme = null;
    // - `pasAvant` (point 17) : 429 — l'instant avant lequel RIEN ne part.
    let pasAvant = 0;
    // - `ecritureRatee` (point 16) : la dernière écriture de la case a échoué
    //   (mémoire pleine) ; le repère le dit tant que le serveur n'a pas tout.
    //   Relecture Codex n°2 (A16) : celle de la case (`caseRatee`) OU celle
    //   de son état d'envoi (`syncRatee` : sinon la case restait « rien à
    //   envoyer » sur l'appareil alors que le parcours avait changé) ; une
    //   nouvelle tentative toutes les 15 s (`relanceEcriture`), même quand
    //   plus rien ne part (Solèy fermé).
    let ecritureRatee = false;
    let caseRatee = false;
    let syncRatee = false;
    let relanceEcriture = null;
    // Relecture Codex n°2 (C2, A6) : ce que la page attend avant de rendre la
    // carte interactive sous un code — la première lecture du parcours ET
    // celle de l'identité (faites, ou en panne : hors ligne, on joue).
    let lectureEnCours = false;
    let identiteEnCours = false;
    let identiteLue = false;
    // Relecture Codex n°3 :
    // - (A3) l'identité est à relire : jamais lue, report pendant la garde,
    //   ou panne à la dernière lecture — relue après la garde, au retour du
    //   réseau, au retour de la page, à la relance ;
    // - (B6) la lecture du parcours est à refaire (panne, retour du réseau) ;
    // - la première lecture de la page (`luUneFois`), la première qui a
    //   répondu (`luEffectif`) : la page décide de l'import à celle-ci.
    let identiteARelire = true;
    let lectureARefaire = false;
    let luUneFois = false;
    let luEffectif = false;
    // Relecture Codex n°4 :
    // - (R6) un « Non » à la question de l'import pas encore RANGÉ sur
    //   l'appareil (le stockage refuse) — le sien, ou celui d'un autre onglet
    //   reçu par le canal : tant qu'il attend, rien n'est importé ici ;
    // - (R11) l'import accepté est dans la page mais la case n'a pas pu
    //   s'écrire : la réponse ne devient définitive qu'une fois la case
    //   rangée (ou le serveur l'ayant confirmée).
    let refusEnAttente = false;
    let importEnAttente = false;

    function suiviActif() { return Boolean(codeSuivi); }

    // L'état d'envoi rangé à côté de la case. La réponse à la question de
    // l'import, donnée dans un autre onglet du même élève, n'est pas effacée
    // (point 4).
    // Relecture Codex n°2 :
    // - (A4/A7) jamais « rien à envoyer » sur l'appareil si la case de
    //   l'appareil a ce que le serveur n'a pas confirmé (un autre onglet y a
    //   rangé une victoire pendant l'envoi de celui-ci) ; relecture Codex
    //   n°3 (A1) : y compris quand le serveur n'a RIEN confirmé (`confirme`
    //   nul : une case non vide n'est alors jamais « rien à envoyer ») ;
    // - (A16) une écriture refusée se retient et se retente ; relecture
    //   Codex n°3 (A6) : tant qu'elle échoue, la nouvelle tentative est
    //   réarmée (majEcriture à chaque écriture, pas seulement au changement).
    // `retirer` (relecture Codex n°4, R11) : la page retire SA réponse (« Oui »
    // dont l'import n'est pas rangé) — celle du disque est la sienne, on ne la
    // reprend pas.
    function ecrireSync(retirer) {
      if (eteint) return false;
      if (!sync.maj) sync.maj = maintenant();
      let ok = false;
      if (suiviActif()) {
        const disque = chargerSync(stockage(), codeSuivi);
        if (!retirer && !sync.question && disque.question) sync.question = true;
        if (!sync.dirty && !sync.detache && !couvertPar(confirme, charger(stockage(), codeSuivi))) sync.dirty = true;
        ok = sauverSync(stockage(), codeSuivi, sync);
      }
      // (R6) Le « Non » qui attendait est rangé.
      if (ok && sync.question) refusEnAttente = false;
      syncRatee = suiviActif() && !ok;
      majEcriture();
      return ok;
    }

    // Le parcours que le serveur vient de confirmer (format serveur, texte),
    // ou null : retenu dans la page, et son empreinte dans l'état d'envoi
    // (relecture Codex n°3, A1 : la purge la compare à la case).
    function noterConfirme(contenu) {
      confirme = contenu;
      if (contenu === null) delete sync.confirme;
      else sync.confirme = sha256Hex(contenu);
    }

    // Le serveur a-t-il confirmé TOUT ce parcours ? (`contenu` : le parcours
    // confirmé, au format du serveur ; null : rien de confirmé — un parcours
    // vide l'est toujours)
    function couvertPar(contenu, p) {
      if (estVide(p)) return true;
      if (contenu === null) return false;
      try {
        const serveur = JSON.parse(contenu);
        return egaux(fusionner(serveur, p), serveur);
      } catch (_) {
        return false;
      }
    }

    function majEcriture() {
      const avant = ecritureRatee;
      ecritureRatee = suiviActif() && (caseRatee || syncRatee);
      if (ecritureRatee && relanceEcriture === null && !eteint) {
        relanceEcriture = minuteur(() => { relanceEcriture = null; retenterEcriture(); }, 15000);
      }
      if (avant !== ecritureRatee) rendre.repere();
    }

    // La case telle qu'elle est sur l'appareil, fusionnée dans celle de la page
    // (point 4) : un autre onglet du même élève a pu y ranger une victoire.
    // Relecture Codex n°4 (R9, 19/12/2026) : vrai si la case a APPORTÉ quelque
    // chose ; le jeu est alors prévenu tout de suite (il relit sa sauvegarde),
    // y compris pendant un accusé de réception — l'événement « storage » qui
    // arrive ensuite ne change plus rien, et le jeu gardait une carte périmée.
    // `sansRendre` : l'appelant prévient le jeu lui-même, après son geste.
    function avecLaCase(sansRendre) {
      if (!suiviActif()) return false;
      let change = false;
      try {
        const fusion = fusionner(parcours, charger(stockage(), codeSuivi));
        change = !egaux(fusion, parcours);
        parcours = fusion;
      } catch (_) {}
      if (change && !sansRendre && !enJeu()) rendre.parcours();
      return change;
    }

    // Ranger la case : TOUJOURS après l'avoir relue (lire-fusionner-écrire).
    // Une écriture refusée (mémoire pleine) se retient et se dit (point 16).
    function sauverCase() {
      avecLaCase();
      const ok = sauver(stockage(), parcours, codeSuivi);
      caseRatee = suiviActif() && !ok;
      // (R11) L'import attendait la case : rangée, la réponse devient définitive.
      if (ok && importEnAttente) {
        importEnAttente = false;
        sync.question = true;
        ecrireSync();
      }
      majEcriture();
      return ok;
    }

    function retenterEcriture() {
      if (!ecritureRatee || !suiviActif() || eteint) return;
      if (caseRatee) sauverCase();
      if (syncRatee) ecrireSync();
    }

    // 429 (point 17) : le temps qu'il faut encore attendre, ou 0.
    function attenteServeur() {
      const reste = pasAvant - maintenant();
      return reste > 0 ? reste : 0;
    }

    function prenomAffiche() {
      return suiviActif() && suiviIdentite && suiviIdentite.prenom ? suiviIdentite.prenom : "";
    }

    // Un seul point de contact avec le serveur : il n'échoue jamais, il renvoie
    // un statut 0 quand rien n'a répondu.
    // Relecture Codex n°3 (B6) : l'échéance de 8 s ne dépend PAS de la
    // requête — au-delà, l'appel est PERDU (statut 0), qu'elle ait honoré
    // l'annulation ou non ; une réponse arrivée ensuite est ignorée (rien
    // n'est lu, pas même un Retry-After). « Chargement… » ne peut donc pas
    // attendre plus de 8 s une réponse.
    const DELAI_APPEL_MS = 8000;
    async function appelSuivi(chemin, options) {
      if (!appelReseau) return {statut: 0, donnees: null};
      const controle = typeof AbortController === "function" ? new AbortController() : null;
      let echeance = null;
      // Une minuterie qui part au moment même où on la pose (certains bancs
      // d'essai n'ont pas de temps) ne vaut pas échéance : `armee`.
      let armee = false;
      const perdu = new Promise(resoudre => {
        echeance = minuteur(() => {
          if (!armee) return;
          echeance = null;
          try { if (controle) controle.abort(); } catch (_) {}
          resoudre({statut: 0, donnees: null, perdu: true});
        }, DELAI_APPEL_MS);
        armee = true;
      });
      const appel = (async () => {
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
        } catch (_) {
          return {statut: 0, donnees: null};
        }
      })();
      const reponse = await Promise.race([appel, perdu]);
      if (echeance !== null) { annuler(echeance); echeance = null; }
      // Relecture Codex n°2 (A17) : un 429, d'où qu'il vienne (la lecture
      // du démarrage comprise), vaut pour TOUT envoi qui suit ; n°3 (A7) :
      // l'échéance la plus LOINTAINE l'emporte toujours.
      if (reponse.statut === 429) pasAvant = Math.max(pasAvant, maintenant() + (reponse.reessai || 60) * 1000);
      return reponse;
    }

    const corpsTexte = objet => ({
      method: "POST",
      headers: {"Content-Type": "text/plain;charset=UTF-8"},
      body: JSON.stringify(objet)
    });

    // Le code ne voyage JAMAIS dans l'adresse d'une requête (journaux de
    // l'hébergeur) : il part dans le corps, comme l'enregistrement.
    function lireParcoursDuServeur(code) {
      return appelSuivi("/api/parcours.php", corpsTexte({code, appli: APPLI, lire: true}));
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

    // La révision présentée au serveur (relecture Codex n°5, B1, 19/12/2026).
    // Celle de l'état d'envoi rangé sur l'appareil ne vaut QUE si cette page a
    // vu le serveur confirmer un parcours (`confirme`) : la fiche d'envoi,
    // petite, peut avoir été rangée alors que la case, pleine, ne l'a pas été
    // (stockage saturé) — l'appareil associerait alors une VIEILLE case à une
    // révision récente, et le serveur, qui a justement cette révision, la
    // prendrait sans conflit (vingt victoires remplacées par une). Sans
    // confirmation dans cette page : 0. Le serveur qui a déjà un parcours
    // répond 409 avec le sien, on fusionne, on renvoie ; celui qui n'a rien
    // accepte (révision 0 = « je n'ai rien vu »).
    function revisionDEnvoi() {
      return confirme === null ? 0 : sync.revision;
    }

    function envoiPossible() {
      // Lot « code en cases » (exigence de l'audit GPT, F01) : pendant que
      // « C'est toujours toi ? » est posée — ou dès que l'absence a assez duré
      // pour qu'elle le soit —, RIEN ne part : ni envoi groupé, ni relance, ni
      // envoi de fermeture d'onglet. Le travail reste rangé ici et part quand
      // l'élève a retapé son code (ou à sa prochaine entrée sur cet appareil).
      // Relecture Codex n°3 (A2) : ni pendant la lecture de l'identité (elle
      // peut dire « fermé » ou « code inconnu »), ni pendant celle du
      // parcours ; leur fin relance ce qui attendait (apresUnAppel).
      return !eteint && suiviActif() && !sync.detache && !erreurDefinitive && !fermeture && !envoisRetenus()
        && !identiteEnCours && !lectureEnCours;
    }

    // Ce qui attendait la fin d'une lecture (identité, parcours) part.
    function apresUnAppel() {
      if (sync.dirty && envoiPossible()) envoyerParcours();
    }

    // La phrase d'un refus « Solèy fermé » (403, motif « ferme ») : celle du
    // serveur, bornée, sinon la nôtre ; null pour tout autre refus.
    function phraseFermeture(reponse) {
      const d = reponse && reponse.donnees;
      if (!reponse || reponse.statut !== 403 || !d || d.motif !== "ferme") return null;
      return typeof d.erreur === "string" && d.erreur.trim() ? d.erreur.trim().slice(0, 120) : TEXTES.ferme + ".";
    }

    // try : appelée avant que la garde soit déclarée plus bas, elle répond « non ».
    function envoisRetenus() {
      try { return gardeVisible || absenceTropLongue(); } catch (_) { return false; }
    }

    // Envoi groupé : jamais plus d'une fois par 700 ms, jamais deux en même temps,
    // jamais avant la fin d'un Retry-After (point 17).
    function envoyerParcours() {
      if (!envoiPossible()) return;
      const attente = attenteServeur();
      if (attente) { planifierRelance(attente); return; }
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

    // Avant tout envoi (étape 2, 18/12/2026) : un parcours qui dépasse les
    // plafonds du serveur serait refusé en bloc (413). On ne l'envoie pas, et
    // c'est traité comme ce refus : plus d'envoi depuis cette page, le travail
    // reste rangé ici, le repère le dit.
    function tropGros() {
      const quoi = depasse(parcours);
      if (quoi === null) return false;
      erreurDefinitive = true;
      suiviHorsLigne = true;
      annulerEnvoiGroupe();
      if (relance !== null) { annuler(relance); relance = null; }
      rendre.repere();
      try { console.warn("Solèy : parcours trop gros pour le serveur (" + quoi + "), rien n'est envoyé"); } catch (_) {}
      return true;
    }

    function envoyerMaintenant() {
      if (!envoiPossible()) return;
      const attente = attenteServeur();
      if (attente) { planifierRelance(attente); return; }
      if (tropGros()) return;
      if (envoiEnVol) { renvoiDemande = true; return; }
      // Rien de neuf pour le serveur (point 18) : on ne réécrit pas la même chose.
      const contenu = JSON.stringify(pourServeur(parcours));
      if (contenu === confirme) {
        if (sync.dirty) { sync.dirty = false; ecrireSync(); rendre.repere(); }
        return;
      }
      // (Relecture Codex n°2, A17 : `pasAvant` a pu venir d'une lecture.)
      envoiEnVol = true;
      renvoiDemande = false;
      const code = codeSuivi;
      const base = revisionDEnvoi();
      const numero = modif;
      appelSuivi("/api/parcours.php", {
        method: "POST",
        headers: {"Content-Type": "text/plain;charset=UTF-8"},
        body: paquetParcours(code, parcours, base)
      }).then(reponse => {
        envoiEnVol = false;
        // Réponse tardive d'un élève qui n'est plus là, ou d'une page éteinte :
        // elle ne touche à rien.
        if (eteint || code !== codeSuivi) return;
        traiterReponseEnvoi(reponse, base, numero, contenu);
      });
    }

    function planifierRelance(delai) {
      if (relance !== null) annuler(relance);
      relance = minuteur(() => {
        relance = null;
        if (eteint) return;
        retenterEcriture();
        // (Relecture Codex n°4, R8 : les lectures ont leurs propres relances,
        // planifierLecture ; celle-ci ne sert qu'aux envois.)
        if (sync.dirty) envoyerMaintenant();
      }, delai);
    }

    // Relecture Codex n°4 (R2, R8, 19/12/2026) : une lecture (« identite » ou
    // « parcours ») repoussée — par un Retry-After (429, d'où qu'il vienne :
    // aucune lecture ne part avant son échéance, et une tentative est
    // programmée À l'échéance, sans consommer de palier) ou après une panne
    // (paliers 2 s, 10 s, 60 s, comptés pour CETTE lecture).
    function planifierLecture(quoi, delai) {
      annulerLecture(quoi);
      const id = minuteur(() => {
        if (quoi === "identite") relanceIdentite = null;
        else relanceParcours = null;
        if (eteint || !suiviActif()) return;
        if (quoi === "identite") {
          identiteARelire = true;
          chargerIdentite(codeSuivi);
        } else {
          lectureARefaire = true;
          lireLeParcours();
        }
      }, delai);
      if (quoi === "identite") relanceIdentite = id;
      else relanceParcours = id;
    }

    function annulerLecture(quoi) {
      const id = quoi === "identite" ? relanceIdentite : relanceParcours;
      if (id !== null) annuler(id);
      if (quoi === "identite") relanceIdentite = null;
      else relanceParcours = null;
    }

    function lectureRatee(quoi, reponse) {
      if (reponse && reponse.statut === 429) {
        planifierLecture(quoi, attenteServeur() || 1000);
        return;
      }
      const echecs = quoi === "identite" ? echecsIdentite : echecsParcours;
      if (echecs < PALIERS_RELANCE_MS.length) planifierLecture(quoi, PALIERS_RELANCE_MS[echecs]);
      if (quoi === "identite") echecsIdentite += 1;
      else echecsParcours += 1;
    }

    //  200  parti — on note la révision ; du nouveau pendant le vol repart aussitôt ;
    //  409  l'état a bougé ailleurs — fusion avec ce que le serveur renvoie, sa
    //       révision, renvoi (deux fois de suite au plus, puis 10 s) ;
    //  404  le code ne vaut plus rien — détaché, tout est gardé ici ;
    //  400/413  refusé pour de bon — pas de relance ;
    //  429  trop de demandes — on attend ce que le serveur demande (Retry-After) ;
    //  5xx/0  panne ou coupure — relances à 2 s, 10 s, 60 s, puis au retour du
    //       réseau et au prochain démarrage.
    function traiterReponseEnvoi(reponse, base, numero, contenu) {
      const donnees = reponse.donnees;
      if (reponse.statut === 200 && donnees && donnees.ok) {
        sync.revision = Number.isInteger(donnees.revision) ? donnees.revision : base + 1;
        // Relecture Codex n°1, point 7 : « dirty » ne tombe que si cette
        // réponse confirme la DERNIÈRE modification locale. Du nouveau pendant
        // le vol (un geste, un envoi groupé en attente, une victoire partie par
        // sendBeacon sur une révision périmée dont on ne lit pas la réponse) :
        // la case n'est pas à jour sur le serveur, elle repart.
        // Relecture Codex n°2 (A4/A7) : et seulement si ce que le serveur a
        // confirmé COUVRE la case telle qu'elle est maintenant, relue sur
        // l'appareil — une victoire rangée par un autre onglet pendant le vol
        // (fusionnée par « storage », sans changer `modif`) n'est pas
        // confirmée : elle repart d'ici.
        avecLaCase();
        noterConfirme(contenu);
        const reste = numero !== modif || !couvertPar(contenu, parcours);
        sync.dirty = reste;
        // (R11) Le serveur a tout, import compris : la réponse est définitive.
        if (!reste && importEnAttente) {
          importEnAttente = false;
          sync.question = true;
        }
        echecsSuccessifs = 0;
        fusionsSuccessives = 0;
        suiviHorsLigne = false;
        ecrireSync();
        rendre.repere();
        // Point 9 : jamais de relecture d'identité pendant la garde
        // (chargerIdentite le retient alors pour après). Relecture Codex
        // n°3 (A3) : relue si la DERNIÈRE lecture a échoué ou a été remise,
        // pas seulement si l'onglet n'a aucune identité.
        if (identiteARelire) chargerIdentite(codeSuivi);
        // (Relecture Codex n°4, R8 : de même une lecture du parcours qui
        // n'attend aucune relance — paliers épuisés.)
        if (lectureARefaire && relanceParcours === null) lireLeParcours();
        if (renvoiDemande) envoyerMaintenant();
        else if (reste && !envoiGroupe) envoyerParcours();
        return;
      }
      if (reponse.statut === 409 && donnees && donnees.parcours !== undefined) {
        const distant = normaliser(donnees.parcours);
        noterConfirme(JSON.stringify(pourServeur(distant)));
        avecLaCase();
        // Une époque plus haute (le professeur a restauré) l'emporte en bloc
        // (fusionner) : ce que cet appareil n'avait pas encore envoyé est
        // perdu — LIMITE ASSUMÉE, la règle de toutes les applis suivies
        // (SOLEY.md §7, relecture Codex n°3).
        parcours = fusionner(parcours, distant);
        sync.revision = Number.isInteger(donnees.revision) ? donnees.revision : base;
        sync.dirty = true;
        sauverCase();
        ecrireSync();
        if (!enJeu()) rendre.parcours();
        // Relecture Codex n°5 (point 5) : le serveur a montré un parcours —
        // « le serveur n'a rien » ne vaut plus ; une question d'import encore
        // ouverte est retirée (repère), comme après une relecture (R12).
        // (Remis à zéro par le professeur : de même.)
        if ((!estVide(distant) || distant.epoque > 0) && serveurVide) {
          serveurVide = false;
          rendre.repere();
        }
        fusionsSuccessives += 1;
        if (fusionsSuccessives <= 2) envoyerMaintenant();
        else planifierRelance(10000);
        return;
      }
      if (reponse.statut === 404) {
        detacher();
        return;
      }
      // Solèy fermé à cet élève (étape 3) : rien n'est écrit ; « dirty »
      // reste levé, le travail partira quand Solèy sera rouvert.
      const ferme = phraseFermeture(reponse);
      if (ferme) {
        fermeture = ferme;
        if (relance !== null) { annuler(relance); relance = null; }
        // Relecture Codex n°2 (C5) : le travail reste ICI — si l'appareil a
        // refusé de le ranger, on retente (et la carte de fermeture le dit).
        retenterEcriture();
        rendre.repere();
        return;
      }
      if (reponse.statut === 400 || reponse.statut === 413) {
        erreurDefinitive = true;
        suiviHorsLigne = true;
        rendre.repere();
        try { console.warn("Solèy : envoi refusé par le serveur (" + reponse.statut + ")", donnees); } catch (_) {}
        return;
      }
      suiviHorsLigne = true;
      rendre.repere();
      if (reponse.statut === 429) {
        // Le délai vaut pour TOUT envoi (point 17) : groupé, relance, fermeture.
        // appelSuivi l'a déjà retenu, au plus loin (relecture Codex n°3, A7 :
        // un 429 de 5 s ne raccourcit pas un 429 de 120 s).
        planifierRelance(attenteServeur() || 1000);
        return;
      }
      relancerApresPanne();
    }

    // Une panne d'ENVOI : nouvelle tentative à 2 s, 10 s, 60 s, puis plus rien
    // avant le retour du réseau ou de la page, la garde, ou un geste. (Les
    // lectures ont leurs paliers à elles : lectureRatee.)
    function relancerApresPanne() {
      const echecs = echecsSuccessifs;
      if (echecs < PALIERS_RELANCE_MS.length) planifierRelance(PALIERS_RELANCE_MS[echecs]);
      echecsSuccessifs += 1;
    }

    // À la fermeture de la page (ou quand elle passe en arrière-plan), le
    // navigateur se charge de l'envoi tout seul ; sa réponse ne se lit pas :
    // « dirty » reste levé, l'envoi reprend au retour de la page, sinon au
    // prochain démarrage (au pire par un 409 sans conséquence). sendBeacon
    // peut REFUSER (false : file pleine, paquet trop gros) : alors fetch avec
    // keepalive (relecture Codex n°1, point 8).
    function envoyerAvantDeFermer() {
      if (!envoiPossible() || !sync.dirty) return;
      if (attenteServeur()) return;
      if (tropGros()) return;
      annulerEnvoiGroupe();
      const paquet = paquetParcours(codeSuivi, parcours, revisionDEnvoi());
      let parti = false;
      try {
        if (nav && typeof nav.sendBeacon === "function") {
          parti = nav.sendBeacon(SUIVI_URL + "/api/parcours.php", new Blob([paquet], {type: "text/plain;charset=UTF-8"})) === true;
        }
      } catch (_) { parti = false; }
      if (parti) return;
      appelSuivi("/api/parcours.php", {method: "POST", headers: {"Content-Type": "text/plain;charset=UTF-8"}, body: paquet, keepalive: true});
    }

    // Le parcours a bougé sur cet appareil : on range la case, et sous un code
    // on marque « à envoyer » (modification numérotée) puis on envoie (groupé).
    function noterChangement() {
      if (eteint) return;
      sauverCase();
      if (suiviActif()) {
        modif += 1;
        sync.dirty = true;
        sync.maj = maintenant();
        ecrireSync();
        // Relecture Codex n°2 (A16) : le repère suit « dirty » TOUT DE SUITE
        // (une écriture refusée se dit sans attendre la réponse du réseau).
        rendre.repere();
      }
      envoyerParcours();
    }

    // (Relecture Codex n°3, A4 : inerte après eteindre().)
    function sauverParcours(nouveau) {
      if (eteint) return;
      if (nouveau) parcours = normaliser(nouveau);
      noterChangement();
    }

    // Les gestes du jeu, par le moteur : la case locale d'abord, le serveur
    // ensuite. Le jour est celui de l'horloge de la page (jourLocal). Sans
    // code, rien ne se note (la mémoire de l'appareil est celle du jeu) ; un
    // geste qui ne change rien (un niveau inconnu, un cours déjà vu ce
    // jour-là) ne part pas.
    // (Relecture Codex n°3, décision du chef de chantier : le journal des
    // gestes de la relecture n°2 est RETIRÉ — le parcours est un état, comme
    // dans les autres applis suivies.)
    const geste = noter => {
      if (!suiviActif() || eteint) return parcours;
      // La case de l'appareil d'abord (point 4 : un autre onglet du même élève).
      // (Relecture Codex n°4, R9 : si elle apporte quelque chose, le jeu
      // relit APRÈS le geste — sa sauvegarde garde le geste en cours.)
      const deLaCase = avecLaCase(true);
      const nouveau = noter(parcours, jourLocal(maintenant()));
      if (!egaux(nouveau, parcours)) {
        parcours = normaliser(nouveau);
        noterChangement();
      }
      if (deLaCase && !enJeu()) rendre.parcours();
      return parcours;
    };
    function noterUneOuverture(id) { return geste((p, jour) => noterOuverture(p, id, jour)); }
    function noterUneVictoire(id, partie) { return geste((p, jour) => noterVictoire(p, id, partie, jour)); }
    function noterUnCoupDePouce(id) { return geste((p, jour) => noterCoupDePouce(p, id, jour)); }
    function noterUnTravail(id, travail) { return geste(p => noterTravail(p, id, travail)); }
    function noterUnCours(cours) { return geste((p, jour) => noterCours(p, cours, jour)); }
    // « Oui, ce sont les miens » : la sauvegarde de l'appareil (sans dates)
    // entre dans la case de l'élève, datée d'aujourd'hui, par la fusion, DANS
    // L'ÉPOQUE ACTIVE de l'élève (relecture Codex n°1, point 15 : importée à
    // l'époque 0 dans un parcours restauré, elle était écartée en bloc).
    // Vrai si tous les niveaux réussis de l'import sont bien réussis dans la
    // case : alors seulement la réponse peut être retenue.
    // Relecture Codex n°4 (R11) : « dans la case », c'est-à-dire RANGÉS sur
    // l'appareil, pas seulement dans la page. Importés mais pas rangés (la
    // case refuse d'écrire) : faux, et l'import attend la case
    // (`importEnAttente`) — la réponse deviendra définitive quand la case
    // sera rangée (nouvelle tentative toutes les 15 s) ou que le serveur
    // l'aura confirmée ; si la page se ferme avant, la question reviendra.
    function importerSauvegarde(save) {
      if (!suiviActif() || eteint) return false;
      let apport = null;
      geste((p, jour) => {
        apport = depuisSauvegarde(save, jour);
        apport.epoque = p.epoque;
        return fusionner(p, apport);
      });
      if (!apport) return false;
      if (!Object.keys(apport.n).every(id => !apport.n[id].r || Boolean(parcours.n[id] && parcours.n[id].r))) return false;
      if (caseRatee) {
        importEnAttente = true;
        return false;
      }
      return true;
    }
    // La question a reçu sa réponse (oui ou non) : on ne la repose plus pour
    // ce code sur cet appareil. Relecture Codex n°3 (A17) : vrai seulement si
    // la réponse est RANGÉE sur l'appareil. Sinon la page la garde en
    // attente (elle est retentée avec l'état d'envoi, toutes les 15 s et dès
    // que l'appareil écrit de nouveau) et la question reste ouverte.
    function noterQuestionRepondue() {
      if (!suiviActif() || eteint) return false;
      sync.question = true;
      return ecrireSync();
    }
    // « Oui » qui n'a pas pu ranger sa réponse, ou dont l'import n'a pas pris :
    // la réponse n'existe pas (la question reviendra).
    function oublierQuestionRepondue() {
      if (!suiviActif() || eteint) return;
      if (chargerSync(stockage(), codeSuivi).question) return;
      sync.question = false;
      ecrireSync();
    }
    // Relecture Codex n°4 (R11) : le « Oui » que CETTE page vient de ranger,
    // retiré parce que l'import n'est pas rangé sur l'appareil (la réponse
    // du disque est la sienne : on ne la reprend pas). La question reviendra
    // — sauf si l'import en attente est rangé avant (sauverCase).
    function retirerReponse() {
      if (!suiviActif() || eteint) return;
      sync.question = false;
      ecrireSync(true);
    }

    // Relecture Codex n°4 (R6, 19/12/2026) : « Non ». Vrai s'il est RANGÉ sur
    // l'appareil. Sinon il attend (`refusEnAttente`, retenté avec l'état
    // d'envoi) et il est DIT aux autres onglets de l'appareil par un
    // BroadcastChannel : ils le rangent s'ils le peuvent, et aucun n'importe
    // en attendant (« Oui » ailleurs devient ce « Non »). Le message ne porte
    // que la clé de l'état d'envoi (une empreinte salée), jamais le code.
    // Sans BroadcastChannel (navigateur très ancien), l'autre onglet ne
    // l'apprend qu'une fois le « Non » rangé : LIMITE écrite (SOLEY.md §7).
    function refuserImport() {
      if (!suiviActif() || eteint) return false;
      sync.question = true;
      refusEnAttente = true;
      const ok = ecrireSync();
      if (!ok) {
        try {
          const c = ouvrirCanal();
          if (c) c.postMessage({type: "refus-import", cle: cleSync(codeSuivi, stockage())});
        } catch (_) {}
      }
      return ok;
    }

    const NOM_CANAL = "mathsgo-soley-import";
    let canal = null;
    function ouvrirCanal() {
      if (canal || eteint) return canal;
      try {
        const Canal = fenetre && typeof fenetre.BroadcastChannel === "function" ? fenetre.BroadcastChannel : null;
        if (!Canal) return null;
        canal = new Canal(NOM_CANAL);
        canal.onmessage = evenement => recevoirRefus(evenement && evenement.data);
      } catch (_) {
        canal = null;
      }
      return canal;
    }

    function recevoirRefus(d) {
      if (eteint || !suiviActif() || !d || d.type !== "refus-import") return;
      try { if (d.cle !== cleSync(codeSuivi, stockage())) return; } catch (_) { return; }
      if (questionRangee()) return;
      refusEnAttente = true;
      sync.question = true;
      ecrireSync();
      rendre.repere();
    }

    // Relecture Codex n°2 (C3) puis n°3 (A17) : la question a-t-elle déjà une
    // réponse RANGÉE sur l'appareil (cet onglet ou un autre du même élève) ?
    // Une réponse qui n'a pas pu être rangée n'en est pas une : la première
    // réponse rangée fait foi. Relu avant tout import.
    function questionRangee() {
      if (!suiviActif()) return true;
      return chargerSync(stockage(), codeSuivi).question === true;
    }
    // À poser ? Pas si elle est rangée, ni si une réponse de cette page
    // attend d'être rangée.
    function questionDejaRepondue() {
      if (!suiviActif()) return true;
      return questionRangee() || sync.question === true;
    }

    // Relecture Codex n°2 (C1) : la marque d'une entrée commencée
    // (soley/js/entree.js) part quand l'élève repart vers Mon espace — la
    // carte d'une entrée refusée, la flèche, le lien du repère. (Elle part
    // aussi quand un billet valide a donné un code.) Tant qu'elle reste, un
    // rechargement de l'onglet redit « entrée refusée », jamais le visiteur.
    function oublierEntree() {
      if (eteint) return;
      try { const onglet = stockageSession(); if (onglet) onglet.removeItem(CLE_ENTREE); } catch (_) {}
    }

    // Le code a été refusé pour de bon : plus d'envoi, l'élève reste dans SA
    // case, son travail continue de s'y ranger.
    function detacher() {
      if (eteint) return;
      sync.detache = true;
      ecrireSync();
      suiviIdentite = null;
      // Un élève détaché n'est plus suivi : plus de niveau ni d'opération
      // fermés pour lui.
      if (codeSuivi) noterReglages(codeSuivi, null);
      suiviHorsLigne = false;
      if (relance !== null) { annuler(relance); relance = null; }
      rendre.repere();
    }

    function reprendreLesEnvois() {
      retenterEcriture();
      if (envoiPossible() && sync.dirty) envoyerMaintenant();
    }

    // Les réglages de la classe, tels que le serveur vient de les rendre :
    // rangés dans l'onglet. Vrai s'ils ont changé.
    function noterReglages(code, reglages) {
      const avant = JSON.stringify(reglagesClasse);
      // Un code détaché n'est plus suivi : plus rien de fermé, même si une
      // identité relue arrive après (elle partait avant le 404).
      reglagesClasse = sync.detache ? reglagesDeClasse(null) : reglagesDeClasse(reglages);
      sauverReglagesOnglet(stockageSession(), code, reglagesClasse);
      return JSON.stringify(reglagesClasse) !== avant;
    }

    // Relecture Codex n°3 (A2) : un REFUS de api/eleve.php (404 « Code
    // inconnu », 400 « Code élève invalide », tout 4xx hors 408 et 429) est
    // définitif ; le reste (0, 5xx, 408, 429, réponse illisible) est une
    // panne passagère.
    function refusDefinitif(reponse) {
      const st = reponse && reponse.statut;
      return st >= 400 && st < 500 && st !== 408 && st !== 429;
    }

    async function chargerIdentite(code) {
      // Pendant « C'est toujours toi ? », rien ne part, pas même cette relecture
      // (relecture Codex n°1, point 9) ; ni d'une page éteinte. Relecture
      // Codex n°3 (A3) : remise, elle reste « à relire » pour après la garde.
      if (eteint || !suiviActif() || identiteEnCours) return;
      if (envoisRetenus()) { identiteARelire = true; return; }
      // Relecture Codex n°4 (R2) : jamais avant la fin d'un Retry-After ;
      // une tentative est programmée à l'échéance.
      const attente = attenteServeur();
      if (attente) {
        identiteARelire = true;
        planifierLecture("identite", attente);
        return;
      }
      annulerLecture("identite");
      identiteEnCours = true;
      const reponse = await lireIdentiteDuServeur(code);
      identiteEnCours = false;
      if (eteint || code !== codeSuivi) return;
      // Relecture Codex n°2 (A6) : l'identité a répondu (ou le serveur est
      // muet : hors ligne, on joue) — la page peut rendre la carte.
      identiteLue = true;
      const d = reponse.donnees;
      if (reponse.statut === 200 && d && d.ok) {
        // Identité RECONNUE.
        identiteARelire = false;
        echecsIdentite = 0;
        suiviIdentite = {prenom: d.prenom || "", classe: d.classe || ""};
        sauverIdentiteOnglet(stockageSession(), code, suiviIdentite);
        noterReglages(code, d.reglages);
        // Étape 3 : la tuile de Solèy telle que Mon espace la reçoit — fermée
        // (« ferme » : la phrase), et rien ne part ; rouverte depuis, la
        // carte s'en va et ce qui attendait part.
        const tuile = Array.isArray(d.applis) ? d.applis.find(a => a && a.cle === APPLI) : null;
        fermeture = tuile && typeof tuile.ferme === "string" && tuile.ferme.trim() ? tuile.ferme.trim().slice(0, 120) : null;
        if (fermeture) retenterEcriture();
      } else if (refusDefinitif(reponse)) {
        // REFUS définitif (A2) : le code ne vaut plus rien — comme un 404 à
        // la lecture du parcours : détaché, la carte qui bloque, rien ne part,
        // le travail reste rangé ici.
        identiteARelire = false;
        suiviIdentite = null;
        noterReglages(code, null);
        detacher();
      } else {
        // PANNE passagère (A3) : on joue sur la case de l'appareil ; relue
        // après la garde, au retour du réseau ou de la page, à la relance
        // (relecture Codex n°4, R2/R8 : ses paliers à elle, ou l'échéance
        // d'un 429).
        identiteARelire = true;
        lectureRatee("identite", reponse);
      }
      rendre.repere();
      if (!enJeu()) rendre.parcours();
      apresUnAppel();
    }

    // L'état du repère, pour que chaque page le dessine : etat ∈ cache
    // (personne n'est suivi), refuse (billet refusé), detache, erreur,
    // hors-ligne, ok ; le texte à lire ; prénom et classe à part.
    function etatRepere() {
      if (!suiviActif() && entreeRefusee) {
        const texte = entreeRefusee === "ferme" ? TEXTES.ferme : entreeRefusee === "expire" ? TEXTES.expire : TEXTES.injoignable;
        return {etat: "refuse", texte, prenom: "", classe: ""};
      }
      if (!suiviActif()) return {etat: "cache", texte: "", prenom: "", classe: ""};
      const prenom = prenomAffiche();
      const classe = suiviIdentite && suiviIdentite.classe ? suiviIdentite.classe : "";
      if (sync.detache) return {etat: "detache", texte: TEXTES.detache, prenom, classe};
      if (fermeture) return {etat: "ferme", texte: TEXTES.ferme, prenom, classe};
      // Point 16 : la case n'a pas pu s'écrire et le serveur n'a pas tout.
      if (ecritureRatee && sync.dirty) return {etat: "pas-garde", texte: TEXTES.pasGarde, prenom, classe};
      if (erreurDefinitive) return {etat: "erreur", texte: TEXTES.erreur, prenom, classe};
      if (suiviHorsLigne) return {etat: "hors-ligne", texte: TEXTES.horsLigne, prenom, classe};
      return {etat: "ok", texte: TEXTES.suivi + (prenom ? " · " + prenom : "") + (classe ? " · " + classe : ""), prenom, classe};
    }

    // Adopter un code en cours de route (après l'échange d'un billet) : la case
    // de ce code, son état d'envoi, et rien de l'état d'avant.
    // `billetValide` (relecture Codex n°4, R10, 19/12/2026) : le serveur vient
    // de reconnaître ce code par un billet — un ancien détachement rangé sur
    // l'appareil (un refus d'il y a longtemps) ne vaut plus, AVANT que la page
    // ne se dessine (sinon la carte « code détaché » passait et emportait le
    // lien direct attendu). Le travail de la case reste ; il partira après
    // les deux lectures (demarrerSuivi).
    function adopterCode(code, billetValide) {
      if (eteint) return;
      codeSuivi = code;
      noterDernierGeste(maintenant());
      entreeRefusee = null;
      fermeture = null;
      suiviIdentite = null;
      suiviHorsLigne = false;
      erreurDefinitive = false;
      echecsSuccessifs = 0;
      echecsIdentite = 0;
      echecsParcours = 0;
      annulerLecture("identite");
      annulerLecture("parcours");
      fusionsSuccessives = 0;
      confirme = null;
      ecritureRatee = false;
      caseRatee = false;
      syncRatee = false;
      refusEnAttente = false;
      importEnAttente = false;
      identiteLue = false;
      identiteARelire = true;
      lectureARefaire = false;
      luUneFois = false;
      luEffectif = false;
      parcours = charger(stockage(), codeSuivi);
      sync = chargerSync(stockage(), codeSuivi);
      if (billetValide === true && sync.detache) {
        sync.detache = false;
        ecrireSync();
      }
      reglagesClasse = chargerReglagesOnglet(stockageSession(), codeSuivi);
      rendre.repere();
      rendre.parcours();
    }

    // L'entrée par un billet : l'échange d'abord, puis tout se passe comme si le
    // code était dans l'onglet. Un billet refusé laisse la page sans code et le dit.
    async function entrerParBillet(billet) {
      if (eteint) return false;
      billetEnCours = true;
      rendre.parcours();
      const reponse = await echangerBillet(billet);
      billetEnCours = false;
      if (eteint) return false;
      const donnees = reponse.statut === 200 && reponse.donnees && reponse.donnees.ok ? reponse.donnees : null;
      const code = donnees && donnees.type === "entree" ? normaliserCode(donnees.code || "") : "";
      if (!codeValide(code)) {
        // Étape 3 : Solèy fermé à cet élève — le billet ne l'ouvre pas.
        const ferme = phraseFermeture(reponse);
        if (ferme) fermeture = ferme;
        entreeRefusee = ferme ? "ferme" : reponse.statut === 404 || donnees ? "expire" : "injoignable";
        rendre.repere();
        if (!enJeu()) rendre.parcours();
        direPret(false);
        return false;
      }
      // L'entrée est faite : la marque d'une entrée commencée s'en va.
      try { const onglet = stockageSession(); if (onglet) onglet.removeItem(CLE_ENTREE); } catch (_) {}
      // Les réglages de la classe d'abord : adopterCode() les relit de
      // l'onglet, l'appli doit les connaître avant de proposer ses choix.
      sauverReglagesOnglet(stockageSession(), code, reglagesDeClasse(donnees.reglages));
      adopterCode(code, true);
      suiviIdentite = {prenom: donnees.prenom || "", classe: donnees.classe || ""};
      sauverIdentiteOnglet(stockageSession(), code, suiviIdentite);
      demarrerSuivi();
      return true;
    }

    // « Se déconnecter » : on envoie ce qui restait, on oublie le code, on
    // revient à la case sans code (celle de l'élève reste sur l'appareil), puis
    // le circuit commun (relecture Codex n°1, point 5 ; AGENTS.md) :
    // https://mathsgo.re/?sortie=1 vide TOUT l'onglet côté site (les clés
    // d'autres applis, un code en clair compris), puis l'espace élève oublie
    // lui aussi ce code (?oublier=1). L'onglet est déjà vidé ici, au cas où
    // l'accueil du site ne se chargerait pas.
    function quitterSuivi() {
      // Relecture Codex n°2 (A10) : une page éteinte (ressortie du cache, qui
      // se recharge) ne fait plus rien, pas même « Se déconnecter ».
      if (eteint) return;
      envoyerAvantDeFermer();
      if (relance !== null) { annuler(relance); relance = null; }
      annulerEnvoiGroupe();
      codeSuivi = "";
      entreeRefusee = null;
      fermeture = null;
      suiviIdentite = null;
      suiviHorsLigne = false;
      erreurDefinitive = false;
      echecsSuccessifs = 0;
      echecsIdentite = 0;
      echecsParcours = 0;
      annulerLecture("identite");
      annulerLecture("parcours");
      refusEnAttente = false;
      importEnAttente = false;
      fusionsSuccessives = 0;
      gardeVisible = false;
      gardeErreur = "";
      gardeEssais = 0;
      confirme = null;
      ecritureRatee = false;
      caseRatee = false;
      syncRatee = false;
      identiteLue = false;
      identiteARelire = true;
      lectureARefaire = false;
      pasAvant = 0;
      effacerCode(stockageSession());
      try {
        const onglet = stockageSession();
        if (onglet) {
          onglet.removeItem(CLE_ENTREE);
          if (typeof onglet.clear === "function") onglet.clear();
        }
      } catch (_) {}
      derniereActivite = null;
      reglagesClasse = reglagesDeClasse(null);
      parcours = charger(stockage(), "");
      sync = chargerSync(stockage(), "");
      rendre.repere();
      rendre.garde();
      rendre.parcours();
      try { fenetre.location.assign(ADRESSE_SORTIE); } catch (_) {}
    }

    // Le garde-fou de temps (Défi tables, lot « appareil partagé ») : après dix
    // minutes sans un geste, ou quand la page redevient visible après une aussi
    // longue absence, on redemande « C'est toujours toi ? » — et il faut RETAPER
    // le code (comparaison locale, aucun appel) ; trois erreurs rendent l'onglet
    // au camarade suivant. L'instant du dernier geste vit dans l'ONGLET (un F5 ne
    // remet pas le compteur à zéro), sous la clé de Défi tables. Un instant
    // absent, illisible ou dans le futur vaut « trop vieux » (AGENTS.md ;
    // relecture Codex n°1, point 3) : null. Seule une entrée fraîchement
    // validée (billet échangé, bon code retapé) remet l'activité à maintenant.
    function lireDernierGeste() {
      try {
        const onglet = stockageSession();
        const brut = onglet ? onglet.getItem(CLE_DERNIER_GESTE) : null;
        if (brut !== null && /^\d+$/.test(brut)) {
          const lu = Number(brut);
          if (Number.isFinite(lu) && lu <= maintenant()) return lu;
        }
      } catch (_) {}
      return null;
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
      return suiviActif() && (derniereActivite === null || maintenant() - derniereActivite >= GARDE_INACTIVITE_MS);
    }

    function verifierGarde() {
      if (eteint || gardeVisible || !absenceTropLongue()) return false;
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
      // Relecture Codex n°2 (A10) : éteinte, la page est INERTE — aucun geste
      // n'atteint plus le jeu ni ne touche l'instant du dernier geste de
      // l'onglet (la page qui se recharge le lira).
      if (eteint) { retenir(evenement); return; }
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
      if (eteint) return false;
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
        else {
          // Relecture Codex n°2 (A9) puis n°3 (A3, B6) : l'identité dont la
          // dernière lecture a échoué ou a été remise, et une lecture du
          // parcours à refaire, se relisent maintenant, même sans travail à
          // envoyer.
          relire();
          if (sync.dirty) envoyerParcours();
        }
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
          // Relecture Codex n°3 (B6) : au retour du réseau, l'identité et le
          // parcours se RELISENT (une restauration, une fermeture survenues
          // pendant la panne), même sans travail à envoyer — après la garde.
          fenetre.addEventListener("online", () => {
            if (eteint || !suiviActif()) return;
            identiteARelire = true;
            lectureARefaire = true;
            echecsIdentite = 0;
            echecsParcours = 0;
            relire();
            reprendreLesEnvois();
          });
          fenetre.addEventListener("pageshow", evenement => { if (evenement && evenement.persisted) reprendreLesEnvois(); });
          fenetre.addEventListener("pagehide", envoyerAvantDeFermer);
          // Un autre onglet du même élève a rangé sa case (relecture Codex
          // n°1, point 4) : elle entre dans celle de la page, le jeu redessine.
          fenetre.addEventListener("storage", caseChangeeAilleurs);
        }
        // (Relecture Codex n°4, R6 : le canal des réponses à l'import.)
        ouvrirCanal();
        if (doc && typeof doc.addEventListener === "function") {
          doc.addEventListener("visibilitychange", () => {
            if (doc.visibilityState === "hidden") envoyerAvantDeFermer();
            // De retour (point 7 et 8) : la garde d'abord, puis ce que la
            // fermeture n'a peut-être pas emporté repart (sa réponse ne se lit pas).
            // Relecture Codex n°3 (B6) : après une panne, on relit aussi.
            // Relecture Codex n°4 (R8) : les DEUX, comme au retour du réseau
            // (une panne de l'identité seule cachait une restauration ; une
            // panne du parcours ou de l'écriture seule, une fermeture) — et
            // aussi quand Solèy est fermé (il a pu rouvrir). Garde et
            // Retry-After respectés (relire).
            // Relecture Codex n°5 (point 4) : les deux lectures sont RETENUES
            // avant la garde ; si le retour la fait apparaître (dix minutes
            // d'absence), elles partent quand l'élève a redonné son code
            // (repondreGarde → relire), au lieu d'attendre le prochain échange.
            if (doc.visibilityState === "visible") {
              if (suiviHorsLigne || identiteARelire || lectureARefaire || fermeture) {
                identiteARelire = true;
                lectureARefaire = true;
                echecsIdentite = 0;
                echecsParcours = 0;
              }
              if (!verifierGarde()) {
                relire();
                reprendreLesEnvois();
              }
            }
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
        if (fenetre && typeof fenetre.setInterval === "function") fenetre.setInterval(verifierGarde, 60000);
      } catch (_) {}
      verifierGarde();
      rendre.garde();
    }

    // La case de l'élève a changé dans un AUTRE onglet (événement « storage ») :
    // on la fusionne dans celle de la page ; si l'appareil a perdu quelque chose
    // que la page connaît (deux écritures croisées), on la réécrit. Les autres
    // clés, l'effacement de tout le stockage et la case d'un autre code sont
    // ignorés. L'état d'envoi de la page ne bouge pas : l'autre onglet envoie
    // son travail lui-même (et un 409 réunit les deux au serveur).
    function caseChangeeAilleurs(evenement) {
      if (eteint || !suiviActif() || !evenement || typeof evenement.key !== "string") return;
      const local = stockage();
      if (evenement.storageArea && evenement.storageArea !== local) return;
      // Relecture Codex n°2 (C3) : l'état d'envoi de la case — la question de
      // l'import a reçu sa réponse dans l'autre onglet : la page le sait (et
      // la ferme si elle l'affichait).
      // Relecture Codex n°3 (A17, A6) : l'autre onglet a pu écrire — ce que
      // cette page n'avait pas pu ranger est retenté tout de suite.
      if (ecritureRatee) retenterEcriture();
      if (evenement.key === cleSync(codeSuivi, local)) {
        if (!sync.question && chargerSync(local, codeSuivi).question) sync.question = true;
        rendre.repere();
        return;
      }
      if (evenement.key !== cleStockage(codeSuivi, local)) return;
      const disque = charger(local, codeSuivi);
      // (Une époque plus haute, prise du serveur par l'autre onglet,
      // l'emporte en bloc : fusionner.)
      const fusion = fusionner(parcours, disque);
      const change = !egaux(fusion, parcours);
      parcours = fusion;
      if (!egaux(fusion, disque)) sauverCase();
      if (change && !enJeu()) rendre.parcours();
    }

    // Au démarrage sous un code : le serveur fait foi, fusion D3 avec la case du
    // code, renvoi seulement si cet appareil apporte quelque chose.
    // Démarrage remis à après la question (relecture GPT, D01) ; var : lue
    // avant que cette ligne ne soit passée, elle vaut « non ».
    var demarrageEnAttente = false;
    function demarrerSuivi() {
      if (eteint) return;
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
      identiteARelire = true;
      chargerIdentite(codeSuivi);
      lireLeParcours();
    }

    // Relire ce qui est à relire (relecture Codex n°3, A3 et B6) : l'identité
    // dont la dernière lecture a échoué ou a été remise, le parcours après une
    // panne ou au retour du réseau — jamais pendant la garde (la réponse au
    // bon code rappelle relire()), ni sous un code détaché.
    function relire() {
      if (eteint || !suiviActif() || sync.detache || envoisRetenus()) return;
      if (identiteARelire) chargerIdentite(codeSuivi);
      if (lectureARefaire) lireLeParcours();
    }

    function lireLeParcours() {
      if (eteint || !suiviActif() || sync.detache || lectureEnCours) return;
      if (envoisRetenus()) { lectureARefaire = true; return; }
      // Relecture Codex n°4 (R2) : jamais avant la fin d'un Retry-After.
      const attente = attenteServeur();
      if (attente) {
        lectureARefaire = true;
        planifierLecture("parcours", attente);
        return;
      }
      annulerLecture("parcours");
      const code = codeSuivi;
      lectureEnCours = true;
      lectureARefaire = false;
      lireParcoursDuServeur(code).then(reponse => {
        lectureEnCours = false;
        if (eteint) return;
        if (code !== codeSuivi) { direPret(false); return; }
        traiterLecture(reponse);
      });
    }

    // La réponse d'une lecture du parcours. Relecture Codex n°3 (A1) : la case
    // de l'appareil est relue et fusionnée AVANT tout (un autre onglet a pu y
    // ranger une victoire pendant la lecture), que le serveur ait quelque
    // chose ou rien (existe:false) ; « dirty » ne tombe que si ce que le
    // serveur a confirmé couvre la case relue.
    function traiterLecture(reponse) {
      if (reponse.statut === 404) {
        detacher();
        if (!enJeu()) rendre.parcours();
        signalerLu(false);
        return;
      }
      const ok = reponse.statut === 200 && reponse.donnees && reponse.donnees.ok;
      avecLaCase();
      if (!ok) {
        // Panne : on joue sur la case de l'appareil ; la lecture se refait
        // (relance, retour du réseau ou de la page, après la garde).
        suiviHorsLigne = true;
        lectureARefaire = true;
        lectureRatee("parcours", reponse);
      } else {
        suiviHorsLigne = false;
        echecsParcours = 0;
        // Un parcours vide d'une époque montée a été REMIS À ZÉRO par le
        // professeur (« Recommencer Solèy à zéro ») : la vieille partie de
        // l'appareil n'est pas reproposée, elle reviendrait d'un toucher.
        serveurVide = !reponse.donnees.existe
          || (estVide(reponse.donnees.parcours) && normaliser(reponse.donnees.parcours).epoque === 0);
        if (reponse.donnees.existe) {
          const distant = normaliser(reponse.donnees.parcours);
          sync.revision = Number.isInteger(reponse.donnees.revision) ? reponse.donnees.revision : 0;
          noterConfirme(JSON.stringify(pourServeur(distant)));
          // Une époque plus haute (le professeur a restauré) l'emporte en
          // bloc — LIMITE ASSUMÉE (SOLEY.md §7) : ce que cet appareil n'avait
          // pas envoyé est perdu, comme dans les autres applis suivies.
          parcours = fusionner(parcours, distant);
        } else {
          sync.revision = 0;
          noterConfirme(null);
        }
        sauverCase();
        // Comparé APRÈS la fusion et la relecture de la case (relecture Codex
        // n°1, point 18 ; n°3, A1) : un « dirty » resté levé (un sendBeacon
        // arrivé) ne renvoie pas ce que le serveur a déjà ; une case que le
        // serveur n'a pas (rien, ou moins) reste à envoyer.
        sync.dirty = !couvertPar(confirme, parcours);
        ecrireSync();
        // Le serveur a reconnu ce code : les vieilles cases des autres élèves
        // (90 jours, déjà envoyées) peuvent quitter l'appareil (point 11).
        purger(stockage(), {maintenant: maintenant(), garder: codeSuivi});
      }
      // Relecture Codex n°5 (point 3) : la sauvegarde du jeu d'abord, le
      // repère ensuite — le repère peut retirer la question de l'import et
      // ouvrir le lien direct (?niveau=canne-4) : le jeu doit déjà savoir
      // les cours vus que le serveur vient d'apporter (« porte » revenait).
      if (!enJeu()) rendre.parcours();
      rendre.repere();
      signalerLu(ok);
      apresUnAppel();
    }

    // La première lecture de la page (et la première qui a répondu, si la
    // première était en panne) : la page décide de la question de l'import
    // (point 13) et ouvre un lien direct (point 6).
    function signalerLu(ok) {
      if (luUneFois && (!ok || luEffectif)) return;
      luUneFois = true;
      if (ok) luEffectif = true;
      try { rendre.lu({actif: suiviActif() && !sync.detache, lu: Boolean(ok), serveurVide: Boolean(ok) && serveurVide}); } catch (_) {}
      direPret(Boolean(ok));
    }

    // Tout en un, pour une page : brancher les écouteurs, puis entrer (billet
    // ou code d'onglet). Rend une promesse qui se résout quand on sait qui joue.
    async function demarrer() {
      if (eteint) return false;
      brancher();
      if (entreeRefusee) {
        // Une entrée inachevée (billet vide, rechargement avant l'échange) :
        // refusée, sans appel (point 2).
        rendre.repere();
        if (!enJeu()) rendre.parcours();
        direPret(false);
        return false;
      }
      if (ENTREE.billet) return entrerParBillet(ENTREE.billet);
      demarrerSuivi();
      return suiviActif();
    }

    // La page ressortie du cache va se recharger (relecture Codex n°1, point
    // 10) : ce client se tait pour de bon — ni envoi groupé, ni relance, ni
    // sendBeacon à la fermeture, aucune réponse tardive lue — et rien ne part
    // sous l'ancien code.
    function eteindre() {
      eteint = true;
      annulerEnvoiGroupe();
      if (relance !== null) { annuler(relance); relance = null; }
      if (relanceEcriture !== null) { annuler(relanceEcriture); relanceEcriture = null; }
      annulerLecture("identite");
      annulerLecture("parcours");
      try { if (canal) canal.close(); } catch (_) {}
      canal = null;
    }

    // Les réglages de la classe tels qu'on les connaît (null = tout ouvert).
    function reglagesOuverts() { return reglagesClasse; }

    return {
      get codeSuivi() { return codeSuivi; },
      get parcours() { return parcours; },
      get sync() { return sync; },
      get suiviHorsLigne() { return suiviHorsLigne; },
      get suiviIdentite() { return suiviIdentite; },
      get erreurDefinitive() { return erreurDefinitive; },
      get entreeRefusee() { return entreeRefusee; },
      // Étape 3 : la phrase du serveur quand Solèy est fermé à cet élève, ou null.
      get fermeture() { return fermeture; },
      get billetEnCours() { return billetEnCours; },
      // Relecture Codex n°2 (C2, A6) : la lecture du parcours, celle de
      // l'identité (en cours ; l'identité a répondu).
      get lectureEnCours() { return lectureEnCours; },
      get identiteEnCours() { return identiteEnCours; },
      get identiteLue() { return identiteLue; },
      // Relecture Codex n°3 (A3, B6) : ce qui est à relire.
      get identiteARelire() { return identiteARelire; },
      get lectureARefaire() { return lectureARefaire; },
      // Relecture Codex n°4 : un « Non » pas encore rangé (R6) ; un import
      // accepté qui attend la case (R11) ; ce que la DERNIÈRE lecture réussie
      // a dit du serveur (R12 : vide, ou un parcours existe).
      get refusEnAttente() { return refusEnAttente; },
      get importEnAttente() { return importEnAttente; },
      get serveurVide() { return serveurVide; },
      get eteint() { return eteint; },
      // Point 16 : la dernière écriture de la case a échoué.
      get ecritureRatee() { return ecritureRatee; },
      // {mondes, progression} : null = tout ouvert / rien de réglé. Tout
      // ouvert sans code, à la déconnexion et au détachement.
      get reglagesClasse() { return reglagesClasse; },
      pret: () => pret,
      get gardeVisible() { return gardeVisible; },
      get gardeErreur() { return gardeErreur; },
      ENTREE, TEXTES, GARDE_INACTIVITE_MS, GARDE_ESSAIS_MAX,
      suiviActif, prenomAffiche, etatRepere,
      appelSuivi, echangerBillet, lireParcoursDuServeur, paquetParcours,
      envoyerParcours, envoyerMaintenant, envoyerAvantDeFermer,
      sauverParcours, noterUneOuverture, noterUneVictoire, noterUnCoupDePouce, noterUnTravail, noterUnCours, importerSauvegarde, noterQuestionRepondue,
      demarrer, demarrerSuivi, entrerParBillet, adopterCode, quitterSuivi, brancher, reglagesOuverts,
      verifierGarde, noterActivite, repondreGarde, eteindre, envoisRetenus, caseChangeeAilleurs,
      questionDejaRepondue, questionRangee, oublierQuestionRepondue, oublierEntree, retenterEcriture, relire,
      retirerReponse, refuserImport
    };
  }

  return Object.freeze({
    VERSION,
    APPLI,
    SUIVI_URL,
    CLE_STOCKAGE,
    CLE_SYNC,
    CLE_SEL,
    CLE_CODE,
    CLE_IDENTITE,
    CLE_REGLAGES,
    CLE_DERNIER_GESTE,
    CLE_ENTREE,
    ADRESSE_SORTIE,
    ADRESSE_JEU,
    TEXTES,
    INTITULES_COURS,
    GARDE_INACTIVITE_MS,
    GARDE_ESSAIS_MAX,
    ENVOI_GROUPE_MS,
    ITERATIONS_EMPREINTE,
    LONGUEUR_EMPREINTE,
    LONGUEUR_CODE,
    DUREE_CONSERVATION_MS,
    MONDES,
    COURS,
    CARTE_NIVEAUX,
    ANCIENS_NOMS,
    CLES_SERVEUR,
    JOURNAL_JOURS,
    ESSAIS_JOURS,
    PLAFONDS,
    creer,
    normaliser,
    fusionner,
    egaux,
    estVide,
    jourLocal,
    noterOuverture,
    noterVictoire,
    noterCoupDePouce,
    noterTravail,
    mesuresDesNiveaux,
    MESURES,
    noterCours,
    intituleDuCours,
    empreinteParcours,
    idDuNiveau,
    cleJeuDe,
    codeDernier,
    idDeCodeDernier,
    versSauvegarde,
    depuisSauvegarde,
    soleils,
    nomDuNiveau,
    lienDuNiveau,
    bloqueSur,
    resumeProf,
    resumeSuivi,
    resumeTuile,
    pourServeur,
    motifsPhp,
    mesurer,
    depasse,
    reglagesDeClasse,
    chargerReglagesOnglet,
    sauverReglagesOnglet,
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
