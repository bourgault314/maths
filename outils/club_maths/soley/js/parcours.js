(function initMathsGoSoleyParcours(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MathsGoSoleyParcours = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // Le moteur du parcours élève de Solèy (étape 1 du branchement au serveur de
  // suivi, 18/12/2026 — plan : soley-audit/audit-interface-et-plan-serveur.md,
  // partie B). Ce fichier n'est chargé par AUCUNE page à cette étape : il pose
  // le format, la fusion et la carte réduite, éprouvés par
  // tests/soley-parcours.test.mjs. Le jeu le chargera à l'étape 2 (sous un
  // code) ; le serveur en recevra une copie octet pour octet (Mon espace, Ma
  // classe) à l'étape 3. Il porte quatre choses, et rien d'autre :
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
  //                        p: 4,             meilleur (plus petit) nombre de pièces
  //                        o: "2026-12-15",  jour de la première ouverture
  //                        d: "2026-12-17",  jour du dernier passage
  //                        j: [dates],       les JOURS joués avant la réussite (les 10
  //                                          premiers : « 10 » se lit « 10 ou plus »)
  //                        i: true },        Coup de pouce ouvert au moins une fois
  //              … },
  //         c: { "c01": "2026-12-15", … },   points de cours vus, jour de la 1re fois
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
  //     Ce qu'on NE garde PAS : la position des pièces, les essais un par un,
  //     le temps passé, l'heure, aucun texte. « Où il bloque » se lit avec `j`,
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
  //     ancien) ; journal = union par jour (max par colonne pour les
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
  // Le client du suivi (billet, envoi groupé, rangement par empreinte du code)
  // arrive avec l'étape 2, repris de Coffres magiques (coffres-parcours.js).

  const VERSION = 1;
  const APPLI = "soley";

  // ---------------------------------------------------------------- Les mondes
  // L'ordre est celui de WORLDS (levels.js) ; le code de deux lettres préfixe
  // les identifiants de niveau. Le RANG (1 à 9) sert à `dernier`. Un monde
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
    Object.freeze({id: "mafate", code: "mf", rang: 9, nom: "Mafate"})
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
    ["c22", "petit-soleil"]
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
    ["lg04", "lagon", "Le tour du lagon", 2, 6, "", 0, 0],
    ["lg05", "lagon", "La part perdue", 1, 4, "", 0, 0],
    ["lg06", "lagon", "Partage en tiers", 0, 1, "tiers", 0, 0],
    ["lg07", "lagon", "Les quatre quarts", 0, 3, "quart", 0, 0],
    ["lg08", "lagon", "La moitié de la moitié", 1, 3, "", 0, 0],
    ["lg09", "lagon", "Les six sixièmes", 0, 3, "sixieme", 0, 0],
    ["lg10", "lagon", "Le tiers de la moitié", 1, 6, "", 0, 0],
    ["lg11", "lagon", "La moitié du quart", 1, 5, "recouper", 0, 0],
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
    ["pi03", "pitons", "Quel rayon passe ?", 2, 2, "", 0, 0],
    ["pi04", "pitons", "Le sentier des écritures", 1, 4, "", 0, 0],
    ["pi05", "pitons", "Le col des comparaisons", 3, 7, "", 0, 0],
    ["pi06", "pitons", "La crête des passes", 2, 6, "", 0, 0],
    ["pi07", "pitons", "Égal ou pas ?", 2, 6, "", 0, 0],
    ["fo01", "foret", "Recoller les morceaux", 2, 6, "", 0, 0],
    ["fo02", "foret", "Deux tiers", 1, 4, "somme", 0, 0],
    ["fo03", "foret", "La passe étroite", 1, 4, "", 0, 0],
    ["fo04", "foret", "Trois quarts", 1, 6, "denominateur", 0, 0],
    ["fo05", "foret", "Les huitièmes", 3, 5, "", 0, 0],
    ["fo06", "foret", "Cinq sixièmes", 2, 9, "", 1, 0],
    ["fo07", "foret", "Les douzièmes", 3, 7, "", 1, 0],
    ["fo08", "foret", "Le champ de fougères", 3, 3, "", 0, 0],
    ["fo09", "foret", "La clairière", 3, 7, "", 0, 0],
    ["fo10", "foret", "Le tamis", 2, 7, "", 0, 0],
    ["vo01", "volcan", "La loupe", 1, 2, "", 0, 0],
    ["vo02", "volcan", "Trois demis", 2, 4, "", 0, 0],
    ["vo03", "volcan", "Bouquet de neuvièmes", 3, 7, "", 0, 0],
    ["vo04", "volcan", "Deux neuvièmes", 3, 6, "", 0, 0],
    ["vo05", "volcan", "Le grand labyrinthe", 3, 6, "", 0, 0],
    ["vo06", "volcan", "L'éruption", 3, 5, "", 0, 0],
    ["vo07", "volcan", "Défi du volcan", 3, 9, "", 0, 0],
    ["so01", "soleils", "Un soleil qui vaut 2", 1, 1, "", 0, 0],
    ["so02", "soleils", "Deux tiers d'un coup", 1, 1, "", 0, 0],
    ["so03", "soleils", "Deux soleils", 2, 3, "", 0, 0],
    ["so04", "soleils", "Un et demi", 2, 6, "", 0, 0],
    ["so05", "soleils", "Trois petits soleils", 3, 4, "", 0, 0],
    ["so06", "soleils", "Quatre tiers", 2, 4, "", 0, 0],
    ["so07", "soleils", "Les soleils jumeaux", 3, 4, "", 0, 0],
    ["so08", "soleils", "La passe des soleils", 3, 3, "", 0, 0],
    ["ma01", "marche", "Écritures décimales", 1, 2, "", 0, 0],
    ["ma02", "marche", "Les pourcentages", 2, 2, "", 0, 0],
    ["ma03", "marche", "L'étiquette 0,75", 2, 6, "", 0, 0],
    ["ma04", "marche", "Remise de 25 %", 3, 6, "", 0, 0],
    ["ma05", "marche", "L'addition du marché", 3, 8, "", 0, 0],
    ["ma06", "marche", "Le grand marché", 3, 4, "", 0, 0],
    ["tu01", "tunnels", "Le serpent", 3, 4, "", 0, 0],
    ["tu02", "tunnels", "La fourche", 3, 5, "", 0, 0],
    ["tu03", "tunnels", "Le tourbillon", 4, 6, "", 0, 0],
    ["tu04", "tunnels", "Le prisme scellé", 2, 2, "", 0, 0],
    ["tu05", "tunnels", "La galerie scellée", 3, 2, "", 0, 0],
    ["tu06", "tunnels", "Les demi-tunnels", 3, 6, "", 0, 0],
    ["tu07", "tunnels", "L'impasse aux letchis", 3, 4, "", 0, 0],
    ["tu08", "tunnels", "Le grand réseau", 4, 7, "", 1, 0],
    ["mf01", "mafate", "L'entrée du cirque", 3, 5, "", 0, 0],
    ["mf02", "mafate", "Deux soleils sur les îlets", 3, 4, "", 0, 0],
    ["mf03", "mafate", "La passe de la Rivière", 3, 4, "", 0, 0],
    ["mf04", "mafate", "Les trois cheminées", 3, 5, "", 0, 0],
    ["mf05", "mafate", "Le labyrinthe des remparts", 4, 5, "", 0, 0],
    ["mf06", "mafate", "Les verrous du cirque", 3, 4, "", 0, 0],
    ["mf07", "mafate", "Le sommet", 4, 9, "", 1, 0]
    // </carte>
  ].map(l => Object.freeze(l)));

  // Les anciennes clés du jeu d'un niveau renommé : [identifiant, « monde:ancien
  // nom »], pour relire une sauvegarde de l'appareil d'avant le renommage. Une
  // clé entrée ici ne resservira jamais à un autre niveau (le script le refuse).
  const ANCIENS_NOMS = Object.freeze([
    // <anciens> — généré par scripts/soley-carte-parcours.mjs, ne pas retoucher à la main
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
  const EPOQUE_MAX = 1000000;
  // Un million d'ouvertures : des dizaines d'années de jeu quotidien. À la
  // borne, le compteur reste en place (le dernier niveau ne suit plus, rien ne
  // se perd) : accepté, comme les plafonds des autres compteurs.
  const ORDRE_MAX = 1000000;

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
  function normaliserNiveau(brut) {
    if (!estObjet(brut)) return null;
    const r = dateOuNull(brut.r);
    // Les scores ne s'écrivent qu'à une victoire (engine.js) : sans réussite,
    // un score est une donnée abîmée, pas un demi-résultat.
    const f = r ? entier(brut.f, 0, FRUITS_MAX) : null;
    const p = r ? entier(brut.p, 1, PIECES_MAX) : null;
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
        const niveau = normaliserNiveau(brut.n[id]);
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

  function fusionnerNiveau(a, b) {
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
    // Une réussite plus ancienne venue de l'autre copie : les scores d'une
    // copie sans réussite n'existent pas (normaliserNiveau les a retirés).
    return normaliserNiveau(n);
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
      p.n[id] = fusionnerNiveau(a.n[id], b.n[id]);
    });
    Array.from(new Set(Object.keys(a.c).concat(Object.keys(b.c)))).sort().forEach(id => {
      p.c[id] = plusAncien(a.c[id], b.c[id]);
    });
    const lignes = lignesDuJournal(a.jours, a.journal);
    lignesDuJournal(b.jours, b.journal).forEach((v, jour) => lignes.set(jour, Math.max(lignes.get(jour) || 0, v)));
    // Le journal porte les noms des jours ; `nouveaux` se recompte sur les `r`.
    p.jours = Array.from(lignes.keys());
    p.journal = {victoires: p.jours.map(j => lignes.get(j)), nouveaux: []};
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
  // meilleurs se gardent (fruits au plus haut, pièces au plus bas), comme la
  // sauvegarde du jeu (engine.js, victoire). Le jour de la victoire n'est pas
  // un jour d'essai.
  function noterVictoire(parcours, id, partie, jour) {
    const p = normaliser(parcours);
    jour = dateOuNull(jour);
    if (!jour || !niveauConnu(id)) return p;
    const fruits = Math.max(0, Math.min(FRUITS_MAX, Math.floor(Number(partie && partie.fruits) || 0)));
    const pieces = Math.max(1, Math.min(PIECES_MAX, Math.floor(Number(partie && partie.pieces) || PIECES_MAX)));
    const n = p.n[id] || {};
    n.r = plusAncien(n.r, jour);
    n.f = Math.max(n.f || 0, fruits);
    n.p = Math.min(n.p || PIECES_MAX, pieces);
    p.n[id] = n;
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
    const cours = estObjet(save.cours) ? save.cours : {};
    Object.keys(cours).forEach(nom => {
      const id = COURS_PAR_NOM.get(nom);
      if (id && cours[nom]) p.c[id] = jour;
    });
    if (Object.keys(p.n).length) poserJournal(p, new Map([[jour, 0]]));
    return normaliser(p);
  }

  // ------------------------------------------------------------ Les petits soleils
  // Comme etoiles(i) du jeu (engine.js) : 1 = réussi ; 2 = + tous les fruits ;
  // 3 = + au plus autant de pièces que la solution de référence.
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
  // numéros que rendent les réglages du serveur (1 à 9, le rang). Rien = tous.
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

  // « Bloque sur » : parmi les niveaux actifs pas réussis joués au moins deux
  // jours, ou dont le Coup de pouce a été ouvert, celui du passage le plus
  // RÉCENT (c'est là que l'élève en est ; un vieux niveau laissé de côté
  // compte moins). À jour égal, le plus loin dans l'ordre du jeu.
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
      if (!meilleur || (n.d || "") > (meilleur.d || "") || plusLoin) meilleur = {id: l[0], d: n.d || null, jours, i: Boolean(n.i)};
    });
    return meilleur ? Object.assign(nomDuNiveau(meilleur.id), {jours: meilleur.jours, coupDePouce: meilleur.i, dernierPassage: meilleur.d}) : null;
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
        return Object.assign(nomDuNiveau(l[0]), {reussi: Boolean(n.r), soleils: soleilsDe(p, l[0]), jours: (n.j || []).length, coupDePouce: Boolean(n.i), dernierPassage: n.d || null});
      }).sort((x, y) => x.place - y.place);
      return {id: m.id, nom: m.nom, niveaux, reussis: niveaux.filter(n => n.reussi).length};
    });
    const cours = COURS.filter(c => p.c[c[0]]).map(c => ({id: c[0], cours: c[1], vu: p.c[c[0]]}));
    return {
      reussis,
      total: actifs.length,
      soleils: petitsSoleils,
      soleilsMax: actifs.length * 3,
      dernierReussi: dernierReussi ? Object.assign(nomDuNiveau(dernierReussi.id), {jour: dernierReussi.r}) : null,
      bloqueSur: bloqueSurDe(p, options),
      derniereActivite: p.jours.length ? p.jours[p.jours.length - 1] : null,
      mondes,
      cours
    };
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
  const CLES_SERVEUR = Object.freeze(["version", "epoque", "n", "r", "f", "p", "o", "d", "j", "i", "c",
    "jours", "journal", "victoires", "nouveaux", "dernier", "ordre"]);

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

  return Object.freeze({
    VERSION,
    APPLI,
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
    noterCours,
    idDuNiveau,
    cleJeuDe,
    codeDernier,
    idDeCodeDernier,
    versSauvegarde,
    depuisSauvegarde,
    soleils,
    nomDuNiveau,
    bloqueSur,
    resumeProf,
    resumeTuile,
    pourServeur,
    motifsPhp,
    mesurer,
    depasse
  });
});
