/* Défi calcul — « On te montre » qui bouge (23/12/2026).
 *
 * Gwenaël : le dessin se construit devant l'élève, au lieu d'arriver fini.
 * Une seule mécanique pour toutes les étoiles :
 *
 *   etapesDe(image)  les étapes d'un dessin : [{image, phrase, vus}], ou null
 *                    (le dessin reste alors fixe, comme avant). La dernière
 *                    étape est le dessin fini. `vus` : combien de cases du
 *                    calcul, en haut, sont déjà écrites.
 *   monter(...)      montre une étape, avance, revient, rejoue.
 *
 * Les dessins viennent tous de defi_calcul_aides.js : ici, rien ne se
 * dessine. Une pièce nommée (`data-piece`) glisse de sa place d'avant à sa
 * nouvelle place ; une pièce neuve part de la pièce `data-de`, ou apparaît ;
 * une pièce qui change de couleur se retourne sur place.
 */
(function (racine) {
  "use strict";
  const X = "𝑥";
  const enX = n => (Math.abs(n) === 1 ? `${n < 0 ? "−" : ""}${X}` : `${n < 0 ? "−" : ""}${Math.abs(n)}${X}`);
  const ecrit = n => `${n < 0 ? "−" : ""}${Math.abs(n)}`;
  const suite = n => `${n < 0 ? "−" : "+"} ${Math.abs(n)}`;
  const par = n => (n < 0 ? `(${ecrit(n)})` : ecrit(n));
  const avec = (image, plus) => Object.freeze(Object.assign({}, image, {sansLigne: true}, plus));

  // Réduire : les termes dans l'ordre, puis les 𝑥 ensemble et les nombres
  // ensemble, puis les paires qui font 0.
  function reduire(image) {
    const compte = (x, neg) => image.termes.filter(t => t.x === x && t.neg === neg).reduce((n, t) => n + t.nombre, 0);
    const xs = compte(true, false) - compte(true, true);
    const uns = compte(false, false) - compte(false, true);
    const pairesX = Math.min(compte(true, false), compte(true, true));
    const paires1 = Math.min(compte(false, false), compte(false, true));
    const nombres = image.termes.some(t => !t.x);
    const resultat = `${xs ? enX(xs) : ""}${nombres && uns ? (xs ? ` ${suite(uns)}` : ecrit(uns)) : ""}` || "0";
    const combien = nombres ? 2 : 1;
    const zero = pairesX && paires1 ? `${X} et −${X} font 0. 1 et −1 font 0.` : pairesX ? `Une tuile ${X} et une tuile −${X} font 0.` : "Une tuile 1 et une tuile −1 font 0.";
    const etapes = [{image: avec(image, {enOrdre: true}), phrase: "Je pose les tuiles, dans l’ordre du calcul.", vus: 0}];
    const ensemble = nombres ? `Je mets les ${X} ensemble, et les nombres ensemble.` : `Je mets les ${X} ensemble.`;
    if (!pairesX && !paires1) return etapes.concat({image: avec(image), phrase: `${ensemble} Il y a ${resultat}.`, vus: combien});
    return etapes.concat(
      {image: avec(image, {sansPaires: true}), phrase: ensemble, vus: 0},
      {image: avec(image), phrase: `${zero} Il reste ${resultat}.`, vus: combien});
  }

  // Développer : les rangées se remplissent, les 𝑥 puis les nombres. Avec
  // un « − » devant : les rangées d'abord, puis toutes les tuiles se
  // retournent.
  function developper(image) {
    const {a, b, xNeg} = image;
    const k = Math.abs(image.k);
    const sa = xNeg ? -a : a;
    // (`xNeg`, 5(4 − 3𝑥) : les nombres d'abord, comme dans le calcul.)
    const dedans = xNeg ? `${ecrit(b)} − ${enX(a)}` : `${enX(sa)} ${suite(b)}`;
    const rangees = k > 1 ? `${k} rangées de ${dedans}` : `1 rangée de ${dedans}`;
    const vide = {masque: true, donne: false, plein: false};
    if (image.k < 0) {
      const droit = Object.assign({}, vide, {k});
      return [
        {image: avec(image, Object.assign({}, droit, {trouves: []})), phrase: `D’abord sans le − : ${rangees}.`, vus: 0},
        {image: avec(image, Object.assign({}, droit, {trouves: ["c0", "c1"]})), phrase: `Je remplis : ${enX(k * sa)} ${suite(k * b)}.`, vus: 0},
        {image: avec(image), phrase: `Le − change tous les signes : ${enX(-k * sa)} ${suite(-k * b)}.`, vus: 2}
      ];
    }
    const lettres = `avec les ${X} : ${k} × ${xNeg ? `(${enX(sa)})` : enX(sa)} = ${enX(k * sa)}.`;
    const nombres = `avec les nombres : ${k} × ${par(b)} = ${ecrit(k * b)}.`;
    return [
      {image: avec(image, Object.assign({}, vide, {trouves: []})), phrase: `${rangees}.`, vus: 0},
      {image: avec(image, Object.assign({}, vide, {trouves: ["c0"]})), phrase: `Je remplis ${xNeg ? nombres : lettres}`, vus: 1},
      {image: avec(image), phrase: `Puis ${xNeg ? lettres : nombres}`, vus: 2}
    ];
  }

  // Développer deux parenthèses : les bords, puis les 𝑥², les 𝑥, les 1.
  function developperDeux(image) {
    const [a, b] = image.haut;
    const [c, d] = image.gauche;
    const fois = (n, m, unite) => `${unite ? enX(n) : ecrit(n)} × ${unite === 2 ? enX(m) : par(m)}`;
    const etat = vues => avec(image, {masque: true, donne: false, vues});
    return [
      {image: etat(0), phrase: `${enX(c)} ${suite(d)} à gauche, ${enX(a)} ${suite(b)} en haut.`, vus: 0},
      {image: etat(1), phrase: `${fois(c, a, 2)} = ${a * c === 1 ? "" : a * c}${X}².`, vus: 1},
      {image: etat(2), phrase: `Les ${X} ensemble : ${enX(c * b)} ${d * a < 0 ? "−" : "+"} ${enX(Math.abs(d * a))} = ${enX(c * b + d * a)}.`, vus: 2},
      {image: avec(image), phrase: `Les nombres : ${ecrit(d)} × ${par(b)} = ${ecrit(b * d)}.`, vus: 3}
    ];
  }

  // Factoriser : les tuiles en vrac, rangées en k rangées pareilles, puis
  // une rangée se lit en haut.
  function factoriser(image) {
    const {a, b, k} = image;
    return [
      {image: avec(image, {vrac: true}), phrase: `J’ai ${k * a} tuiles ${X} et ${k * Math.abs(b)} tuiles ${b < 0 ? "−1" : "1"}.`, vus: 0},
      {image: avec(image, {masque: true, donne: false, trouves: []}), phrase: `Je les range en ${k} rangées pareilles.`, vus: 0},
      {image: avec(image), phrase: `Dans chaque rangée : ${enX(a)} ${suite(b)}.`, vus: 2}
    ];
  }

  // Les tuiles dans une pile (𝑥 + 𝑥 ou 𝑥 × 𝑥, réduire des 𝑥², factoriser
  // avec 𝑥) : les mêmes gestes, avec des 𝑥² carrés. La dernière étape garde
  // les lignes du dessin que le calcul du haut n'écrit pas déjà.
  function pile(image) {
    const familles = image.blocs.filter(b => b.tuiles).map(b => b.tuiles);
    const {aire} = image.blocs.find(b => b.aire) || {};
    if (!familles.length && !aire) return null;
    const lignes = image.blocs.filter(b => b.ligne && b.ton === "bleu");
    const combien = lignes.length;
    const reste = image.blocs.filter(b => b.ligne && b.ton !== "bleu");
    const fin = image.blocs.filter(b => !lignes.includes(b));
    const avecBlocs = blocs => Object.freeze(Object.assign({}, image, {blocs}));
    const pendant = blocs => avecBlocs(blocs.concat(reste.map(b => Object.assign({}, b, {vide: true}))));
    const terme = (n, nom) => `${n < 0 ? "−" : ""}${Math.abs(n) === 1 ? "" : Math.abs(n)}${nom}`;
    const tuiles = (n, nom) => `${n} tuile${n > 1 ? "s" : ""} ${nom}`;
    if (aire) {
      const {a, b, nom} = aire;
      if (!b) return [
        {image: pendant([{aire: Object.assign({}, aire, {cache: 0, cherche: "dedans"})}]), phrase: `${nom} en haut, ${nom} à gauche.`, vus: 0, cherche: true},
        {image: avecBlocs(fin), phrase: `Dedans, il y a un carré : c’est ${nom}².`, vus: combien}
      ];
      return [
        {image: pendant([{aire: Object.assign({}, aire, {vrac: true})}]), phrase: `J’ai ${tuiles(a, `${nom}²`)} et ${tuiles(Math.abs(b), terme(Math.sign(b), nom))}.`, vus: 0},
        {image: pendant([{aire: Object.assign({}, aire, {cherche: "haut"})}]), phrase: `Je les range en rectangle, avec ${nom} à gauche.`, vus: 0, cherche: true},
        {image: avecBlocs(fin), phrase: `En haut, je lis ${terme(a, nom)} ${suite(b)}.`, vus: combien}
      ];
    }
    const total = f => f.termes.reduce((n, t) => n + (t || 0), 0);
    const nombreDe = f => f.termes.reduce((n, t) => n + Math.abs(t || 0), 0);
    if (familles.length === 1 && nombreDe(familles[0]) < 2) return null;
    const paires = familles.filter(f => f.termes.some(t => t > 0) && f.termes.some(t => t < 0));
    const noms = familles.map(f => f.nom);
    const resultat = familles.map((f, i) => (i ? `${total(f) < 0 ? "−" : "+"} ${terme(Math.abs(total(f)), f.nom)}` : terme(total(f), f.nom))).join(" ");
    const unParUn = familles.length === 1 && familles[0].termes.filter(Boolean).length === 1;
    const etapes = [{image: pendant([{enOrdre: {familles, unParUn}}]), phrase: unParUn ? `Je pose ${tuiles(nombreDe(familles[0]), noms[0])}.` : "Je pose les tuiles, dans l’ordre du calcul.", vus: 0}];
    const ensemble = `Je mets les ${noms.join(" ensemble, et les ")} ensemble.`;
    // (« ensemble » : plus d'écart entre 𝑥 et 3𝑥.)
    const serres = blocs => blocs.map(b => (b.tuiles ? {tuiles: Object.assign({}, b.tuiles, {serre: true})} : b));
    if (!paires.length) return etapes.concat({image: avecBlocs(serres(fin)), phrase: `${ensemble} Il y a ${resultat}.`, vus: combien});
    if (familles.length > 1) etapes.push({image: pendant(familles.map(f => ({tuiles: Object.assign({}, f, {sansPaires: true, serre: true})}))), phrase: ensemble, vus: 0});
    const zero = paires.map(f => (paires.length > 1 ? `${f.nom} et −${f.nom} font 0.` : `Une tuile ${f.nom} et une tuile −${f.nom} font 0.`)).join(" ");
    return etapes.concat({image: avecBlocs(serres(fin)), phrase: `${zero} Il reste ${resultat}.`, vus: combien});
  }

  // Les jetons + et − (les phrases : contrôlées sur 6 400 calculs, dans les
  // tests).
  const signe = n => (n < 0 ? "−" : "+");
  const jetons = n => `${Math.abs(n)} ${Math.abs(n) > 1 ? "jetons" : "jeton"} ${signe(n)}`;
  const desPaires = n => (n > 1 ? `${n} paires` : "1 paire");
  const reste = n => (n ? `Il reste ${jetons(n)}.` : "Il ne reste rien.");
  const pose = (image, film) => Object.freeze(Object.assign({}, image, {film}));
  function ajouterJetons(image) {
    const {a, b} = image;
    const debut = [{image: pose(image, "depart"), phrase: `J’ai ${jetons(a)}.`, vus: 0}];
    if (a * b > 0) return debut.concat({image: pose(image, ""), phrase: `J’ajoute ${jetons(b)}. Que des ${signe(a)} : je les compte tous ensemble.`, vus: 1});
    return debut.concat(
      {image: pose(image, "ajoute"), phrase: `J’ajoute ${jetons(b)}.`, vus: 0},
      {image: pose(image, "paires"), phrase: `Un + et un − font 0. ${desPaires(Math.min(Math.abs(a), Math.abs(b)))} : ça fait 0.`, vus: 0},
      {image: pose(image, ""), phrase: reste(a + b), vus: 1});
  }
  function retirerJetons(image) {
    const {depart, retire, paires} = image;
    const n = Math.abs(retire);
    const dispo = n - paires;
    const suffit = !paires ? "J’en ai assez." : dispo ? `J’en ai seulement ${dispo} : il en manque ${paires}.` : "Je n’en ai pas !";
    return [
      {image: pose(image, "depart"), phrase: `J’ai ${jetons(depart)}.`, vus: 0},
      {image: pose(image, "demande"), phrase: `Je veux retirer ${jetons(retire)}. ${suffit}`, vus: 0},
      ...(paires ? [{image: pose(image, "paires"), phrase: `J’ajoute ${desPaires(paires)}. Une paire vaut 0 : rien ne change.`, vus: 0}] : []),
      {image: pose(image, "retire"), phrase: `${paires ? "Maintenant, je peux retirer" : "Je retire"} ${n > 1 ? `les ${jetons(retire)}` : `le jeton ${signe(retire)}`}.`, vus: 0},
      {image: pose(image, ""), phrase: `${reste(depart - retire)} Donc − (${signe(retire)}${n}), c’est ${signe(-retire)} ${n}.`, vus: 1}
    ];
  }
  // Un produit de deux facteurs, un quotient : les signes d'abord.
  function lesSignes(image) {
    const quotient = Boolean(image.quotient);
    if (image.paquets || (quotient ? false : image.facteurs.length !== 2 || image.facteurs.includes(null))) return null;
    const nombres = quotient ? [image.produit, image.facteurs.find(v => v !== null)] : image.facteurs;
    const n = nombres.filter(v => v < 0).length;
    if (!n) return null;
    const mot = quotient ? "nombre" : "facteur";
    const etat = signes => Object.freeze(Object.assign({}, image, {masque: true, signes}));
    return [
      {image: etat(0), phrase: "Je regarde d’abord les signes.", vus: 0},
      {image: etat(1), phrase: `${n} ${n > 1 ? `${mot}s négatifs` : `${mot} négatif`}, c’est ${n % 2 ? "impair" : "pair"} : le ${quotient ? "quotient" : "produit"} est ${n % 2 ? "négatif" : "positif"}.`, vus: 0},
      {image, phrase: `Je calcule sans les signes : ${image.distance} = ${String(image.grandeur).replace(".", ",")}.${n % 2 ? " Je mets le − devant." : ""}`, vus: 1}
    ];
  }

  // La droite à sauts : « Suivant », et la flèche se trace (« On fait
  // ensemble », modèle 650 + □ = 1 000, 25/12/2026. Gwenaël : toucher 700
  // n'apporte rien quand la phrase dit déjà d'y aller ; on ne touche que ce
  // qui est un geste de maths, dix jetons contre un).
  const espace = n => String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, "\u202f");
  function droiteASauts(image) {
    const {depart, sauts, direct} = image;
    if (sauts.some(s => s.masque || s.vide || s.cache) || (image.inconnues || []).length || Number.isInteger(image.inconnue) || image.boulier || sauts.length > 3) return null;
    const points = [depart];
    sauts.forEach(s => points.push(points[points.length - 1] + s.val));
    if (points.some(p => !Number.isInteger(p) || p < 0)) return null;
    const pas = v => `${v < 0 ? "−" : "+"} ${espace(v)}`;
    const detour = sauts.length === 2 && sauts[0].val * sauts[1].val < 0;
    const etat = film => Object.freeze(Object.assign({}, image, {film, acquis: film === sauts.length ? image.acquis : []}));
    const somme = sauts.length > 1 && !detour ? `${sauts.map(s => espace(s.val)).join(" + ")} = ${espace(sauts.reduce((n, s) => n + s.val, 0))}` : "";
    const plan = !direct || sauts.length < 2 ? "" : detour ? `${pas(direct)}, c’est ${pas(sauts[0].val)}, puis ${pas(sauts[1].val)}. ` : "";
    return points.map((p, i) => {
      const fait = i ? `${espace(points[i - 1])} ${pas(sauts[i - 1].val)} = ${espace(p)}.` : `${plan || `Je pars de ${espace(p)}. `}`.trim();
      const fin = i === sauts.length;
      const conclusion = !fin ? "" : direct ? ` ${pas(direct)}, c’est fait.` : somme ? ` ${sauts[0].val < 0 ? "J’ai reculé" : "J’ai avancé"} de ${somme}.` : "";
      return {image: etat(i), phrase: `${fait}${fin ? conclusion : !i && plan ? "" : ` Je vais ${i ? "" : "d’abord "}à ${espace(points[i + 1])}.`}`, vus: fin ? 9 : 0, seTrace: true};
    });
  }

  // Les autres droites, les tableaux et l'axe du temps, pas à pas : le dessin
  // de l'aide, dont chaque morceau porte son `pas` (defi_calcul_aides.js,
  // « UN DESSIN PAS À PAS »). `vers` : les phrases, une par pas.
  const lu = morceaux => (morceaux || []).map(m => (m.vu !== undefined ? m.vu : m.t)).join("").trim();
  const inconnu = morceaux => (morceaux || []).some(m => m.vu !== undefined);
  const virgule = v => `${v < 0 ? "−" : ""}${String(Math.round(Math.abs(v) * 1e6) / 1e6).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))(?<!,\d*)/g, "\u202f")}`;
  const avecSigne = v => `${v < 0 ? "−" : "+"} ${virgule(Math.abs(v))}`;
  const pasAPas = (image, phrases, autres = () => ({})) => phrases.map((phrase, film) => ({
    image: Object.freeze(Object.assign({}, image, {film}, autres(film))), phrase, vus: film === phrases.length - 1 ? 9 : 0, seTrace: true
  }));
  // (`tout` : le dessin entier, avec ses lignes, pour « À retenir ». Pas à pas,
  // la phrase sous le dessin dit déjà ce que ces lignes écrivent.)
  const pileAPas = (image, blocs, phrases, garder = () => true) => {
    const etapes = pasAPas(Object.assign({}, image, {blocs: blocs.filter(b => !b.ligne || garder(b))}), phrases);
    etapes[etapes.length - 1].tout = image;
    return etapes;
  };
  const sansLignes = () => false;

  function droiteDesRelatifs(image) {
    const {sauts, oppose, n, depart, arrivee, total} = image;
    if (oppose) return pasAPas(image, [
      `Je place ${virgule(n)}.`, `De 0 à ${virgule(n)}, il y a ${virgule(Math.abs(n))} pas.`, `De l’autre côté de 0, ${virgule(Math.abs(n))} pas aussi : ${virgule(-n)}.`
    ]);
    if (!sauts || !sauts.length || sauts.length > 2 || image.dernierSaut) return null;
    const vers = ([a, b]) => `${avecSigne(b - a)} : j’arrive à ${virgule(b)}.`;
    if (image.trouDepart) {
      const [[a, b]] = sauts;
      const saut = image.etiquettes ? image.etiquettes[0] : avecSigne(b - a);
      return pasAPas(image, [
        `J’arrive à ${virgule(b)}. D’où je suis parti ?`, `J’ai fait un saut : ${saut}.`, `Je fais le saut à l’envers : ${virgule(b)} ${avecSigne(a - b)} = ${virgule(a)}.`
      ]);
    }
    if (image.trouSaut) return pasAPas(image, [
      `De ${virgule(depart)} à ${virgule(arrivee)} : quel saut ?`, ...sauts.map(vers),
      image.retire ? `Le saut est ${avecSigne(arrivee - depart)}. Retirer ${virgule(total)} fait le même saut.` : `En tout, le saut est ${avecSigne(total)}.`
    ]);
    const aZero = sauts.length === 2 && sauts[0][1] === 0;
    return pasAPas(image, [
      `Je pars de ${virgule(sauts[0][0])}.${aZero ? " Je vais d’abord à 0." : ""}`,
      ...sauts.map((saut, i) => (i && aZero ? `Il reste ${vers(saut)}` : vers(saut)))
    ]);
  }

  function lesSautsComptes(image) {
    const {fin, pas} = image;
    if (image.parUnite) return null;
    const combien = Math.round(fin / pas);
    const parUnite = Math.round(1000 / pas) / 1000;
    const arrets = [0];
    const phrases = [`Dans ${virgule(fin)}, combien de sauts de ${virgule(pas)} ?`];
    const parUn = Number.isInteger(parUnite) && parUnite > 1 && fin > 1;
    if (parUn) { arrets.push(parUnite); phrases.push(`De 0 à 1, il y a ${parUnite} sauts.`); }
    arrets.push(combien);
    phrases.push(`De 0 à ${virgule(fin)}, il y a ${parUn && Number.isInteger(fin) ? `${fin} fois ${parUnite} sauts : ` : ""}${combien} sauts.`);
    return arrets.map((film, i) => ({image: Object.freeze(Object.assign({}, image, {film, avant: arrets[i - 1] || 0})), phrase: phrases[i], vus: i === arrets.length - 1 ? 9 : 0, seTrace: true}));
  }

  function lesCarres(image) {
    const {n, k} = image;
    return pasAPas(image, [
      `${n} est entre deux carrés : ${k * k} et ${(k + 1) * (k + 1)}.`, `${k * k}, c’est ${k} × ${k}.`,
      `${(k + 1) * (k + 1)}, c’est ${k + 1} × ${k + 1}.`, `√${n} est donc entre ${k} et ${k + 1}.`
    ]);
  }

  function axeDuTemps(image) {
    const {temps} = image.blocs[0];
    const suiteLignes = image.blocs.slice(1);
    if (suiteLignes.some(b => !b.ligne)) return null;
    const nb = temps.bonds.length;
    // (L'heure d'arrivée : montrée dès le début quand on la connaît.)
    const rang = i => (temps.retour ? nb - i : i);
    const instants = temps.instants.map((t, i) => ({t, k: rang(i)})).sort((a, b) => a.k - b.k).map(x => lu(x.t));
    const connue = !inconnu(temps.instants[temps.retour ? 0 : nb]);
    const pas = temps.instants.map((_, i) => (rang(i) === nb && connue ? 0 : rang(i)));
    const bonds = temps.bonds.map((b, i) => Object.assign({}, b, {pas: temps.retour ? nb - i : i + 1}));
    const ordre = [...bonds].sort((a, b) => a.pas - b.pas);
    const total = suiteLignes.map(b => lu(b.ligne)).filter(t => t.includes(" = ")).map(t => ` En tout, ${t.split(" = ").pop()}.`).join("");
    // (Des durées seules, sans heures sous l'axe : bout à bout.)
    const sansHeures = instants.some(t => !t);
    if (sansHeures && (nb < 2 || temps.retour)) return null;
    if (sansHeures) return pileAPas(image, [{temps: Object.assign({}, temps, {pas, bonds})}, ...suiteLignes.map(b => Object.assign({}, b, {pas: nb}))], [
      "Je mets les durées bout à bout.", ...ordre.map((b, i) => `${i ? "Puis" : "D’abord"} ${lu(b.n)}.${i === nb - 1 ? total : ""}`)
    ]);
    return pileAPas(image, [{temps: Object.assign({}, temps, {pas, bonds})}, ...suiteLignes.map(b => Object.assign({}, b, {pas: nb}))], [
      `Je pars de ${instants[0]}. Je vais ${nb > 1 ? "d’abord " : ""}à ${instants[1]}.`,
      ...ordre.map((b, i) => `${temps.retour ? "−" : "+"} ${lu(b.n)} : j’arrive à ${instants[i + 1]}.${i === nb - 1 ? total : ""}`)
    ]);
  }

  // Un tableau (ou deux droites) de proportionnalité : une colonne à la fois.
  function lesColonnes(image) {
    const [bloc, ...lignes] = image.blocs;
    if (lignes.some(b => !b.ligne)) return null;
    const nom = bloc.tableau ? "tableau" : "double";
    const cle = bloc.tableau ? "colonnes" : "points";
    const dessin = bloc[nom];
    const colonnes = dessin[cle];
    const phrases = [nom === "tableau" ? "Je range les nombres dans le tableau." : "Je place les nombres sur les deux droites."];
    let pas = 0;
    let bon = true;
    const rangs = colonnes.map((c, i) => {
      const [h, b] = [inconnu(c.h), inconnu(c.b)];
      if (!h && !b) return [0, 0];
      pas += 1;
      const fl = dessin.fleches.filter(f => f.a === i);
      const [haut, bas] = [fl.find(f => f.haut), fl.find(f => !f.haut)];
      const d = fl.length ? colonnes[fl[0].de] : null;
      if (haut && bas && !h) phrases.push(`En haut, ${lu(haut.op)}. En bas aussi : ${lu(d.b)} ${lu(bas.op)} = ${lu(c.b)}.`);
      else if (h && !b && (bas || haut)) phrases.push(`En bas, ${lu(d.b)} ${lu((bas || haut).op)} = ${lu(c.b)}. En haut aussi : ${lu(d.h)} ${lu((bas || haut).op)} = ${lu(c.h)}.`);
      else {
        const [, , p, q] = lignes.map(l => /^(\S+) = (\S+) \+ (\S+)/.exec(lu(l.ligne))).find(Boolean) || [];
        const de = x => colonnes.find(k => lu(k.h).split(/\s/)[0] === x);
        if (!p || !de(p) || !de(q)) bon = false;
        else phrases.push(`En haut, ${p} + ${q} = ${lu(c.h)}. En bas aussi : ${lu(de(p).b)} + ${lu(de(q).b)} = ${lu(c.b)}.`);
      }
      const dernier = i === colonnes.length - 1;
      return [h || !dernier ? pas : 0, b || !dernier ? pas : 0];
    });
    if (!bon || !pas) return null;
    const colonne = (c, i) => Object.assign({}, c, {pas: rangs[i]});
    const fleches = dessin.fleches.map(f => Object.assign({}, f, {pas: Math.max(...rangs[f.a])}));
    return pileAPas(image, [{[nom]: Object.assign({}, dessin, {[cle]: colonnes.map(colonne), fleches})},
      ...lignes.map(l => Object.assign({}, l, {pas: /passe par 1/.test(lu(l.ligne)) ? 1 : pas}))], phrases);
  }

  // Une droite graduée et ses lignes : arrondir, encadrer, estimer, une
  // distance, un intervalle.
  function laDroiteGraduee(image) {
    const droites = image.blocs.filter(b => b.droite);
    const lignes = image.blocs.filter(b => b.ligne);
    if (droites.length + lignes.length !== image.blocs.length) return null;
    const texte = l => lu(l.ligne).replace(/[.\s]+$/, "");
    const phrase = t => (/[?!]$/.test(t) ? t : `${t}.`);
    // Estimer : un nombre à la fois (`tour`), puis le calcul.
    if (droites.some(b => b.tour !== undefined)) {
      let k = -1;
      return pileAPas(image, image.blocs.map(b => (b.ligne ? Object.assign({}, b, {pas: (k += 1)}) : b)), lignes.map(l => phrase(texte(l))), sansLignes);
    }
    if (droites.length !== 1) return null;
    const {droite} = droites[0];
    const croix = droite.croix || [];
    const reperes = droite.reperes || [];
    const ponts = droite.ponts || [];
    const refaire = (change, pasDesLignes) => {
      let i = -1;
      return image.blocs.map(b => (b.droite ? {droite: Object.assign({}, droite, change)} : Object.assign({}, b, {pas: pasDesLignes[(i += 1)]})));
    };
    const poser = (liste, ...pas) => liste.map((x, i) => Object.assign({}, x, {pas: pas[i]}));
    if (croix.length === 1 && reperes.length === 2 && (droite.pointilles || []).length === 1) {
      const [n, bas, haut, milieu] = [lu(croix[0].nom), lu(reperes[0].nom), lu(reperes[1].nom), lu(droite.pointilles[0].nom)];
      const ecart = croix[0].v - droite.pointilles[0].v;
      const pile = Math.abs(ecart) < 1e-6;
      const choix = pile || ecart > 0 ? haut : bas;
      return pileAPas(image, refaire({pointilles: poser(droite.pointilles, 1)}, lignes.map((_, i) => (i === lignes.length - 1 ? 2 : 1))), [
        `${n} est entre ${bas} et ${haut}.`,
        pile ? `${n} est pile au milieu : je prends le nombre du dessus.` : `Le milieu, c’est ${milieu}. ${n} est ${ecart > 0 ? "après" : "avant"} : il est plus près de ${choix}.`,
        `${n} ≈ ${choix}.`
      ], sansLignes);
    }
    if (croix.length === 1 && reperes.length === 2 && !ponts.length && !droite.pointilles) {
      const [n, a, b] = [lu(croix[0].nom), lu(reperes[0].nom), lu(reperes[1].nom)];
      if (inconnu(reperes[0].nom) && inconnu(reperes[1].nom)) {
        const mots = /Le (\S+) d’avant/.exec(texte(lignes[0] || {ligne: []}));
        if (!mots) return null;
        return pileAPas(image, refaire({reperes: poser(reperes, 1, 2)}, lignes.map(() => 0)), [
          `Je place ${n} entre deux ${mots[1]}s.`, `Le ${mots[1]} d’avant, c’est ${a}.`, `Le ${mots[1]} d’après, c’est ${b}. ${a} < ${n} < ${b}.`
        ], sansLignes);
      }
      if (lignes.length !== 2) return null;
      return pileAPas(image, refaire({croix: poser(croix, 1)}, [0, 1]), [phrase(texte(lignes[0])), `Entre les deux, je peux prendre ${n}.`], sansLignes);
    }
    if (!ponts.length || reperes.length) return null;
    const centre = croix.find(c => c.ton === "orange");
    const bouts = croix.filter(c => c !== centre && c.ton !== "gris");
    const nom = c => lu(c.nom);
    const derniere = lignes.filter(l => l.ton === "bleu").map(texte);
    if (!centre) {
      if (bouts.length !== 2) return null;
      const place = v => virgule(v);
      return pileAPas(image, refaire({ponts: ponts.map(p => Object.assign({}, p, {pas: 1}))}, lignes.map(l => (l.ton === "vert" ? 0 : 2))), [
        `Je place ${nom(bouts[0])} et ${nom(bouts[1])} sur la droite.`,
        ponts.map(p => `De ${place(Math.min(p.de, p.a))} à ${place(Math.max(p.de, p.a))}, il y a ${lu(p.nom)}.`).join(" "),
        `La distance : ${phrase(derniere[0])} Elle n’est jamais négative.`
      ], sansLignes);
    }
    if (bouts.length !== 2 || ponts.length !== 2) return null;
    const [g, d] = [...bouts].sort((a, b) => a.v - b.v);
    if (inconnu(centre.nom)) {
      return pileAPas(image, refaire({
        croix: croix.map(c => Object.assign({}, c, {pas: c === centre ? 1 : 0})), ponts: ponts.map(p => Object.assign({}, p, {pas: 2}))
      }, lignes.map(l => (l.ton !== "bleu" ? 0 : /centre/.test(texte(l)) ? 1 : 2))), [
        `L’intervalle va de ${nom(g)} à ${nom(d)}.`, phrase(derniere[0]), `De ${nom(centre)} à ${nom(d)}, il y a ${lu(ponts[1].nom)} : c’est le rayon.`
      ], sansLignes);
    }
    const parBout = c => (c === g ? 1 : c === d ? 2 : 0);
    const r = lu(ponts[0].nom);
    return pileAPas(image, refaire({
      croix: croix.map(c => Object.assign({}, c, {pas: parBout(c), apresArc: true})), ponts: ponts.map(p => Object.assign({}, p, {pas: Math.min(p.de, p.a) < centre.v ? 1 : 2})), pasCrochets: 2
    }, lignes.map(l => (l.ton === "bleu" ? 2 : 0))), [
      lignes[0].ton === "orange" ? phrase(texte(lignes[0])) : `${phrase(texte(lignes[0]))} Le centre est ${nom(centre)}.`, `Je recule de ${r} : j’arrive à ${nom(g)}.`, `Du centre, j’avance de ${r} : j’arrive à ${nom(d)}.${droite.crochets ? ` L’intervalle est [${nom(g)} ; ${nom(d)}].` : ""}`
    ], l => l.ton === "bleu");
  }

  function pileQuiAvance(image) {
    const [bloc] = image.blocs;
    if (image.masque || image.film) return null;
    if (bloc.temps) return axeDuTemps(image);
    if (bloc.tableau || bloc.double) return lesColonnes(image);
    return image.blocs.some(b => b.droite) ? laDroiteGraduee(image) : null;
  }

  // « Revoir les étapes », dans « À retenir » : les mêmes étapes, sans rien à
  // toucher ; et le dessin fini, à la même taille qu'elles.
  function etapesDuCours(image) {
    const etapes = image ? etapesDe(image) : null;
    if (!etapes || etapes.length < 2 || !(etapes.every(e => e.seTrace) || (image.film && image.sorte === "concret"))) return null;
    const sansTouche = im => Object.freeze(Object.assign({}, im, {blocs: Object.freeze(im.blocs.map(b => (b.schema ? {schema: Object.freeze(Object.assign({}, b.schema, {formes: b.schema.formes.filter(z => !z.touche)}))} : b)))}));
    if (image.film) return {etapes: etapes.map(etape => Object.assign({}, etape, {image: sansTouche(etape.image), phrase: etape.phrase.replace(/ Touche[ -][^.]*\./, "")})), fini: image};
    const derniere = etapes[etapes.length - 1];
    return {etapes, fini: derniere.tout || Object.freeze(Object.assign({}, derniere.image, {fige: true}))};
  }

  function enEtapes(image) {
    if (image && image.outil === "t3-pile" && Array.isArray(image.blocs)) {
      const etapes = pile(image);
      // (`cherche` : une place reste vide, à trouver à l'étape d'après.)
      if (!etapes) return pileQuiAvance(image);
      return etapes.map(({cherche, ...etape}) => Object.assign(etape, {image: Object.freeze(Object.assign({}, etape.image, cherche ? {masque: true, donne: false, trouves: 0} : {masque: false, donne: true}))}));
    }
    if (image && !image.masque && image.outil === "jetons-relatifs") return image.soustraire ? retirerJetons(image) : ajouterJetons(image);
    if (image && !image.masque && image.outil === "facteurs-relatifs") return lesSignes(image);
    if (image && !image.masque && image.outil === "droite-sauts") return droiteASauts(image);
    if (image && !image.masque && image.outil === "droite-relatifs") return droiteDesRelatifs(image);
    if (image && !image.masque && image.outil === "sauts-comptes") return lesSautsComptes(image);
    if (image && !image.masque && image.outil === "droite-carres") return lesCarres(image);
    if (!image || image.outil !== "litteral") return null;
    if (image.sorte === "tuiles" && image.deuxRangs) return reduire(image);
    if (image.sorte === "produit") return developperDeux(image);
    if (image.sorte === "rectangle") return image.mode === "developper" ? developper(image) : image.k > 1 ? factoriser(image) : null;
    return null;
  }
  // (Le calcul écrit avec 𝑎, 𝑦 ou 𝑛 : les phrases aussi, comme le dessin.)
  function etapesDe(image) {
    // (Heures et durées : le noyau dit les étapes, avec les nombres du calcul.)
    if (image && image.film) return image.film;
    const etapes = enEtapes(image);
    if (!etapes || !image.lettre) return etapes;
    return etapes.map(etape => Object.assign({}, etape, {phrase: etape.phrase.split(X).join(image.lettre)}));
  }

  // Un dessin qui se transforme sans pièces à déplacer : l'aiguille tourne, le
  // tour du cadran se déroule. Entre deux étapes, les mêmes nombres changent
  // peu à peu. Rend {duree, image(q)}, ou null.
  function passageDe(de, vers) {
    const bloc = image => (image && Array.isArray(image.blocs) && image.blocs[0]) || {};
    const [a, b] = [bloc(de), bloc(vers)];
    const nom = ["cadran", "cadrans"].find(k => a[k] && b[k]);
    if (!nom) return null;
    const lire = (x, k) => x[nom][k] || 0;
    const changent = ["m", "u", "s", "z"].filter(k => lire(a, k) !== lire(b, k));
    if (!changent.length) return null;
    const duree = changent.includes("u") ? 2200 : changent.includes("m") ? Math.max(1100, 26 * Math.abs(lire(a, "m") - lire(b, "m"))) : 600;
    return {duree, image: q => {
      const doux = q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q);
      const milieu = Object.assign({}, b[nom]);
      changent.forEach(k => { milieu[k] = lire(a, k) + (lire(b, k) - lire(a, k)) * doux; });
      return Object.assign({}, de, {blocs: [{[nom]: milieu}]});
    }};
  }

  // ------------------------------------------------------------ jouer
  const DUREE = 650;
  const DECALAGE = 700;
  const SVG = "http://www.w3.org/2000/svg";

  // `lieu` : l'élément du dessin ; `phrases` : celui des phrases ; `dessiner`
  // (image → texte SVG) ; `ecrire(element, texte)` ; `surEtape({rang, fini,
  // vus})` : la page y accorde ses boutons et le calcul du haut.
  function monter({lieu, phrases, etapes, dessiner, ecrire, surEtape}) {
    const doc = lieu.ownerDocument;
    const calme = racine.matchMedia && racine.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lire = texte => { const boite = doc.createElement("div"); boite.innerHTML = texte; return boite.querySelector("svg"); };
    const vues = etapes.map(etape => lire(dessiner(etape.image)));
    // Une seule taille pour toutes les étapes : rien ne saute.
    const cote = (svg, i) => svg.viewBox.baseVal[i] || Number(svg.getAttribute("viewBox").split(/\s+/)[i === "width" ? 2 : 3]);
    const W = Math.max(...vues.map(v => cote(v, "width")));
    const H = Math.max(...vues.map(v => cote(v, "height")));
    const scene = vues[vues.length - 1].cloneNode(false);
    scene.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const poser = v => {
      const g = doc.createElementNS(SVG, "g");
      g.setAttribute("transform", `translate(${(W - cote(v, "width")) / 2} ${(H - cote(v, "height")) / 2})`);
      [...v.childNodes].forEach(n => g.append(n.cloneNode(true)));
      return g;
    };
    lieu.replaceChildren(scene);
    const lignes = etapes.map(etape => {
      const p = doc.createElement("p");
      p.className = "jap-phrase";
      // Une phrase par ligne ; un calcul ne se coupe pas.
      etape.phrase.match(/[^.!?]+[.!?]/g).forEach(phrase => {
        const span = doc.createElement("span");
        ecrire(span, phrase.trim().replace(/ (?=[+−×=])/g, "\u00a0").replace(/([+−×=]) (?=[\d(−𝑥])/gu, "$1\u00a0"));
        p.append(span, " ");
      });
      return p;
    });
    phrases.replaceChildren(...lignes);

    let rang = -1;
    let mouvements = [];
    let tour = 0;
    const arreter = () => { if (tour) racine.cancelAnimationFrame(tour); tour = 0; mouvements.forEach(m => m.cancel()); mouvements = []; scene.querySelectorAll("[data-ancien]").forEach(e => e.remove()); };
    const animer = (e, images, options) => { mouvements.push(e.animate(images, Object.assign({duration: DUREE, easing: "cubic-bezier(.3,.7,.3,1)", fill: "backwards"}, options))); };
    const places = g => new Map([...g.querySelectorAll("[data-piece]")].map(e => {
      const m = g.transform.baseVal.consolidate().matrix;
      const r = e.querySelector("rect, circle");
      const v = n => Number(r.getAttribute(r.localName === "circle" ? `c${n}` : n));
      return [e.dataset.piece, {e, x: v("x") + m.e, y: v("y") + m.f, dit: e.textContent + r.getAttribute("fill")}];
    }));
    const forme = e => e.outerHTML;

    // (`net` : un schéma prend la place de l'autre d'un coup, sans se mêler.)
    function aller(vers, {bouge: demande = true} = {}) {
      const bouge = demande && !etapes[vers].net;
      arreter();
      const ancien = scene.querySelector("g");
      const neuf = poser(vues[vers]);
      const avant = ancien ? places(ancien) : new Map();
      const passage = ancien && bouge && !calme && racine.requestAnimationFrame ? passageDe(etapes[rang].image, etapes[vers].image) : null;
      rang = vers;
      scene.setAttribute("aria-label", vues[vers].getAttribute("aria-label") || "");
      lignes.forEach((p, i) => { p.classList.toggle("est-la", i === vers); p.setAttribute("aria-hidden", String(i !== vers)); });
      // (`attente` : le temps du geste — la réponse s'écrit après.)
      const dire = attente => {
        // (Ce qui est à toucher dans le dessin fait avancer, au doigt comme
        // au clavier : la page n'a pas besoin de « Suivant ».)
        const cible = neuf.querySelector("[data-touche]");
        if (cible) {
          const avancer = () => { if (rang === vers && rang < etapes.length - 1) aller(rang + 1); };
          cible.setAttribute("role", "button");
          cible.setAttribute("tabindex", "0");
          cible.addEventListener("click", avancer);
          cible.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); avancer(); } });
        }
        surEtape({rang, fini: rang === etapes.length - 1, vus: etapes[rang].vus, attente, aToucher: Boolean(cible)});
      };
      if (!ancien || !bouge || calme || !scene.animate) { scene.replaceChildren(neuf); dire(0); return; }
      // (Le dessin trace lui-même son geste.)
      if (etapes[vers].seTrace) { scene.replaceChildren(neuf); dire(1100); return; }
      if (passage) {
        const depart = racine.performance.now();
        const pas = t => {
          const q = Math.min(1, Math.max(0, (t - depart) / passage.duree));
          scene.replaceChildren(q < 1 ? poser(lire(dessiner(passage.image(q)))) : neuf);
          tour = q < 1 && scene.isConnected ? racine.requestAnimationFrame(pas) : 0;
        };
        pas(depart);
        dire(passage.duree);
        return;
      }
      const apres = places(neuf);
      scene.replaceChildren(neuf);
      // Les pièces neuves partent l'une après l'autre, de gauche à droite et
      // de haut en bas ; en tout, jamais plus de DECALAGE.
      const venues = [...apres].filter(([nom]) => !avant.has(nom)).map(([, p]) => p).sort((p, q) => p.y - q.y || p.x - q.x);
      const pas = Math.min(90, DECALAGE / Math.max(1, venues.length));
      let fin = 0;
      apres.forEach((p, nom) => {
        const de = avant.get(nom);
        const source = de || avant.get(p.e.dataset.de);
        const delai = de ? 0 : venues.indexOf(p) * pas;
        fin = Math.max(fin, delai);
        if (de && de.dit !== p.dit) {
          // Elle se retourne : l'ancienne face se ferme, la nouvelle s'ouvre.
          const face = de.e.cloneNode(true);
          face.removeAttribute("data-piece");
          face.classList.add("dc-face");
          p.e.classList.add("dc-face");
          const place = doc.createElementNS(SVG, "g");
          place.setAttribute("data-ancien", "");
          place.setAttribute("transform", ancien.getAttribute("transform"));
          place.append(face);
          scene.append(place);
          animer(face, [{transform: "scaleY(1)"}, {transform: "scaleY(0)"}], {duration: DUREE / 2, easing: "ease-in", fill: "both"});
          animer(p.e, [{transform: "scaleY(0)"}, {transform: "scaleY(1)"}], {duration: DUREE / 2, delay: DUREE / 2, easing: "ease-out"});
        } else if (source) {
          if (source.x === p.x && source.y === p.y) return;
          const depart = {transform: `translate(${source.x - p.x}px, ${source.y - p.y}px)`};
          if (!de) depart.opacity = 0.2;
          animer(p.e, [depart, {transform: "translate(0px, 0px)", opacity: 1}], {delay: delai});
        } else animer(p.e, [{opacity: 0}, {opacity: 1}], {delay: delai, duration: DUREE / 2});
      });
      // Le reste du dessin (cadres, « = 0 », cases vides) : ce qui est neuf
      // apparaît quand les pièces sont arrivées, ce qui part s'efface.
      const autres = g => [...g.children].filter(e => !e.matches("[data-piece], [data-touche]"));
      const deja = new Set(autres(ancien).map(forme));
      const restent = new Set(autres(neuf).map(forme));
      autres(neuf).filter(e => !deja.has(forme(e))).forEach(e => animer(e, [{opacity: 0}, {opacity: 1}], {delay: fin + DUREE * 0.8, duration: 300}));
      const partis = doc.createElementNS(SVG, "g");
      partis.setAttribute("data-ancien", "");
      partis.setAttribute("transform", ancien.getAttribute("transform"));
      autres(ancien).filter(e => !restent.has(forme(e))).forEach(e => partis.append(e.cloneNode(true)));
      if (partis.childNodes.length) { scene.prepend(partis); animer(partis, [{opacity: 1}, {opacity: 1, offset: 0.7}, {opacity: 0}], {duration: fin + DUREE, easing: "linear", fill: "both"}); }
      // (Le mouvement fini, ce qui servait à le faire s'en va.)
      mouvements.forEach(m => { const reste = m.effect.target.closest("[data-ancien]"); if (reste) m.onfinish = () => reste.remove(); });
      dire(fin + DUREE);
    }
    aller(0, {bouge: false});
    return Object.freeze({
      suivant: () => { if (rang < etapes.length - 1) aller(rang + 1); },
      revenir: () => { if (rang > 0) aller(rang - 1, {bouge: false}); },
      revoir: () => aller(0, {bouge: false}),
      rang: () => rang,
      nombre: etapes.length,
      arreter
    });
  }

  const API = Object.freeze({etapesDe, etapesDuCours, monter});
  if (typeof module === "object" && module.exports) module.exports = API;
  else racine.MATHSGO_DEFI_CALCUL_ANIMATIONS = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
