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
      {image: avec(image), phrase: `Dans chaque rangée : ${enX(a)} ${suite(b)}.`, vus: image.ligne ? image.ligne.filter(m => typeof m === "object").length : 2}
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
    const etat = signes => Object.freeze(Object.assign({}, image, {masque: true, signes, place: true}));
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
    // (Gwenaël, 25/12/2026 : un nombre n'apparaît que lorsque la flèche arrive
    // dessus. L'arrivée est là dès le début quand l'énoncé la donne : 540 + □ = 700. Dans 56 − 2 = □, on la cherche.)
    const cherchee = (image.acquis || []).includes(sauts.length);
    const etat = film => Object.freeze(Object.assign({}, image, {film, arriveeConnue: !cherchee, acquis: film === sauts.length ? image.acquis : []}));
    const mot = v => `${v < 0 ? "j’enlève" : "j’ajoute"} ${espace(v)}`;
    if (direct && detour) {
      const trop = Math.abs(sauts[1].val);
      return [`${espace(direct)}, c’est ${espace(sauts[0].val)} − ${trop}.`,
        `${majuscule(mot(sauts[0].val))} : ${espace(depart)} ${pas(sauts[0].val)} = ${espace(points[1])}.`,
        `C’est ${trop} de trop, donc ${mot(sauts[1].val)} : ${espace(points[1])} ${pas(sauts[1].val)} = ${espace(points[2])}.`
      ].map((phrase, i) => ({image: etat(i), phrase, vus: i === 2 ? 9 : 0, seTrace: true}));
    }
    const somme = sauts.length > 1 ? `${sauts.map(s => espace(s.val)).join(" + ")} = ${espace(sauts.reduce((n, s) => n + s.val, 0))}` : "";
    return points.map((p, i) => {
      const fait = i ? `${espace(points[i - 1])} ${pas(sauts[i - 1].val)} = ${espace(p)}.` : `Je pars de ${espace(p)}.`;
      const fin = i === sauts.length;
      const conclusion = !fin ? "" : direct && cherchee ? ` ${pas(direct)}, c’est fait.` : somme ? ` ${sauts[0].val < 0 ? "J’ai reculé" : "J’ai avancé"} de ${somme}.` : "";
      const suite = cherchee ? ` ${majuscule(fin ? "" : mot(sauts[i].val))}.` : ` Je vais ${i ? "" : "d’abord "}à ${espace(points[i + 1])}.`;
      return {image: etat(i), phrase: `${fait}${fin ? conclusion : suite}`, vus: fin ? 9 : 0, seTrace: true};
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
      image.retire ? `Le saut est ${avecSigne(arrivee - depart)}. Soustraire ${virgule(total)} fait le même saut.` : `En tout, le saut est ${avecSigne(total)}.`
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


  // ------------------------------------------------- le dessin se dévoile
  // (« On fait ensemble », 25/12/2026.) Les dessins qui n'ont rien à déplacer :
  // le dessin de l'aide, entier, se montre morceau par morceau, dans l'ordre où
  // l'on calcule. `rangs(boites)` : pour chaque trait, case ou texte du dessin,
  // l'étape où il arrive, d'après sa place (`x`, `y` : son milieu ; `x1`…`y2` :
  // ses bords ; `texte` ; `type`). Plus loin que la dernière : jamais montré.
  // `dit` : une phrase vide ; la page y met la phrase de la méthode.
  const devoile = (image, phrases, rangs, images = []) => {
    const etapes = phrases.map((phrase, k) => ({image: images[k] || image, phrase, vus: k === phrases.length - 1 ? 9 : 0, seTrace: true, devoile: k, rangs}));
    etapes[etapes.length - 1].tout = image;
    return etapes;
  };
  const chaque = regle => boites => boites.map(regle);
  const somme = liste => liste.reduce((t, v) => t + v, 0);
  const rond = v => Math.round(v * 1e6) / 1e6;
  const et = liste => (liste.length > 1 ? `${liste.slice(0, -1).join(", ")} et ${liste[liste.length - 1]}` : String(liste[0]));
  const fraction = (n, d) => `${n}/${d}`;
  const majuscule = t => t.replace(/^[a-zà-ÿ]/, l => l.toUpperCase());
  const textesDe = boites => boites.filter(b => b.type === "text");
  // Les rangées du dessin : les morceaux qui se chevauchent en hauteur.
  const rangees = boites => {
    const bandes = [];
    boites.filter(b => b.y2 - b.y1 > 1).sort((a, b) => a.y1 - b.y1).forEach(b => {
      const bande = bandes[bandes.length - 1];
      if (bande && b.y1 < bande.y2 - 2) { bande.y2 = Math.max(bande.y2, b.y2); bande.boites.push(b); } else bandes.push({y1: b.y1, y2: b.y2, boites: [b]});
    });
    return bandes;
  };
  const bandeDe = (bandes, b) => { const k = bandes.findIndex(x => b.y <= x.y2 + 1); return k < 0 ? bandes.length - 1 : k; };

  const RANGS = Object.freeze({milliers: 1000, centaines: 100, dizaines: 10, "dixièmes": 0.1, "centièmes": 0.01, "millièmes": 0.001});
  const valeurDe = t => Number(String(t).replace(/[\s\u202f\u00a0]/g, "").replace(",", ".").replace("−", "-"));
  const enRangs = p => { const k = Math.round(Math.log10(p)); return k === 1 ? "d’un rang" : `de ${k} rangs`; };

  const DEVOILER = {
    // Double, moitié : la barre coupée en deux morceaux.
    barres(im) {
      if (!im.morceaux) return null;
      const {n, morceaux: m} = im;
      const v = virgule;
      const plus = liste => liste.map(v).join(" + ");
      if (m.length === 1) {
        return im.sorte === "moitie" ? devoile(im, [`Je coupe ${v(n)} en deux parts égales.`, `Une moitié, c’est ${v(n / 2)}.`], chaque(b => (b.y < 97 ? 0 : 1)))
          : devoile(im, [`Deux fois ${v(n)}.`, `${v(n)} + ${v(n)} = ${v(2 * n)}.`], chaque(b => (b.y < 95 ? 0 : 1)));
      }
      const coupe = `${v(n)}, c’est ${plus(m)}.`;
      if (im.sorte === "moitie") {
        return devoile(im, [coupe, m.map(x => `La moitié de ${v(x)}, c’est ${v(x / 2)}.`).join(" "), `Une moitié : ${plus(m.map(x => x / 2))} = ${v(n / 2)}.`],
          chaque(b => (b.y < 97 ? 0 : b.y < 143 ? 1 : 2)));
      }
      return devoile(im, [`Deux fois ${v(n)}. ${coupe}`, "Je mets côte à côte les morceaux pareils.", m.map(x => `${v(x)} + ${v(x)} = ${v(2 * x)}.`).join(" "), `En tout : ${plus(m.map(x => 2 * x))} = ${v(2 * n)}.`],
        chaque(b => (b.y < 95 ? 0 : b.y < 143 ? 1 : b.y < 189 ? 2 : 3)));
    },
    bande(im) {
      const {table: t, cherche: c} = im;
      const cinq = c > 5;
      const phrases = [`Je cherche ${c} × ${t} : je compte de ${t} en ${t}.`];
      if (cinq) phrases.push(`5 × ${t} = ${5 * t}.`, `Encore ${c - 5} fois ${t} : ${c} × ${t} = ${c * t}.`);
      else phrases.push(`${c} fois ${t} : ${c} × ${t} = ${c * t}.`);
      return devoile(im, phrases, boites => {
        // (Onze cases sur une ligne, ou deux lignes au téléphone.)
        const cases = boites.filter(b => b.type === "rect");
        return boites.map(b => {
          // (Les cases, et « 3×6 » au-dessus : là depuis le début.)
          if (b.type === "rect" || b.texte.includes("×")) return 0;
          const dedans = cases.findIndex(c0 => b.x > c0.x1 && b.x < c0.x2 && b.y > c0.y1 && b.y < c0.y2);
          // (Dessous : le saut qui part de la case d'avant.)
          const ligne = Math.max(...cases.filter(c0 => c0.y2 < b.y + 1).map(c0 => c0.y1));
          const k = dedans >= 0 ? dedans : cases.findLastIndex(c0 => c0.y1 === ligne && c0.x < b.x) + 1;
          return k === 0 ? 0 : k > c ? 9 : !cinq || k <= 5 ? 1 : 2;
        });
      });
    },
    points(im) {
      const {rangees: n, parRangee: p} = im;
      return devoile(im, [`Une colonne : ${p} point${p > 1 ? "s" : ""}.`, `Je compte de ${p} en ${p} : ${n > 4 ? `${p}, ${2 * p}, ${3 * p}… jusqu’à ${n * p}` : Array.from({length: n}, (_, i) => (i + 1) * p).join(", ")}.`, `${n} fois ${p}, c’est ${n * p}.`], boites => {
        const ronds = boites.filter(b => b.type === "circle");
        const premier = Math.min(...ronds.map(b => b.x));
        const [haut, bas] = [Math.min(...ronds.map(b => b.y)), Math.max(...ronds.map(b => b.y))];
        const largeur = ronds[0].x2 - ronds[0].x1 + 8;
        return boites.map(b => {
          // (Les points d'un paquet, et le trait qui l'entoure.)
          if (b.y1 > haut - 12 && b.y2 < bas + 12 && b.x2 - b.x1 < largeur && b.x > premier - 1) return b.x < premier + 1 ? 0 : 1;
          return b.x < premier - 12 && b.x2 < premier ? 0 : 2;
        });
      });
    },
    "tableau-fleches"(im) {
      if (im.masque) {
        // (« 0,01 × □ = 1 » : les deux nombres sont donnés, on cherche la flèche.)
        const [de, a] = [im.depart, im.arrivee].map(virgule);
        const saut = im.arrivee > im.depart ? im.arrivee / im.depart : im.depart / im.arrivee;
        return devoile(im, [`J’écris ${de} et ${a} dans le tableau.`, `Le 1 ${im.arrivee > im.depart ? "monte" : "descend"} ${enRangs(saut)} : ${im.operation} ${virgule(im.p)}.`],
          chaque(b => (b.x > 230 || (b.type === "line" && b.y1 > 80 && b.y2 < 124) ? 1 : 0)));
      }
      const monte = im.operation === "×";
      const chiffres = String(Math.abs(im.arrivee)).includes("e") ? "" : virgule(im.arrivee);
      const arrivee = chiffres.replace(/[^\d]/g, "");
      const ajoute = /0/.test(arrivee);
      const p = virgule(im.p);
      const signes = im.etiquette && im.etiquette !== `${im.operation} ${p}` ? (/^1$|^1,0*$/.test(virgule(im.depart)) ? `${im.etiquette} : c` : `${im.etiquette}, c’est ${im.operation} ${p} : c`) : `${im.operation} ${p} : c`;
      const phrases = [`${im.debut ? `${im.debut} ` : ""}J’écris ${virgule(im.depart)} dans le tableau.`, `${signes}haque chiffre ${monte ? "monte" : "descend"} ${enRangs(im.p)}.`];
      if (ajoute) phrases.push(`J’écris les 0 : ${chiffres}.`);
      // (« 70 × □ = 210 », « 1 = 10 × 1/□ » : le tableau ne montre pas le
      // nombre cherché, la dernière phrase le dit.)
      if (im.conclusion) phrases[phrases.length - 1] += ` ${im.conclusion}`;
      // (« 10⁴ = □ » : la réponse ne se dit pas avant que les chiffres bougent.)
      return devoile(im, phrases, boites => {
        const bas = Math.min(...boites.filter(b => b.type === "rect" && b.y1 > 118).map(b => b.y1), 1e4);
        return boites.map(b => (b.y1 < bas - 6 && b.y < 84 ? 0 : b.y1 < bas - 2 || b.type === "rect" ? 1 : b.type === "text" && b.texte !== "0" ? 1 : 2));
      });
    },
    rectangle(im) {
      const {a, b} = im;
      if (im.retire) {
        const [r, e] = [im.rond, im.enleve];
        return devoile(im, [`${b}, c’est ${r} − ${e}.`, `Je calcule avec ${r} : ${a} × ${r} = ${virgule(a * r)}.`, e === 1 ? `C’est une fois ${a} de trop : je soustrais ${a}.` : `C’est ${e} fois ${a} de trop : je soustrais ${virgule(a * e)}.`, `${virgule(a * r)} − ${virgule(a * e)} = ${virgule(a * b)}.`],
          chaque(x => (x.y > 170 ? 3 : x.type === "text" && x.y < 50 && x.x < 432 ? 0 : x.x > 432 ? 2 : x.y1 > 60 && x.x2 - x.x1 < 140 && x.x1 > 72 && x.x2 - x.x1 > 8 ? 1 : 0)));
      }
      const m = im.morceaux;
      return devoile(im, [`${b}, c’est ${m.map(virgule).join(" + ")} : je coupe le rectangle.`, ...m.map(v => `${virgule(v)} × ${a} = ${virgule(v * a)}.`), `En tout : ${m.map(v => virgule(v * a)).join(" + ")} = ${virgule(a * b)}.`], boites => {
        const cadre = boites.filter(x => x.type === "rect" && x.y1 < 48);
        const bas = Math.max(...cadre.map(x => x.y2));
        const droite = Math.max(...cadre.map(x => x.x2));
        const coupes = [...new Set(cadre.map(x => Math.round(x.x2)))].sort((x, y) => x - y);
        return boites.map(x => (x.y > bas ? m.length + 1 : x.type === "line" && x.x2 > droite + 4 ? m.length : x.y1 > 60 && x.x > 62 && (x.type === "text" || (x.type === "rect" && x.y2 < bas - 4)) ? (coupes.findIndex(c => x.x < c) + 1 || m.length) : 0));
      });
    },
    // Doubler le double, couper en deux plusieurs fois.
    "barres-fois"(im) {
      const {n, fois} = im;
      const tours = Math.round(Math.log2(fois));
      const T = Array.from({length: tours}, (_, i) => i + 1);
      if (im.moitie) return devoile(im, [`Je partage ${virgule(n)} en ${fois} : je coupe en deux, encore et encore.`, ...T.map(i => `La moitié de ${virgule(n / 2 ** (i - 1))}, c’est ${virgule(n / 2 ** i)}.${i === tours ? ` ${virgule(n)} ÷ ${fois} = ${virgule(n / fois)}.` : ""}`)], chaque(b => (b.y < 60 ? 0 : b.y1 > 59 && b.y2 - b.y1 > 60 ? tours : Math.min(tours, Math.max(1, Math.ceil((b.y - 60) / 46))))));
      return devoile(im, [`${fois} fois ${virgule(n)}.`, ...T.map(i => `${i === 1 ? "Le double" : "Encore le double"} : ${virgule(n * 2 ** (i - 1))} + ${virgule(n * 2 ** (i - 1))} = ${virgule(n * 2 ** i)}.`)], chaque(b => (b.y < 97 ? 0 : Math.min(tours, Math.ceil((b.y - 96) / 46)))));
    },
    parts(im) {
      const part = im.total / im.parts;
      if (im.cherche === "nombre") return devoile(im, [`${virgule(im.total)}, coupé en ${im.parts} : une part, c’est ${virgule(part)}.`, `${im.pris} parts : ${im.pris} × ${virgule(part)} = ${virgule(im.pris * part)}.`], chaque(b => (b.y < 98 ? 0 : 1)));
      // (Le nombre de parts est ce qu'on cherche : une seule part d'abord.)
      if (im.cherche === "parts") return devoile(im, [`Combien de fois ${virgule(part)} dans ${virgule(im.total)} ?`, `${im.parts} fois : ${im.parts} × ${virgule(part)} = ${virgule(im.total)}.`], chaque(() => 0), [Object.freeze(Object.assign({}, im, {premiere: true}))]);
      return devoile(im, [`Je partage ${virgule(im.total)} en ${im.parts} parts égales.`, `Une part, c’est ${virgule(part)} : ${im.parts} × ${virgule(part)} = ${virgule(im.total)}.`], chaque(b => (b.y < 98 && !(b.type === "text" && b.y > 50) ? 0 : 1)));
    },
    "tableau-rang"(im) {
      const net = t => String(t).replace(/^[+−]\s*/, "");
      if (!im.res || im.lignes.length !== 2) return null;
      const moins = /^−/.test(im.lignes[1].label);
      const j = im.res.cells.findIndex(c => c && c.e === "trouve");
      // (« 940 + □ = 1 000 » : le nombre cherché est celui qu'on ajoute.)
      const manque = j < 0 ? im.lignes[1].cells.findIndex(c => c && c.e === "trouve") : -1;
      if (manque >= 0) {
        if (moins || !im.lignes[1].trouve || !im.lignes[0].cells[manque]) return null;
        const mot = im.cols[manque].nom;
        const [de, a] = [im.lignes[0], im.res].map(l => l.cells[manque].t);
        return devoile(im, [`J’écris ${im.lignes[0].label} et ${im.res.label} dans le tableau.`, `De ${de} à ${a} ${mot}, il manque ${im.lignes[1].cells[manque].t} ${mot} : ${net(im.lignes[1].trouve)}.`],
          chaque(b => (b.y > 100 && b.y < 164 ? 1 : 0)));
      }
      if (j < 0) return null;
      const [haut, bas] = im.lignes.map(l => (l.cells[j] ? valeurDe(l.cells[j].t) : 0));
      const noms = {"d. de mille": "dizaines de mille", "c. de mille": "centaines de mille"};
      const nom = v => { const mot = noms[im.cols[j].nom] || im.cols[j].nom; return v > 1 ? mot : mot.replace(/s(?= |$)/g, ""); };
      const fois = /^([×÷])\s*(.+)$/.exec(im.lignes[1].label);
      if (fois) {
        const total = valeurDe(im.res.cells[j].t);
        const nombreDit = `${virgule(haut)} ${nom(haut)}`;
        return devoile(im, [`J’écris ${im.lignes[0].label} dans le tableau : ${nombreDit}.`, `${nombreDit} ${fois[1]} ${fois[2]} = ${virgule(total)} ${nom(total)}.`], chaque(b => (b.y < 98 ? 0 : 1)));
      }
      return devoile(im, [`J’écris ${net(im.lignes[0].label)} dans le tableau.`, `${moins ? "Je soustrais" : "J’ajoute"} ${virgule(bas)} ${nom(bas)}.`, `${virgule(haut)} ${moins ? "−" : "+"} ${virgule(bas)} = ${im.res.cells[j].t}. Les autres chiffres ne changent pas.`], chaque(b => (b.y < 98 ? 0 : b.y < 166 ? 1 : 2)));
    },
    "carre-quadrille"(im) {
      const {n} = im;
      if (im.mode === "cote") return devoile(im, [`Un carré de ${virgule(n * n)} carreaux.`, "Combien de carreaux sur un côté ? Le même nombre en haut et à gauche.", `${n} × ${n} = ${virgule(n * n)} : le côté mesure ${n}.`], chaque(b => (b.y > 235 || (b.x > 70 && b.y1 > 48) ? 0 : b.type === "text" || b.type === "rect" ? 2 : 1)));
      if (!n) return devoile(im, ["0 au carré, c’est 0 × 0.", "0 × 0 = 0."], chaque(b => (b.type === "text" && b.texte.includes("×") ? 0 : 1)));
      if (n === 1) return devoile(im, ["Un carré de 1 carreau de côté.", "1 × 1 = 1 : un seul carreau."], chaque(b => (b.y > 235 ? 1 : 0)));
      if (im.mode === "decomposition") {
        const r = n - 10;
        return devoile(im, [`${n}, c’est 10 + ${r} : je coupe le carré.`, `${n} × 10 = ${10 * n}.`, `${n} × ${r} = ${n * r}.`, `En tout : ${10 * n} + ${n * r} = ${n * n}.`], chaque(b => (b.y > 240 ? 3 : b.x2 > 256 ? 2 : b.y1 > 100 && b.y2 < 180 && b.x2 - b.x1 < 140 && b.x1 > 74 && b.type !== "line" ? 1 : 0)));
      }
      return devoile(im, [`Un carré : ${n} carreaux en haut, ${n} carreaux à gauche.`, `${n} rangées de ${n} carreaux.`, `${n} × ${n} = ${virgule(n * n)}.`], chaque(b => (b.y > 235 ? 2 : b.type === "line" && b.x > 70 ? 1 : 0)));
    },
    cube(im) {
      const {n} = im;
      if (im.cote) return devoile(im, [`Un cube de ${virgule(n ** 3)} petits cubes. Combien sur un côté ?`, `${n} × ${n} × ${n} = ${virgule(n ** 3)} : il y en a ${n} sur un côté.`], boites => {
        const bas = Math.max(...boites.filter(b => b.type === "rect" || b.type === "path").map(b => b.y2));
        return boites.map(b => (b.type === "text" || b.y > bas ? 1 : 0));
      });
      // (La première couche se construit, une rangée puis les autres ; les
      // couches se posent ensuite une à une.)
      const monte = (quoi, phrase) => ({image: Object.assign({}, im, {monte: quoi}), phrase, vus: 0, seTrace: true});
      const etapes = [monte({rangees: 1}, `Je pose une rangée de ${n} petits cubes.`)];
      if (n <= 4) for (let r = 2; r < n; r += 1) etapes.push(monte({rangees: r}, "Encore une rangée."));
      etapes.push(monte({rangees: n}, `${n} rangées de ${n} : la première couche a ${n} × ${n} = ${n * n} petits cubes.`));
      const parDeux = n > 4;
      for (let k = 2; k <= n; k += 1) {
        if (parDeux && k > 2 && k < (n > 6 ? n : n - 1)) continue;
        etapes.push(monte({couches: k}, k === n ? `${n} couches de ${n * n} petits cubes : ${n * n} × ${n}.` : k === 2 ? `Je pose une autre couche : encore ${n * n} petits cubes.` : "Et encore une couche."));
      }
      return etapes.concat({image: im, phrase: `${n * n} × ${n} = ${virgule(n ** 3)}.`, vus: 9, seTrace: true, tout: im});
    },
    "gabarit-pourcent"(im) {
      const {N, t, r, dix, p, k} = im;
      const cases = q => `${virgule(Math.floor(q / 10))} case${q >= 20 ? "s" : ""}${q % 10 ? " et demie" : ""}`;
      if (im.mode === "composer") return devoile(im, [`La barre entière, c’est ${virgule(N)}. Elle a 10 cases.`, `Une case, c’est 10 % : ${virgule(N)} ÷ 10 = ${virgule(dix)}.`, `${virgule(t)} %, c’est ${cases(t)} : ${virgule(r)}.`], chaque(b => (b.y > 92 ? 2 : b.type === "text" && b.y > 53 ? 1 : 0)));
      if (im.mode === "cherche") return devoile(im, [`La barre entière, c’est ${virgule(N)}. Elle a 10 cases.`, `Une case, c’est 10 % : ${virgule(N)} ÷ 10 = ${virgule(dix)}.`, `J’avance case par case jusqu’à ${virgule(r)}.`, `${majuscule(cases(t))} : ${virgule(r)}, c’est ${virgule(t)} % de ${virgule(N)}.`], chaque(b => (b.y > 156 ? 3 : b.y > 92 ? 2 : b.type === "text" && b.y > 53 ? 1 : 0)));
      if (im.mode !== "evolution") return null;
      const hausse = im.sens === "hausse";
      const verbe = hausse ? "J’ajoute" : "J’enlève";
      if (im.cherche === "coefficient") {
        const reste = hausse ? 100 + t : 100 - t;
        return devoile(im, ["La barre entière, c’est 100 % : × 1.", `${verbe} ${virgule(t)} % : ${hausse ? "j’arrive à" : "il reste"} ${virgule(reste)} %.`, `${virgule(reste)} %, c’est × ${virgule(k)}.`], chaque(b => (b.y > 92 ? 2 : b.type === "text" && b.y < 22 ? 1 : 0)));
      }
      if (im.cherche === "taux" && (N === null || N === undefined)) {
        const reste = virgule(hausse ? 100 + t : 100 - t);
        return devoile(im, ["La barre entière, c’est 100 % : × 1.", `× ${virgule(k)}, c’est ${reste} %.`, `De 100 % à ${reste} % : une ${hausse ? "hausse" : "baisse"} de ${virgule(t)} %.`], boites => {
          const trait = boites.find(b => b.type === "line" && b.y2 - b.y1 > 60);
          return boites.map(b => (b.y > 92 ? 1 : b.type === "text" && b.y < 22 ? (/^[+−]/.test(b.texte) ? 2 : hausse ? 0 : 1) : trait && b.x > trait.x + 1 && hausse ? 1 : 0));
        });
      }
      if (N === null || N === undefined || p === undefined) return null;
      return devoile(im, [`La barre, c’est ${virgule(N)}. Une case, c’est 10 % : ${virgule(dix)}.`, `${verbe} ${virgule(t)} % : ${cases(t)}, donc ${virgule(p)}.`, `${virgule(N)} ${hausse ? "+" : "−"} ${virgule(p)} = ${virgule(r)}.`], boites => {
        const fin = Math.max(...boites.filter(b => b.type === "rect" && b.y1 < 40).map(b => b.x2));
        return boites.map(b => (b.y > 146 ? 1 : b.y > 93 ? 2 : (b.type === "text" && b.y < 22 && b.x > 180) || (hausse && b.x > fin + 2) || (b.type === "rect" && b.y1 > 55 && b.y2 < 84) ? 1 : 0));
      });
    },
    "barre-droite"(im) {
      const {d, haut, bas, a, pris} = im;
      // Une barre, puis la droite des fractions et celle des décimaux.
      if (im.deux) {
        const f = fraction(pris, d);
        const dabord = im.cherche === "decimal" ? 0 : 1;
        return devoile(im, dabord ? [`Je place ${virgule(im.v)} sur la droite.`, `${pris} part${pris > 1 ? "s" : ""} de ${fraction(1, d)} : ${virgule(im.v)} = ${f}.`] : [`${pris} part${pris > 1 ? "s" : ""} de ${fraction(1, d)} : ${f}.`, `Au même endroit : ${f} = ${virgule(im.v)}.`],
          chaque(b => (b.y < 52 || (b.y1 < 60 && b.y2 > 150) ? 0 : (b.y > 134) === Boolean(dabord) ? 0 : 1)));
      }
      if (!haut) return null;
      const dernier = haut.length + (bas ? 1 : 0);
      let phrases = null;
      if (im.blocs && !haut.length && !bas) {
        const e = im.entiers;
        return devoile(im, [`Je compte ${pris} parts de ${fraction(1, d)}.`, `1, c’est ${fraction(d, d)}. ${fraction(pris, d)}, c’est plus que ${e} et moins que ${e + 1}.`], chaque(b => (b.y2 <= 46 && b.y1 > 7 && (b.type === "text" || (b.type === "line" && b.y2 - b.y1 < 1)) ? 1 : 0)));
      }
      if (!bas) return null;
      // (Une addition, une soustraction : la barre se colorie au fur et à
      // mesure. Tout coloriée dès le début, elle donnait la réponse.)
      const suivis = haut.every((h, i) => h.de === (i ? haut[i - 1].a : 0));
      const cacher = (n, plus) => Object.freeze(Object.assign({}, im, {haut: haut.map((h, i) => (i < n ? h : Object.assign({}, h, {masque: true}))), bas: Object.assign({}, bas, {masque: true})}, plus));
      const calculer = (images, dits) => {
        const etapes = dits.map((phrase, k) => ({image: images[k] || im, phrase, vus: k === dits.length - 1 ? 9 : 0, seTrace: true}));
        etapes[etapes.length - 1].tout = im;
        return etapes;
      };
      // (« 1/4 + □/4 = 1 », « 1 − □/4 = 3/4 » : la part qui manque, dessous.)
      const deja = haut.find(h => h.de === 0 && h.a === bas.de);
      if (bas.de && bas.a === pris && haut.every(h => h.de === 0) && (im.retire ? haut.length === 1 && im.retire === bas.a - bas.de : deja)) {
        const dit = (n, texte) => { const enParts = fraction(n, d); return texte === enParts ? texte : `${texte}, c’est ${enParts}`; };
        const simple = n => (im.gros && n % im.gros === 0 ? fraction(n / im.gros, d / im.gros) : fraction(n, d));
        const tout = n => (n === d ? "1" : simple(n));
        // (« 63/8 = □ + □/8 » : 56/8, ce sont les 7 unités entières.)
        const entiers = bas.de / d;
        if (!im.retire && entiers % 1 === 0 && pris % d && pris - bas.de < d) return calculer([cacher(haut.length, {pris: bas.de})],
          [`${entiers > 1 ? `${entiers} × ${d} = ${bas.de} : ` : ""}${fraction(bas.de, d)}, c’est ${entiers}.`, `De ${fraction(bas.de, d)} à ${fraction(pris, d)}, il manque ${bas.texte} : ${fraction(pris, d)} = ${entiers} + ${bas.texte}.`]);
        return im.retire
          ? calculer([cacher(1, {retire: 0})], [`Je pars de ${dit(pris, haut[0].texte)}.`, `Il doit rester ${dit(bas.de, simple(bas.de))} : j’enlève ${bas.texte}.`])
          : calculer([cacher(haut.length, {pris: bas.de})], [`J’ai ${dit(bas.de, deja.texte)}. Je veux ${dit(pris, tout(pris))}.`, `De ${fraction(bas.de, d)} à ${fraction(pris, d)}, il manque ${bas.texte}.`]);
      }
      if (im.retire && haut.length) {
        if (bas.de || bas.a !== pris - im.retire || !haut.every(h => h.de >= bas.a && h.a <= pris) || somme(haut.map(h => h.a - h.de)) !== im.retire) return null;
        return calculer([cacher(0, {retire: 0}), cacher(haut.length)],
          [pris % d ? `Je colorie ${fraction(pris, d)}.` : `${pris / d}, c’est ${fraction(pris, d)}.`, `J’enlève ${haut.map(h => h.texte).join(", puis ")}.`, `Il reste ${bas.texte}.`]);
      }
      if (haut.length > 1 && !(haut.length === 4 && bas.de)) {
        if (!suivis || bas.de || bas.a !== haut[haut.length - 1].a || haut.length > 3) return null;
        return calculer(haut.map((h, i) => cacher(i + 1, {pris: h.a, entiers: Math.min(im.entiers || 0, Math.floor(h.a / d))})), [`D’abord ${haut[0].texte}.`, ...haut.slice(1).map(h => `J’ajoute ${h.texte}.`), `En tout : ${bas.texte}.`]);
      }
      if (haut.length === 4 && suivis && bas.de % d === 0) return calculer([cacher(2, {pris: bas.de}), cacher(4)],
        [`Les entiers ensemble : ${haut[0].texte} + ${haut[1].texte} = ${bas.de / d}.`, `Puis les morceaux : ${haut[2].texte} + ${haut[3].texte}.`, `En tout : ${bas.de / d} + ${bas.texte}.`]);
      if (im.gros && haut[0] && (haut[0].de || bas.de || haut[0].a !== bas.a)) return null;
      // (« 4 + 2/6 = □/6 » : au-dessus de la barre, il n'y a que les 2/6.)
      if (im.blocs && haut.length === 1 && haut[0].de) phrases = [`1, c’est ${fraction(d, d)}.`, `${haut[0].de / d}, c’est ${haut[0].de / d} fois ${fraction(d, d)} : ${fraction(haut[0].de, d)}.`, `${fraction(haut[0].de, d)} + ${haut[0].texte} = ${bas.texte}.`];
      else if (im.blocs && haut.length === 1) phrases = [`1, c’est ${fraction(d, d)}.`, `${fraction(haut[0].a, d)}, c’est ${haut[0].a / d} fois ${fraction(d, d)} : ${haut[0].a / d}.`, `Il reste ${bas.texte} : ${haut[0].a / d} + ${bas.texte}.`];
      else if (!im.blocs && im.gros && haut.length === 1) phrases = [`Je place ${haut[0].texte} sur la barre.`, `Je coupe chaque part en ${im.gros} : ${im.gros} fois plus de parts, plus petites. ${haut[0].texte} = ${bas.texte}.`];
      if (!phrases) return null;
      return devoile(im, phrases, boites => {
        const cadre = boites.filter(b => b.type === "rect" && b.y1 > 40).reduce((t, b) => [Math.min(t[0], b.x1), Math.max(t[1], b.x2)], [1e4, 0]);
        const x = v => cadre[0] + (cadre[1] - cadre[0]) * v / (a * d);
        const fin = phrases.length - 1;
        return boites.map(b => {
          if (b.y > 134) return fin;
          const penche = b.type === "line" && b.x2 - b.x1 > 2 && b.y2 - b.y1 > 2 && b.y1 > 44;
          if (penche) return 0;
          if (b.y1 > 44) return im.blocs && haut.length === 1 && b.y2 < 85 && b.x > x(d) + 1 && (b.type === "text" || b.y2 - b.y1 < 1) ? 1 : 0;
          return phrases.length === 3 ? 1 : 0;
        });
      });
    },
    "decimaux-en-ligne"(im) {
      const [un, deux, trois] = im.lignes;
      if (im.lignes.length !== 3 || !un.gauche || (im.consigne || []).length) return null;
      const texte = l => l.droite.map(m => m.t).join("");
      // (« 691 + 19 = 690 + 1 + 19 » : la dizaine qui se complète, sous
      // l'accolade. La phrase d'avant dit la coupure.)
      if (im.ligneDizaine) {
        const [coupe] = im.placeConsigne || [];
        if (!coupe || un.droite.some(m => m.ici) || deux.droite.some(m => m.ici)) return null;
        const [de, signe, a] = un.droite.slice(un.droite.findIndex(m => m.accolade === "de")).map(m => m.t.trim());
        const milieu = deux.droite.find(m => m.accolade === "pointe").t;
        // (Les trois lignes, d'après leurs « = ».)
        const egaux = boites => textesDe(boites).filter(b => b.texte.startsWith("=")).map(b => b.y).sort((p, q) => p - q);
        if (im.ligneDizaine.complement) return devoile(im, [coupe, `De ${de} à ${milieu}, il manque ${a}.`], boites => {
          const haut = textesDe(boites).filter(b => Math.abs(b.y - egaux(boites)[0]) < 6).sort((p, q) => p.x - q.x);
          const cherches = [haut[1], haut[haut.length - 1]];
          return boites.map(b => (cherches.includes(b) ? 1 : 0));
        });
        return devoile(im, [coupe, `${de} ${signe} ${a} = ${milieu}.`, `${texte(deux)} = ${texte(trois)}.`], boites => {
          const [y1, y2, y3] = egaux(boites);
          return boites.map(b => (b.y < y1 + 8 ? 0 : b.y < (y2 + y3) / 2 ? 1 : 2));
        });
      }
      const bleu = un.droite.find(m => m.c === "bleu");
      const rang = Object.keys(RANGS).find(nom => bleu && bleu.t.includes(nom.slice(0, -1)));
      const y = chaque(b => (b.y < 42 ? 0 : b.y < 102 && !(b.y1 > 92 && b.y2 - b.y1 > 18) ? 1 : 2));
      if (rang) {
        const combien = parseFloat(bleu.t.replace(/[\s\u202f]/g, "").replace(",", "."));
        const calcul = texte(un).replace(` ${rang}`, "").replace(` ${rang.slice(0, -1)}`, "").trim();
        return devoile(im, [`${virgule(rond(combien * RANGS[rang]))}, c’est ${bleu.t}.`, `${calcul} = ${deux.droite[0].t} : j’ai ${texte(deux)}.`, `${majuscule(texte(deux))}, c’est ${texte(trois)}.`], y);
      }
      const facteurs = un.gauche.split(" × ");
      const nus = un.droite.filter(m => m.c === "bleu").map(m => m.t);
      if (facteurs.length !== 2 || nus.length !== 2 || !deux.droite[0].sous) return null;
      const petits = un.droite.filter(m => m.c === "orange").map(m => m.t);
      return devoile(im, [facteurs.map((f, i) => (f === nus[i] ? "" : `${f}, c’est ${nus[i]} × ${petits[petits.length > 1 ? i : 0]}.`)).filter(Boolean).join(" "), `${nus.join(" × ")} = ${deux.droite[0].t}. ${petits.length < 2 ? "" : `${petits.join(" × ")} = ${deux.droite[2] ? deux.droite[2].t : deux.droite[1].t.replace(/^ × /, "")}.`}`.trim(), `${deux.droite[0].sous}, c’est ${texte(trois)}.`], chaque(b => (b.y < 46 ? 0 : b.y < 106 ? 1 : 2)));
    },
    "tout-parts"(im) {
      const {tout, d, pris, part, trouve} = im;
      const unite = (String(tout).match(/\s[a-zµ€]+$/i) || [""])[0];
      const net = String(tout);
      const partage = `Je partage ${tout} en ${d} parts égales.`;
      const bas = boites => Math.min(...boites.filter(b => b.type === "rect" && b.y1 > 30).map(b => b.y1));
      const dansPart = (b, y) => b.y1 > y && (b.type === "text" || b.type === "line");
      if (im.toutCherche) return devoile(im, [`${d} parts, chacune de ${part.texte}.`, `${d} fois ${part.texte}, c’est ${trouve.texte} : la barre entière.`], boites => { const y = bas(boites); return boites.map(b => (b.type === "text" && b.y < y ? 1 : 0)); });
      if (!pris) return devoile(im, [partage, `Une part : ${net} ÷ ${d} = ${trouve.texte}${unite}.`], boites => { const y = bas(boites); return boites.map(b => (dansPart(b, y) ? 1 : 0)); });
      const debut = im.accolade ? `${im.accolade.split(" de ")[0]}, c’est ${pris === 1 ? "une part" : `${pris} parts`} sur ${d}.` : partage;
      const etapes = pris === 1 ? [debut, `Une part : ${net} ÷ ${d} = ${part.texte}${unite}.`] : [debut, `Une part : ${net} ÷ ${d} = ${part.texte}${unite}.`, `${pris} parts : ${pris} × ${part.texte}${unite} = ${trouve.texte}${unite}.`];
      return devoile(im, etapes, boites => { const y = bas(boites); return boites.map(b => (b.y1 > 96 ? etapes.length - 1 : dansPart(b, y) ? 1 : 0)); });
    },
    equation(im) {
      if (im.sorte === "splat") {
        if (im.rel) {
          // (L'opposé s'ajoute des deux côtés, puis les deux font 0.)
          const [ote, ajoute] = im.gauche.filter(p => p.v !== undefined && p.barre).map(p => p.v);
          const [geste, ...suites] = im.lignes;
          if (ajoute === undefined || ajoute !== -ote || !suites.length || suites.length > 2 || suites.some(l => l.valeur === undefined)) return null;
          const xs = im.gauche.filter(p => p.tache).length;
          const attend = l => Object.assign({}, l, {texte: "", valeur: undefined});
          const etat = (n, plus) => Object.freeze(Object.assign({}, im, plus, {lignes: im.lignes.map((l, i) => (i < n ? l : attend(l)))}));
          const debut = {gauche: im.gauche.filter(p => p.v !== ajoute).map(p => Object.assign({}, p, {barre: false})), droite: im.droite.slice(0, 1)};
          const calcul = l => `${l.texte}${l.valeur}.`;
          return devoile(im, ["Les deux côtés valent autant.", `J’ajoute ${virgule(ajoute)} de chaque côté : ${virgule(ote)} et ${virgule(ajoute)} font 0.`, `Il reste ${calcul(suites[0])}`, ...suites.slice(1).map(l => `Je divise par ${xs} : ${calcul(l)}`)], chaque(() => 0),
            [etat(0, debut), ...suites.map((_, i) => etat(i + 1))]);
        }
        if (!im.gauche.some(p => p.barre) || im.lignes.length !== 2 || im.lignes.some(l => !l.texte)) return null;
        const nu = liste => liste.map(p => Object.assign({}, p, {barre: false}));
        const taches = im.gauche.filter(p => p.barre).length;
        const reste = im.gauche.filter(p => p.tache && !p.barre).length;
        const nombre = im.droite.find(p => p.v !== undefined);
        if (!reste || !nombre) return null;
        // (Chaque ligne s'écrit quand on y est, à sa place.)
        const [geste, fin] = im.lignes;
        // (5𝑥 + 3 = 4𝑥 + 12 : le 3 reste à gauche, avec le 𝑥.)
        const seul = (im.gauche.find(p => p.v !== undefined) || {v: 0}).v;
        const plus = seul ? ` ${seul < 0 ? "−" : "+"} ${virgule(Math.abs(seul))}` : "";
        const suite = [...(seul ? [`${seul < 0 ? "J’ajoute" : "J’enlève"} ${virgule(Math.abs(seul))}`] : []), ...(reste > 1 ? [`${seul ? "je" : "Je"} divise par ${reste}`] : [])].join(", puis ");
        const attend = l => Object.assign({}, l, {texte: "", valeur: undefined});
        const etat = (barre, lignes) => Object.freeze(Object.assign({}, im, barre ? {} : {gauche: nu(im.gauche), droite: nu(im.droite)}, {lignes}));
        return devoile(im, ["Les deux côtés valent autant.", `J’enlève ${enX(taches)} de chaque côté : c’est toujours égal.`, `Il reste ${enX(reste)}${plus} = ${virgule(nombre.v)}. ${suite ? `${suite} : ` : ""}${X} = ${fin.valeur}.`], chaque(() => 0),
          [etat(false, [attend(geste), attend(fin)]), etat(true, [geste, attend(fin)])]);
      }
      if (im.sorte === "cotes" && im.a && im.valeur) return devoile(im, [`${im.membre} : ${X} est multiplié par ${virgule(im.a)}.`, `Je divise les deux côtés par ${virgule(im.a)}.`, `${X} = ${virgule(im.c)} ÷ ${im.a < 0 ? `(${virgule(im.a)})` : virgule(im.a)} = ${im.valeur}.`], chaque(b => (b.y < 48 ? 0 : b.y < 102 ? 1 : 2)));
      if (im.sorte !== "barre" || !im.ligne || im.masque) return null;
      const debut = Object.freeze(Object.assign({}, im, {masque: true, enX: true}));
      const cherche = b => b.y > 118 && (!im.divise || b.y > 160);
      const v = im.valeur;
      const finir = (phrase, fin) => devoile(im, [phrase, fin], chaque(b => (cherche(b) ? 1 : 0)), [debut]);
      if (im.divise) return finir(`${X} est coupé en ${im.divise.a} parts. Chaque part vaut ${virgule(im.divise.c)}.`, `Je vérifie : ${virgule(v)} ÷ ${im.divise.a} = ${virgule(im.divise.c)}.`);
      const nombres = im.parts.filter(p => !p.x).map(p => p.v);
      const xs = im.parts.filter(p => p.x).length;
      if (im.haut && im.haut.length === 1 && im.haut[0].x && nombres.length === 2) return finir(`${X}, c’est ${virgule(nombres[0])} et ${virgule(nombres[1])} ensemble.`, `Je vérifie : ${virgule(v)} − ${virgule(nombres[1])} = ${virgule(nombres[0])}.`);
      if (im.haut && im.haut.every(p => p.x) && nombres.length === 2 && !xs) return finir(`${enX(im.haut.length)}, c’est ${nombres.map(virgule).join(" + ")} = ${virgule(im.tout)}.`, `Je partage ${virgule(im.tout)} en ${im.haut.length} : ${X} = ${virgule(v)}.`);
      if (im.haut) return null;
      if (xs === 1 && nombres.length === 1) return finir(`${X} et ${virgule(nombres[0])} font ${virgule(im.tout)} : j’enlève ${virgule(nombres[0])}.`, `Je vérifie : ${virgule(v)} + ${virgule(nombres[0])} = ${virgule(im.tout)}.`);
      if (xs > 1 && !nombres.length) return finir(`${xs} fois ${X} font ${virgule(im.tout)} : je partage en ${xs}.`, `Je vérifie : ${xs} × ${virgule(v)} = ${virgule(im.tout)}.`);
      if (xs > 1 && nombres.length === 1) return finir(`J’enlève ${virgule(nombres[0])} : il reste ${virgule(rond(im.tout - nombres[0]))} pour ${enX(xs)}.`, `Je partage ${virgule(rond(im.tout - nombres[0]))} en ${xs} : ${X} = ${virgule(v)}.`);
      return null;
    },
    litteral(im) {
      if (im.sorte === "aire" && im.ligne) return devoile(im, [`Un rectangle : ${enX(im.a)} d’un côté, ${im.gaucheX ? enX(im.b) : im.b} de l’autre.`, `${im.a} × ${im.b} = ${im.a * im.b} morceaux. ${im.gaucheX ? `Chacun est un carré de côté ${X} : ${X}².` : `Chacun vaut ${X}.`}`, im.gaucheX ? `Cela fait ${im.a * im.b} fois ${X}² : ${im.a * im.b}${X}².` : `Cela fait ${enX(im.a * im.b)}.`], boites => {
        const bas = Math.max(...boites.filter(b => b.type === "rect").map(b => b.y2));
        const [gx, hy] = [Math.max(...boites.filter(b => b.type === "rect" && b.x1 < 50).map(b => b.x2)), Math.max(...boites.filter(b => b.type === "rect" && b.y1 < 10).map(b => b.y2))];
        return boites.map(b => (b.y > bas + 4 ? 2 : b.x > gx + 4 && b.y > hy + 4 ? 1 : 0));
      });
      if (im.sorte === "familles" && im.lignes.length === 1 && im.termes.length === 2 && im.termes.every(t => t.x)) return devoile(im, [`Les deux termes sont des ${X} : je les mets ensemble.`, `${virgule(im.termes[0].x)} ${im.termes[1].op || (im.termes[1].x < 0 ? "−" : "+")} ${virgule(Math.abs(im.termes[1].x))} = ${virgule(rond(im.termes[0].x + (im.termes[1].op === "−" && im.termes[1].x > 0 ? -1 : 1) * im.termes[1].x))}, avec des ${X}.`], chaque(b => (b.y < 56 ? 0 : 1)));
      if (im.sorte === "familles" && im.lignes.length === 2 && im.termes.length === 4) {
        const [lettres, nombres] = im.lignes.map(l => l.map(m => (typeof m === "string" ? m : m.v)).join(""));
        return devoile(im, [`Je repère les ${X} et les nombres seuls.`, `Les ${X} ensemble : ${lettres}.`, `Les nombres ensemble : ${nombres}.`], chaque(b => (b.y < 56 ? 0 : b.y < 92 ? 1 : 2)));
      }
      // (Développer : les cases du bas, une à une ; factoriser : ce qui manque.)
      if (im.sorte === "tableau" && im.haut && im.haut.length === 2 && im.cherche && im.cherche.length) {
        const {k, haut, cases, cherche} = im;
        const entre = t => (/^−/.test(t) ? `(${t})` : t);
        const calculs = haut.map((h, i) => `${k} × ${entre(h)} = ${cases[i]}.`);
        const places = boites => {
          const c = boites.filter(b => b.type === "rect" && b.x2 - b.x1 > 90.5).slice(0, 6);
          return {coin: c[0], milieu: c[0].y2, colonne: b => (b.x < c[0].x2 ? 0 : b.x < c[1].x2 ? 1 : 2), bas: Math.max(...c.map(b => b.y2)), cadre: b => c.includes(b)};
        };
        const regle = quand => boites => {
          const p = places(boites);
          const fin = im.cherche.length;
          return boites.map(b => (b.y > p.bas ? fin : p.cadre(b) ? 0 : quand(b.y > p.milieu, p.colonne(b))));
        };
        if (cherche.join() === "c0,c1") return devoile(im, [k === "−1" ? "Le − devant, c’est −1 : je multiplie chaque terme par −1." : `Je multiplie chaque terme par ${k}.`, ...calculs], regle((bas, c) => (bas && c ? c : 0)));
        if (cherche.join() === "h0,h1") return devoile(im, [`Quels nombres, multipliés par ${k}, donnent ${cases[0]} et ${cases[1]} ?`.replace("nombres", "termes"), ...calculs], regle((bas, c) => (!bas && c ? c : 0)));
        if (cherche.length === 1 && /^h[01]$/.test(cherche[0])) {
          const i = Number(cherche[0][1]);
          return devoile(im, [`Quel terme, multiplié par ${k}, donne ${cases[i]} ?`, calculs[i]], regle((bas, c) => (!bas && c === i + 1 ? 1 : 0)));
        }
        // (Lot « les cas du brevet » : le facteur, puis la parenthèse.)
        if (cherche.join() === "k,h0,h1") return devoile(im, [`Quel est le plus grand facteur commun de ${cases.map(t => t.replace(/^−/, "")).join(" et ")} ?`, `C’est ${k} : je l’écris devant.`, ...calculs], regle((bas, c) => (bas ? (c ? 0 : 1) : c ? c + 1 : 0)));
        if (cherche.join() === "k") return devoile(im, [`Quel nombre multiplie à la fois ${haut[0]} et ${haut[1]} ?`, calculs.join(" ")], regle((bas, c) => (bas && !c ? 1 : 0)));
      }
      return null;
    },
    points3: null,
    facteurs(im) {
      const {facteurs: f, paire: [i, j], groupe, reste} = im;
      const [g, d] = [f[i], f[j]];
      // (240 × 25, c'est 240 × 5 × 5 : le nombre coupé est le deuxième ;
      // 16 × 25, c'est 4 × 4 × 25 : le premier.)
      const [un, deux] = (im.avant || "").split(" × ");
      const coupe = un === virgule(f[0]) ? [deux, f.slice(1)] : [un, f.slice(0, -1)];
      const debut = im.avant ? `${coupe[0]}, c’est ${coupe[1].map(virgule).join(" × ")}.` : "Je cherche deux nombres faciles à multiplier.";
      return devoile(im, [debut, `${virgule(g)} × ${virgule(d)} = ${virgule(groupe)} : je commence par eux.`, `${virgule(reste)} × ${virgule(groupe)} = ${virgule(reste * groupe)}.`], boites => {
        const [haut, bas] = [boites.filter(b => b.type === "rect" && b.y1 > 60 && b.y1 < 90)[0], boites.filter(b => b.y1 > 126)];
        return boites.map(b => (bas.includes(b) ? 2 : b.y < haut.y1 ? 1 : 0));
      });
    },
    termes(im) {
      if (im.paires.length === 2 && !im.seuls.length) {
        const [g, h] = im.groupes;
        const calcul = ([i, j], v) => `${virgule(im.termes[i])} + ${virgule(im.termes[j])} = ${virgule(v)}.`;
        return devoile(im, ["Je cherche deux nombres qui tombent juste ensemble.", calcul(im.paires[0], g), calcul(im.paires[1], h), `${virgule(g)} + ${virgule(h)} = ${virgule(rond(g + h))}.`], chaque(x => (x.y < 56 ? 1 : x.y < 108 ? 0 : x.y < 165 ? 2 : 3)));
      }
      if (im.paires.length !== 1 || im.seuls.length !== 1) return null;
      const [i, j] = im.paires[0];
      const [a, b, g, s] = [im.termes[i], im.termes[j], im.groupes[0], im.termes[im.seuls[0]]];
      return devoile(im, ["Je cherche deux nombres qui tombent juste ensemble.", `${virgule(a)} + ${virgule(b)} = ${virgule(g)}.`, `${virgule(g)} + ${virgule(s)} = ${virgule(rond(g + s))}.`], chaque(x => (x.y < 56 ? 1 : x.y < 112 ? 0 : 2)));
    },
    paquets(im) {
      const {n, q, d, r} = im;
      if (!im.tout) return null;
      return devoile(im, [`Dans ${virgule(n)}, combien de paquets de ${d} ?`, `${q} paquets de ${d} : ${q} × ${d} = ${virgule(q * d)}.${r ? " Un de plus, ce serait trop." : ""}`, r ? `Il reste ${virgule(n)} − ${virgule(q * d)} = ${r}.` : "Il ne reste rien."], boites => {
        const cases = boites.filter(b => b.type === "rect" && b.y1 > 44 && b.y1 < 56);
        const fin = r ? Math.max(...cases.map(b => b.x1)) : 1e4;
        return boites.map(b => (b.y < 46 ? 0 : b.x1 >= fin - 1 ? 2 : 1));
      });
    },
    partage(im) {
      const {n, d, morceaux: m} = im;
      return devoile(im, [`${virgule(n)}, c’est ${m.map(virgule).join(" + ")}.`, ...m.map(v => `${virgule(v)} ÷ ${d} = ${virgule(v / d)}.`), `${m.map(v => virgule(v / d)).join(" + ")} = ${virgule(n / d)}.`], boites => {
        const cases = [...new Set(boites.filter(b => b.type === "rect" && b.y1 < 55 && b.y2 > 95).map(b => Math.round(b.x2)))].sort((a, b) => a - b);
        const bas = Math.max(...boites.filter(b => b.type === "rect" && b.y1 < 55).map(b => b.y2));
        return boites.map(b => (b.y > bas + 58 ? m.length + 1 : b.y > bas ? Math.max(0, cases.findIndex(c => b.x < c)) + 1 : 0));
      });
    },
    chaine(im) {
      const v = im.valeurs;
      const n = v.length;
      const envers = {"×": "÷", "÷": "×", "+": "−", "−": "+"};
      const phrases = [`Je pars du résultat, ${virgule(v[n - 1])}, et je remonte.`];
      for (let i = n - 2; i >= 0; i -= 1) phrases.push(`${virgule(v[i + 1])} ${envers[im.ops[i][0]]} ${virgule(im.ops[i][1])} = ${virgule(v[i])}.`);
      return devoile(im, phrases, boites => {
        const cases = boites.filter(b => b.type === "rect" && b.y1 < 50 && b.y2 > 100).sort((a, b) => a.x - b.x);
        return boites.map(b => {
          if (cases.includes(b)) return 0;
          const i = cases.findIndex(c => b.x > c.x1 && b.x < c.x2);
          if (i >= 0 && b.type === "text" && b.y > 60 && b.y < 100) return n - 1 - i;
          if (b.y < 80) return 0;
          return n - 1 - Math.max(0, cases.filter(c => c.x < b.x).length - 1);
        });
      });
    },
    "deux-barres"(im) {
      const [ou, rang] = im.cherche;
      const cherche = im[ou][rang];
      const inconnu = (boites, dernier, regle) => {
        const t = textesDe(boites).filter(b => b.texte === virgule(cherche) && b.y < 208).sort((a, b) => (ou === "bas" ? b.y - a.y : a.y - b.y) || (rang ? b.x - a.x : a.x - b.x))[0];
        return boites.map(b => (b === t || (t && t.y > 172 && b.y > 152 && b.y2 > 170) ? dernier : regle(b)));
      };
      if (im.sorte === "tout") {
        const [tout] = im.haut;
        const egales = im.bas.length > 1 && im.bas.every(v => v === im.bas[0]);
        const k = im.bas.length;
        if (ou === "haut") return devoile(im, [egales ? `${k} parts de ${virgule(im.bas[0])}. Le tout, c’est combien ?` : `Deux parts : ${et(im.bas.map(virgule))}. Le tout, c’est combien ?`, `${egales ? `${k} × ${virgule(im.bas[0])}` : im.bas.map(virgule).join(" + ")} = ${virgule(tout)}.`], bs => inconnu(bs, 1, () => 0));
        if (k !== 2 || egales) return null;
        const connue = im.bas[1 - rang];
        return devoile(im, [`Le tout, c’est ${virgule(tout)}. Une part, c’est ${virgule(connue)}.`, `L’autre part : ${virgule(tout)} − ${virgule(connue)} = ${virgule(cherche)}.`], bs => inconnu(bs, 1, () => 0));
      }
      if (ou !== "bas") return null;
      const autre = 1 - rang;
      const ecart = rond(im.bas[autre] - im.haut[autre]);
      const [plus, moins] = ["de plus", "de moins"];
      const e = virgule(Math.abs(ecart));
      const compare = `${virgule(im.bas[autre])}, c’est ${e} ${ecart > 0 ? plus : moins} que ${virgule(im.haut[autre])}.`;
      if (im.sorte === "somme") return devoile(im, ["Les deux sommes sont égales : les barres ont la même longueur.", compare, `L’autre nombre a ${e} ${ecart > 0 ? moins : plus} : ${virgule(im.haut[rang])} ${ecart > 0 ? "−" : "+"} ${e} = ${virgule(cherche)}.`], bs => inconnu(bs, 2, b => ((b.y > 152 || (b.type === "line" && b.y > 97)) || (b.type !== "rect" && b.type !== "text" && b.y > 97) ? 1 : 0)));
      if (im.sorte === "ecart") return devoile(im, ["Les deux différences sont égales : l’écart est le même.", compare, `L’écart ne change pas, donc : ${virgule(im.haut[rang])} ${ecart > 0 ? "+" : "−"} ${e} = ${virgule(cherche)}.`], bs => { const droite = Math.max(...bs.filter(b => b.type === "rect" && b.y1 < 50).map(b => b.x1)); return inconnu(bs, 2, b => (b.y > 152 ? 2 : b.x1 > droite + 20 && (b.type === "text" ? b.texte === e && b.y > 60 : b.type === "path" && b.y1 > 60) ? 1 : 0)); });
      return null;
    },
    "meme-ecart"(im) {
      const {a, b, d, r} = im;
      const s = rond(d - b);
      const saut = `${s > 0 ? "+" : "−"} ${virgule(Math.abs(s))}`;
      return devoile(im, [`L’écart entre ${virgule(b)} et ${virgule(a)}.`, `${virgule(b)} ${saut} = ${virgule(d)} : je décale.`, `Je décale autant de l’autre côté, l’écart reste le même : ${virgule(a)} ${saut} = ${virgule(r)}.`], boites => {
        const ou = v => { const t = textesDe(boites).find(x => x.texte === virgule(v) && x.y > 118 && x.y < 160); return t ? t.x : -99; };
        const [xb, xa, xd, xr] = [b, a, d, r].map(ou);
        const pres = (x, v) => Math.abs(x.x - v) < 3 && x.x2 - x.x1 < 62;
        return boites.map(x => {
          if (x.y > 98 && x.y < 160) return pres(x, xd) ? 1 : pres(x, xr) ? 2 : 0;
          if (x.y > 160) return Math.abs(x.x - xb) < Math.abs(x.x - xa) ? 1 : 2;
          return x.type === "path" ? (Math.abs(x.x1 - Math.min(xb, xa)) < 4 ? 0 : 2) : x.y < 40 ? 0 : 2;
        });
      });
    },
    arrondis(im) {
      return devoile(im, ["Je cherche un nombre proche, facile à calculer.", `${virgule(im.a)} est proche de ${virgule(im.ra)}. ${virgule(im.b)} est proche de ${virgule(im.rb)}.`, ""], chaque(b => (b.y < 33 ? 0 : b.type === "text" && b.texte.includes("=") ? 2 : 1)));
    },
    "facteur-commun"(im) {
      const {k, a, b, diff} = im;
      const n = diff ? a - b : a + b;
      return devoile(im, [`${im.textes[0]} et ${im.textes[1]} : le même nombre, ${virgule(k)}, dans les deux.`, `${virgule(a)} ${diff ? "−" : "+"} ${virgule(b)} = ${virgule(n)}. ${im.gauche ? `${virgule(k)} × ${virgule(n)}` : `${virgule(n)} × ${virgule(k)}`} = ${virgule(n * k)}.`], chaque(x => (x.y < 153 ? 0 : 1)));
    },
    "table-produits"(im) {
      const f = im.facons;
      if (!f.length) return null;
      return devoile(im, [`Je cherche ${im.n} dans la table.`, `${im.n} est dans la ligne de ${f[0][0]} et la colonne de ${f[0][1]} : ${im.n} = ${f[0][0]} × ${f[0][1]}.`], chaque(() => 0), [Object.freeze(Object.assign({}, im, {facons: []}))]);
    },
    "fois-part"(im) {
      const facteur = im.texte.split(" × ").find(t => t !== virgule(im.n)) || "";
      const nom = {2: "la moitié", 3: "le tiers", 4: "le quart"}[im.d] || `${im.d} parts`;
      return devoile(im, [`× ${facteur}, c’est ${nom} : je coupe ${virgule(im.n)} en ${im.d}.`, `${virgule(im.n)} ÷ ${im.d} = ${virgule(im.n / im.d)}.`], chaque(b => (b.y > 111 || (b.type === "text" && b.y > 50) ? 1 : 0)));
    },
    "trois-droites"(im) {
      const ordre = ["fraction", "decimal", "pourcent"];
      const parts = Math.round(im.v * im.d);
      const v = virgule(im.v);
      const enF = fraction(parts, im.d);
      const enP = `${virgule(im.v * 100)} %`;
      const dire = {fraction: im.d === 100 ? `${v}, c’est ${parts} centièmes : ${enF}.` : `${v}, c’est ${parts} fois ${fraction(1, im.d)} : ${enF}.`, pourcent: `${im.d === 100 ? enF : v}, c’est ${enP}.`, decimal: `${enF}, c’est ${v}.`};
      const suite3 = im.donnee === "decimal" ? (im.cherchee === "pourcent" ? ["fraction", "pourcent"] : ["fraction"]) : [im.cherchee];
      const donne = {decimal: v, fraction: enF, pourcent: enP}[im.donnee];
      const rang = nom => (nom === im.donnee ? 0 : suite3.includes(nom) ? suite3.indexOf(nom) + 1 : suite3.length);
      return devoile(im, [`Je place ${donne} sur sa droite.`, ...suite3.map(s => dire[s])], chaque(b => {
        const i = b.y < 132 ? 0 : b.y < 250 ? 1 : 2;
        if (b.type === "line" && b.y2 - b.y1 > 200) return 0;
        const axe = [78, 196, 314][i];
        const marque = (b.type === "rect") || (b.type === "path" && b.x1 < 388) || (b.type === "text" && b.y < axe - 5 && b.x > 110) || (b.type === "line" && b.y < axe - 14 && b.y2 - b.y1 < 2);
        return marque ? rang(ordre[i]) : 0;
      }));
    },
    "barre-cent"(im) {
      const {N, a, une, r} = im;
      return devoile(im, [`La barre entière, c’est ${virgule(N)} : 100 %.`, `100 cases : une case, c’est 1 %. ${virgule(N)} ÷ 100 = ${virgule(une)}.`, `${virgule(a)} % de ${virgule(N)} = ${a === 1 ? "" : `${virgule(a)} × ${virgule(une)} = `}${virgule(r)}.`], chaque(b => (b.y > 131 ? 2 : b.y1 > 84 || b.texte.includes("case") ? 1 : 0)));
    },
    carre(im) {
      if (im.unites) return null;
      const {dixiemes: d, centiemes: c} = im;
      const phrases = ["Le carré entier, c’est 1 : 100 carreaux, 100 %."];
      if (d) phrases.push(`${d} dixième${d > 1 ? "s" : ""} : ${d} colonne${d > 1 ? "s" : ""}, ${d * 10} carreaux sur 100.`);
      if (c) phrases.push(`${d ? "Et encore" : "Je colorie"} ${c} centième${c > 1 ? "s" : ""} : ${10 * d + c} carreaux sur 100.`);
      phrases.push("");
      return devoile(im, phrases, boites => {
        const pleins = boites.filter(b => b.type === "rect" && b.x2 - b.x1 < 99).concat(d === 10 ? boites.filter(b => b.type === "rect")[1] : []);
        return boites.map(b => (pleins.includes(b) ? (b.y2 - b.y1 > 99 ? 1 : d ? 2 : 1) : 0));
      });
    },
    numeration(im) {
      const noms = {2: "centaines", 1: "dizaines", 0: "unités", "-1": "dixièmes", "-2": "centièmes", "-3": "millièmes"};
      const net = t => t.replace(/^\+\s*/, "");
      if (im.inconnue || im.lignes.some(l => !noms[l.unite])) return null;
      // (« 45/10 : 4 unités et 5 dixièmes » : un chiffre par colonne.)
      const chiffres = l => {
        const t = String(l.nombre).split("").reverse();
        return et(t.map((c, i) => (c === "0" ? null : `${c} ${c === "1" ? noms[l.unite + i].slice(0, -1) : noms[l.unite + i]}`)).filter(Boolean).reverse());
      };
      const dire = l => (!Number.isInteger(l.nombre) ? `J’écris ${net(l.texte)} dans le tableau.` : l.nombre > 9 ? `${net(l.texte)} : ${chiffres(l)}.` : !l.unite ? `J’écris ${l.nombre} dans les unités.` : `${net(l.texte)} : ${l.nombre} dans les ${noms[l.unite]}.`);
      if (im.lignes.some(l => Number.isInteger(l.nombre) && l.nombre > 9 && !noms[l.unite + String(l.nombre).length - 1])) return null;
      return devoile(im, [...im.lignes.map(dire), im.resultat.texte ? `Je lis en ${noms[im.resultat.unite]} : ${im.resultat.texte}.` : `Je lis le nombre : ${virgule(im.resultat.nombre)}.`], chaque(b => (b.y < 24 ? 0 : b.type === "line" && b.y2 - b.y1 > 60 ? 0 : Math.min(im.lignes.length, Math.floor((b.y - 27) / 42)))));
    },
    "fois-fraction"(im) {
      const {op, k, gauche, droite, cache} = im;
      if (!im.haut || !im.bas || !cache) return null;
      const n = cache[1] === "n";
      const [connu, voulu] = n ? [1, 0] : [0, 1];
      // (`envers` : les flèches vont de droite à gauche.)
      const [de, a] = im.envers ? [droite, gauche] : [gauche, droite];
      const place = b => (cache[0] === "d" ? b.x > 200 : b.x < 108);
      return devoile(im, [`De ${de[connu]} à ${a[connu]}, c’est ${op} ${k}.`, `${n ? "Au numérateur" : "Au dénominateur"} aussi : ${de[voulu]} ${op} ${k} = ${a[voulu]}.`], chaque(b => {
        const haut = b.y < 104;
        const autre = b.y < 62 || b.y > 148;
        return (autre || (b.type === "text" && place(b) && b.y2 - b.y1 > 28 && b.y2 - b.y1 < 40)) && haut === n ? 1 : 0;
      }));
    },
    // Deux fractions, chacune avec ses flèches, puis la somme.
    "fois-fractions"(im) {
      const {liste} = im;
      const t = (im.somme && im.somme.termes) || [];
      if (!liste.every(f => f.cache === "dn") || !t.length) return null;
      const phrases = liste.map(f => `${fraction(...f.gauche)} = ${fraction(...f.droite)} : ${f.op} ${f.k} en haut et en bas.`);
      const total = t.reduce((v, x) => v + x.s * x.n, 0);
      phrases.push(`${t.map((x, i) => (i ? (x.s < 0 ? "− " : "+ ") : "") + x.n).join(" ")} = ${total} : ${fraction(total, im.somme.d || liste[0].droite[1])}.`);
      return devoile(im, phrases, boites => {
        const milieu = liste.length > 1 ? boites.filter(b => b.texte === "=" && b.y < 150).reduce((v, b) => v + b.x, 0) / liste.length : 1e4;
        return boites.map(b => (b.y > 198 ? liste.length : b.x < milieu ? 0 : 1));
      });
    },
    // La bande des parts, puis le nombre sur la droite.
    "bandes-droite"(im) {
      if (im.deux) return DEVOILER["barre-droite"](im);
      const parts = im.pieces.length;
      if (!im.revele || !im.pieces.every(p => p.d === im.grad)) return null;
      const f = fraction(parts, im.grad);
      return devoile(im, [`${parts} part${parts > 1 ? "s" : ""} de ${fraction(1, im.grad)} : ${f}.`, `Au même endroit, sur la droite : ${f} = ${im.revele}.`], boites => {
        const bas = Math.max(...boites.filter(b => b.type === "rect" && b.y1 < 20).map(b => b.y2));
        return boites.map(b => (b.y > bas && (b.texte === im.revele || (b.type === "line" && b.x2 - b.x1 < 1 && Math.abs(b.y1 - bas) < 1.5)) ? 1 : 0));
      });
    },
    // Les positifs, les négatifs, puis les deux ensemble.
    "relatifs-ranges"(im) {
      if (!im.plus.length || !im.moins.length) return null;
      const range = (v, somme) => (v.length > 1 ? `${v.map((x, i) => (i ? avecSigne(x) : virgule(x))).join(" ")} = ${virgule(somme)}` : virgule(somme));
      const phrases = [im.ecrit ? `Sans les parenthèses : ${im.ecrit}.` : "Je range les positifs d’un côté, les négatifs de l’autre.", `Les positifs : ${range(im.plus, im.sp)}.`, `Les négatifs : ${range(im.moins, im.sm)}.`, `${virgule(im.sp)} − ${virgule(Math.abs(im.sm))} = ${virgule(rond(im.sp + im.sm))}.`];
      return devoile(im, phrases, boites => {
        const [g, d] = boites.filter(b => b.type === "rect" && b.y2 - b.y1 > 60);
        return boites.map(b => (b.y > g.y2 ? 3 : b.y < g.y1 ? 0 : b.x < g.x2 ? 1 : b.x > d.x1 ? 2 : 0));
      });
    },
    "multiples-communs"(im) {
      const {a, b, D, suite: s} = im;
      const liste = n => { const t = []; for (let v = n; v <= D; v += n) t.push(v); return t.length > 4 ? `${t.slice(0, 3).join(", ")}… ${D}` : t.join(", "); };
      const phrases = [`Les multiples de ${a} : ${liste(a)}.`, `Ceux de ${b} : ${liste(b)}. ${D} est le premier dans les deux lignes.`];
      if (s && s.liste) {
        s.liste.forEach(f => phrases.push(`${fraction(...f.gauche)} = ${fraction(...f.droite)} : × ${f.k} en haut et en bas.`));
        const t = (s.somme && s.somme.termes) || [];
        const total = t.reduce((v, x) => v + x.s * x.n, 0);
        phrases.push(`${t.map((x, i) => (i ? (x.s < 0 ? "− " : "+ ") : "") + x.n).join(" ")} = ${total} : ${fraction(total, D)}.`);
      }
      return devoile(im, phrases, boites => {
        const moitie = Math.max(...boites.map(x => x.x2)) / 2;
        return boites.map(x => (x.y < 60 ? 0 : x.y < 162 ? 1 : x.y > 358 ? phrases.length - 1 : x.x < 208 ? 2 : 3)).map((k, i) => (boites[i].y > 162 && boites[i].y < 358 && s.liste.length === 1 ? 2 : k), moitie);
        // (Le nombre commun s'entoure quand les deux lignes sont là.)
      }, [Object.freeze(Object.assign({}, im, {pasEncore: true}))]);
    },
    "fractions-fleches"(im) {
      const f = im.fractions.map(x => x.map(v => (typeof v === "object" ? v.v : v)));
      if (f.length < 2 || im.lignes.length !== f.length - 1 || !im.lignes.every(l => l.valeur !== undefined)) return null;
      const phrases = [`${fraction(...f[0])} et ${fraction(f[f.length - 1][0], "?")} : je passe par une fraction plus simple.`];
      im.fleches.forEach((op, i) => phrases.push(`${op} en haut et en bas : ${fraction(...f[i])} = ${fraction(...f[i + 1])}.`));
      phrases[0] = `Je pars de ${fraction(...f[0])}.`;
      return devoile(im, phrases, boites => {
        const barres = boites.filter(b => b.type === "line" && b.y2 - b.y1 < 2 && b.y > 85 && b.y < 98).sort((a, b) => a.x - b.x);
        return boites.map(b => {
          if (b.y > 183) return Math.min(f.length - 1, Math.floor((b.y - 183) / 32) + 1);
          const j = barres.findIndex(x => b.x > x.x1 - 3 && b.x < x.x2 + 3 && b.y > 56 && b.y < 131);
          if (j >= 0) return j;
          return Math.max(1, barres.filter(x => x.x < b.x).length);
        });
      });
    },
    parentheses(im) {
      const L = im.lignes;
      if (L.some((l, i) => i && !(l.sous || []).length)) return null;
      const calculs = l => l.sous.map(([de, a], i) => `${l.jetons.slice(de, a + 1).join(" ")} = ${virgule(l.valeurs[i])}.`).join(" ");
      const phrases = [];
      L.forEach((l, i) => phrases.push(i ? ((L[i - 1].sous || []).length ? calculs(L[i - 1]) : im.pour ? `Je remplace ${im.pour.split(" = ")[0]} par ${im.pour.split(" = ")[1].replace(/^(−.*)$/, "($1)")}.` : "") : im.pour ? `Je calcule pour ${im.pour}.` : "Je cherche ce qui se calcule en premier."));
      phrases.push(calculs(L[L.length - 1]));
      return devoile(im, phrases, boites => {
        const t = textesDe(boites);
        const h = Math.max(...t.map(b => b.y2 - b.y1));
        const lignes = [];
        t.filter(b => b.y2 - b.y1 > h - 2).map(b => b.y1).sort((a, b) => a - b).forEach(y => { if (!lignes.length || y - lignes[lignes.length - 1] > h * 0.9) lignes.push(y); });
        return boites.map(b => { const k = lignes.findIndex(y => b.y < y + h + 3); return k < 0 ? phrases.length - 1 : Math.min(k, phrases.length - 1); });
      });
    },
    "arbre-facteurs"(im) {
      const niveaux = [];
      const voir = (n, k) => { (niveaux[k] = niveaux[k] || []).push(n); (n.f || []).forEach(x => voir(x, k + 1)); };
      voir(im.arbre, 0);
      const D = niveaux.length - 1;
      const phrases = [`Je décompose ${virgule(im.n)}.`];
      for (let k = 1; k <= D; k += 1) phrases.push(niveaux[k - 1].filter(n => n.f).map(n => `${virgule(n.v)} = ${n.f.map(x => virgule(x.v)).join(" × ")}.`).join(" "));
      phrases.push("Il ne reste que des nombres premiers : je les range.", `${majuscule(et(im.groupes.map(g => `${g.k} facteur${g.k > 1 ? "s" : ""} ${g.p}`)))}.`);
      return devoile(im, phrases, boites => {
        const bas = Math.max(...boites.filter(b => b.type === "circle").map(b => b.y2));
        return boites.map(b => (b.y > bas + 130 ? D + 2 : b.y > bas + 14 ? D + 1 : Math.max(0, Math.ceil((b.y - 37) / 66))));
      });
    },
    "escalier-puissances"(im) {
      const m = im.marches;
      const v = x => String(x.v);
      const phrases = m.map((x, i) => (i ? `${v(m[i - 1])} ${im.pas} = ${v(x)}, donc ${im.base}${x.e} = ${v(x)}.` : `${im.base}${x.e} = ${v(x)}. À chaque marche, je divise par ${im.base}.`));
      return devoile(im, phrases, chaque(b => {
        if (b.type === "path" || b.texte.startsWith("÷")) return Math.floor((b.y1 - 33) / 54) + 1;
        return Math.max(0, Math.round((b.y - 31) / 54));
      }));
    },
    "ligne-scientifique"(im) {
      // (Le nombre et son premier chiffre seulement : rien à dévoiler.)
      if (!im.lignes) return null;
      const lire = l => l.morceaux.map(m => (m.vu !== undefined ? m.vu : m.t)).join("");
      const n = im.lignes.filter(l => !l.petit).length;
      return devoile(im, [im.titre || "", ...Array(n).fill("")], boites => {
        const bandes = rangees(textesDe(boites));
        const debut = bandes.findIndex(b => b.y1 > 92);
        return boites.map(b => { const k = bandeDe(bandes, b); return k < debut ? 0 : Math.min(n, k - debut + 1); });
      });
    },
    "facteurs-relatifs"(im) {
      if (im.paquets) {
        const {nombre: n, taille: t} = im.paquets;
        return devoile(im, [`Un paquet : ${t} jetons −, c’est −${t}.`, `${n} paquets de ${t} jetons −.`, `${im.distance} = ${im.grandeur} jetons − : −${im.grandeur}.`], boites => {
          const premier = boites.filter(b => b.type === "rect" && b.y1 < 40).sort((a, b) => a.x - b.x)[0];
          // (Le compte s'écrit avec les paquets ; le total, après.)
          const bas = Math.max(...boites.map(b => b.y2));
          return boites.map(b => (b.y > bas - 34 ? 2 : b.y > premier.y2 + 36 ? 1 : b.x < premier.x2 + 1 ? 0 : 1));
        });
      }
      return devoile(im, im.produit !== undefined ? ["Je regarde les deux nombres connus.", "Je compte les nombres négatifs.", "Puis je calcule sans les signes."] : ["Je regarde les signes.", "Je compte les facteurs négatifs.", "Puis je calcule sans les signes."], boites => {
        const lignes = rangees(textesDe(boites));
        const cherche = im.produit !== undefined ? textesDe(boites).filter(b => b.y < 65 && valeurDe(b.texte.replace(/[()]/g, "")) === im.cherche)[0] : null;
        const autour = b => b === cherche;
        return boites.map(b => (autour(b) ? 2 : b.y < 64 ? 0 : bandeDe(lignes, b) >= lignes.length - 1 ? 2 : 1));
      });
    },
    // L'égalité qui s'écrit : un « = » après l'autre, une ligne après l'autre.
    "fractions-chaine"(im) {
      // (Trouvé : l'égalité corrigée, sans ses cases.)
      if (im.masque) return im.fini ? DEVOILER["fractions-chaine"](Object.freeze(Object.assign({}, im, {masque: false, unSeul: false, trouves: undefined, fini: undefined}))) : null;
      const ecris = l => l.map(m => (m.t !== undefined ? m.t : "")).join("");
      const seul = im.lignes.length === 1;
      const nb = im.lignes[0].filter(m => m.t === "=").length;
      const lireF = m => fraction(m.f[0].map(x => x.v).join(""), m.f[1].map(x => x.v).join(""));
      if (im.table && im.table.rangs) {
        const {k, entoures: [n, d], rangs: [a, b]} = im.table;
        return devoile(im, [`${n} et ${d} sont dans la table de ${k}.`, `${n} = ${a} × ${k} et ${d} = ${b} × ${k} : je divise les deux par ${k}.`, `Il reste ${fraction(a, b)}.`], parEgal(b2 => b2.y < 50));
      }
      if (im.carre) {
        const {a, b, c, d} = im.carre;
        return devoile(im, [`Je prends ${a} bande${a > 1 ? "s" : ""} sur ${b}.`, `Puis ${c} rangée${c > 1 ? "s" : ""} sur ${d}.`, `Le carré a ${b} × ${d} = ${b * d} cases. ${a} × ${c} = ${a * c} cases sont dans les deux.`, ""], boites => {
          const egal = Math.min(...textesDe(boites).filter(x => x.texte === "=" && x.y > 200).map(x => x.x));
          const cadre = boites.find(x => x.type === "rect");
          const aDroite = textesDe(boites).filter(x => x.x1 > cadre.x2).sort((x, y) => x.y - y.y).filter(x => x.y < 200);
          return boites.map(x => {
            if (x.y > 205) return x.x < egal - 4 ? 0 : 3;
            const i = aDroite.indexOf(x);
            if (i >= 0) return Math.min(i, 2);
            if (x.type === "text") return x.x2 < cadre.x1 + 2 ? 1 : 0;
            if (x.type === "rect") return Math.abs(x.y1 - cadre.y1) < 2 ? 0 : 2;
            return x.x2 - x.x1 < 2 ? 0 : 1;
          });
        });
      }
      if (im.unite) {
        const {n} = im.unite;
        return devoile(im, [`Une part, c’est ${fraction(1, n)}.`, `Il faut ${n} parts pour faire 1.`, im.unite.part ? `${n} × ${fraction(1, n)} = 1 : l’inverse de ${n}, c’est ${fraction(1, n)}.` : `${fraction(1, n)} × ${n} = 1 : l’inverse de ${fraction(1, n)}, c’est ${n}.`], boites => {
          const bas = Math.max(...boites.filter(x => x.type === "rect").map(x => x.y2));
          return boites.map(x => (x.y > bas + 25 ? 2 : x.y < bas - 42 ? 1 : 0));
        });
      }
      if (im.barre) {
        const {unites: u, d} = im.barre;
        if (u === undefined) {
          // (4/5 ÷ 1/10 : la barre de 4/5, coupée en dixièmes.)
          const {num, den} = im.barre;
          const fois = rond(num * d / den);
          const partage = fraction(num, den);
          return devoile(im, [`Une barre de ${partage}. Combien de fois ${fraction(1, d)} dedans ?`, `Je coupe en parts de ${fraction(1, d)} : ${partage} = ${fraction(fois, d)}.`, `Il y a ${fois} fois ${fraction(1, d)} : ${partage} ÷ ${fraction(1, d)} = ${fois}.`], boites => {
            const barre = boites.filter(x => x.type === "rect").sort((p, q) => q.x2 - q.x1 - p.x2 + p.x1)[0];
            const part = (barre.x2 - barre.x1) / d;
            return boites.map(x => (x.y > barre.y2 + 175 ? 2 : x.y > barre.y2 + 90 ? 1 : x.y > barre.y2 + 26 ? 2 : x.y > barre.y2 ? 0
              : x.y < barre.y1 ? (x.x < barre.x1 + part && x.y2 < barre.y1 - 1 ? 1 : 0)
                : x.type === "text" || x.type === "line" || (x.type === "rect" && x.x2 - x.x1 < part + 2 && fois > 1) ? 1 : 0));
          });
        }
        return devoile(im, [`Une barre de ${u} unité${u > 1 ? "s" : ""}. Combien de fois ${fraction(1, d)} dedans ?`, `Dans chaque unité, il y a ${d} parts de ${fraction(1, d)}.`, `Dans ${u}, il y en a ${u} × ${d} = ${u * d}.`, `${u} ÷ ${fraction(1, d)} = ${u} × ${d} = ${u * d}.`], boites => {
          const egal = Math.min(...textesDe(boites).filter(x => x.texte === "=").map(x => x.x));
          const y0 = Math.min(...boites.filter(x => x.type === "rect").map(x => x.y1));
          const cadre = boites.filter(x => x.type === "rect").sort((p, q) => q.x2 - q.x1 - p.x2 + p.x1)[0];
          return boites.map(x => (x.y > cadre.y2 + 90 ? (x.x < egal - 4 ? 0 : 3) : x.y > cadre.y2 + 26 ? 2 : x.y > cadre.y2 ? 0 : x === cadre || (x.type === "rect" && x.x2 - x.x1 > cadre.x2 - cadre.x1 - 3) ? 0 : x.y < y0 ? 1 : 1));
        });
      }
      // Les autres : les lignes, et dans la première les « = ».
      const inverse = im.lignes[0].some(m => m.t === "÷") && im.lignes[0].filter(m => m.f).length > 1 && nb;
      const plan = etapesDUneChaine(im);
      const phrases = Array(plan.nombre).fill("");
      if (im.titre) phrases[0] = "";
      if (inverse) {
        const apres = im.lignes[0].slice(im.lignes[0].findIndex(m => m.t === "÷") + 1, im.lignes[0].findIndex(m => m.t === "=")).find(m => m.f);
        if (apres) phrases[1] = `Diviser par ${lireF(apres)}, c’est multiplier par son inverse.`;
      }
      const bouts = l => l.slice(l.map(m => m.t).lastIndexOf("=") + 1).map(m => (m.f ? lireF(m) : m.t === "−" ? "−" : m.t)).join(" ").replace(/^− /, "−");
      const derniere = im.lignes[im.lignes.length - 1];
      const simples = m => !m.f || (m.f[0].length === 1 && m.f[1].length === 1);
      const reste = derniere.slice(derniere.map(m => m.t).lastIndexOf("=") + 1).every(m => simples(m) && !m.e) ? `Il reste ${bouts(derniere)}.` : "";
      if (inverse && phrases.length > 2) {
        for (let i = 2; i < phrases.length - 1; i += 1) phrases[i] = "Je simplifie.";
        phrases[phrases.length - 1] = reste;
      } else if (im.accolade && phrases.length === 4) {
        const {q, de, a} = im.accolade;
        const sous = im.lignes[0].slice(de, a + 1).map(m => m.t);
        const operation = [["(", sous.includes("+") ? "l’addition entre parenthèses" : "la soustraction entre parenthèses"], ["÷", "la division"], ["×", "la multiplication"]].find(([signe]) => sous.includes(signe))[1];
        phrases.splice(0, 4, "Je cherche ce qui se calcule en premier.", `D’abord ${operation}.`, `Elle vaut ${q[1] === 1 ? q[0] : fraction(...q)}. Puis le reste du calcul.`, "");
      } else if (im.titre && seul && !im.serre && im.lignes[0].some(m => m.f)) {
        phrases[1] = "Je simplifie.";
        phrases[phrases.length - 1] = reste;
      } else if (im.groupee) phrases.forEach((t, i) => { if (i > 1 && i < phrases.length - 1) phrases[i] = "Je groupe pour calculer plus vite."; else if (i === phrases.length - 1 && reste) phrases[i] = reste.replace("Il reste", "En tout :"); });
      // (Le produit vaut 1 : l'inverse se dit, c'est lui qu'on cherche.)
      if (im.conclusion) phrases[phrases.length - 1] = im.conclusion;
      if (seul && ecris(im.lignes[0]) === "") return null;
      return devoile(im, phrases, plan.rangs);
    }
  };
  delete DEVOILER.points3;

  // Une seule ligne, « A = B = C » : une étape par « = » (`avant` : ce qui est
  // là dès le début).
  function parEgal(avant) {
    return boites => {
      const egaux = textesDe(boites).filter(b => b.texte === "=" && !avant(b)).map(b => b.x1).sort((a, b) => a - b);
      return boites.map(b => (avant(b) ? 0 : egaux.filter(x => b.x > x - 1).length));
    };
  }
  // Plusieurs lignes : la première s'écrit « = » par « = », puis une ligne à la
  // fois ; les accolades d'une ligne arrivent après elle.
  function etapesDUneChaine(im) {
    const egaux = im.lignes[0].filter(m => m.t === "=").length;
    const lignes = im.lignes.map((l, i) => ({
      debut: i, accolade: (im.accolades || []).some(a => a.ligne === i) || Boolean(im.accolade && im.accolade.ligne === i)
    }));
    let k = egaux;
    const rangLigne = [], rangAccolade = [];
    lignes.forEach((l, i) => {
      if (i) k += 1;
      rangLigne[i] = k;
      if (l.accolade) {
        // (Un calcul mis de côté sous la première ligne arrive quand on s'en sert.)
        if (im.accolade) rangAccolade[i] = Math.min(i + 2, im.lignes.length - 1) + egaux;
        else if (i === im.lignes.length - 1) { k += 1; rangAccolade[i] = k; } else { k += 1; rangAccolade[i] = k; }
      }
    });
    // (La dernière ligne coupée par un « = » : le résultat arrive tout seul.)
    const fin = im.lignes[im.lignes.length - 1];
    const coupe = im.lignes.length > 1 && fin.slice(1).some(m => m.t === "=");
    const nombre = k + 1 + (coupe ? 1 : 0);
    return {nombre, rangs: boites => {
      const marques = boites.filter(b => b.y2 - b.y1 > 1);
      const titre = im.titre ? 54 : 0;
      const chaine = marques.filter(b => b.y > titre);
      const bandes = rangees(chaine);
      // Une bande est une accolade si elle commence par un tracé ; l'étiquette
      // au-dessus d'une ligne (« l'inverse ») va avec elle.
      const roles = [];
      const haute = Math.max(...textesDe(chaine).map(x => x.y2 - x.y1), 25);
      let ligne = -1;
      bandes.forEach((b, i) => {
        const trace = b.boites.some(x => x.type === "path");
        const grand = Math.max(...textesDe(b.boites).map(x => x.y2 - x.y1), 0);
        if (trace) roles[i] = {accolade: Math.max(0, ligne)};
        else if (roles[i - 1] && roles[i - 1].accolade !== undefined && grand < 28 && ligne < im.lignes.length) roles[i] = roles[i - 1];
        else if (grand < haute * .8 && i < bandes.length - 1) roles[i] = {ligne: ligne + 1, etiquette: true};
        else { ligne += 1; roles[i] = {ligne}; }
      });
      return boites.map(b => {
        if (b.y < titre) return 0;
        const role = roles[bandeDe(bandes, b)];
        if (role.accolade !== undefined) return rangAccolade[role.accolade] === undefined ? nombre - 1 : rangAccolade[role.accolade];
        const i = Math.min(role.ligne, im.lignes.length - 1);
        const bande = bandes[roles.findIndex(r => r.ligne === role.ligne && !r.etiquette)] || bandes[0];
        const xs = textesDe(bande.boites).filter(x => x.texte === "=").map(x => x.x1).sort((p, q) => p - q);
        if (!i) return xs.filter(x => b.x > x - 1).length;
        return rangLigne[i] + (coupe && i === im.lignes.length - 1 && xs.length && b.x > xs[xs.length - 1] - 1 && xs[xs.length - 1] > Math.min(...bande.boites.map(x => x.x1)) + 5 ? 1 : 0);
      });
    }};
  }

  // Une pile de lignes (et de dessins) : un bloc après l'autre, et dans un
  // dessin une ligne après l'autre. Une remarque arrive avec la ligne qu'elle
  // explique ; un nombre trouvé, avec le calcul qui le trouve.
  function pileLigneParLigne(pile) {
    // (Trouvé : le dessin corrigé, sans ses cases.)
    const image = pile.masque ? Object.assign({}, pile, {masque: false, unSeul: false, trouves: undefined, fini: undefined}) : pile;
    const blocs = image.blocs;
    const caches = morceaux => (morceaux || []).map(m => m.cache).filter(c => c !== undefined);
    const lignes = blocs.map(b => caches(b.ligne));
    const finis = t => /[:…]\s*$/.test(t);
    // Avec le bloc d'avant ?
    const colle = i => {
      const b = blocs[i];
      if (!i || !b.ligne) return false;
      const avant = blocs[i - 1];
      const texte = lu(b.ligne);
      const tAvant = avant.ligne ? lu(avant.ligne) : "";
      // (Ce qui explique la dernière flèche arrive avec elle.)
      const fleche = avant.fleches && avant.fleches.ops[avant.fleches.ops.length - 1];
      if (fleche && (texte.startsWith(`${fleche.g} : `) || /^Le même nombre pour les deux/.test(texte))) return true;
      return finis(tAvant) || /^controle/.test(b.ton || "") || (b.ton === "gris" && !texte.includes("=") && i === blocs.length - 1)
        // (Une phrase écrite sur deux lignes.)
        || Boolean(avant.ligne && b.ton === avant.ton && /^[a-zà-ÿ]{2}/.test(texte) && !/=|[.:]\s*$/.test(tAvant))
        // (Les règles des puissances : une liste, d'un coup.)
        || Boolean(avant.ligne && [texte, tAvant].every(t => /^(Même nombre|Puissance d’une)/.test(t)));
    };
    // Un nombre trouvé, écrit dans un dessin : à la ligne qui le calcule ; sans
    // elle, à une étape du dessin (rend null).
    const ligneDe = (c, i) => {
      const meme = lignes.findIndex((l, j) => j > i && l.includes(c));
      if (meme >= 0) return meme;
      return lignes.some((l, j) => j > i && l.some(x => x < c)) ? blocs.length - 1 : null;
    };
    const suivante = i => (blocs[i + 1] && blocs[i + 1].ligne ? i + 1 : null);
    const phrases = [];
    const attente = []; // (les morceaux d'un dessin qui attendent une ligne : [ligne, poser])
    const debuts = [];
    let k = 0;
    let rangs = null;
    // (« 10⁻² = 1 ÷ 100 », écrit en dessous, explique une ligne déjà là : avec elle.)
    const explique = i => {
      const [t, ton] = [blocs[i].ligne ? lu(blocs[i].ligne) : "", blocs[i].ton];
      return i === blocs.length - 1 && ton === "gris" && t.includes(" = ") ? blocs.findIndex((b, j) => j < i && b.ligne && lu(b.ligne).startsWith(`${t.split(" = ")[0]} = `)) : -1;
    };
    const ranges = blocs.map((b, i) => {
      if (explique(i) >= 0) { debuts[i] = debuts[explique(i)]; return Object.assign({}, b, {pas: debuts[i]}); }
      if (i && !colle(i)) k += 1;
      debuts[i] = k;
      const neuf = Object.assign({}, b, {pas: k});
      const base = k;
      const plus = () => { k += 1; return k; };
      const quand = (ligne, poser) => { if (ligne === null) poser(plus()); else attente.push([ligne, poser]); };
      if (b.fleches && b.fleches.lignes.length > 1) neuf.fleches = Object.assign({}, b.fleches, {pas: b.fleches.lignes.map((_, j) => (j ? plus() : base))});
      else if (b.grille && (b.grille.coin === undefined || b.grille.coin === "×")) {
        const {haut, gauche} = b.grille;
        const alEnvers = [...haut, ...gauche].some(m => caches(m).length);
        const pas = {};
        neuf.grille = Object.assign({}, b.grille, {pas});
        // (Une case calculée par une ligne d'en dessous s'écrit avec elle :
        // « 3√3 × √3 = 9 », « 15𝑥 + 15𝑥 = 30𝑥 ».)
        const produit = c => (haut.length ? `${lu(gauche[Math.floor(c / haut.length)])} × ${lu(haut[c % haut.length]).replace(/^(−.*)$/, "($1)")} = ` : "");
        const calculs = b.grille.cases.map((_, c) => blocs.findIndex((x, j) => j > i && x.ligne && lu(x.ligne).startsWith(produit(c))));
        if (alEnvers) {
          const trouvees = b.grille.cases.map(c => caches(c)[0]);
          const suite = suivante(i);
          if (trouvees.some(c => c !== undefined) && suite) {
            quand(suite, v => { pas.tetes = v; });
            pas.cases = trouvees.map(() => 0);
            trouvees.forEach((c, j) => { if (c !== undefined) quand(ligneDe(c, i) || suite, v => { pas.cases[j] = v; }); });
          } else pas.tetes = plus();
        } else if (calculs.every(j => j > 0)) {
          pas.cases = [];
          calculs.forEach((j, c) => quand(j, v => { pas.cases[c] = v; }));
        } else pas.cases = plus();
      } else if (b.barres) {
        const pas = {};
        neuf.barres = Object.assign({}, b.barres, {pas});
        const valeurs = b.barres.rangees.flatMap(r => caches(r.valeur));
        if (valeurs.length) quand(ligneDe(valeurs[0], i), v => { pas.valeur = v; });
        if (b.barres.accolade && caches(b.barres.accolade.morceaux).length) quand(suivante(i), v => { pas.accolade = v; });
      } else if (b.repere && (b.repere.marches || []).length) {
        neuf.repere = Object.assign({}, b.repere);
        quand(suivante(i), v => { neuf.repere.pas = v; });
      } else if (b.cent && b.cent.cache !== undefined) {
        neuf.cent = Object.assign({}, b.cent);
        quand(ligneDe(b.cent.cache, i), v => { neuf.cent.pas = v; });
      } else if (b.cent) {
        neuf.cent = Object.assign({}, b.cent);
        const j = blocs.findIndex((x, n) => n > i && x.ligne && /foncé/.test(lu(x.ligne)));
        if (j > 0) quand(j, v => { neuf.cent.pas = v; });
      } else if (b.uneBarre) {
        const u = b.uneBarre;
        const pas = {lignes: u.lignes.map(plus)};
        pas.tout = k;
        pas.part = u.lignes.length > 1 ? pas.lignes[0] : base;
        neuf.uneBarre = Object.assign({}, u, {pas});
      } else if (b.paquets) {
        const pas = {};
        neuf.paquets = Object.assign({}, b.paquets, {pas});
        ["reste", "accolade"].forEach(nom => { const c = caches(b.paquets[nom]); if (c.length) quand(ligneDe(c[0], i), v => { pas[nom] = v; }); });
      } else if (b.accolade) {
        const pas = {dabord: plus()};
        if (b.accolade.morceaux.some(m => m.signe)) pas.signe = plus();
        neuf.accolade = Object.assign({}, b.accolade, {pas});
      } else if (b.schema && b.schema.formes) {
        const formes = b.schema.formes.map(z => Object.assign({}, z));
        neuf.schema = Object.assign({}, b.schema, {formes});
        const siens = [...new Set(formes.flatMap(z => caches(z.m)))].sort((x, y) => x - y);
        siens.forEach(c => quand(ligneDe(c, i), v => formes.forEach(z => { if (caches(z.m)[0] === c) z.pas = v; })));
      } else if (b.image && !rangs) {
        const dedans = seDevoile(b.image);
        if (dedans) {
          neuf.enLignes = true;
          dedans.forEach((e, j) => { phrases[base + j] = e.phrase; });
          k += dedans.length - 1;
          const regle = dedans[0].rangs;
          rangs = boites => {
            const siennes = boites.filter(x => x.enLignes);
            const r = regle(siennes);
            return boites.map(x => (x.enLignes ? base + r[siennes.indexOf(x)] : 0));
          };
        }
      }
      return neuf;
    });
    attente.forEach(([ligne, poser]) => poser(debuts[ligne]));
    if (!k) return uneSeuleLigne(image, pile);
    const etapes = pasAPas(Object.assign({}, image, {blocs: ranges}), Array.from({length: k + 1}, (_, j) => phrases[j] || ""));
    if (rangs) etapes.forEach((e, j) => Object.assign(e, {rangs, devoile: j}));
    etapes[k].tout = pile;
    // (Les diviseurs communs ne se colorient qu'avec la deuxième liste.)
    const listes = blocs.map((b, i) => (b.ligne && b.ligne.some(m => m.orange) && /^\d+\s:\s1,/.test(lu(b.ligne)) ? debuts[i] : null)).filter(x => x !== null);
    if (listes.length === 2) etapes.slice(0, listes[1]).forEach(e => {
      e.image = Object.freeze(Object.assign({}, e.image, {blocs: e.image.blocs.map(b => (b.ligne ? Object.assign({}, b, {ligne: b.ligne.map(m => (m.orange ? Object.assign({}, m, {orange: false}) : m))}) : b))}));
    });
    return etapes;
  }

  // Une seule ligne, « 365 + 1 = □ » : le calcul d'abord, le nombre ensuite.
  function uneSeuleLigne(image, tout) {
    const [bloc, ...reste] = image.blocs;
    if (!bloc || !bloc.ligne || bloc.ligne.filter(m => m.vu !== undefined && m.cache !== undefined).length !== 1 || reste.some(b => !b.ligne || !/^controle/.test(b.ton || ""))) return null;
    const attend = Object.freeze(Object.assign({}, image, {masque: true, donne: false, trouves: 0, blocs: [bloc, ...reste.map(b => Object.assign({}, b, {vide: true}))]}));
    const fini = Object.freeze(Object.assign({}, image, {masque: false}));
    const avant = lu(bloc.ligne.slice(0, bloc.ligne.findIndex(m => m.vu !== undefined))).replace(/\s*[=:]$/, "");
    const dit = !/\d/.test(avant) ? `Je compte les facteurs : ${avant}.` : /^\d[^a-zà-ÿ]*$/i.test(avant) ? `Je calcule ${avant}.` : `${majuscule(avant)}.`;
    return [{image: attend, phrase: dit, vus: 0, seTrace: true}, {image: fini, phrase: `${majuscule(lu(bloc.ligne))}.`, vus: 9, seTrace: true, tout}];
  }

  function seDevoile(image) {
    if (!image || image.film || image.etapeUnique) return null;
    const faire = DEVOILER[image.outil];
    if (!faire) return null;
    // (« Trouvé » : le dessin corrigé porte encore ses cases, toutes remplies.)
    if (image.masque && !(image.fini || image.etape !== undefined || image.etiquetteTrouvee)) return null;
    return faire(image);
  }

  function pileQuiAvance(image) {
    const [bloc] = image.blocs;
    if (image.masque || image.film) return null;
    if (bloc.temps) return axeDuTemps(image);
    if (bloc.tableau || bloc.double) return lesColonnes(image);
    return (image.blocs.some(b => b.droite) ? laDroiteGraduee(image) : null) ;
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
    // (Un problème en un seul calcul : l'énoncé dessiné, puis le nombre trouvé.)
    if (image && (image.film || image.court)) return image.film || image.court;
    const etapes = enEtapes(image) || (image && image.outil === "t3-pile" && (!image.masque || image.fini) ? pileLigneParLigne(image) : seDevoile(image));
    if (!etapes || !image.lettre) return etapes;
    return etapes.map(etape => Object.assign({}, etape, {phrase: etape.phrase.split(X).join(image.lettre)}));
  }

  // « 4/7 − 2/21 = □/21 » : le calcul une fois tout au même dénominateur,
  // « 12/21 − 2/21 = 10/21. » ; null si le calcul n'a pas cette forme.
  function calculDesFractions(texte) {
    const m = /^(\d+)\/(\d+) ([+−]) (\d+)\/(\d+) = □\/(\d+)$/.exec(String(texte).replace(/\s/g, " "));
    if (!m) return null;
    const [a, b, , c, d, e] = m.slice(1).map(Number);
    if (e % b || e % d) return null;
    const [x, y] = [a * e / b, c * e / d];
    return `Je calcule : ${fraction(x, e)} ${m[3]} ${fraction(y, e)} = ${fraction(m[3] === "+" ? x + y : x - y, e)}.`;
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
    // (Un dessin qui se dévoile : ce qui vient plus tard est caché, ce qui
    // arrive apparaît. Les places se mesurent sur le dessin posé.)
    const devoiler = (g, etape, bouge) => {
      if (!etape.rangs || !g.isConnected) return;
      const repere = g.getScreenCTM();
      if (!repere) return;
      const base = repere.inverse();
      const morceaux = [...g.querySelectorAll("path, line, rect, circle, ellipse, polygon, polyline, text")].filter(e => !e.closest("defs, marker, clipPath, mask, pattern"));
      const boites = morceaux.map(e => {
        const b = e.getBBox();
        // (Un dessin posé dans une pile se mesure dans son repère à lui.)
        const pose = e.closest("[data-en-lignes]");
        const m = (pose ? pose.getScreenCTM().inverse() : base).multiply(e.getScreenCTM());
        const [x1, y1, x2, y2] = [b.x * m.a + m.e, b.y * m.d + m.f, (b.x + b.width) * m.a + m.e, (b.y + b.height) * m.d + m.f];
        return {type: e.localName, x1, y1, x2, y2, x: (x1 + x2) / 2, y: (y1 + y2) / 2, texte: e.textContent.trim(), enLignes: Boolean(pose)};
      });
      etape.rangs(boites).forEach((r, i) => {
        if (r > etape.devoile) morceaux[i].setAttribute("visibility", "hidden");
        else if (r === etape.devoile && r > 0 && bouge && !calme) {
          const vient = doc.createElementNS(SVG, "g");
          vient.setAttribute("class", "dc-vient");
          morceaux[i].replaceWith(vient);
          vient.append(morceaux[i]);
        }
      });
    };
    lieu.replaceChildren(scene);
    const lignes = etapes.map(etape => {
      const p = doc.createElement("p");
      p.className = "jap-phrase";
      // Une phrase par ligne ; un calcul ne se coupe pas.
      (etape.phrase.match(/[^.!?…]+(?:…[^.!?…]*)*[.!?…]/g) || []).forEach(phrase => {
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
    const places = g => new Map([...g.querySelectorAll("[data-piece]")].filter(e => e.querySelector("rect, circle") && e.transform.baseVal.numberOfItems).map(e => {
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
      if (!ancien || !bouge || calme || !scene.animate) { scene.replaceChildren(neuf); devoiler(neuf, etapes[vers], false); dire(0); return; }
      // (Le dessin trace lui-même son geste.)
      if (etapes[vers].seTrace) { scene.replaceChildren(neuf); devoiler(neuf, etapes[vers], true); dire(etapes[vers].rangs ? 450 : 1100); return; }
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

  // Des pièces qui bougent, une droite qui se trace : un vrai geste, à montrer
  // avant un dessin qui se dévoile.
  const faitUnGeste = image => Boolean(image && (image.film || enEtapes(image)));

  const API = Object.freeze({etapesDe, calculDesFractions, etapesDuCours, faitUnGeste, monter});
  if (typeof module === "object" && module.exports) module.exports = API;
  else racine.MATHSGO_DEFI_CALCUL_ANIMATIONS = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
