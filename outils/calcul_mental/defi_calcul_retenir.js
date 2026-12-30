// Défi calcul — les cartes « À retenir » en lignes (lot H, 14/12/2026).
//
// Planches 24 et 25 validées par Gwenaël le 14/12/2026 : à partir de la 5e,
// les cartes « À retenir » étaient devenues des paragraphes (jusqu'à 330
// caractères, deux à quatre exemples à la suite). La règle du lot :
//   - une seule phrase courte, la règle (`phrase`) ;
//   - les exemples en lignes de calcul, comme dans le cahier (`lignes`), sous
//     le dessin — chacun sur sa ligne, d'un seul tenant ;
//   - une ligne `{petit}` : une courte remarque, en petit, à sa place ;
//   - le dessin de l'étoile est gardé quand il est bon ; `image` le remplace
//     seulement pour les cartes montrées sur les planches (les équations
//     résolues avec les flèches sur les côtés, le mur des fractions).
// Du CE1 à la 6e : F10-1 (planche 24), N1-1 (planche 29 du fil des aides) et,
// depuis le lot « les cours » (planche validée par Gwenaël le 23/12/2026), les
// cours trop longs, ceux qui n'avaient que des calculs, sans la règle, et le
// mur des fractions de F6-3. Les autres gardent leur phrase et leur calcul.
//
// Ce fichier est la source des cartes qu'il nomme : la page l'écrit à la
// place de `apprends.bilan` (qui reste dans defi_calcul_core.js pour les
// autres usages et les anciens tests). Une clé absente : la carte d'avant.
(function initDefiCalculRetenir(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MATHSGO_DEFI_CALCUL_RETENIR = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const petit = texte => Object.freeze({petit: texte});

  // Une équation résolue avec les flèches sur les côtés (la même opération
  // des deux côtés, entre deux lignes), comme dans l'aide des calculs
  // (dessin « t3-pile », bloc `fleches`). `etapes` : [gauche, droite] par
  // ligne ; `ops` : l'opération entre deux lignes. La dernière ligne, la
  // solution, est en vert.
  function equation(etapes, ops) {
    const fin = etapes.length - 1;
    return {fleches: {
      lignes: etapes.map(([g, d], i) => (i === fin
        ? {g: [{t: g, cache: 0}], d: [{t: d, cache: 0}]}
        : {g: [{t: g}], d: [{t: d}]})),
      ops: ops.map(op => ({g: op, d: op})),
      signe: "="
    }};
  }
  const equations = (...blocs) => ({outil: "t3-pile", masque: true, fini: true, blocs});

  // Deux barres : le prix de 1 kg et celui de 0,5 kg (le schéma de O2-3).
  const PRIX_DE_1 = equations({schema: {w: 360, h: 112, choix: true, lu: "Deux barres, 1 kg pour 6 €, et 0,5 kg pour 3 €.", formes: [
    {t: [30, 14], m: [{t: "1 kg"}], taille: 15, ancre: "start"}, {r: [30, 20, 300, 34], fond: "bleu"}, {t: [180, 44], m: [{t: "6 €"}]},
    {t: [30, 70], m: [{t: "0,5 kg"}], taille: 15, ancre: "start"}, {r: [30, 76, 150, 34], fond: "orange"}, {t: [105, 100], m: [{t: "3 €"}]}
  ]}});

  // Une vitesse : la distance en une heure, puis en une demi-heure (le
  // tableau du schéma de O8-2). La carte montrait deux robots, 60 et 20.
  const VITESSE = equations({schema: {w: 360, h: 96, choix: true, lu: "Un tableau : 60 minutes, 60 km ; 30 minutes, 30 km.", formes: [
    {t: [4, 25], m: [{t: "durée"}], taille: 17, ancre: "start"}, {t: [4, 43], m: [{t: "(min)"}], taille: 17, ancre: "start"},
    {r: [104, 6, 86, 42], fond: "bleu"}, {t: [147, 34], m: [{t: "60"}], taille: 20}, {r: [190, 6, 86, 42], fond: "bleu"}, {t: [233, 34], m: [{t: "30"}], taille: 20},
    {t: [4, 67], m: [{t: "distance"}], taille: 17, ancre: "start"}, {t: [4, 85], m: [{t: "(km)"}], taille: 17, ancre: "start"},
    {r: [104, 48, 86, 42], fond: "orange"}, {t: [147, 76], m: [{t: "60"}], taille: 20}, {r: [190, 48, 86, 42], fond: "orange"}, {t: [233, 76], m: [{t: "30"}], taille: 20}
  ]}});

  // Le mur des fractions (planche 24 ; couleurs de outils/fractions/
  // mur_fractions.html : tiers lilas, quarts vert, douzièmes cyan). Chaque
  // rang dit ce qu'il vaut : dans la case quand elle est assez grande, sinon
  // par son nom à gauche (règle du 14/12, planche 26b). Rien dans les petites
  // cases.
  function murSvg({rangs, coupe = []}) {
    const encre = "#143451";
    const gauche = 92;
    const largeur = 300;
    const haut = 34;
    const ecrire = (x, y, num, den, taille = 13) => {
      const w = Math.max(String(num).length, String(den).length) * taille * .62 + 4;
      return `<text x="${x.toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${encre}">${num}</text>`
        + `<line x1="${(x - w / 2).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + w / 2).toFixed(1)}" y2="${y.toFixed(1)}" stroke="${encre}" stroke-width="1.6"/>`
        + `<text x="${x.toFixed(1)}" y="${(y + taille).toFixed(1)}" text-anchor="middle" font-size="${taille}" font-weight="800" fill="${encre}">${den}</text>`;
    };
    let s = "";
    rangs.forEach((r, i) => {
      const y = 4 + i * haut;
      const pas = largeur / r.parts;
      for (let k = 0; k < r.parts; k += 1) {
        const x = gauche + k * pas;
        s += `<rect x="${x.toFixed(1)}" y="${y}" width="${pas.toFixed(1)}" height="${haut}" fill="${k < r.colories ? r.couleur : "#fff"}" stroke="${encre}" stroke-width="1.4"/>`;
        if (pas >= 40) s += ecrire(x + pas / 2, y + haut / 2 + 1, 1, r.parts);
      }
      s += `<text x="${gauche - 8}" y="${y + haut / 2 + 5}" text-anchor="end" font-size="14" font-weight="800" fill="#5b7286">${r.nom}</text>`;
    });
    const bas = 4 + rangs.length * haut;
    coupe.forEach(f => {
      const x = gauche + largeur * f;
      s += `<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="${bas + 4}" stroke="#c86a12" stroke-width="2.4" stroke-dasharray="5 3"/>`;
    });
    s += `<rect x="${gauche}" y="4" width="${largeur}" height="${bas - 4}" fill="none" stroke="${encre}" stroke-width="2"/>`;
    const lu = rangs.map(r => `${r.colories} ${r.nom}`).join(", ");
    return `<svg class="dc-mur" viewBox="0 0 ${gauche + largeur + 6} ${bas + 8}" role="img" aria-label="Le mur des fractions : ${lu}.">${s}</svg>`;
  }

  const CARTES = {
    // (Audit du 25/12/2026 : le cours gardait un dessin que Gwenaël a fait
    // enlever des aides. À la place, la ligne de calcul des aides.)
    "M12-1": {phrase: "Je compte en dizaines.", sansDessin: true, lignes: ["240 ÷ 6 = 24 dizaines ÷ 6", "= 4 dizaines = 40"]},
    "D8-2": {phrase: "Je compte en dixièmes.", sansDessin: true, lignes: ["2 × 13,6 = 2 × 136 dixièmes", "= 272 dixièmes = 27,2"]},
    "D8-3": {phrase: "Je compte en dixièmes.", sansDessin: true, lignes: ["13,6 ÷ 2 = 136 dixièmes ÷ 2", "= 68 dixièmes = 6,8"]},
    "D8-4": {phrase: "Je compte en centièmes.", sansDessin: true, lignes: ["2 × 4,35 = 2 × 435 centièmes", "= 870 centièmes = 8,7"]},
    "D8-5": {phrase: "Je compte en centièmes.", sansDessin: true, lignes: ["1,22 ÷ 2 = 122 centièmes ÷ 2", "= 61 centièmes = 0,61"]},
    "D11-1": {phrase: "Je compte en dixièmes.", sansDessin: true, lignes: ["0,4 × 3 = 4 dixièmes × 3", "= 12 dixièmes = 1,2"]},
    "D12-1": {phrase: "Un dixième d’un dixième, c’est un centième.", sansDessin: true, lignes: ["0,4 × 0,3 = 4 dixièmes × 3 dixièmes", "= 12 centièmes = 0,12"]},
    "D14-1": {phrase: "Je compte en dixièmes.", sansDessin: true, lignes: ["1,2 ÷ 3 = 12 dixièmes ÷ 3", "= 4 dixièmes = 0,4"]},

    // (Lot « les étoiles qui manquent », du CE1 à la 6e.)
    "N1-5": {phrase: "Les mêmes parts : je compare combien il y en a.", lignes: [petit("Une seule part : plus on coupe, plus elle est petite."), "1/3 > 1/5", petit("Toutes les parts, c’est 1 :"), "4/4 = 1"]},
    "N1-6": {phrase: "J’écris les deux fractions avec les mêmes parts.", lignes: [petit("Autant de parts : je compare la taille des parts."), "5/12 < 5/8"]},
    "N2-3": {phrase: "J’arrondis comme demandé, puis je calcule.", lignes: ["398 + 204 ≈ 600", petit("Pour une division, je garde le diviseur :"), "305 ÷ 2 ≈ 300 ÷ 2 = 150", petit("Une estimation sert à vérifier un calcul.")]},
    "N1-7": {phrase: "Je compare rang par rang, en partant de la gauche.", lignes: [petit("Un 0 au bout ne change rien :"), "4,7 = 4,70", petit("Le plus long n’est pas toujours le plus grand.")]},
    "M15-2": {phrase: "C’est le plus grand nombre écrit dans les deux listes de diviseurs.", lignes: []},
    "N2-4": {phrase: "Entre deux dixièmes, il y a des centièmes.", lignes: [petit("Encadrer au dixième : le dixième d’avant et le dixième d’après."), "4,3 < 4,37 < 4,4"]},
    "N1-8": {phrase: "1, c’est toutes les parts ; 1/2, c’est la moitié des parts.", lignes: ["1/2 = 9/18, donc 7/18 < 1/2"]},
    // ------------------------------------------------- du CE1 à la 6e
    // Lot « les cours » (23/12/2026). Une phrase de règle, le dessin gardé,
    // les calculs en dessous.
    "F8-2": {phrase: "J’écris 1 en tiers, puis je soustrais.", lignes: ["1 = 3/3", "1 − 2/3 = 3/3 − 2/3 = 1/3"]},
    "M4-7": {phrase: "Je peux changer l’ordre des facteurs.", lignes: ["8 × 7 = 7 × 8 = 56", "9 × 6 = 6 × 9 = 54"]},
    "M5-1": {phrase: "Ces produits sont à connaître par cœur.", lignes: ["60 = 2 × 30 = 3 × 20 = 4 × 15", "60 = 5 × 12 = 6 × 10", "100 = 2 × 50 = 4 × 25 = 5 × 20"]},
    "M5-2": {phrase: "100, c’est 4 fois 25.", lignes: ["100 = 4 × 25", "3 × 25 = 75"]},
    "F1-4": {phrase: "Un centième s’écrit 0,01.", lignes: ["1/100 = 0,01", "7/100 = 0,07"]},
    "F2-1": {phrase: "Un demi, c’est deux quarts.", lignes: ["1/4 + 1/4 = 2/4 = 1/2"]},
    "F1-1": {phrase: "Un dixième s’écrit 0,1.", lignes: ["1/10 = 0,1", "3/10 = 0,3", "9/10 = 0,9"]},
    "F9-2": {phrase: "J’écris 2/3 en sixièmes, puis j’ajoute.", lignes: ["2/3 = 4/6", "2/3 + 5/6 = 4/6 + 5/6 = 9/6"]},
    "F8-3": {phrase: "J’écris 2 en quarts, puis je soustrais.", lignes: ["2 = 8/4", "2 − 1/4 = 8/4 − 1/4 = 7/4"]},
    "F5-2": {phrase: "J’écris l’entier en tiers, puis j’ajoute.", lignes: ["2 = 6/3", "2 + 2/3 = 6/3 + 2/3 = 8/3"]},
    "F5-1": {phrase: "15 cinquièmes font 3 unités ; il reste 2 cinquièmes.", lignes: ["15/5 = 3", "17/5 = 15/5 + 2/5 = 3 + 2/5"]},
    "F2-2": {phrase: "J’écris le demi en quarts.", lignes: ["1/2 = 2/4", "1/2 + 1/4 = 2/4 + 1/4 = 3/4"]},
    "F1-2": {phrase: "J’écris la fraction en centièmes.", lignes: ["3/4 = 75/100 = 0,75"]},
    "F9-3": {phrase: "J’écris 4/7 en vingt-et-unièmes, puis je soustrais.", lignes: ["4/7 − 2/21 = 12/21 − 2/21 = 10/21"]},
    "M12-2": {phrase: "Je décompose 91 en deux multiples de 7.", lignes: ["91 ÷ 7 = 70 ÷ 7 + 21 ÷ 7 = 10 + 3 = 13"]},
    "D10-2": {phrase: "Dix dixièmes font 1 ; un dixième de dixième, c’est un centième.", lignes: ["10 × 0,1 = 1 et 10 × 1/10 = 1", "0,1 × 0,1 = 0,01"]},
    "F1-3": {phrase: "J’écris la fraction en dixièmes.", lignes: ["1/5 = 2/10 = 0,2", "2/5 = 4/10 = 0,4"]},
    "M12-3": {phrase: "Je décompose 264 en deux multiples de 6.", lignes: ["264 ÷ 6 = 240 ÷ 6 + 24 ÷ 6 = 40 + 4 = 44"]},
    "P1-4": {phrase: "50 %, c’est 50 centièmes.", lignes: ["50 % = 50/100 = 1/2", "75 % = 75/100 = 3/4"]},
    // (Le mur du livret, puis les flèches : les mêmes deux fractions.)
    "F6-3": {
      phrase: "Je divise le numérateur et le dénominateur par le même nombre.",
      image: {
        svg: murSvg({rangs: [
          {parts: 3, colories: 2, couleur: "#e9d5ff", nom: "tiers"},
          {parts: 12, colories: 8, couleur: "#99ffff", nom: "douzièmes"}
        ], coupe: [2 / 3]}),
        puis: {outil: "fois-fraction", op: "÷", k: 4, gauche: [8, 12], droite: [2, 3], cache: "dn", montre: true, trouve: false, haut: true, bas: true, trouveHaut: false, trouveBas: false}
      },
      lignes: [petit("La même longueur sur le mur : elles sont égales.")]
    },
    // (Les cours trop longs : la règle seule, un exemple par ligne.)
    "P7-3": {phrase: "Je multiplie, ou je divise, les deux grandeurs par le même nombre.", lignes: ["4 m → 7 € ; 12 m → 21 € (× 3)", "8 kg → 14 € ; 4 kg → 7 € (÷ 2)", petit("Je n’ajoute jamais le même écart.")]},
    "P7-4": {phrase: "Je passe par 1 : ce que vaut une unité.", lignes: ["12 L → 30 € ; 4 L → 10 € (÷ 3)", petit("Je peux aussi ajouter deux colonnes : 2 L → 6 € et 5 L → 15 €."), "7 L → 6 + 15 = 21 €"]},
    "N2-1": {phrase: "Je cherche l’unité la plus proche.", lignes: ["19,7 ≈ 20", petit("Pile au milieu, je prends l’unité du dessus."), "7,5 ≈ 8"]},
    "P7-1": {phrase: "Je multiplie, ou je divise, les deux lignes par le même nombre.", lignes: ["3 kg → 12 € ; 9 kg → 36 € (× 3)", petit("Je n’ajoute jamais le même écart.")]},
    "M15-1": {phrase: "C’est le premier nombre écrit dans les deux listes de multiples.", lignes: [petit("Ce n’est pas toujours le produit : 6 × 8 = 48.")]},
    "D14-3": {phrase: "Je regarde d’abord l’opération.", lignes: ["4,8 + 2,7 = 7,5", "0,6 × 9 = 54 dixièmes = 5,4", "3,25 × 10 = 32,5"]},
    "F11-4": {phrase: "Je cherche ce que vaut une part, puis le tout.", lignes: ["2/5 de □ = 12 ; □ = 30", petit("12, c’est la partie. 25 %, c’est 1/4 : le tout, c’est 4 fois la part.")]},
    "N2-2": {phrase: "Au dixième, je garde un chiffre après la virgule : le nombre le plus proche.", lignes: ["12,96 ≈ 13,0", petit("Pile au milieu, je prends le nombre du dessus."), petit("Au centième, je garde deux chiffres."), "0,876 ≈ 0,88"]},

    // (Planche 24 : le mur des fractions, l'addition et la soustraction.)
    "F10-1": {
      phrase: "Je cherche des fractions égales qui ont le même dénominateur.",
      image: {svg: murSvg({rangs: [
        {parts: 3, colories: 1, couleur: "#e9d5ff", nom: "tiers"},
        {parts: 12, colories: 4, couleur: "#99ffff", nom: "douzièmes"},
        {parts: 4, colories: 1, couleur: "#84cc16", nom: "quarts"}
      ], coupe: [1 / 3, 1 / 4]})},
      lignes: ["1/3 = 4/12 et 1/4 = 3/12", "1/3 + 1/4 = 4/12 + 3/12 = 7/12", "1/3 − 1/4 = 4/12 − 3/12 = 1/12"]
    },

    // (Planche 29 du fil des aides, validée le 14/12 : deux phrases
    // courtes ; le tableau et ses deux lignes bleues portent l'exemple.)
    "N1-1": {phrase: "Je compare rang par rang, en partant de la gauche. Ce n’est pas le plus long qui est le plus grand.", lignes: []},

    // Lot « les mots et le choix de l'opération » (23/12/2026) : quatre mots,
    // quatre opérations ; puis ce que je cherche avant de choisir.
    "O1-1": {phrase: "Chaque mot est le résultat d’une opération.", lignes: ["somme : 12 + 3 = 15", "différence : 12 − 3 = 9", "produit : 12 × 3 = 36"]},
    "O1-2": {phrase: "Le quotient est le résultat d’une division.", lignes: ["quotient : 12 ÷ 3 = 4", petit("Somme : +. Différence : −. Produit : ×.")]},
    "O2-1": {phrase: "Je dessine ce que je connais, puis je cherche le « ? ».", lignes: [petit("Je cherche le total : +. Je cherche une partie ou un écart : −."), petit("Plusieurs paquets égaux : ×. Je partage : ÷.")]},
    "O2-2": {phrase: "D’abord, qui a le plus ? Qui a le moins ?", lignes: [petit("« De plus » ne veut pas toujours dire +."), petit("Léo a 30 billes. Il en a 5 de plus que Zoé."), "Zoé a 30 − 5 = 25 billes"]},

    // ------------------------------------------------------------- la 5e
    "R1-1": {phrase: "Je passe par 0.", lignes: ["4 − 9 = −5", "−3 + 8 = 5"]},
    "R2-1": {phrase: "Un + et un − font 0 : il reste la différence, du signe du plus loin de 0.", lignes: ["5 + (−8) = −3", petit("Deux négatifs : je les ajoute."), "−5 + (−3) = −8"]},
    "N1-2": {phrase: "Sur la droite graduée, le plus à droite est le plus grand.", lignes: ["2 > −7", "−3 > −5, même si 5 > 3"]},
    "R3-1": {phrase: "Soustraire un nombre, c’est ajouter son opposé.", lignes: ["3 − (−4) = 3 + 4 = 7", "−2 − (+6) = −2 + (−6) = −8"]},
    "R2-2": {phrase: "Comme avec les entiers : je passe par 0.", lignes: ["−2,5 + 4 = 1,5", "−1,5 + (−2,3) = −3,8"]},
    "R4-1": {phrase: "Je range les positifs ensemble, les négatifs ensemble.", lignes: [petit("Avec des parenthèses, je les enlève d’abord."), "4 + (−6) − (−3) = 4 − 6 + 3 = 1"]},
    "R4-2": {phrase: "Le nombre que j’ajoute, c’est le saut sur la droite.", lignes: ["−3 + 8 = 5", petit("□ − 7 = −12 : je remonte de 7 depuis −12."), "−5 − 7 = −12", petit("1 − □ = 6 : le saut est + 5, j’enlève son opposé."), "1 − (−5) = 6"]},
    "C2-1": {phrase: "Seulement + et −, ou seulement × et ÷ : de gauche à droite.", lignes: ["20 − 6 − 3 = 14 − 3 = 11"]},
    "C2-2": {phrase: "Le produit se calcule avant l’addition et la soustraction.", lignes: ["30 − 4 × 5 = 30 − 20 = 10"]},
    "C2-3": {phrase: "Le quotient se calcule avant l’addition et la soustraction.", lignes: ["18 − 12 ÷ 4 = 18 − 3 = 15"]},
    "C2-4": {phrase: "Les parenthèses passent avant tout.", lignes: ["(12 + 8) ÷ 4 = 20 ÷ 4 = 5"]},
    "C5-1": {phrase: "Un facteur commun : j’ajoute ou j’enlève les autres facteurs.", lignes: ["17 × 5 + 3 × 5 = 20 × 5 = 100", "8 × 34 − 8 × 4 = 8 × 30 = 240"]},
    // (Lot « heures et durées », 23/12/2026.)
    "H1-1": {phrase: "La grande aiguille fait un tour en 60 minutes.", lignes: ["1 h = 60 min", "une demi-heure = 30 min", "un quart d’heure = 15 min"]},
    "H1-2": {phrase: "Je passe par l’heure pile.", lignes: ["15 h 45 → 16 h : 15 min", "16 h → 16 h 15 : 15 min", "En tout : 30 min"]},
    "H1-3": {phrase: "1 h, c’est 60 min, pas 100.", lignes: ["2 h 20 min = 60 + 60 + 20 = 140 min", "130 min = 2 h 10 min"]},
    "H1-4": {phrase: "Je passe par l’heure pile.", lignes: ["15 h 40 → 16 h : 20 min", "16 h → 16 h 05 : 5 min", "En tout : 25 min"]},
    "H1-5": {phrase: "Je passe par l’heure pile, puis je compte les heures.", lignes: ["8 h 52 → 9 h : 8 min", "9 h → 11 h : 2 h", "11 h → 11 h 37 : 37 min", "En tout : 2 h 45 min"]},
    "H1-6": {phrase: "Les heures d’abord, puis je passe par l’heure pile.", lignes: ["7 h 43 + 1 h = 8 h 43", "8 h 43 + 17 min = 9 h", "9 h + 17 min = 9 h 17"]},
    "H1-7": {phrase: "1 min, c’est 60 s ; 1 h, c’est 3 600 s.", lignes: ["200 s = 3 × 60 s + 20 s = 3 min 20 s", "45 s + 30 s = 75 s = 1 min 15 s"]},
    "H1-8": {phrase: "0,5 h, c’est la moitié d’une heure : 30 min.", lignes: ["0,25 h = 15 min", "0,1 h = 6 min", "1 siècle = 100 ans"]},
    "H1-9": {phrase: "Les heures d’un côté, les minutes de l’autre.", lignes: ["4 × 1 h 20 min = 4 h + 80 min", "80 min = 1 h 20 min", "En tout : 5 h 20 min"]},
    "O1-3": {phrase: "La dernière opération donne son nom au calcul.", lignes: ["7 + 3 × 5 est une somme", "(7 + 3) × 5 est un produit"]},
    "O2-3": {phrase: "Avec des décimaux, je choisis comme avec des nombres entiers.", image: PRIX_DE_1, lignes: [petit("1 kg coûte 6 €."), "0,5 kg coûte 6 × 0,5 = 3 €", petit("0,5 kg coûte 3 €."), "1 kg coûte 3 ÷ 0,5 = 6 €"]},
    // (Lot « les petits problèmes » : une étoile « Problèmes » absente d'ici
    // a la phrase de toutes, defi_calcul_problemes.js.)
    "O3-1": {phrase: "Je me raconte l’histoire, puis je dessine.", lignes: [petit("Je cherche le tout : j’ajoute."), petit("Je cherche une partie, ou un écart : j’enlève."), petit("« De plus » ne veut pas toujours dire +.")]},
    "O3-2": {phrase: "Des parts égales : je multiplie ou je divise.", lignes: [petit("Je cherche le tout : ×."), petit("Je cherche une part, ou combien de parts : ÷."), petit("« 3 fois plus » se dessine avec 3 cases.")]},
    "O3-3": {phrase: "Deux questions à la suite : je trouve d’abord ce qui manque.", lignes: [petit("3 paquets de 6 et 4 à part :"), "3 × 6 = 18", "18 + 4 = 22"]},
    "O4-1": {phrase: "Deux fois plus d’objets, deux fois plus cher.", lignes: [petit("4 cahiers coûtent 6 €."), "8 cahiers : 2 × 6 = 12 €", petit("3 tee-shirts et 2 shorts :"), "3 × 2 = 6 tenues"]},
    "O4-2": {phrase: "J’écris tout dans la même unité.", lignes: ["1 kg = 1 000 g", "1 m = 100 cm", "1 h = 60 min", petit("Une durée : je passe par l’heure pile.")]},
    "O5-1": {phrase: "Je dessine le plus petit, puis l’autre à partir de lui.", lignes: [petit("À deux 30, l’un a 6 de plus :"), "30 − 6 = 24", "24 ÷ 2 = 12", petit("À deux 30, l’un a 4 fois plus : 5 parts."), "30 ÷ 5 = 6"]},
    "O5-2": {phrase: "Je cherche le prix d’un seul, ou un passage facile.", lignes: [petit("3 kg coûtent 12 €."), "1 kg : 12 ÷ 3 = 4 €", "5 kg : 5 × 4 = 20 €"]},
    "O6-1": {phrase: "Je vérifie d’abord : le double coûte-t-il le double ?", lignes: [petit("Oui : je multiplie. Non : je ne peux pas."), petit("L’âge et la taille ne vont pas ensemble."), petit("Un pourcentage :"), "10 % de 60 = 60 ÷ 10 = 6"]},
    "O6-2": {phrase: "Un nom, une barre : le schéma montre l’ordre des calculs.", lignes: [petit("Je dépense 1/4 de 20 €, il reste 3/4 :"), "20 ÷ 4 = 5", "3 × 5 = 15 €"]},
    "O7-1": {phrase: "Je place le départ, puis j’avance ou je recule.", lignes: [petit("Il fait −3 °C, puis 5 °C de plus."), "−3 + 5 = 2", petit("Un écart : je passe par zéro."), "De −3 à 4 : 3 + 4 = 7"]},
    "O7-2": {phrase: "Le nombre qu’on cherche s’appelle 𝑥.", lignes: [petit("Je pense à un nombre, je double, j’ajoute 5 : 17."), "2𝑥 + 5 = 17", "2𝑥 = 12", "𝑥 = 6"]},
    "O8-1": {phrase: "Je nomme 𝑥, j’écris l’égalité, je la résous.", lignes: [petit("8 € l’entrée, puis 3 € le tour, 20 € en tout :"), "3𝑥 + 8 = 20", "3𝑥 = 12", "𝑥 = 4 tours"]},
    "O8-2": {phrase: "La vitesse, c’est la distance en une heure.", image: VITESSE, lignes: ["60 km/h pendant 30 min : 30 km", petit("La moitié du tiers :"), "1/2 × 1/3 = 1/6", petit("Une baisse de 20 % : il reste 80 %.")]},
    "O9-1": {phrase: "Je cherche ce que vaut une part, ou 10 %.", lignes: [petit("20 % d’un prix font 8 € :"), "10 % : 4 €", "100 % : 40 €", petit("Partager 50 en 2 : 3, c’est 5 parts :"), "50 ÷ 5 = 10"]},
    "O1-4": {phrase: "J’écris le calcul avec des signes, et des parenthèses s’il en faut.", lignes: [petit("le produit de 9 par la somme de 2 et de 3"), "9 × (2 + 3) = 45", petit("la somme de 9 et du produit de 2 par 3"), "9 + 2 × 3 = 15"]},
    "X1-1": {phrase: "Le carré d’un nombre, c’est ce nombre multiplié par lui-même.", lignes: ["6² = 6 × 6 = 36"]},
    "X1-2": {phrase: "Pour 11² et 12², je coupe après 10 colonnes.", image: {outil: "carre-quadrille", n: 12, mode: "decomposition"}, lignes: ["9² = 9 × 9 = 81", "12² = 12 × 10 + 12 × 2 = 120 + 24 = 144"]},
    "X1-3": {phrase: "Dans un calcul, la puissance d’abord.", lignes: ["4³ = 4 × 4 × 4 = 64", "3 × 5² = 3 × 25 = 75", "3 × 5² − 7 = 75 − 7 = 68"]},
    "M4-9": {phrase: "Je cherche le nombre dans la table.", lignes: ["42 = 6 × 7", "24 = 3 × 8 = 4 × 6"]},
    "D11-2": {phrase: "Je compte dans le rang.", sansDessin: true, lignes: ["300 × 0,7 = 2 100 dixièmes = 210", "40 × 0,03 = 120 centièmes = 1,2"]},
    "D13-1": {phrase: "× 0,5, c’est prendre la moitié ; × 0,25, le quart.", lignes: ["48 × 0,5 = 48 ÷ 2 = 24", "36 × 0,25 = 36 ÷ 4 = 9"]},
    "D15-1": {phrase: "÷ 0,5 : combien de demis ? ÷ 0,25 : combien de quarts ?", lignes: ["4 ÷ 0,5 = 4 × 2 = 8", "4 ÷ 0,25 = 4 × 4 = 16", "4 ÷ 0,1 = 4 × 10 = 40"]},
    "D15-2": {phrase: "Je compte les deux nombres dans le même rang.", lignes: [petit("1,8, c’est 18 dixièmes ; 0,3, c’est 3 dixièmes."), "1,8 ÷ 0,3 = 18 ÷ 3 = 6"]},
    "D14-2": {phrase: "D’abord, je regarde l’opération.", lignes: [petit("+ et − : les unités avec les unités, les dixièmes avec les dixièmes."), "2,7 + 1,4 = 4,1", petit("× et ÷ : je compte dans le bon rang."), "0,3 × 0,4 = 0,12", "4,8 ÷ 4 = 1,2"]},
    "N1-3": {phrase: "Même dénominateur : je compare les numérateurs.", lignes: [petit("Même numérateur : plus le dénominateur est grand, plus les parts sont petites."), "3/5 > 3/8", petit("Parfois, 1 ou 1/2 suffit :"), "8/3 > 1 et 6/7 < 1, donc 8/3 > 6/7"]},
    "F10-2": {phrase: "Je cherche le premier multiple commun des dénominateurs.", lignes: []},
    "P1-2": {phrase: "Sur la même verticale, c’est le même nombre.", lignes: ["1,4 = 7/5 = 140 %", "175 % = 175/100 = 7/4"]},
    "P2-2": {phrase: "1 %, c’est 1/100 : je divise par 100.", lignes: ["1 % de 600 = 600 ÷ 100 = 6", "4 % de 320 = 4 × 3,2 = 12,8"]},
    // (Planche 25 : seule la phrase raccourcit, le tableau à flèches reste.)
    "P7-2": {phrase: "Je passe par 1 : ce que vaut une unité.", lignes: []},
    "L1-1": {phrase: "Je remplace 𝑥 par le nombre : le × réapparaît, puis les priorités.", lignes: []},
    "L1-2": {phrase: "Je remplace 𝑥, puis le carré d’abord.", lignes: [petit("Pour 𝑥 = 2 :"), "3𝑥² = 3 × 2² = 3 × 4 = 12", "(3𝑥)² = 6² = 36"]},
    // (Planche 24 : les deux équations avec les flèches sur les côtés.)
    "E1-1": {
      phrase: "Je fais la même chose des deux côtés.",
      image: equations(equation([["𝑥 + 7", "12"], ["𝑥", "5"]], ["− 7"]), equation([["4𝑥", "28"], ["𝑥", "7"]], ["÷ 4"])),
      lignes: []
    },
    // (Lot « les étoiles qui manquent », 23/12/2026.)
    "E4-1": {
      phrase: "Je fais l’opération inverse, des deux côtés.",
      image: equations(equation([["𝑥 − 8", "15"], ["𝑥", "23"]], ["+ 8"]), equation([["𝑥 ÷ 3", "5"], ["𝑥", "15"]], ["× 3"])),
      lignes: []
    },
    "E4-2": {
      phrase: "Je n’ai pas besoin de trouver 𝑥 : je fais la même chose des deux côtés.",
      image: equations(equation([["3𝑥", "7"], ["6𝑥", "14"], ["6𝑥 − 1", "13"]], ["× 2", "− 1"])),
      lignes: []
    },
    "L2-1": {phrase: "Les 𝑥 ensemble, les nombres ensemble ; le signe reste avec son terme.", lignes: [petit("𝑥, c’est 1𝑥."), "𝑥 + 4𝑥 = 5𝑥"]},
    "L2-2": {phrase: "Le facteur multiplie chaque terme de la parenthèse.", lignes: ["3(2𝑥 − 5) = 3 × 2𝑥 − 3 × 5 = 6𝑥 − 15"]},
    "L2-3": {phrase: "Je cherche le facteur commun.", lignes: ["6𝑥 + 15 = 3 × 2𝑥 + 3 × 5 = 3(2𝑥 + 5)"]},

    // ------------------------------------------------------------- la 4e
    "R5-1": {phrase: "Même signe : le produit est positif ; signes contraires : il est négatif.", lignes: ["3 × (−5) = −15", "(−7) × (−4) = 28"]},
    "R5-2": {phrase: "Diviser, c’est chercher le facteur manquant : même règle des signes.", lignes: ["28 ÷ (−7) = −4", "−4,8 ÷ 4 = −1,2"]},
    "R5-3": {phrase: "Je compte les facteurs négatifs : pair, positif ; impair, négatif.", lignes: ["(−2) × 3 × (−5) = 30", "4 × (−2) × 5 = −40"]},
    "R6-1": {phrase: "D’abord, je regarde l’opération.", lignes: [petit("+ et − : les jetons."), "−7 + (−4) = −11", petit("× et ÷ : je compte les négatifs."), "−6 × (−4) = 24"]},
    "R6-2": {phrase: "Les mêmes priorités qu’avec les nombres positifs.", lignes: ["−24 ÷ 4 + 9 = −6 + 9 = 3"]},
    "R8-1": {phrase: "× et ÷ d’abord, puis + et − de gauche à droite.", lignes: []},
    "F7-1": {phrase: "Je simplifie par le facteur commun.", lignes: [petit("3 et 7 ne sont pas dans une même table : 3/7 est irréductible.")]},
    // (Planche 25.)
    "F12-1": {phrase: "Je multiplie les numérateurs entre eux, et les dénominateurs entre eux.", lignes: ["3 × 5/4 = (3 × 5)/4 = 15/4", petit("Le même facteur au numérateur et au dénominateur : je simplifie avant."), petit("Un facteur négatif : le produit est négatif.")]},
    "F12-2": {phrase: "Je simplifie par les facteurs communs, puis je multiplie ce qui reste.", lignes: ["3/4 de 2/9 = 3/4 × 2/9 = 1/6"]},
    "F13-1": {phrase: "L’inverse d’un nombre : multiplié par lui, il donne 1.", lignes: ["3/4 × 4/3 = 1", "0,4 × 5/2 = 2/5 × 5/2 = 1"]},
    "F13-2": {phrase: "Diviser par 1/4, c’est chercher combien de quarts.", lignes: [petit("3/5 = 6/10 : dans 3/5, il y a 6 dixièmes.")]},
    "F13-3": {phrase: "Diviser par une fraction, c’est multiplier par son inverse.", lignes: ["5/6 ÷ 10/9 = 5/6 × 9/10 = 3/4"]},
    "F15-1": {phrase: "Les mêmes priorités qu’avec les entiers.", lignes: ["(1/2 + 1/4) × 2/5 = 3/4 × 2/5 = 3/10"]},
    "F15-2": {phrase: "D’abord, je regarde l’opération.", lignes: [petit("× : au numérateur et au dénominateur. ÷ : je multiplie par l’inverse."), "5/8 ÷ 3/4 = 5/8 × 4/3 = 5/6"]},
    "N1-4": {phrase: "Je mets au même dénominateur, puis je compare les numérateurs.", lignes: [petit("Avec des puissances de 10, j’écris les nombres en entier."), "3 × 10⁴ = 30 000 > 4 × 10³ = 4 000"]},
    "X2-1": {phrase: "L’exposant compte les facteurs.", lignes: ["3 × 3 × 3 × 3 = 3⁴ = 81", petit("2⁵, ce n’est pas 2 × 5."), "5¹ = 5 et 5⁰ = 1"]},
    "X2-2": {phrase: "Avec la parenthèse, l’exposant touche le nombre négatif.", lignes: ["−4² = −(4 × 4) = −16", "(−2)³ = (−2) × (−2) × (−2) = −8"]},
    "X7-1": {phrase: "Même nombre : je compte tous les facteurs.", lignes: [petit("Un nombre seul compte pour un facteur."), "3 × 3² × 3⁴ = 3⁷"]},
    "X7-2": {phrase: "Même exposant : je multiplie les nombres, l’exposant ne change pas.", lignes: []},
    "X4-1": {phrase: "10ⁿ, c’est 1 suivi de n zéros.", lignes: ["10⁴ = 10 000", "3 × 10⁴ = 30 000"]},
    "X4-2": {phrase: "× 10ⁿ : chaque chiffre glisse de n rangs vers la gauche.", lignes: ["3,2 × 10³ = 3 200", "1 200 = 1,2 × 10³"]},
    "X3-1": {phrase: "√81, c’est le nombre positif qui, multiplié par lui-même, donne 81.", lignes: ["√81 = 9 car 9 × 9 = 81", petit("Ce n’est pas la moitié.")]},
    "X3-2": {phrase: "Je cherche les deux carrés qui se suivent autour du nombre.", lignes: ["25 < 30 < 36", "5 < √30 < 6"]},
    "P3-1": {phrase: "10 %, c’est diviser par 10 ; 5 %, la moitié de 10 %.", lignes: ["15 % de 30 = 3 + 1,5 = 4,5", petit("Avec 1 % : 1 % de 300 = 3."), "12 % de 300 = 12 × 3 = 36"]},
    "P3-2": {phrase: "Je compte combien de cases de 10 % il faut.", lignes: []},
    "P4-1": {phrase: "Une hausse, je l’ajoute à 100 % ; une baisse, je l’enlève.", lignes: ["100 % + 15 % = 115 % → × 1,15", "× 1,3 = 130 % → hausse de 30 %"]},
    "P4-2": {phrase: "J’ajoute le pourcentage, ou je multiplie d’un coup.", lignes: ["60 × 1,25 = 75"]},
    "P4-3": {phrase: "J’enlève le pourcentage, ou je multiplie par ce qui reste.", lignes: ["120 × 0,25 = 30"]},
    "P3-3": {phrase: "Deux fractions égales : je passe par la fraction simple.", lignes: []},
    "L1-3": {phrase: "Je remplace 𝑥 par le nombre négatif, entre parenthèses.", lignes: ["(−4)² = (−4) × (−4) = 16"]},
    // (Planche 24 : les flèches, comme dans l'aide des calculs de l'étoile.)
    "E1-2": {
      phrase: "Je défais d’abord le + 5, puis le × 3.",
      image: equations(equation([["3𝑥 + 5", "20"], ["3𝑥", "15"], ["𝑥", "5"]], ["− 5", "÷ 3"])),
      lignes: []
    },
    "E1-3": {
      phrase: "J’enlève les mêmes 𝑥 des deux côtés.",
      image: equations(equation([["5𝑥", "2𝑥 + 12"], ["3𝑥", "12"], ["𝑥", "4"]], ["− 2𝑥", "÷ 3"])),
      lignes: []
    },
    "L2-6": {phrase: "Le signe reste avec son terme ; 𝑥 et −𝑥 font 0.", lignes: ["3𝑥 − 7𝑥 = −4𝑥"]},
    "L2-4": {phrase: "Je multiplie les nombres, puis les 𝑥 : 𝑥 × 𝑥 = 𝑥².", lignes: ["4 × 5𝑥 = 20𝑥", petit("Une somme n’est pas un produit :"), "3𝑥 + 5𝑥 = 8𝑥"]},
    "L2-5": {phrase: "Le facteur multiplie chaque terme, avec son signe.", lignes: ["−3(2𝑥 − 5) = −6𝑥 + 15", petit("Un − devant la parenthèse change tous les signes :"), "−(4𝑥 − 9) = −4𝑥 + 9"]},

    // (Lot « les étoiles qui manquent », 23/12/2026.)
    "L5-1": {phrase: "𝑥 + 𝑥, je compte les 𝑥 ; 𝑥 × 𝑥, c’est un carré.", dessinSeul: true, lignes: ["𝑥 + 𝑥 = 2𝑥", "𝑥 × 𝑥 = 𝑥²", petit("Avec 𝑥 = 5 : 5 + 5 = 10, mais 5 × 5 = 25.")]},
    "L5-2": {phrase: "Les 𝑥² ensemble, les 𝑥 ensemble.", lignes: ["2𝑥² − 3𝑥 + 𝑥² = 3𝑥² − 3𝑥", petit("𝑥², c’est 1𝑥².")]},
    "L5-3": {phrase: "𝑥 est dans les deux termes : je le mets en facteur.", lignes: ["𝑥² − 5𝑥 = 𝑥 × 𝑥 − 5 × 𝑥 = 𝑥(𝑥 − 5)", petit("Un 𝑥 tout seul laisse 1 :"), "𝑥² − 𝑥 = 𝑥(𝑥 − 1)"]},

    // ------------------------------------------------------------- la 3e
    "M14-1": {phrase: "Je casse jusqu’aux nombres premiers, puis je compte les facteurs.", lignes: [petit("1 n’est pas un nombre premier.")]},
    "F7-2": {phrase: "Je simplifie par les facteurs premiers communs.", lignes: [petit("Il ne reste plus de facteur commun : la fraction est irréductible.")]},
    "F15-3": {phrase: "D’abord le signe, puis je calcule comme en 4e.", lignes: [petit("× et ÷ : deux négatifs, positif ; un seul, négatif."), "(−2/5) × (−15/4) = 3/2"]},
    "X5-1": {phrase: "Un exposant négatif, c’est 1 divisé par la puissance.", lignes: ["10⁻³ = 1/10³ = 0,001", "7⁰ = 1"]},
    "X7-3": {phrase: "En fraction, je simplifie autant de facteurs au numérateur qu’au dénominateur.", lignes: ["3⁸ ÷ 3³ = 3⁵", "3⁴ × 3⁻⁶ = 3⁴ ÷ 3⁶ = 3⁻²", "15⁴ ÷ 5⁴ = 3⁴"]},
    "X5-2": {phrase: "× 10⁻ⁿ, c’est ÷ 10ⁿ ; ÷ 10⁻ⁿ, c’est × 10ⁿ.", lignes: ["10⁴ × 10⁻⁶ = 10⁻²", "10⁶ ÷ 10⁻² = 10⁸"]},
    "C2-5": {phrase: "Les puissances d’abord, puis les mêmes priorités.", lignes: []},
    "X6-1": {phrase: "Le nombre devant × 10 va de 1 à 10, 10 exclu.", lignes: ["0,00084 = 8,4 × 10⁻⁴"]},
    "X6-2": {phrase: "Les nombres ensemble, les puissances de 10 ensemble.", lignes: ["(5 × 10⁴) × (6 × 10²) = 30 × 10⁶ = 3 × 10⁷"]},
    // (Planche 25 : les deux exemples avec les flèches sur les côtés.)
    "E1-4": {
      phrase: "Je fais la même chose des deux côtés.",
      image: equations(equation([["−6𝑥", "42"], ["𝑥", "−7"]], ["÷ (−6)"]), equation([["8 − 2𝑥", "20"], ["−2𝑥", "12"], ["𝑥", "−6"]], ["− 8", "÷ (−2)"])),
      lignes: [petit("Positif ÷ négatif : négatif.")]
    },
    "E3-1": {phrase: "Je fais la même chose des deux côtés.", lignes: [petit("𝑥 des deux côtés : je développe d’abord."), "2(𝑥 + 5) = 𝑥 + 14", "2𝑥 + 10 = 𝑥 + 14", "𝑥 = 4"]},
    // (dessinSeul : la ligne sous le dessin redit la phrase, le cours la laisse.)
    "E4-3": {phrase: "Je divise par un nombre négatif : le sens change.", dessinSeul: true, lignes: [petit("Par un nombre positif, il ne change pas :"), "5𝑥 ⩾ 35 : 𝑥 ⩾ 7"]},
    "E1-6": {phrase: "Un produit est nul quand un de ses facteurs est nul.", lignes: ["(𝑥 + 5)(𝑥 − 2) = 0 : 𝑥 = −5 ou 𝑥 = 2"]},
    "E1-5": {phrase: "Deux nombres ont le même carré : 𝑥² = a donne 𝑥 = √a ou 𝑥 = −√a.", lignes: ["𝑥² = 49 : 𝑥 = 7 ou 𝑥 = −7", "𝑥² = −4 : aucune solution", petit("Pourquoi deux ? Je factorise :"), "𝑥² − 49 = (𝑥 − 7)(𝑥 + 7) = 0"]},
    "L1-4": {phrase: "Je remplace 𝑥 par le nombre, entre parenthèses.", lignes: ["(−3)² − (−3) = 9 + 3 = 12", "(−2)³ = (−2) × (−2) × (−2) = −8"]},
    "L2-9": {phrase: "Je cherche le facteur commun : le tableau à l’envers.", lignes: [petit("Un − devant une parenthèse change le signe de chaque terme."), "−(3𝑥 + 8) = −3𝑥 − 8"]},
    "L2-7": {phrase: "Un produit dans chaque case, puis les 𝑥 ensemble.", lignes: ["(𝑥 + 2)(𝑥 + 5) = 𝑥² + 7𝑥 + 10", "(𝑥 − 6)(𝑥 + 2) = 𝑥² − 4𝑥 − 12"]},
    "L4-1": {phrase: "Je développe chaque parenthèse avec son signe, puis je range.", lignes: ["−(6 − 𝑥) = −6 + 𝑥"]},
    "C5-2": {phrase: "Le tableau à quatre cases marche aussi avec des nombres.", lignes: ["39² = (40 − 1)² = 1 600 − 80 + 1 = 1 521", "52² − 48² = (52 − 48) × (52 + 48) = 400"]},
    "L2-8": {phrase: "Un carré, c’est la parenthèse fois elle-même.", lignes: ["(2𝑥 − 3)² = 4𝑥² − 12𝑥 + 9", "(𝑥 − 7)(𝑥 + 7) = 𝑥² − 49", petit("À l’envers :"), "𝑥² − 8𝑥 + 16 = (𝑥 − 4)²"]},
    "L2-10": {phrase: "Les nombres se divisent, les 𝑥 se comptent.", lignes: ["20𝑥⁵ ÷ (4𝑥³) = 5𝑥²"]},
    "P4-4": {phrase: "Je divise par le départ, jamais par l’arrivée.", lignes: [petit("De 80 à 68, il manque 12 :"), "12/80 = 15/100 = 15 %"]},
    "P5-1": {phrase: "Je compte les parts, puis ce que vaut une part.", lignes: []},
    "P8-1": {phrase: "Un ratio ne change pas si je multiplie ou divise ses deux nombres.", lignes: [petit("En 2 : 5, la 2e part a 3 cases de plus."), petit("En 3 : 5, la 1re part, c’est 3 sur 8 du total.")]},

    // ------------------------------------------------------- la seconde
    "X8-1": {phrase: "Une puissance d’une puissance : je multiplie les exposants.", lignes: ["(3⁻²)³ = 3⁻⁶"]},
    "X8-2": {phrase: "Une règle après l’autre.", lignes: ["(3⁵ × 3⁻²)/3⁴ = 3³/3⁴ = 3⁻¹", "(2/3)⁻² = (3/2)² = 9/4"]},
    "X9-1": {phrase: "√a × √b = √(a × b)", lignes: ["√50 ÷ √2 = √25 = 5", "(3√2)² = 3² × 2 = 18", petit("Une racine n’est jamais négative.")]},
    "X9-2": {phrase: "Je sors le plus grand carré qui divise le nombre.", dessinSeul: true, lignes: [petit("Le plus grand carré : 72 = 36 × 2."), "√72 = √36 × √2 = 6√2", petit("À l’envers :"), "3√5 = √9 × √5 = √45"]},
    "X9-3": {phrase: "Les identités marchent aussi avec des racines : (√a)² = a.", lignes: ["(√5 − 2)(√5 + 2) = 5 − 4 = 1", "(1 + √3)² = 1 + 2√3 + 3 = 4 + 2√3", "2√3(√3 + 1) = 6 + 2√3"]},
    "R7-1": {phrase: "|a − b|, c’est la distance entre a et b.", lignes: ["|−3 − 5| = 8", "|𝑥 − 2| = 5 : 𝑥 = −3 ou 𝑥 = 7"]},
    "R7-2": {phrase: "|𝑥 − c| ⩽ r : 𝑥 est à r de c au plus.", lignes: ["|𝑥 − 3| ⩽ 2 : 𝑥 ∈ [1 ; 5]", petit("𝑥 + 4, c’est 𝑥 − (−4) : le centre est −4.")]},
    "G1-1": {phrase: "Milieu : la moyenne des coordonnées ; vecteur AB⃗ : arrivée − départ.", lignes: ["A(−4 ; 7), B(6 ; −3) : milieu (1 ; 2)", "AB⃗ : (6 − (−4) ; −3 − 7) = (10 ; −10)"]},
    "G1-2": {phrase: "Coordonnée par coordonnée ; det(u⃗, v⃗) = 𝑥𝑦′ − 𝑦𝑥′.", lignes: ["u⃗(2 ; −1), v⃗(1 ; 2) : 3u⃗ − v⃗ = (6 − 1 ; −3 − 2) = (5 ; −5)", "det(u⃗, v⃗) = 2 × 2 − (−1) × 1 = 5", petit("det = 0 : les vecteurs sont colinéaires.")]},
    "G1-3": {phrase: "AB² = (écart des 𝑥)² + (écart des 𝑦)², comme Pythagore.", lignes: ["A(1 ; 2), B(4 ; 6) : AB² = 3² + 4² = 25", "AB = √25 = 5"]},
    "G1-4": {phrase: "Le coefficient directeur (la pente) : ce que 𝑦 monte quand 𝑥 avance de 1.", lignes: ["A(1 ; 2), B(3 ; 12) : m = (12 − 2)/(3 − 1) = 5", petit("Puis p : 2 = 5 × 1 + p, donc p = −3."), "(AB) : 𝑦 = 5𝑥 − 3"]},
    "E2-1": {phrase: "Je garde les 𝑥 du côté où il y en a le plus.", lignes: [petit("Quand la division ne tombe pas juste, la fraction est la réponse :"), "3𝑥 = 4 : 𝑥 = 4/3", "2𝑥 = −3 : 𝑥 = −3/2"]},
    "E2-2": {phrase: "La lettre au dénominateur : je retourne la division en multiplication.", lignes: []},
    "E2-3": {phrase: "Je divise par un négatif : le sens se retourne.", lignes: []},
    "E2-4": {phrase: "Je remplace ce que je connais, puis c’est une équation.", lignes: []},
    "E2-5": {phrase: "𝑥² = a : 𝑥 = −√a ou 𝑥 = √a, puis je sors le carré.", lignes: ["𝑥² = 12 : 𝑥 = −2√3 ou 𝑥 = 2√3", petit("𝑥² − 5 = 3 : d’abord 𝑥² = 8.")]},
    "L3-1": {phrase: "Pour factoriser, je cherche deux carrés, puis je vérifie le milieu.", lignes: ["25𝑥² − 16 = (5𝑥 − 4)(5𝑥 + 4)"]},
    "L3-2": {phrase: "Le même dénominateur, comme avec des nombres.", lignes: ["𝑥/4 + 𝑥/6 = (5/12)𝑥", "𝑥 + 𝑥/3 = (4/3)𝑥"]},
    "L3-3": {phrase: "Le même dénominateur, puis j’ajoute ou je soustrais les numérateurs.", lignes: ["2 + 3/𝑥 = 2𝑥/𝑥 + 3/𝑥 = (2𝑥 + 3)/𝑥", "2/𝑥 + 1/(3𝑥) = 6/(3𝑥) + 1/(3𝑥) = 7/(3𝑥)"]},
    "P6-1": {phrase: "Le taux global : le second pourcentage se prend sur la nouvelle valeur.", lignes: []},
    "P6-2": {phrase: "Pour revenir, je compte les parts de la nouvelle valeur.", lignes: [petit("Après −50 %, je double : +100 %.")]},
    "P6-3": {phrase: "Les parts du départ : je cherche ce que vaut une part.", lignes: []},
    "P6-4": {phrase: "Un pourcentage de pourcentage : une part d’une part.", lignes: ["20 % de 40 % = 8 %", petit("À l’envers : 10 sur 40, c’est 25 sur 100."), "25 % de 40 % = 10 %"]},

    // ------------------------------------------------------- la première
    "S1-1": {phrase: "Arithmétique : j’ajoute r à chaque saut ; de u₂ à u₆, 4 sauts.", lignes: ["u₀ = 7 ; r = 3 : u₁₀ = 7 + 10 × 3 = 37", petit("Depuis u₁ : 9 sauts jusqu’à u₁₀, pas 10."), "u₂ = 9 ; u₆ = 21 : r = 12 ÷ 4 = 3"]},
    "S1-2": {phrase: "Géométrique : je multiplie par q à chaque saut.", lignes: ["u₀ = 3 ; q = 2 : u₄ = 3 × 2⁴ = 48", "u₁ = 4 ; u₂ = 12 : q = 12 ÷ 4 = 3", petit("q = 1/2 : je divise par 2 à chaque saut.")]},
    "S1-3": {phrase: "Un terme fabrique le suivant : un saut à la fois.", lignes: ["u₀ = 2 ; uₙ₊₁ = 3uₙ − 1", "u₁ = 3 × 2 − 1 = 5", "u₂ = 3 × 5 − 1 = 14", petit("Avec n : pour u₁, n vaut 0.")]},
    "S1-4": {phrase: "Une somme qui avance d’un même pas : (premier + dernier) × nombre de termes ÷ 2.", lignes: ["1 + 2 + … + 20 = 21 × 20 ÷ 2 = 210", petit("Géométrique : j’ajoute terme à terme."), "1 + 2 + 4 + 8 + 16 = 31"]},
    "Q1-1": {phrase: "Δ = b² − 4ac, avec les signes de a, b et c.", lignes: ["𝑥² − 5𝑥 + 6 : Δ = 25 − 24 = 1", "−𝑥² + 4𝑥 − 4 : Δ = 16 − 16 = 0", petit("Δ < 0 : pas de racine ; Δ > 0 : deux.")]},
    "Q1-2": {phrase: "Les racines : (−b − √Δ) ÷ (2a) et (−b + √Δ) ÷ (2a).", lignes: ["𝑥² − 𝑥 − 6 = 0 : Δ = 25", "𝑥 = (1 − 5) ÷ 2 = −2 ou 𝑥 = (1 + 5) ÷ 2 = 3"]},
    "Q1-3": {phrase: "La somme des racines vaut −b ÷ a, leur produit c ÷ a.", lignes: ["𝑥² − 7𝑥 + 10 = 0, une racine 2 : l’autre 10 ÷ 2 = 5", "racines 3 et 4 : 𝑥² − 7𝑥 + 12"]},
    "Q1-4": {phrase: "Avec les racines 𝑥₁ et 𝑥₂ : a𝑥² + b𝑥 + c = a(𝑥 − 𝑥₁)(𝑥 − 𝑥₂).", lignes: ["𝑥² + 𝑥 − 12 : racines −4 et 3", "𝑥² + 𝑥 − 12 = (𝑥 + 4)(𝑥 − 3)"]},
    "Q1-5": {phrase: "La moitié du nombre devant 𝑥 va dans la parenthèse, avec son signe.", lignes: ["𝑥² + 6𝑥 + 5 = (𝑥 + 3)² − 4", petit("La parabole 𝑦 = a(𝑥 − α)² + β a pour sommet (α ; β)."), "parabole 𝑦 = (𝑥 + 3)² − 4 : sommet (−3 ; −4)"]},
    "V1-1": {phrase: "Le taux de variation : ce qui monte ÷ ce qui avance, la pente de la sécante.", lignes: ["f(𝑥) = 𝑥² ; entre 2 et 4 : (16 − 4) ÷ 2 = 6", petit("Un écart de 1 : la différence suffit.")]},
    "V1-2": {phrase: "L’exposant descend devant, puis il perd 1.", lignes: ["(𝑥⁴)′ = 4𝑥³ ; (2𝑥³)′ = 6𝑥²", "(3/𝑥)′ = −3/𝑥²", petit("(√𝑥)′ = 1/(2√𝑥)")]},
    "V1-3": {phrase: "Un polynôme : je dérive terme à terme ; le nombre seul disparaît.", lignes: ["(2𝑥³ − 𝑥² + 7)′ = 6𝑥² − 2𝑥 + 0"]},
    "V1-4": {phrase: "f ′(a) : je dérive d’abord, puis je remplace 𝑥 par a.", lignes: ["f(𝑥) = 𝑥² − 5𝑥 : f ′(𝑥) = 2𝑥 − 5", "f ′(3) = 6 − 5 = 1"]},
    "V1-5": {phrase: "(uv)′ = u′v + uv′ ; (1/v)′ = −v′/v² ; (u/v)′ = (u′v − uv′)/v².", lignes: ["(𝑥(𝑥 + 2))′ = 1 × (𝑥 + 2) + 𝑥 × 1 = 2𝑥 + 2", petit("Le signe − du quotient : toujours devant uv′.")]},
    "V1-6": {phrase: "La tangente en a : 𝑦 = f ′(a)(𝑥 − a) + f(a).", lignes: ["f(1) = 2, f ′(1) = 3 : 𝑦 = 3(𝑥 − 1) + 2 = 3𝑥 − 1", petit("Je développe : le nombre seul est f(a) − a × f ′(a).")]},
    "V2-1": {phrase: "× : j’ajoute les exposants ; ÷ : je les soustrais ; puissance : je multiplie.", lignes: ["e² × e⁴ = e⁶ ; e⁷ ÷ e² = e⁵", "(e³)² = e⁶", petit("Si e^(a) = e^(b), alors a = b.")]},
    "V2-2": {phrase: "(e^(k𝑥))′ = k e^(k𝑥) : le nombre devant 𝑥 descend.", lignes: ["(4e^(3𝑥))′ = 12e^(3𝑥)", petit("(e^(𝑥))′ = e^(𝑥) : elle est sa propre dérivée.")]},
    // (Lot « la première », partie C.)
    "T1-1": {phrase: "π, c’est 180° : je simplifie la fraction de 180.", lignes: ["45° = 45/180 de π = π/4", "7π/6 = 7 × 30° = 210°"]},
    "T1-2": {phrase: "De 0 à π/2, le sinus monte et le cosinus descend.", lignes: ["sin : 0, 1/2, √2/2, √3/2, 1", "cos : 1, √3/2, √2/2, 1/2, 0", petit("pour 0, π/6, π/4, π/3, π/2")]},
    "T1-3": {phrase: "La même ombre que l’angle du premier quart, au signe près.", lignes: [petit("3π/4 regarde π/4 :"), "cos(3π/4) = −√2/2", petit("À gauche, le cosinus est négatif ; en bas, le sinus.")]},
    "W1-1": {phrase: "u⃗(𝑥 ; 𝑦) · v⃗(𝑥′ ; 𝑦′) = 𝑥𝑥′ + 𝑦𝑦′.", lignes: ["u⃗(1 ; 2) · v⃗(3 ; −4) = 3 − 8 = −5", petit("‖u⃗‖² = 𝑥² + 𝑦² ; orthogonaux : u⃗ · v⃗ = 0.")]},
    "W1-2": {phrase: "u⃗ · v⃗ = ‖u⃗‖ × ‖v⃗‖ × cos(angle).", lignes: ["2 × 6 × cos(π/3) = 2 × 6 × 1/2 = 6", "‖u⃗ + v⃗‖² = ‖u⃗‖² + 2 u⃗ · v⃗ + ‖v⃗‖²"]},
    "W1-3": {phrase: "(𝑥 − a)² + (𝑦 − b)² = r² : le centre (a ; b), le rayon r.", lignes: ["(𝑥 − 1)² + (𝑦 + 5)² = 9 : centre (1 ; −5), rayon 3", petit("𝑦 + 5, c’est 𝑦 − (−5).")]},
    "P9-1": {phrase: "D’abord, où est la case : au départ, au taux, à l’arrivée ?", lignes: ["+20 % : × 1,2 ; −20 % : × 0,8", "□ × 1,2 = 48 : □ = 48 ÷ 1,2 = 40", petit("Le taux : l’écart divisé par le départ.")]}
  };
  // Les étoiles à savoir par cœur (Gwenaël, 25/12/2026 : « tu n'as pas mis
  // toutes les sommes […] c'est comme ça, tout est à retenir », puis « il va
  // falloir que tu le fasses pour toute l'appli ») : la carte dit la règle en
  // une ligne, jamais « je les sais par cœur », et montre TOUS les faits.
  Object.assign(CARTES, {
    "A1-1": {phrase: "Je peux changer l’ordre.", lignes: ["3 + 2 = 5 et 2 + 3 = 5"]},
    "A1-4": {phrase: "Je peux changer l’ordre.", lignes: ["4 + 3 = 7 et 3 + 4 = 7"]},
    "A1-5": {phrase: "Je peux changer l’ordre.", lignes: ["6 + 3 = 9 et 3 + 6 = 9"]},
    "A1-6": {phrase: "Je peux changer l’ordre.", lignes: ["3 + 7 = 10 et 7 + 3 = 10"]},
    "A1-7": {phrase: "Deux nombres qui se suivent : je passe par le double.", lignes: ["7 + 8 = 7 + 7 + 1 = 15"]},
    "M1-5": {phrase: "Le double, c’est 2 fois le nombre.", lignes: ["double de 75 = 75 + 75 = 150"]},
    "M1-6": {phrase: "La moitié, c’est une des deux parts égales.", lignes: ["moitié de 1 200 = 600"]},
    "M1-12": {phrase: "Le double, c’est 2 fois le nombre.", lignes: ["double de 150 = 300"]},
    "M1-13": {phrase: "La moitié, c’est une des deux parts égales.", lignes: ["moitié de 150 = 75"]},
    "M1-14": {sansDessin: true, phrase: "La moitié défait le double.", lignes: ["double de 15 = 30", "moitié de 30 = 15"]}
  });
  Object.values(CARTES).forEach(c => { Object.freeze(c.lignes); Object.freeze(c); });
  // Tous les faits. `groupes` : des colonnes de paires, chaque somme dans les
  // deux sens. `coeur` : les tableaux et les listes de « Ma carte à
  // apprendre » (CORE.carteParCoeur). Les autres étoiles par cœur gardent leur
  // carte : la règle suffit (10 + 6, 7/10 = 0,7), ou elle écrit déjà tout (les
  // tables, 60 et 100, les durées).
  const paires = (s, plus = 1) => Array.from({length: Math.floor(s / 2) - plus + 1}, (_, i) => [s - plus - i, plus + i]);
  const presque = (...grands) => grands.map(n => [n, n - 1]);
  const FAITS = {
    "A1-1": {groupes: [[paires(2), paires(4)], [paires(3), paires(5)]]},
    "A1-4": {groupes: [[paires(5), paires(6)], [paires(7)]]},
    "A1-5": {groupes: [[paires(6), paires(8)], [paires(7), paires(9)]]},
    "A1-6": {groupes: [[paires(10, 0)]]},
    "A1-7": {groupes: [[[[6, 6], [7, 7], [8, 8], [9, 9]]], [presque(6, 7, 8, 9)]]}
  };
  ["A1-8", "A1-9", "M1-1", "M1-2", "M1-5", "M1-6", "M1-7", "M1-8", "M1-10", "M1-11", "M1-12", "M1-13", "M5-2", "D8-1", "P1-4", "X1-1", "X1-2", "X3-1"]
    .forEach(cle => { FAITS[cle] = {coeur: true}; });
  // (Le premier bloc de la carte seulement : le reste se retrouve, ou se lit
  // déjà au-dessus. Trop de fractions, elles deviendraient illisibles.)
  ["M4-7", "F2-1", "F2-2", "D10-2"].forEach(cle => { FAITS[cle] = {coeur: true, blocs: 1}; });
  FAITS["M1-14"] = {coeur: true, blocs: 6};
  FAITS["H1-1"] = {liste: ["trois quarts d’heure = 45 min", "1 h = 2 demi-heures", "1 h = 4 quarts d’heure", "1 jour = 24 h"], colonnes: 1};
  FAITS["F1-2"] = {liste: ["1/2 = 0,5", "1/4 = 0,25", "3/4 = 0,75", "3/2 = 1,5", "4/2 = 2", "5/2 = 2,5", "7/2 = 3,5", "9/2 = 4,5", "1/1\u202f000 = 0,001"], colonnes: 3};
  FAITS["F1-3"] = {liste: ["1/5 = 0,2", "2/5 = 0,4", "3/5 = 0,6", "4/5 = 0,8", "6/5 = 1,2", "7/5 = 1,4", "8/5 = 1,6", "9/5 = 1,8"], colonnes: 2};
  const faits = cle => FAITS[cle] || null;

  // (Lot « les étoiles qui manquent » : dans ces étoiles, un calcul sur quatre
  // s'écrit avec 𝑎, 𝑦 ou 𝑛 ; le cours garde 𝑥 et le dit. La même liste que
  // ETOILES_A_LETTRE, defi_calcul_core.js.)
  const UNE_AUTRE_LETTRE = petit("Une autre lettre, c’est pareil.");
  const A_LETTRE = new Set(["L1-3", "E1-2", "E1-3", "L2-6", "L2-4", "L2-5", "L5-2", "L5-3", "E1-4", "E3-1", "E4-3", "E1-6", "E1-5", "L1-4", "L2-9", "L2-7", "L4-1", "L2-8", "L2-10",
    "E2-1", "E2-2", "E2-3", "E2-5", "L3-1", "L3-2", "L3-3"]);
  const carte = cle => (A_LETTRE.has(cle) && CARTES[cle] ? Object.assign({}, CARTES[cle], {lignes: [...CARTES[cle].lignes, UNE_AUTRE_LETTRE]}) : CARTES[cle] || null);
  return Object.freeze({CARTES: Object.freeze(CARTES), FAITS: Object.freeze(FAITS), carte, faits, murSvg});
});
