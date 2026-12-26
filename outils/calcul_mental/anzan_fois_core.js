// Anzan × ÷ — le moteur (lot 1, 26/12/2026).
//
// La petite sœur d'Anzan (flash_anzan_core.js), pour les multiplications et
// les divisions faites de tête. Tout ce qui se calcule sans écran vit ici :
// les réglages, le barème des grades, le tirage des calculs, leur explication
// et les textes. La page ne fait que dessiner.
//
// Le barème : _sources/anzan-fois-bareme/PRECISIONS.md. Du 6e kyu au 10e dan,
// la taille des nombres est celle des épreuves de la Fédération japonaise du
// boulier (日本珠算連盟) ; les 10e à 7e kyu, qui n'ont ni × ni ÷ au Japon,
// sont une préparation maison.
(function initAnzanFoisCore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHSGO_ANZAN_FOIS_CORE = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const NBSP = "\u00a0";
  const POINT = "\u00a0· ";
  const FOIS = "×";
  const DIVISE = "÷";

  // ------------------------------------------------------------ les réglages
  // `a` : les chiffres du nombre à multiplier — en division, du résultat ;
  // `b` : les chiffres du multiplicateur — en division, du diviseur. Une
  // division est toujours une multiplication lue à l'envers : elle tombe juste.
  const OPERATIONS = Object.freeze(["fois", "divise"]);
  const BORNES = Object.freeze({a: Object.freeze({min: 1, max: 4}), b: Object.freeze({min: 1, max: 4})});
  const CALCULS = Object.freeze([5, 10, 20]);
  const LIMITES = Object.freeze([0, 5, 10, 15, 20, 30, 45, 60]);
  const DEFAUTS = Object.freeze({
    fois: Object.freeze({a: 2, b: 1, calculs: 10, limite: 0}),
    divise: Object.freeze({a: 2, b: 1, calculs: 10, limite: 0})
  });

  const entier = (valeur, min, max, defaut) => (Number.isInteger(valeur) && valeur >= min && valeur <= max ? valeur : defaut);
  const dans = (liste, valeur, defaut) => (liste.includes(valeur) ? valeur : defaut);

  function normaliser(operation, brut) {
    const d = DEFAUTS[dans(OPERATIONS, operation, "fois")];
    const r = brut && typeof brut === "object" ? brut : {};
    return {
      a: entier(r.a, BORNES.a.min, BORNES.a.max, d.a),
      b: entier(r.b, BORNES.b.min, BORNES.b.max, d.b),
      calculs: dans(CALCULS, r.calculs, d.calculs),
      limite: dans(LIMITES, r.limite, d.limite)
    };
  }

  // ----------------------------------------------------------------- le hasard
  function mulberry32(graine) {
    let t = graine >>> 0;
    return () => {
      t = (t + 0x6d2b79f5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hasard = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
  function melanger(liste, rng) {
    const l = liste.slice();
    for (let i = l.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  }
  // Un nombre de n chiffres. Jamais 1 tout seul : × 1 et ÷ 1 ne sont pas des calculs.
  const bas = n => (n === 1 ? 2 : 10 ** (n - 1));
  const haut = n => 10 ** n - 1;

  // ------------------------------------------------------------- les profils
  // Un profil dit quelles paires (a, b) une étape accepte. `na`, `nb` : leurs
  // nombres de chiffres. `ok` : ce que l'étape promet, vrai pour CHAQUE calcul.
  // `zeros` : le nombre de calculs de la série où a ou b peut finir par 0 (un
  // 640 × 6 est un vrai calcul d'examen, dix d'affilée n'apprennent rien).
  const P = (na, nb, ok = null, zeros = 1) => Object.freeze({na, nb, ok, zeros});
  const LIBRE = 99;
  const unites = a => a % 10;
  const dizaines = a => Math.floor(a / 10) % 10;
  // Ce que le boulier fait en 2 chiffres × 1 : on pose dizaines × b, puis on ajoute unités × b.
  const debut = (a, b) => dizaines(a) * 10 * b;
  const passeLaCentaine = (a, b) => Math.floor(debut(a, b) / 100) !== Math.floor((a * b) / 100);
  const PROFILS = Object.freeze({
    tables25: P(1, 1, (a, b) => a <= 5 || b <= 5),
    tables69: P(1, 1, (a, b) => a >= 6 && b >= 6),
    tables: P(1, 1),
    dizaineEntiere: P(2, 1, (a, b) => unites(a) === 0 && a > 10, LIBRE),
    sansRetenue: P(2, 1, (a, b) => unites(a) > 0 && unites(a) * b <= 9 && dizaines(a) * b <= 9),
    grandeDizaine: P(2, 1, (a, b) => unites(a) > 0 && unites(a) * b <= 9 && dizaines(a) * b >= 10),
    retenue: P(2, 1, (a, b) => unites(a) * b >= 10 && dizaines(a) * b <= 9 && a * b < 100),
    deuxProduits: P(2, 1, (a, b) => unites(a) * b >= 10 && dizaines(a) * b >= 10 && !passeLaCentaine(a, b)),
    passage: P(2, 1, (a, b) => unites(a) * b >= 10 && dizaines(a) * b >= 10 && passeLaCentaine(a, b)),
    c21: P(2, 1),
    avecZero: P(3, 1, a => (dizaines(a) === 0) !== (unites(a) === 0), LIBRE),
    sansZero: P(3, 1, a => dizaines(a) > 0 && unites(a) > 0),
    c31: P(3, 1),
    parDizaine: P(2, 2, (a, b) => unites(b) === 0 && b > 10 && unites(a) > 0, LIBRE),
    par11a19: P(2, 2, (a, b) => b >= 11 && b <= 19 && unites(a) > 0),
    c22: P(2, 2),
    parDizaine3: P(3, 2, (a, b) => unites(b) === 0 && b > 10 && unites(a) > 0, LIBRE),
    c32: P(3, 2), c23: P(2, 3), c33: P(3, 3), c24: P(2, 4), c42: P(4, 2), c34: P(3, 4), c43: P(4, 3)
  });
  const Q = PROFILS;

  // ------------------------------------------------------------ les grades
  // Chaque opération a ses 23 grades : 13 kyu (trois « pré- »), puis 10 dan.
  // Les grades 1 à 23 sont ceux des multiplications, 24 à 46 des divisions.
  const NOMS_KYU = Object.freeze([
    [10, false], [9, false], [8, false], [7, false], [6, false], [5, false], [4, false],
    [3, true], [3, false], [2, true], [2, false], [1, true], [1, false]
  ]);
  const NB_KYU = NOMS_KYU.length;
  const NB_DAN = 10;
  const NB_GRADES = NB_KYU + NB_DAN;
  const PREMIER_OFFICIEL = 5; // le 6e kyu
  const GRADE_CALCULS = 10;
  const SEUIL = 8; // 80 %, le seuil des kyu au Japon (400 points sur 500)
  const ENTRAINEMENT_CALCULS = 5;
  const FEUILLE_CALCULS = 60;
  const FEUILLE_CHRONO = 180;
  // 100, 120, … 260, 290 points sur 300, à 5 points le calcul.
  const FEUILLE_JUSTES = Object.freeze([20, 24, 28, 32, 36, 40, 44, 48, 52, 58]);
  const GROUPES = Object.freeze([
    Object.freeze({nom: "Les bases", debut: 1, fin: 4}),
    Object.freeze({nom: "Les kyu", debut: 5, fin: NB_KYU}),
    Object.freeze({nom: "Les dan", debut: NB_KYU + 1, fin: NB_GRADES})
  ]);

  const tous = p => [[p, 10]];
  const moitie = (p, q) => [[p, 5], [q, 5]];
  const CINQ = moitie(Q.c32, Q.c23);
  const SIX = [[Q.c33, 8], [Q.c24, 1], [Q.c42, 1]];
  const SEPT = moitie(Q.c34, Q.c43);
  // La feuille des dan, exactement celle de l'épreuve (page 暗算段位認定試験程度) :
  // trois blocs de vingt, de plus en plus longs.
  const FEUILLE = Object.freeze([
    [[Q.c23, 10], [Q.c32, 10]],
    [[Q.c33, 16], [Q.c24, 2], [Q.c42, 2]],
    [[Q.c34, 10], [Q.c43, 10]]
  ]);

  // Une ligne = une étape : [rang du grade, plan, secondes pour les dix,
  // exemple [a, b], texte des multiplications, texte des divisions].
  const T21 = ["2 chiffres par 1 chiffre", "résultat à 2 chiffres, diviseur à 1 chiffre"];
  const T31 = ["3 chiffres par 1 chiffre", "résultat à 3 chiffres, diviseur à 1 chiffre"];
  const T22 = ["2 chiffres par 2 chiffres", "résultat et diviseur à 2 chiffres"];
  const T5 = ["3 chiffres par 2, ou 2 par 3", "5 chiffres en tout : résultat et diviseur"];
  const T6 = ["6 chiffres en tout", "6 chiffres en tout : résultat et diviseur"];
  const T7 = ["3 chiffres par 4, ou 4 par 3", "7 chiffres en tout : résultat et diviseur"];
  const LIGNES = [
    [1, tous(Q.tables25), 60, [4, 7], "les tables de 2 à 5", "les tables de 2 à 5, à l’envers"],
    [1, tous(Q.tables69), 60, [7, 8], "les tables de 6 à 9", "les tables de 6 à 9, à l’envers"],
    [1, tous(Q.tables), 40, [7, 9], "toutes les tables", "toutes les tables, à l’envers"],
    [2, tous(Q.dizaineEntiere), 60, [40, 7], "des dizaines entières", "le résultat est une dizaine entière"],
    [2, tous(Q.sansRetenue), 60, [23, 3], "sans retenue", "chaque chiffre se divise tout seul"],
    [3, tous(Q.grandeDizaine), 80, [62, 4], "on dépasse 100, sans retenue", "on part des deux premiers chiffres"],
    [3, tous(Q.retenue), 80, [27, 3], "une retenue, sans dépasser 100", "il reste des dizaines à partager"],
    [4, tous(Q.deuxProduits), 90, [47, 8], "les deux produits ont 2 chiffres", "la soustraction se fait sans retenue"],
    [4, tous(Q.passage), 90, [67, 8], "la centaine change en route", "la soustraction demande une retenue"],
    [4, moitie(Q.deuxProduits, Q.passage), 80, [67, 8], "les deux cas mêlés", "les deux cas mêlés"],
    [5, tous(Q.c21), 90, [47, 8], ...T21], [5, tous(Q.c21), 80, [47, 8], ...T21], [5, tous(Q.c21), 70, [47, 8], ...T21],
    [6, tous(Q.c21), 65, [47, 8], ...T21], [6, tous(Q.c21), 60, [47, 8], ...T21],
    [7, tous(Q.c21), 55, [47, 8], ...T21], [7, tous(Q.c21), 50, [47, 8], ...T21],
    [8, tous(Q.avecZero), 90, [506, 8], "3 chiffres dont un zéro, par 1 chiffre", "un zéro dans le résultat"],
    [8, tous(Q.sansZero), 110, [394, 7], "3 chiffres sans zéro, par 1 chiffre", "3 chiffres sans zéro au résultat"],
    [8, moitie(Q.c21, Q.c31), 90, [394, 7], "2 puis 3 chiffres, par 1 chiffre", "résultat à 2 puis 3 chiffres"],
    [8, moitie(Q.c21, Q.c31), 70, [394, 7], "2 puis 3 chiffres, par 1 chiffre", "résultat à 2 puis 3 chiffres"],
    [9, tous(Q.c31), 100, [394, 7], ...T31], [9, tous(Q.c31), 85, [394, 7], ...T31], [9, tous(Q.c31), 70, [394, 7], ...T31],
    [10, tous(Q.parDizaine), 90, [34, 20], "2 chiffres par une dizaine entière", "le diviseur est une dizaine entière"],
    [10, tous(Q.par11a19), 130, [34, 12], "2 chiffres par 11 à 19", "le diviseur va de 11 à 19"],
    [10, moitie(Q.c31, Q.c22), 120, [47, 36], "3 chiffres par 1, puis 2 par 2", "diviseur à 1 puis 2 chiffres"],
    [10, moitie(Q.c31, Q.c22), 90, [47, 36], "3 chiffres par 1, puis 2 par 2", "diviseur à 1 puis 2 chiffres"],
    [10, moitie(Q.c31, Q.c22), 70, [47, 36], "3 chiffres par 1, puis 2 par 2", "diviseur à 1 puis 2 chiffres"],
    [11, tous(Q.c22), 130, [47, 36], ...T22], [11, tous(Q.c22), 110, [47, 36], ...T22],
    [11, tous(Q.c22), 90, [47, 36], ...T22], [11, tous(Q.c22), 70, [47, 36], ...T22],
    [12, tous(Q.parDizaine3), 110, [234, 20], "3 chiffres par une dizaine entière", "le diviseur est une dizaine entière"],
    [12, [[Q.c22, 5], [Q.c32, 3], [Q.c23, 2]], 130, [394, 58], "2 chiffres par 2, puis 5 chiffres en tout", "4 puis 5 chiffres : résultat et diviseur"],
    [12, [[Q.c22, 5], [Q.c32, 3], [Q.c23, 2]], 100, [394, 58], "2 chiffres par 2, puis 5 chiffres en tout", "4 puis 5 chiffres : résultat et diviseur"],
    [12, [[Q.c22, 5], [Q.c32, 3], [Q.c23, 2]], 70, [394, 58], "2 chiffres par 2, puis 5 chiffres en tout", "4 puis 5 chiffres : résultat et diviseur"],
    [13, CINQ, 160, [394, 58], ...T5], [13, CINQ, 130, [394, 58], ...T5], [13, CINQ, 110, [394, 58], ...T5],
    [13, CINQ, 90, [394, 58], ...T5], [13, CINQ, 70, [394, 58], ...T5],
    [14, SIX, 150, [528, 346], ...T6], [14, "feuille"], [15, CINQ, 60, [394, 58], ...T5], [15, "feuille"],
    [16, SIX, 120, [528, 346], ...T6], [16, "feuille"], [17, CINQ, 50, [394, 58], ...T5], [17, "feuille"],
    [18, SIX, 90, [528, 346], ...T6], [18, "feuille"], [19, SEPT, 140, [2346, 528], ...T7], [19, "feuille"],
    [20, CINQ, 40, [394, 58], ...T5], [20, "feuille"], [21, SIX, 65, [528, 346], ...T6], [21, "feuille"],
    [22, SEPT, 80, [2346, 528], ...T7], [22, "feuille"], [23, SIX, 40, [528, 346], ...T6], [23, "feuille"]
  ];

  // Le NUMÉRO d'une étape ne change jamais : grade × 100 + 10, 20, 30… Il est
  // calculé d'après la place dans LIGNES : on n'ajoute une étape qu'À LA FIN d'un
  // grade. Pour en glisser une entre deux autres, il faudrait d'abord écrire les
  // numéros dans LIGNES et accepter 515 dans le parcours (etape) ; l'élève qui avait déjà réussi la suivante ne perd rien : la plus
  // haute étape réussie est gardée par son numéro, pas par son rang (Anzan a
  // dû convertir ses parcours deux fois pour ça).
  function construire(operation) {
    const k = operation === "divise" ? NB_GRADES : 0;
    const vus = {};
    return LIGNES.map(([rang, plan, chrono, exemple, texteFois, texteDivise], i) => {
      vus[rang] = (vus[rang] || 0) + 1;
      const feuille = plan === "feuille";
      const grade = rang + k;
      return Object.freeze({
        numero: grade * 100 + vus[rang] * 10,
        operation, grade, rang: vus[rang], indice: i,
        plan: feuille ? FEUILLE.flat() : plan,
        calculs: feuille ? FEUILLE_CALCULS : GRADE_CALCULS,
        seuil: feuille ? FEUILLE_JUSTES[rang - NB_KYU - 1] : SEUIL,
        chrono: feuille ? FEUILLE_CHRONO : chrono,
        feuille,
        exemple: exemple || null,
        texte: feuille ? "la feuille japonaise" : (operation === "divise" ? texteDivise : texteFois)
      });
    });
  }
  const ETAPES = Object.freeze({fois: Object.freeze(construire("fois")), divise: Object.freeze(construire("divise"))});
  const PAR_NUMERO = new Map([...ETAPES.fois, ...ETAPES.divise].map(e => [e.numero, e]));

  const etape = numero => PAR_NUMERO.get(numero) || null;
  const gradeExiste = n => Number.isInteger(n) && n >= 1 && n <= 2 * NB_GRADES;
  const operationDuGrade = n => (n > NB_GRADES ? "divise" : "fois");
  const rangDuGrade = n => (n > NB_GRADES ? n - NB_GRADES : n);
  const etapesDuGrade = n => (gradeExiste(n) ? ETAPES[operationDuGrade(n)].filter(e => e.grade === n) : []);
  const estDan = n => rangDuGrade(n) > NB_KYU;
  const estOfficiel = n => rangDuGrade(n) >= PREMIER_OFFICIEL;

  function nomGrade(n) {
    const r = rangDuGrade(n);
    const ordinal = k => (k === 1 ? "1er" : `${k}e`);
    if (r > NB_KYU) return `${ordinal(r - NB_KYU)}${NBSP}dan`;
    const [k, pre] = NOMS_KYU[r - 1];
    return `${pre ? "pré-" : ""}${ordinal(k)}${NBSP}kyu`;
  }
  const KANJI = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
  function nomJaponais(n) {
    const r = rangDuGrade(n);
    if (r > NB_KYU) return r === NB_KYU + 1 ? "初段" : `${KANJI[r - NB_KYU]}段`;
    const [k, pre] = NOMS_KYU[r - 1];
    return `${pre ? "準" : ""}${KANJI[k]}級`;
  }

  // L'état d'une opération pour un élève : `acquis` est le numéro de sa plus
  // haute étape réussie (0 : aucune). Une étape est ouverte si la précédente
  // est réussie. `tout` : la visite du professeur.
  function etat(operation, acquis, tout = false) {
    const liste = ETAPES[operation];
    const prochaine = liste.find(e => e.numero > acquis) || null;
    return Array.from({length: NB_GRADES}, (_, i) => {
      const n = i + 1 + (operation === "divise" ? NB_GRADES : 0);
      const etapes = etapesDuGrade(n).map(e => ({
        numero: e.numero, rang: e.rang, reussie: e.numero <= acquis,
        ouverte: tout || e.numero <= acquis || e === prochaine
      }));
      return {
        numero: n, nom: nomGrade(n), etapes,
        reussi: etapes.every(e => e.reussie),
        actuel: Boolean(prochaine) && prochaine.grade === n,
        ouvert: etapes.some(e => e.ouverte)
      };
    });
  }

  // --------------------------------------------------------------- le tirage
  function calculDe(operation, a, b) {
    return operation === "divise"
      ? {operation, a, b, gauche: a * b, droite: b, resultat: a}
      : {operation, a, b, gauche: a, droite: b, resultat: a * b};
  }
  const finitParZero = (a, b) => (a > 9 && a % 10 === 0) || (b > 9 && b % 10 === 0);
  const ESSAIS = 4000;

  // Une série : `plan` = [[profil, combien]…] dans l'ordre, ou des blocs déjà
  // mêlés. Jamais deux fois le même calcul (47 × 8 et 8 × 47 comptent pour un),
  // et une série variée : le même petit multiplicateur au plus deux fois sur
  // dix, le même résultat de division une seule fois. Ces deux règles de
  // variété cèdent les premières si un profil est trop étroit (les tables).
  function tirerPlan(operation, plan, rng, garde = {vus: new Set(), b: new Map(), a: new Map(), zeros: 0}) {
    const total = plan.reduce((s, [, k]) => s + k, 0);
    const sortie = [];
    plan.forEach(([profil, combien]) => {
      for (let i = 0; i < combien; i += 1) {
        for (let essai = 0; ; essai += 1) {
          if (essai > 8 * ESSAIS) throw new Error("Anzan × ÷ : un profil trop étroit");
          const a = hasard(rng, bas(profil.na), haut(profil.na));
          const b = hasard(rng, bas(profil.nb), haut(profil.nb));
          if (profil.ok && !profil.ok(a, b)) continue;
          const cle = a < b ? `${a}x${b}` : `${b}x${a}`;
          if (garde.vus.has(cle)) continue;
          if (essai < ESSAIS) {
            const paquets = Math.ceil(total / 10);
            if (profil.nb === 1 && (garde.b.get(b) || 0) >= 2 * paquets) continue;
            if ((garde.a.get(a) || 0) >= (profil.na === 1 ? 2 * paquets : 1)) continue;
            if (profil.zeros !== LIBRE && finitParZero(a, b) && garde.zeros >= paquets) continue;
          } else if (essai < 5 * ESSAIS && profil.nb === 1) {
            // Un profil étroit (sans retenue) : la règle s'assouplit d'un cran avant de céder.
            const paquets = Math.ceil(total / 10);
            if ((garde.b.get(b) || 0) >= 3 * paquets || (garde.a.get(a) || 0) >= 2 * paquets) continue;
          }
          garde.vus.add(cle);
          garde.b.set(b, (garde.b.get(b) || 0) + 1);
          garde.a.set(a, (garde.a.get(a) || 0) + 1);
          if (finitParZero(a, b)) garde.zeros += 1;
          sortie.push(calculDe(operation, a, b));
          break;
        }
      }
    });
    return sortie;
  }

  // Les calculs d'une étape. À l'examen, l'ordre est celui du plan : le facile
  // d'abord, comme sur la feuille japonaise ; dans un bloc, tout est mêlé.
  // L'entraînement en prend cinq, répartis sur le plan.
  function tirerEtape(numero, rng, calculs) {
    const e = etape(numero);
    if (!e) return [];
    if (e.feuille) {
      const garde = {vus: new Set(), b: new Map(), a: new Map(), zeros: 0};
      const blocs = FEUILLE.map(plan => melanger(tirerPlan(e.operation, plan, rng, garde), rng));
      if (calculs !== ENTRAINEMENT_CALCULS) return blocs.flat();
      return [...blocs[0].slice(0, 2), ...blocs[1].slice(0, 2), blocs[2][0]];
    }
    const serie = tirerPlan(e.operation, e.plan, rng);
    // « 2 chiffres par 2, puis 5 chiffres en tout » : les deux moitiés restent,
    // mais dans la seconde, 3 × 2 et 2 × 3 se mêlent.
    if (e.plan.length === 3 && e.plan[0][0] === Q.c22) serie.splice(5, 5, ...melanger(serie.slice(5), rng));
    // Seuls les 5 chiffres (3 × 2 et 2 × 3), 6 et 7 chiffres se mêlent ; « 2
    // puis 3 chiffres » garde ses deux moitiés.
    const melee = [CINQ, SIX, SEPT].includes(e.plan) || e.plan.some(([p]) => p === Q.passage) ? melanger(serie, rng) : serie;
    if (calculs !== ENTRAINEMENT_CALCULS) return melee;
    return melee.filter((_, i) => i % 2 === 0);
  }

  function tirerSeance(operation, reglages, rng) {
    const r = normaliser(operation, reglages);
    // En libre, 1 chiffre × 1 chiffre à 20 calculs : 36 paires suffisent.
    return tirerPlan(operation, [[P(r.a, r.b), r.calculs]], rng);
  }

  function verdict(numero, faits, score) {
    const e = etape(numero);
    if (!e) return "rate";
    if (score >= e.seuil && (e.feuille || faits >= e.calculs)) return "reussi";
    return score >= e.seuil - (e.feuille ? 4 : 2) ? "presque" : "rate";
  }

  // --------------------------------------------------------- l'explication
  // Comme sur le boulier : on part du chiffre le plus grand, et chaque produit
  // s'ajoute à ce qui est déjà posé. Une division fait le chemin inverse : un
  // chiffre du résultat à la fois, et on enlève. Rend des lignes
  // {calcul: "40 × 8 = 320", suite: "320 + 56 = 376" | "reste 56" | ""}.
  function morceaux(n) {
    const c = String(n);
    return [...c].map((x, i) => Number(x) * 10 ** (c.length - 1 - i)).filter(Boolean);
  }
  function expliquer(calcul) {
    const {operation, a, b} = calcul;
    const lignes = [];
    // Un seul produit : rien à expliquer pour une table ; avec des zéros au
    // bout, on montre la table qui sert (4 × 7 = 28, donc 40 × 7 = 280).
    const sansZeros = n => Number(String(n).replace(/0+$/, ""));
    if (morceaux(a).length === 1 && b < 10 || morceaux(b).length === 1 && b > 9) {
      const [x, y] = [sansZeros(a), sansZeros(b)];
      if (operation === "fois" && x === a && y === b) return [];
      const egal = (u, v) => `${parPaquets(u)} ${FOIS} ${parPaquets(v)} = ${parPaquets(u * v)}`;
      return [{calcul: egal(x, y), suite: x === a && y === b ? "" : egal(a, b)}];
    }
    if (operation === "divise") {
      let reste = a * b;
      morceaux(a).forEach(m => {
        reste -= m * b;
        lignes.push({calcul: `${parPaquets(m)} ${FOIS} ${parPaquets(b)} = ${parPaquets(m * b)}`, suite: reste ? `il reste ${parPaquets(reste)}` : "il ne reste rien"});
      });
      return lignes;
    }
    // On découpe le nombre qui donne le moins de produits : 34 × 12 se fait
    // 34 × 10 puis 34 × 2, et 47 × 8 se fait 40 × 8 puis 7 × 8.
    let somme = 0;
    const [ma, mb] = [morceaux(a), morceaux(b)];
    const parA = mb.length === 1 || (ma.length > 1 && ma.length < mb.length);
    const pas = parA ? ma.map(m => [m, b]) : mb.map(m => [a, m]);
    pas.forEach(([x, y]) => {
      const avant = somme;
      somme += x * y;
      lignes.push({calcul: `${parPaquets(x)} ${FOIS} ${parPaquets(y)} = ${parPaquets(x * y)}`, suite: avant ? `${parPaquets(avant)} + ${parPaquets(x * y)} = ${parPaquets(somme)}` : ""});
    });
    return lignes;
  }

  // --------------------------------------------------------------- les textes
  function parPaquets(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
  }
  const signe = operation => (operation === "divise" ? DIVISE : FOIS);
  const texteCalcul = c => `${parPaquets(c.gauche)} ${signe(c.operation)} ${parPaquets(c.droite)}`;
  function texteChrono(s) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (!m) return `${s}${NBSP}s`;
    return r ? `${m}${NBSP}min${NBSP}${r}${NBSP}s` : `${m}${NBSP}min`;
  }
  function texteReste(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }
  const chiffres = n => `${n}${NBSP}chiffre${n > 1 ? "s" : ""}`;
  function texteReglages(operation, r) {
    return operation === "divise"
      ? `résultat à ${chiffres(r.a)}${POINT}diviseur à ${chiffres(r.b)}`
      : `${chiffres(r.a)} ${FOIS} ${chiffres(r.b)}`;
  }
  const texteLimite = s => (s ? `${s}${NBSP}s par calcul` : "sans limite de temps");
  function texteEtape(numero) {
    const e = etape(numero);
    if (!e) return "";
    if (e.feuille) return `${e.calculs}${NBSP}calculs en ${texteChrono(e.chrono)}${POINT}${e.seuil}${NBSP}justes`;
    return `${e.texte}${POINT}${texteChrono(e.chrono)}`;
  }
  // La fiche : [en gros, ce que ça veut dire].
  function reglesEtape(numero) {
    const e = etape(numero);
    if (!e) return [];
    if (e.feuille) {
      return [
        [`${e.calculs}`, "calculs : la feuille de l’épreuve japonaise"],
        ["5, 6, 7", e.operation === "divise" ? "chiffres en tout (résultat et diviseur), vingt de chaque" : "chiffres en tout (les deux nombres), vingt de chaque"],
        [texteChrono(e.chrono), "pour toute la feuille"],
        [`${e.seuil} / ${e.calculs}`, "justes pour réussir"]
      ];
    }
    return [
      [`${e.calculs}`, "calculs"],
      [texteCalcul(calculDe(e.operation, ...e.exemple)), e.texte],
      [texteChrono(e.chrono), "pour les dix calculs"],
      [`${e.seuil} / ${e.calculs}`, "justes pour réussir"]
    ];
  }

  return Object.freeze({
    OPERATIONS, BORNES, CALCULS, LIMITES, DEFAUTS, PROFILS, GROUPES, ETAPES, FEUILLE,
    NB_KYU, NB_DAN, NB_GRADES, GRADE_CALCULS, SEUIL, ENTRAINEMENT_CALCULS, FEUILLE_CALCULS, FEUILLE_CHRONO, FEUILLE_JUSTES,
    normaliser, mulberry32, etape, gradeExiste, operationDuGrade, rangDuGrade, etapesDuGrade, estDan, estOfficiel,
    nomGrade, nomJaponais, etat, calculDe, tirerEtape, tirerSeance, verdict, expliquer,
    parPaquets, signe, texteCalcul, texteChrono, texteReste, texteReglages, texteLimite, texteEtape, reglesEtape
  });
});
