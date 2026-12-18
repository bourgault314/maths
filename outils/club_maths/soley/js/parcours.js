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
  //     le sien (on change le nom dans la carte, pas l'identifiant) ; un
  //     niveau retiré garde sa ligne, marquée retirée. Les points de cours ont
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
  //                        e: 3,             JOURS joués sans l'avoir encore réussi
  //                        i: true },        Coup de pouce ouvert au moins une fois
  //              … },
  //         c: { "c01": "2026-12-15", … },   points de cours vus, jour de la 1re fois
  //         jours: [dates], journal: {victoires: [..], nouveaux: [..]},
  //                                           les 60 derniers jours joués, et pour
  //                                           chacun les victoires et les niveaux
  //                                           réussis pour la première fois
  //         dernier: 403, ordre: 57 }         le dernier niveau ouvert, en nombre
  //                                           (rang du monde × 100 + numéro d'arrivée),
  //                                           et son numéro d'ordre (voir la fusion)
  //     Ce qu'on NE garde PAS : la position des pièces, les essais un par un,
  //     le temps passé, l'heure, aucun texte. « Où il bloque » se lit avec `e`,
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
  //     ancien, d = le plus récent, e = max, i = OU ; c = union (jour le plus
  //     ancien) ; journal = union par jour (max par colonne) ; `dernier` = celui
  //     du plus grand `ordre` (un compteur : chaque ouverture prend le plus
  //     grand connu plus un, comme l'« ordre » d'Anzan — jamais le jour ni
  //     l'heure ; à ordre égal, deux appareils hors ligne, le plus grand
  //     code). Commutative, associative et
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
    Object.freeze({id: "tunnels", code: "tu", rang: 8, nom: "Les tunnels"}),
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
    ["c14", "moities"]
    // </cours>
  ]);

  // ------------------------------------------------------------ La carte réduite
  // Une ligne par niveau, dans l'ordre de LV (les retirés à la fin) :
  //   [identifiant, monde, nom, fruits, par, cours de découverte (ou ""), défi (0/1), retiré (0/1)]
  // Pour RENOMMER un niveau : changer son nom ici ET dans levels.js, puis
  // relancer le script (il vérifie que tout se retrouve). Sinon le script
  // croirait à un niveau retiré et à un niveau neuf.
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

  const CODES = MONDES.map(m => m.code).join("|");
  const MOTIF_NIVEAU = new RegExp("^(?:" + CODES + ")[0-9]{2}$");
  const MOTIF_COURS = /^c[0-9]{2}$/;
  const JOURNAL_JOURS = 60;
  const JOURNAL_MAX = 9999;
  const FRUITS_MAX = 20;
  const PIECES_MAX = 99;
  const ESSAIS_MAX = 99;
  const EPOQUE_MAX = 1000000;
  const ORDRE_MAX = 1000000;

  const PAR_ID = new Map(CARTE_NIVEAUX.map(l => [l[0], l]));
  const PAR_CLE_JEU = new Map(CARTE_NIVEAUX.filter(l => !l[7]).map(l => [l[1] + ":" + l[2], l[0]]));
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
    return monde ? monde.rang * 100 + numeroDArrivee(id) : 0;
  }

  function idDeCodeDernier(code) {
    if (!Number.isInteger(code)) return null;
    const monde = MONDES.find(m => m.rang === Math.floor(code / 100));
    const numero = code % 100;
    if (!monde || numero < 1) return null;
    return monde.code + String(numero).padStart(2, "0");
  }

  // ------------------------------------------------------------ Les petites briques
  function cloner(valeur) {
    return JSON.parse(JSON.stringify(valeur));
  }

  function estObjet(valeur) {
    return Boolean(valeur) && typeof valeur === "object" && !Array.isArray(valeur);
  }

  function entier(valeur, minimum, maximum) {
    const n = typeof valeur === "number" ? valeur : NaN;
    if (!Number.isInteger(n) || n < minimum || n > maximum) return null;
    return n;
  }

  // Une date « AAAA-MM-JJ » qui existe vraiment (pas de 31 février).
  function dateOuNull(valeur) {
    if (typeof valeur !== "string") return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valeur);
    if (!m) return null;
    const an = Number(m[1]), mois = Number(m[2]), jour = Number(m[3]);
    const d = new Date(Date.UTC(an, mois - 1, jour));
    return d.getUTCFullYear() === an && d.getUTCMonth() === mois - 1 && d.getUTCDate() === jour ? valeur : null;
  }

  // Le jour de l'appareil (pas celui de Greenwich : à La Réunion, 23 h reste le même jour).
  function jourLocal(instant) {
    const d = instant instanceof Date ? instant : new Date(instant === undefined ? Date.now() : instant);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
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

  // Un niveau relu : chaque champ hors de sa forme est retiré, jamais deviné.
  function normaliserNiveau(brut) {
    if (!estObjet(brut)) return null;
    const n = {};
    const r = dateOuNull(brut.r);
    if (r) n.r = r;
    const f = entier(brut.f, 0, FRUITS_MAX);
    if (f !== null) n.f = f;
    const p = entier(brut.p, 1, PIECES_MAX);
    if (p !== null) n.p = p;
    const o = dateOuNull(brut.o);
    if (o) n.o = o;
    const d = dateOuNull(brut.d);
    if (d) n.d = d;
    const e = entier(brut.e, 0, ESSAIS_MAX);
    if (e !== null && e > 0) n.e = e;
    if (brut.i === true) n.i = true;
    // Un niveau réussi a forcément été ouvert, et passé, ce jour-là au plus tard.
    if (n.r) {
      n.o = plusAncien(n.o, n.r);
      n.d = plusRecent(n.d, n.r);
    }
    if (n.o && n.d && n.d < n.o) n.d = n.o;
    if (!n.o && n.d) n.o = n.d;
    if (!n.d && n.o) n.d = n.o;
    return Object.keys(n).length ? n : null;
  }

  // Le journal : jours (dates distinctes, triées, les 60 plus récents) et deux
  // colonnes alignées. Une colonne trop courte ou abîmée compte 0 à sa place.
  function lignesDuJournal(joursBruts, journalBrut) {
    const lignes = new Map();
    const jours = Array.isArray(joursBruts) ? joursBruts : [];
    const colonnes = estObjet(journalBrut) ? journalBrut : {};
    const valeur = (liste, rang) => {
      const v = Array.isArray(liste) ? entier(liste[rang], 0, JOURNAL_MAX) : null;
      return v === null ? 0 : v;
    };
    jours.forEach((brut, rang) => {
      const jour = dateOuNull(brut);
      if (!jour) return;
      const avant = lignes.get(jour) || {victoires: 0, nouveaux: 0};
      lignes.set(jour, {
        victoires: Math.max(avant.victoires, valeur(colonnes.victoires, rang)),
        nouveaux: Math.max(avant.nouveaux, valeur(colonnes.nouveaux, rang))
      });
    });
    return lignes;
  }

  function poserJournal(p, lignes) {
    const jours = Array.from(lignes.keys()).sort().slice(-JOURNAL_JOURS);
    p.jours = jours;
    p.journal = {
      victoires: jours.map(j => lignes.get(j).victoires),
      nouveaux: jours.map(j => lignes.get(j).nouveaux)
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
    if (!a) return cloner(b);
    if (!b) return cloner(a);
    const n = {};
    const r = plusAncien(a.r, b.r);
    if (r) n.r = r;
    if (a.f !== undefined || b.f !== undefined) n.f = Math.max(a.f || 0, b.f || 0);
    if (a.p !== undefined || b.p !== undefined) n.p = Math.min(a.p || PIECES_MAX, b.p || PIECES_MAX);
    const o = plusAncien(a.o, b.o);
    if (o) n.o = o;
    const d = plusRecent(a.d, b.d);
    if (d) n.d = d;
    const e = Math.max(a.e || 0, b.e || 0);
    if (e > 0) n.e = e;
    if (a.i || b.i) n.i = true;
    return n;
  }

  // Le dernier niveau ouvert : le plus grand ordre, puis le plus grand code.
  // Un maximum sur un ordre total : commutatif, associatif, idempotent.
  function dernierDe(a, b) {
    if (a.dernier === undefined) return b;
    if (b.dernier === undefined) return a;
    if (a.ordre !== b.ordre) return a.ordre > b.ordre ? a : b;
    return a.dernier >= b.dernier ? a : b;
  }

  function poserDernier(p, id) {
    p.dernier = codeDernier(id);
    p.ordre = Math.min(ORDRE_MAX, (p.ordre || 0) + 1);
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
    lignesDuJournal(b.jours, b.journal).forEach((ligne, jour) => {
      const avant = lignes.get(jour) || {victoires: 0, nouveaux: 0};
      lignes.set(jour, {
        victoires: Math.max(avant.victoires, ligne.victoires),
        nouveaux: Math.max(avant.nouveaux, ligne.nouveaux)
      });
    });
    poserJournal(p, lignes);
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
  function ligneDuJour(p, jour) {
    const lignes = lignesDuJournal(p.jours, p.journal);
    if (!lignes.has(jour)) lignes.set(jour, {victoires: 0, nouveaux: 0});
    return lignes;
  }

  function niveauConnu(id) {
    return MOTIF_NIVEAU.test(String(id));
  }

  // L'élève OUVRE un niveau. Un premier passage d'un nouveau jour sur un niveau
  // pas encore réussi compte un jour d'essai de plus (`e`).
  function noterOuverture(parcours, id, jour) {
    const p = normaliser(parcours);
    jour = dateOuNull(jour);
    if (!jour || !niveauConnu(id)) return p;
    const n = p.n[id] || {};
    if (!n.r && n.d !== jour) n.e = Math.min(ESSAIS_MAX, (n.e || 0) + 1);
    n.o = plusAncien(n.o, jour);
    n.d = plusRecent(n.d, jour);
    p.n[id] = n;
    poserDernier(p, id);
    poserJournal(p, ligneDuJour(p, jour));
    return normaliser(p);
  }

  // L'élève GAGNE : fruits cueillis et pièces posées par CETTE partie. Les
  // meilleurs se gardent (fruits au plus haut, pièces au plus bas), comme la
  // sauvegarde du jeu (engine.js, victoire).
  function noterVictoire(parcours, id, partie, jour) {
    const p = normaliser(parcours);
    jour = dateOuNull(jour);
    if (!jour || !niveauConnu(id)) return p;
    const fruits = Math.max(0, Math.min(FRUITS_MAX, Math.floor(Number(partie && partie.fruits) || 0)));
    const pieces = Math.max(1, Math.min(PIECES_MAX, Math.floor(Number(partie && partie.pieces) || PIECES_MAX)));
    const n = p.n[id] || {};
    const nouveau = !n.r;
    n.r = plusAncien(n.r, jour);
    n.f = Math.max(n.f || 0, fruits);
    n.p = Math.min(n.p || PIECES_MAX, pieces);
    n.o = plusAncien(n.o, jour);
    n.d = plusRecent(n.d, jour);
    p.n[id] = n;
    poserDernier(p, id);
    const lignes = ligneDuJour(p, jour);
    const ligne = lignes.get(jour);
    ligne.victoires = Math.min(JOURNAL_MAX, ligne.victoires + 1);
    if (nouveau) ligne.nouveaux = Math.min(JOURNAL_MAX, ligne.nouveaux + 1);
    poserJournal(p, lignes);
    return normaliser(p);
  }

  function noterCoupDePouce(parcours, id, jour) {
    const p = normaliser(parcours);
    jour = dateOuNull(jour);
    if (!jour || !niveauConnu(id)) return p;
    const n = p.n[id] || {o: jour, d: jour};
    n.i = true;
    p.n[id] = n;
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
  // l'étape 2. Ces deux fonctions font la traduction.

  // L'identifiant d'un niveau du jeu (« lagon:Premier rayon » → « lg01 »), ou null.
  function idDuNiveau(cleJeu) {
    return PAR_CLE_JEU.get(String(cleJeu)) || null;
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
  // l'étape 2 : jamais appelé sans l'accord de l'élève.
  function depuisSauvegarde(save, jour) {
    const p = creer();
    jour = dateOuNull(jour);
    if (!jour || !estObjet(save)) return p;
    const done = estObjet(save.done) ? save.done : {};
    const fruits = estObjet(save.fruits) ? save.fruits : {};
    const pieces = estObjet(save.pieces) ? save.pieces : {};
    let nouveaux = 0;
    Object.keys(done).forEach(cle => {
      const id = idDuNiveau(cle);
      if (!id || done[cle] !== true) return;
      const n = {r: jour, o: jour, d: jour};
      const f = entier(fruits[cle], 0, FRUITS_MAX);
      if (f !== null) n.f = f;
      const pi = entier(pieces[cle], 1, PIECES_MAX);
      if (pi !== null) n.p = pi;
      p.n[id] = n;
      nouveaux++;
    });
    const cours = estObjet(save.cours) ? save.cours : {};
    Object.keys(cours).forEach(nom => {
      const id = COURS_PAR_NOM.get(nom);
      if (id && cours[nom]) p.c[id] = jour;
    });
    if (nouveaux) poserJournal(p, new Map([[jour, {victoires: 0, nouveaux}]]));
    return normaliser(p);
  }

  // ------------------------------------------------------------ Les petits soleils
  // Comme etoiles(i) du jeu (engine.js) : 1 = réussi ; 2 = + tous les fruits ;
  // 3 = + au plus autant de pièces que la solution de référence.
  function soleils(parcours, id) {
    const n = normaliser(parcours).n[id];
    const ligne = PAR_ID.get(id);
    if (!n || !n.r || !ligne) return 0;
    if (ligne[3] && (n.f || 0) < ligne[3]) return 1;
    return (n.p || Infinity) <= ligne[4] ? 3 : 2;
  }

  // ------------------------------------------------------------ Les résumés
  function niveauxActifs(mondes) {
    const ouverts = Array.isArray(mondes) && mondes.length ? new Set(mondes) : null;
    return CARTE_NIVEAUX.filter(l => !l[7] && (!ouverts || ouverts.has(l[1])));
  }

  function nomDuNiveau(id) {
    const ligne = PAR_ID.get(id);
    if (!ligne) return null;
    const monde = MONDES.find(m => m.id === ligne[1]);
    const place = CARTE_NIVEAUX.filter(l => l[1] === ligne[1] && !l[7]).indexOf(ligne) + 1;
    return {id, monde: ligne[1], nomMonde: monde ? monde.nom : "", nom: ligne[2], place: place || null};
  }

  // « Bloque sur » : parmi les niveaux pas réussis joués au moins deux jours,
  // ou dont le Coup de pouce a été ouvert, celui du passage le plus RÉCENT
  // (c'est là que l'élève en est ; un vieux niveau laissé de côté compte moins).
  function bloqueSur(parcours) {
    const p = normaliser(parcours);
    let meilleur = null;
    Object.keys(p.n).forEach(id => {
      const n = p.n[id];
      const ligne = PAR_ID.get(id);
      if (n.r || !ligne || ligne[7]) return;
      if ((n.e || 0) < 2 && !n.i) return;
      if (!meilleur || (n.d || "") > (meilleur.d || "") || ((n.d || "") === (meilleur.d || "") && id < meilleur.id)) {
        meilleur = {id, d: n.d || null, e: n.e || 0, i: Boolean(n.i)};
      }
    });
    return meilleur ? Object.assign(nomDuNiveau(meilleur.id), {jours: meilleur.e, coupDePouce: meilleur.i, dernierPassage: meilleur.d}) : null;
  }

  // Ce que la page du professeur affiche pour un élève. options.mondes : les
  // mondes ouverts à la classe (rien = tous).
  function resumeProf(parcours, options) {
    const p = normaliser(parcours);
    const actifs = niveauxActifs(options && options.mondes);
    let reussis = 0, petitsSoleils = 0, dernierReussi = null;
    actifs.forEach(l => {
      const n = p.n[l[0]];
      if (!n || !n.r) return;
      reussis++;
      petitsSoleils += soleils(p, l[0]);
      // À jour égal, le plus loin dans le jeu (l'ordre de la carte).
      if (!dernierReussi || n.r >= dernierReussi.r) dernierReussi = {id: l[0], r: n.r};
    });
    const mondes = MONDES.filter(m => actifs.some(l => l[1] === m.id)).map(m => {
      const niveaux = actifs.filter(l => l[1] === m.id).map(l => {
        const n = p.n[l[0]] || {};
        return {id: l[0], nom: l[2], reussi: Boolean(n.r), soleils: soleils(p, l[0]), jours: n.e || 0, coupDePouce: Boolean(n.i), dernierPassage: n.d || null};
      });
      return {id: m.id, nom: m.nom, niveaux, reussis: niveaux.filter(n => n.reussi).length};
    });
    const cours = COURS.filter(c => p.c[c[0]]).map(c => ({id: c[0], cours: c[1], vu: p.c[c[0]]}));
    return {
      reussis,
      total: actifs.length,
      soleils: petitsSoleils,
      soleilsMax: actifs.length * 3,
      dernierReussi: dernierReussi ? Object.assign(nomDuNiveau(dernierReussi.id), {jour: dernierReussi.r}) : null,
      bloqueSur: bloqueSur(p),
      derniereActivite: p.jours.length ? p.jours[p.jours.length - 1] : null,
      mondes,
      cours
    };
  }

  // La tuile de Mon espace. Règle commune : rien tant qu'aucune réussite.
  function resumeTuile(parcours, options) {
    const r = resumeProf(parcours, options);
    if (!r.reussis) return {vide: true, lignes: []};
    const lignes = [r.reussis + (r.reussis > 1 ? " niveaux réussis" : " niveau réussi") + " sur " + r.total, r.soleils + " ☀"];
    const p = normaliser(parcours);
    const id = p.dernier ? idDeCodeDernier(p.dernier) : null;
    const reprise = id ? nomDuNiveau(id) : null;
    return {vide: false, lignes, reussis: r.reussis, total: r.total, soleils: r.soleils, reprendre: reprise};
  }

  // ------------------------------------------------------------ Pour le serveur
  // Ce qui part au serveur : la forme normalisée, rien d'autre.
  function pourServeur(parcours) {
    return normaliser(parcours);
  }

  // Les clés que le filtre du serveur doit connaître (lib/applis.php, « cles »).
  const CLES_SERVEUR = Object.freeze(["version", "epoque", "n", "r", "f", "p", "o", "d", "e", "i", "c",
    "jours", "journal", "victoires", "nouveaux", "dernier", "ordre"]);

  // Les motifs PHP des clés d'identifiant (lib/applis.php, « motifs ») :
  // génériques, pour qu'un niveau ajouté n'exige aucun dépôt sur le serveur.
  function motifsPhp() {
    return ["/^(?:" + CODES + ")[0-9]{2}$/", "/^c[0-9]{2}$/"];
  }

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

  return Object.freeze({
    VERSION,
    APPLI,
    MONDES,
    COURS,
    CARTE_NIVEAUX,
    CLES_SERVEUR,
    JOURNAL_JOURS,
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
    mesurer
  });
});
