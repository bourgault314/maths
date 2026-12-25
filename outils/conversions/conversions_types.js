// Défi conversions — les types de questions de chaque étoile (24/12/2026).
//
// « J'apprends » s'ouvre sur la liste des types de l'étoile : l'élève choisit
// ce qu'il veut apprendre, un ✓ dit ce qu'il a réussi (P.noterTypes). Liste
// acceptée par Gwenaël le 24/12/2026 : 54 étoiles, 156 types, quatre au plus
// par étoile. Les dix étoiles par cœur n'en ont pas (P.TYPES.sans) : leurs
// faits se suivent déjà un par un.
//
// Un type est ce que l'élève reconnaît (« vers une unité plus petite »), pas
// une forme de question. Chaque question de l'étoile est dans un type et un
// seul (tests/defi-conversions-types.test.mjs).
//
// Ne jamais changer l'ordre d'une liste : le numéro d'un type (1 à 4) est sa
// place dans le parcours enregistré. Un type nouveau va à la fin.
// Une étoile nouvelle ajoute sa liste ici, avec son arrivée.
//
// Tout ce qui sert aux types est ici : les questions, les aides et les leçons
// (conversions_generateurs.js, defi_conversions_aides.js, conversions_carte.js)
// ne savent pas qu'ils existent.
(function (racine, fabrique) {
  if (typeof module === "object" && module.exports) module.exports = fabrique(require("./conversions_carte.js"), require("./conversions_generateurs.js"));
  else racine.MATHSGO_CONVERSIONS_TYPES = fabrique(racine.MATHSGO_CONVERSIONS_CARTE, racine.MATHSGO_CONVERSIONS);
})(typeof self !== "undefined" ? self : this, function (CARTE, G) {
  "use strict";
  const nombre = t => Number(String(t).replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));
  // Le nombre grandit : on va vers une unité plus petite.
  const petit = q => nombre(q.reponse) > nombre((q.donnees || {}).valeur);
  const grand = q => !petit(q);
  // T(nom, un exemple, les sortes du générateur, un filtre plus fin). Une
  // sorte « A1.grand » : le cas rare venu d'une autre étape.
  const T = (nom, exemple, sortes, filtre = null) => Object.freeze({nom, exemple, sortes: Object.freeze(sortes.split(" ")), filtre});
  const TYPES = Object.freeze({
    // Ceinture jaune.
    R2: [
      T("Dire ce qu'on mesure", "Je pèse la pastèque : une masse", "grandeur deux"),
      T("Choisir l'unité", "Une coccinelle mesure 7 …", "unite"),
      T("Choisir le nombre", "Une pomme : … g", "nombre")
    ],
    C1: [
      T("Une seule unité", "7 t = … kg", "petit"),
      T("Deux unités", "4 km + 93 m = … m", "somme")
    ],
    C2: [
      T("Une seule unité", "720 dL = … L", "grand"),
      T("En deux unités", "664 cL = … L … cL", "deux"),
      T("Ranger", "3 m ; 3 km ; 3 mm ; 3 cm", "ranger")
    ],
    E1: [
      T("Des euros aux centimes", "7 € 50 c = … c", "euro-c"),
      T("Des centimes aux euros", "370 c = … €", "c-euro"),
      T("Lire un prix à virgule", "3,04 € = … c", "etiquette"),
      T("Compter les pièces", "2 € + 50 c + 10 c", "pieces")
    ],
    D1: [
      T("Des heures aux minutes", "1 h 25 min = … min", "h-min", q => q.unite === "min"),
      T("Des minutes aux heures", "98 min = … h … min", "min-h h-min", q => q.donnees.type === "duree-deux" || q.unite !== "min")
    ],
    D2: [
      T("Lire l'horloge", "Quelle heure est-il ?", "lire"),
      T("L'heure dite avec des mots", "Midi moins le quart : … h … min", "heure-mots"),
      T("Les quarts d'heure en minutes", "une heure et demie = … min", "mots-min quarts")
    ],
    D7: [
      T("Combien de temps ?", "De 9 h 50 à 10 h 05 : … min", "duree"),
      T("À quelle heure ça finit ?", "Départ 13 h 05, trajet 1 h 10 min", "arrivee"),
      T("À quelle heure ça commence ?", "Arrivée 16 h 25, trajet 45 min", "depart")
    ],
    Q1: [
      T("En tout", "1 kg de riz et 600 g de lentilles", "pb vrai", q => q.donnees.op === "+"),
      T("Ce qui reste", "Un ruban de 5 m, on coupe 130 cm", "pb vrai", q => q.donnees.op !== "+")
    ],
    // Ceinture orange.
    R6: [
      T("", "Une fourmi : 5 mm, 5 cm ou 5 m ?", "choisir juger")
    ],
    C3: [
      T("Vers une unité plus petite", "7,04 m = … dm", "petit zero", petit),
      T("Vers une unité plus grande", "30 cm = … m", "grand zero", grand)
    ],
    C4: [
      T("Vers une unité plus petite", "5,47 L = … dL", "petit zero", petit),
      T("Vers une unité plus grande", "65 cm = … m", "grand zero", grand)
    ],
    C5: [
      T("En une seule unité", "354 cL = … L", "conv somme"),
      T("En deux unités", "2,01 L = … L … cL", "deux decomp"),
      T("Trouver ce qui est égal", "204 cL et 2,04 L", "intrus plusieurs")
    ],
    C6: [
      T("De la fraction à la mesure", "7⁄10 L = … mL", "frac"),
      T("De la mesure à la fraction", "50 cm = 1⁄2 m", "part")
    ],
    C7: [
      T("Comparer deux mesures", "6 dL ou 67 cL ?", "comparer"),
      T("Comparer plusieurs mesures", "Plus petit que 6,3 cm ?", "cocher ranger")
    ],
    C8: [
      T("Ajouter, enlever", "2 L − 160 cL = … L", "calcul"),
      T("Compléter", "1 L = 70 cL + … cL", "complement")
    ],
    A5: [
      T("Compter les carreaux", "L'aire de la figure, en carreaux", "compter"),
      T("Comparer deux aires", "La figure A ou la figure B ?", "comparer"),
      T("Encadrer une aire", "Entre … et … carreaux", "encadrer")
    ],
    Q2: [
      T("En tout", "2 km, puis 450 m", "reunir"),
      T("Trouver une partie", "1 L d'eau, on en boit 65 cL", "partie"),
      T("De plus, de moins, l'écart", "3,5 km et 3 100 m : l'écart ?", "comparer"),
      T("Lire une balance", "La masse d'une conserve", "balance")
    ],
    Q2b: [
      T("Deux étapes", "4 km à faire : 1 km, puis 700 m", "deux"),
      T("Le périmètre", "Le tour d'un rectangle", "perimetre")
    ],
    Q10: [
      T("Combien de temps ?", "Le car de St‑Leu à St‑Paul", "duree tableau"),
      T("À quelle heure ça finit ?", "Début 18 h 09, durée 2 h 4 min", "arrivee"),
      T("À quelle heure ça commence ?", "Fin 22 h 59, durée 2 h 6 min", "depart")
    ],
    // Ceinture verte.
    R7: [
      T("Un repère, plusieurs fois", "Un train de 25 voitures de long", "fois"),
      T("Comparer avec un repère", "Le banc de la cour : 2 m ou 20 m ?", "reporte"),
      T("Estimer un calcul", "42 × 73 L est proche de…", "calcul")
    ],
    R9: [
      T("Dire ce qu'on mesure", "Combien pèse le sac de letchis ?", "grandeur"),
      T("Périmètre ou aire ?", "Un cadre autour du tableau", "perim-aire"),
      T("Plus grand, plus lourd ?", "Un sac de chips, une brique de lait", "piege")
    ],
    C9: [
      T("Vers une unité plus petite", "0,038 m = … mm", "petit"),
      T("Vers une unité plus grande", "117 m = … km", "grand"),
      T("Les unités entières", "Dans 42,97 m : … m entiers", "entiere"),
      T("Arrondir à l'unité", "21,47 kg ≈ … kg", "arrondi")
    ],
    C9b: [
      T("En une seule unité", "4 m 5 mm = … m", "somme"),
      T("En deux unités", "6,05 L = … L … mL", "deux"),
      T("Trouver l'intrus", "1 m 60 mm ; 1,06 m ; 1,6 m", "intrus")
    ],
    A1: [
      T("Vers une unité plus petite", "3 m² = … dm²", "petit"),
      T("Vers une unité plus grande", "500 dm² = … m²", "grand"),
      T("Des rangées coloriées", "7 rangées du carré de 1 m²", "rangees")
    ],
    A2: [
      T("Vers une unité plus petite", "5,8 m² = … dm²", "petit zero"),
      T("Vers une unité plus grande", "300 dm² = … m²", "A1.grand")
    ],
    D3: [
      T("Des minutes aux secondes", "3 min 25 s = … s", "min-s"),
      T("Des secondes aux minutes", "170 s = … min … s", "s-min"),
      T("Lire les trois aiguilles", "… h … min … s", "lire")
    ],
    D3b: [
      T("Combien de temps ?", "De 8 h 50 min 27 s à 9 h 1 min 28 s", "duree"),
      T("À quelle heure ça commence ?", "Arrivée 11 h 1 min 38 s, course 7 min 52 s", "depart"),
      T("Des heures aux jours", "120 h = … jours", "jours")
    ],
    Q3: [
      T("Plusieurs fois", "5 fois plus lourd que 600 g", "multiplier", q => q.donnees.plus !== false),
      T("Partager", "1,5 kg de riz en 3 sachets", "diviser multiplier", q => q.donnees.plus !== true && q.donnees.sorte !== "fois"),
      T("Plusieurs fois, puis partager", "5 sacs de 2 kg, puis 4 sachets", "deux"),
      T("Des morceaux dans des planches", "3 planches de 3 m, étagères de 80 cm", "planches")
    ],
    Q4: [
      T("", "3⁄5 d'une piste de 100 m", "fraction decimal")
    ],
    // Ceinture bleue.
    A3: [
      T("Vers une unité plus grande", "105 dm² = … m²", "grand zero", grand),
      T("Vers une unité plus petite", "4,3 m² = … dm²", "grand zero", petit),
      T("Les relations à connaître", "1 dm² est … de 1 m²", "carre centieme")
    ],
    V1: [
      T("Compter les cubes", "Des cubes de 1 cm³", "compter fait"),
      T("Comparer deux volumes", "L'assemblage A ou B ?", "comparer")
    ],
    D4: [
      T("Vers une unité plus petite", "4 jours 19 h = … h", "mult fait"),
      T("Vers des unités plus grandes", "82 mois = … ans … mois", "paquets"),
      T("Comparer deux durées", "62 h ou 3 jours ?", "comparer")
    ],
    D5: [
      T("Des heures décimales aux minutes", "2,25 h = … min", "h-min"),
      T("Des minutes aux heures décimales", "45 min = … h", "min-h"),
      T("Comparer deux durées", "1,75 h ou 1 h 55 min ?", "comparer")
    ],
    Q5: [
      T("Le périmètre", "Le tour d'un tapis", "perimetre"),
      T("L'aire", "La surface de la varangue", "aire carreaux"),
      T("Plusieurs fois", "5 tours d'une piste de 250 m", "fois"),
      T("Partager", "1 L de jus, des verres de 15 cL", "partager")
    ],
    Q6: [
      T("Combien de temps ?", "De 7 h 20 à 8 h 15 : … min", "duree"),
      T("À quelle heure ça finit ?", "Il arrive dans 40 min", "arrivee"),
      T("Une durée, plusieurs fois", "6 h 45 min par jour, 5 jours", "semaine"),
      T("Lire un tableau de trajets", "Le covoiturage le moins cher", "covoit")
    ],
    Q9f: [
      T("Trouver un prix", "Le lait à 2 € le litre : 30 cL", "k-prix"),
      T("Une recette", "500 g de riz pour 4, et pour 12 ?", "k-recette"),
      T("Le moins cher", "1 € les 25 cL ou 3 € le litre ?", "k-cher"),
      T("Combien avec cet argent ?", "5 € le kilo, j'ai 2 €", "k-budget")
    ],
    Q11b: [
      T("Sur un plan", "1 cm représente 10 m", "plan"),
      T("Sur une carte", "1 cm représente 2 km", "carte")
    ],
    // Ceinture violette.
    A4: [
      T("Vers une unité plus petite", "2,31 m² = … dm²", "petit"),
      T("Vers une unité plus grande", "34 ha = … km²", "grand"),
      T("Ranger des aires", "6 dm² ; 60 cm² ; 8 200 mm²", "ranger fait")
    ],
    V2: [
      T("Vers une unité plus petite", "2,9 m³ = … dm³", "petit"),
      T("Vers une unité plus grande", "102 cm³ = … dm³", "grand"),
      T("Plaques, barres et cubes", "Des cubes de 1 dm³ dans 1 m³", "compter vraifaux")
    ],
    V3: [
      T("Volume et contenance", "1 500 cm³ = … L", "pont conv"),
      T("La masse de l'eau", "2 L d'eau pèsent … g", "eau")
    ],
    V4: [
      T("Convertir", "12 hL = … m³", "conv"),
      T("Ranger", "900 mL ; 2 L ; 150 cL", "ranger"),
      T("Choisir l'unité", "Une baignoire : environ 150 …", "objet")
    ],
    Q7: [
      T("Parallélogramme, triangle", "Un triangle : base 40 m, hauteur 25 m", "figure"),
      T("Un carré d'aire connue", "Un carré de 9 a : son périmètre", "carre"),
      T("Une figure à découper", "Un mur et un toit en triangle", "pignon")
    ],
    Q8: [
      T("Le volume d'un pavé", "Une cuve de 1,2 m sur 1 m sur 80 cm", "pave"),
      T("Combien de fois dedans ?", "2,4 L de soupe, des bols de 300 cm³", "seaux"),
      T("La masse de l'eau", "Un bac plein d'eau pèse … kg", "eau")
    ],
    Q11: [
      T("Du plan au vrai", "Un plan au 1/200 : 6 cm", "echelle"),
      T("Du vrai à la carte", "30 km en vrai : … cm", "inverse"),
      T("Une aire sur un plan", "Un carreau : 10 m sur 10 m", "aire")
    ],
    // Ceinture noire.
    D6: [
      T("Des heures décimales aux minutes", "1,75 h = … min", "h-min h-hmin"),
      T("Des minutes aux heures décimales", "66 min = … h", "min-h hmin-h"),
      T("Minutes et secondes", "4,4 min = … s", "secondes"),
      T("Comparer deux durées", "1,8 h ou 1 h 31 min ?", "comparer")
    ],
    G1: [
      T("De m/s à km/h", "7,5 m/s = … km/h", "ms-kmh", q => q.unite === "km/h"),
      T("De km/h à m/s", "270 km/h = … m/s", "kmh-ms ms-kmh", q => q.unite === "m/s"),
      T("Passer par 1 minute ou 1 seconde", "600 m/min = … km/h", "m-min sens"),
      T("Comparer deux vitesses", "15 m/s ou 45 km/h ?", "comparer")
    ],
    P5: [
      T("Vers une unité plus petite", "7 GW = … kW", "petit"),
      T("Vers une unité plus grande", "420 ng = … µg", "grand"),
      T("Le sens des préfixes", "méga ; micro ; giga", "prefixe"),
      T("Problèmes", "700 Mo et 1,3 Go : … Go", "pb comparer")
    ],
    P6: [
      T("Écrire la puissance de 10", "1 MW, en watts", "puiss"),
      T("Retrouver l'unité", "10³ m = 1 …", "prefixe comparer")
    ],
    P6b: [
      T("Changer d'unité", "5 km, en mètres", "mantisse"),
      T("Écrire un grand nombre", "36 000 g = 3,6 × …", "grand"),
      T("Aires et volumes", "1 m³, en cm³", "volume")
    ],
    Q9: [
      T("Une vitesse", "4,5 km/h pendant 40 min", "vitesse debit", q => ["vitesse","vmoy","temps","fois","graphe"].includes(q.donnees.sorte) || q.donnees.type === "q9-piege"),
      T("Un débit", "21 L en 4 min, et en 1 h ?", "debit", q => !["fois","graphe"].includes(q.donnees.sorte)),
      T("Choisir le calcul", "6,5 L aux 100 km, pour 340 km", "calcul")
    ],
    Q9b: [
      T("La masse volumique", "2 000 cm³ à 0,7 g/cm³", "masse"),
      T("Des pouces, des milles", "Un écran de 40 pouces", "pouce"),
      T("Un prix", "4 € le kilo, pour 250 g", "prix")
    ],
    Q9c: [
      T("Trouver une durée", "3 km à 12 km/h : … min", "b-duree"),
      T("Trouver une vitesse", "6 km en 40 min : … km/h", "b-vitesse"),
      T("Comparer deux vitesses", "300 m en 30 s ou 36 km/h ?", "b-rapide"),
      T("Des km par minute aux m/s", "15 km par minute = … m/s", "b-kmmin")
    ],
    Q9d: [
      T("Tout dans la même unité", "24 m² sur 25 cm d'épaisseur", "b-meme"),
      T("Des cm³ aux litres", "Un aquarium : 40, 35 et 20 cm", "b-cm3"),
      T("Des m³ aux litres, aux euros", "Une piscine : 8 m, 4 m, 1,5 m", "b-m3"),
      T("Combien d'objets ?", "Un bac de 8 L, des balles de 20 cm³", "b-objets")
    ],
    Q9e: [
      T("Une consommation", "6 L aux 100 km, 2 € le litre", "b-conso"),
      T("Une masse volumique", "16 m³ à 750 kg par m³", "b-mvvol b-mvmasse"),
      T("Une fuite", "2 gouttes par seconde, en 1 h", "b-fuite")
    ]
  });
  const typesDe = code => TYPES[code] || [];
  // Le numéro du type (à partir de 1) d'une question ; `sorte` : la sorte
  // du générateur. 0 : aucun.
  function numero(code, sorte, question) {
    return typesDe(code).findIndex(t => t.sortes.includes(sorte) && (!t.filtre || t.filtre(question))) + 1;
  }

  // ------------------------------------------------- les questions d'un type
  // Ce que « J'apprends » montre : {n, nom, exemple} ; [] pour une étoile par
  // cœur.
  function types(code) {
    return typesDe(code).map((t, i) => ({n: i + 1, nom: t.nom, exemple: t.exemple}));
  }
  // Le numéro du type d'une question de l'étoile (0 : aucun).
  function typeDe(code, question) {
    const etoile = CARTE.etoile(code);
    if (!etoile || !question) return 0;
    const id = G.sorte(question).id;
    return numero(code, question.code === etoile.etape ? id : `${question.code}.${id}`, question);
  }
  // Le cas d'une question : sa sorte, sa forme ; pour une conversion, le
  // sens, le nombre de rangs et la virgule. Sert à varier, jamais à l'écran.
  function casDe(question) {
    const d = question.donnees || {};
    const facon = `${G.sorte(question).id}|${d.type || ""}${typeof d.sorte === "string" ? `/${d.sorte}` : ""}|${["phrase", "objet"].includes(question.forme) ? "nombre" : question.forme}`;
    if (d.type !== "conv" || typeof question.reponse !== "string") return facon;
    const [de, vers] = [nombre(d.valeur), nombre(question.reponse)];
    if (!(de > 0) || !(vers > 0)) return facon;
    const rang = Math.round(Math.log10(vers / de));
    const virgule = !Number.isInteger(de) || !Number.isInteger(vers);
    return `${facon}|${rang < 0 ? "÷" : "×"}${Math.min(3, Math.abs(rang))}${virgule ? "|virgule" : ""}`;
  }
  // S'entraîner sur UN type : {nom, seules, questions}. Rien que des
  // questions que l'étoile pose déjà, sous une seule sorte, « type » :
  // - avec l'aide, les questions de la leçon (G.lecon), la plus facile
  //   d'abord ;
  // - sans aide, celles de « Je tente » (G.tente), un cas après l'autre, le
  //   plus courant d'abord.
  // `seules` : combien sans aide ; assez pour voir neuf questions sur dix de
  // ce que « Je tente » pose de ce type, 2 au moins, 4 au plus (6 quand
  // l'étoile n'a qu'un type). `exclure` : les questions déjà vues aujourd'hui
  // passent en dernier.
  const SEULES = Object.freeze({moins: 2, plus: 4, unSeul: 6});
  const TIRAGES = 40;
  function leconType(code, n, {graine = 1, exclure = []} = {}) {
    const t = typesDe(code)[n - 1];
    if (!t) return null;
    const base = x => x.cleBase || x.cle;
    const parDegre = (a, b) => a.degre - b.degre;
    const deja = new Set(exclure);
    const cas = new Map();
    const vues = new Set();
    let seulesVues = 0;
    for (let k = 1; k <= TIRAGES && (k <= 12 || seulesVues < 8); k += 1) {
      G.tente(code, {graine: (graine ^ Math.imul(k, 0x9e3779b1)) >>> 0}).forEach(x => {
        if (typeDe(code, x) !== n) return;
        const c = cas.get(casDe(x)) || {fois: 0, questions: []};
        cas.set(casDe(x), c);
        c.fois += 1;
        if (vues.has(base(x))) return;
        vues.add(base(x));
        seulesVues += 1;
        c.questions.push(x);
      });
    }
    const ranges = [...cas.values()].sort((a, b) => b.fois - a.fois);
    ranges.forEach(c => c.questions.sort((a, b) => deja.has(base(a)) - deja.has(base(b))));
    const seules = [];
    const files = ranges.map(c => c.questions.slice());
    while (files.some(f => f.length)) files.forEach(f => { if (f.length) seules.push(f.shift()); });
    const aides = [];
    const aidees = new Set();
    for (let k = 0; k < 4 && !aides.length; k += 1) {
      G.lecon(code, {graine: (graine + Math.imul(k, 0x2c1b3c6d)) >>> 0}).questions.filter(x => typeDe(code, x) === n).sort(parDegre).forEach(x => {
        if (!aidees.has(base(x))) { aidees.add(base(x)); aides.push(x); }
      });
    }
    // (Un type que la leçon n'a pas, un cas rare : la plus facile de « Je
    // tente » passe avec l'aide.)
    const debut = aides.length ? aides[0] : seules.slice().sort(parDegre)[0];
    const total = ranges.reduce((a, c) => a + c.fois, 0);
    let vu = 0;
    let voulues = 0;
    while (voulues < ranges.length && vu < 0.9 * total) { vu += ranges[voulues].fois; voulues += 1; }
    const plus = typesDe(code).length === 1 ? SEULES.unSeul : SEULES.plus;
    const suite = seules.filter(x => debut && base(x) !== base(debut));
    const questions = (debut ? [debut] : []).concat(suite.slice(0, 16));
    // (Une petite liste fermée : les autres questions de la leçon.)
    if (questions.length < 6) aides.slice(1).forEach(x => { if (questions.length < 6 && !questions.some(y => base(y) === base(x))) questions.push(x); });
    return {nom: t.nom, seules: Math.min(plus, Math.max(SEULES.moins, voulues)), questions: questions.map(x => Object.assign(x, {sorteLecon: "type"}))};
  }

  // ------------------------------------------------------ la suite d'un type
  // Une question avec l'aide, puis `seules` questions justes sans aide. Après
  // une erreur, l'aide revient pour une question ; après « Je ne sais pas »
  // ou deux erreurs de suite, l'outil, et le compte repart. Réussi : `seules`
  // justes parmi les `seules + 1` dernières sans aide, la dernière juste. Au
  // bout de MAXIMUM questions, on s'arrête : le type est « à revoir ».
  const MAXIMUM = 12;
  // « Relie » (25/12/2026) : les questions à relier d'une étoile par cœur,
  // celles de « Je tente », travaillées seules. relie : ce qu'on relie, ou
  // null (l'étoile n'en a pas).
  const aRelier = (code, graine) => G.tente(code, {graine}).filter(x => x.forme === "associer");
  function relie(code) {
    const etoile = CARTE.etoile(code);
    if (!etoile || typesDe(code).length) return null;
    const q = aRelier(code, 1)[0];
    if (!q) return null;
    const quoi = q.morceaux.phrase.replace(/^Relie /, "").replace(/\.$/, "");
    return quoi.charAt(0).toUpperCase() + quoi.slice(1);
  }
  function leconRelie(code, n, {graine = 1, exclure = []} = {}) {
    const base = x => x.cleBase || x.cle;
    const deja = new Set(exclure);
    const vues = new Set();
    const questions = [];
    for (let k = 1; k <= 24 && questions.length < 12; k += 1) {
      aRelier(code, (graine ^ Math.imul(k, 0x9e3779b1)) >>> 0).forEach(x => { if (!vues.has(base(x))) { vues.add(base(x)); questions.push(x); } });
    }
    questions.sort((a, b) => deja.has(base(a)) - deja.has(base(b)));
    return {nom: "Relie", seules: SEULES.moins, questions: questions.map(x => Object.assign(x, {sorteLecon: "type"}))};
  }
  function suivreType(reponses, seules) {
    const liste = Array.isArray(reponses) ? reponses.filter(Boolean) : [];
    const objectif = Math.max(1, seules || 1);
    let outil = "outil";
    let erreursDeSuite = 0;
    let sansAide = [];
    liste.forEach(r => {
      const juste = Boolean(r.juste && !r.jnsp);
      if (r.outil === "aucun") sansAide.push(juste);
      if (juste) { erreursDeSuite = 0; outil = "aucun"; return; }
      erreursDeSuite += 1;
      if (r.jnsp || erreursDeSuite >= 2 || r.outil === "outil") { outil = "outil"; sansAide = []; } else outil = "image";
    });
    const justes = sansAide.slice(-(objectif + 1)).filter(Boolean).length;
    const reussi = outil === "aucun" && justes >= objectif;
    return {outil, sorte: "type", reussi, fini: reussi || liste.length >= MAXIMUM, total: liste.length, justes: Math.min(objectif, justes), objectif};
  }
  // Le type que « Continuer » propose : le premier pas encore réussi, un
  // autre que celui qui vient d'être raté s'il y en a un. null : tous
  // réussis. L'élève peut toujours en choisir un autre.
  function typeAProposer(marques, combien, rate = null) {
    const reste = Array.from({length: combien}, (_, i) => i + 1).filter(n => (marques || [])[n - 1] !== "ok");
    return reste.find(n => n !== rate) || reste[0] || null;
  }
  return Object.freeze({TYPES, MAXIMUM, typesDe, numero, types, typeDe, leconType, relie, leconRelie, suivreType, typeAProposer});
});
