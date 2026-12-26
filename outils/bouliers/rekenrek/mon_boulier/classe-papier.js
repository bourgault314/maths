/*
 * Mon boulier en classe — les feuilles à imprimer : la fiche du nombre du jour (vide pour être plastifiée, ou avec son
 * nombre), les exercices, les évaluations, et leurs corrigés. Ici, seulement le contenu des pages ; les réglages sont
 * dans classe-ecran.js et le tirage dans classe.js. Les billes sont des dessins SVG : un navigateur n'imprime pas les
 * couleurs de fond si on ne le lui demande pas.
 */
(function (global) {
  "use strict";

  const M = global.MonBoulier;
  const C = global.MonBoulierClasse;
  const HISTOIRES = global.MonBoulierHistoires.fr;
  const { de: unDe, main: uneMain } = global.MonBoulierMains;
  const { CANARD, CUILLERE, MARE, TRACES } = global.MonBoulierDessins;
  const pluriel = (n, un) => `${un}${n > 1 ? "s" : ""}`;
  const mot = (n) => M.enLettres(n, "fr");
  const NOMS = ["Grande section", "CP", "CE1"];
  const ENCRE = "#16304f";
  // En haut, le petit logo de ses fiches ; en bas, la même ligne que sur les autres feuilles imprimées du site.
  const LOGO = `<svg class="logo" viewBox="0 0 108 12" role="img" aria-label="Rekenrek 974">${[..."REKENREK"].map((c, i) => `<circle cx="${6 + 10 * i}" cy="6" r="5" fill="${i < 5 ? "#ff3131" : "#fff"}" stroke="#000" stroke-width=".5"/><text x="${6 + 10 * i}" y="8.500" text-anchor="middle" font-size="7">${c}</text>`).join("")}<text x="85" y="8.700" font-size="7.500">974</text></svg>`;
  const SIGNATURE = '<small class="signature">mathsgo.re · CC BY-NC-SA 4.0</small>';
  const ORAL = ["oreille", "claps"];
  const estOral = (s) => ORAL.includes(s.porte) || s.activite === M.FLASH;

  // ---- Les dessins ----
  // « poussees » : les billes sont poussées à gauche, comme sur un vrai boulier. Sinon elles se touchent toutes au milieu,
  // et l'élève entoure celles qu'il veut. « entoure » : ce qui est déjà entouré, rangée par rangée.
  function boulier(rangees, { poussees = false, entoure = null, reponse = false, cache = null, bleu = false } = {}) {
    const serre = rangees.length > 4;
    const [pas, vide, bord] = [serre ? 10.6 : 13, poussees ? (serre ? 34 : 45) : 0, 7];
    const [large, haut] = [100 + vide + 2 * bord, rangees.length * pas + 2];
    const x = (n, i) => bord + (!poussees || i < n ? 10 * i : vide + 10 * i) + 5;
    const y = (r) => 1 + (r + 0.5) * pas;
    const seconde = bleu ? "#8cc3ee" : "#fff";
    const rang = (n, r) => `<path d="M2 ${y(r)}H${large - 2}" stroke="${ENCRE}" stroke-width="1.2"/>${Array.from({ length: 10 }, (_, i) => `<circle cx="${x(n, i)}" cy="${y(r)}" r="4.6" fill="${(r < 5 ? i < 5 : i >= 5) ? "#e23b3b" : seconde}" stroke="${ENCRE}" stroke-width=".7"/>`).join("")}`;
    const tour = (entoure || []).map((n, r) => (n ? `<rect x="${bord - 0.6}" y="${y(r) - 5.4}" width="${10 * n + 1.2}" height="10.8" rx="5.4" fill="none" stroke="${reponse ? "#08706c" : ENCRE}" stroke-width="1.9"/>` : "")).join("");
    const drap = (cache || []).map((n, r) => (n < 10 ? `<rect x="${bord + 10 * n + 1}" y="${y(r) - pas / 2}" width="${large - bord - 10 * n}" height="${pas}" fill="#c9d3dd" stroke="${serre ? "#c9d3dd" : ENCRE}" stroke-width=".6"/>`+ (serre && r < cache.length - 1 ? "" : `<text x="${(bord + 10 * n + large) / 2}" y="${y(r) + 3}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${ENCRE}">?</text>`) : "")).join("");
    return `<svg class="boulier-papier${serre ? " cent" : ""}" viewBox="0 0 ${large} ${haut}">${poussees ? `<path d="M2 0V${haut}M${large - 2} 0V${haut}" stroke="#a9814e" stroke-width="4"/>` : ""}${rangees.map(rang).join("")}${tour}${drap}</svg>`;
  }
  const rangees = (palier) => M.ranger(0, Math.max(20, palier)).length; // deux, six ou dix, comme dans l'appli
  const pose = (n, palier) => M.ranger(n, Math.max(20, palier));
  const chiffres = (n, classe = "") => `<span class="tracer ${classe}">${[...String(n)].map((c) => `<svg viewBox="8 4 84 132">${TRACES[c].map((d) => `<path d="${d}"/>`).join("")}</svg>`).join("")}</span>`;

  // ---- Les cases à remplir ----
  const boite = (x = "", trouve = true) => `<i class="boite${trouve && x !== "" ? " trouve" : ""}">${x}</i>`;
  const ligne = (...x) => `<span class="calcul">${x.join(" ")}</span>`;
  const somme = (a, b, t, classe) => (classe === 0 ? ligne(a, "et", b, '<span class="colle">, c’est</span>', t) : ligne(a, "+", b, "=", t));
  const aEcrire = (texte = "") => `<i class="a-ecrire${texte ? " trouve" : ""}">${texte}</i>`;
  const rond = (tout, a, b) => `<span class="tout-parties"><svg viewBox="0 0 60 36"><path d="M26 12L14 24M34 12L46 24" stroke="${ENCRE}" stroke-width="1"/></svg><i class="rond tout">${tout}</i><i class="rond gauche">${a}</i><i class="rond droit">${b}</i></span>`;
  function droite(debut, { fleche = null, reponse = false, bouts = true, donne = null, ecrit = null } = {}) {
    const x = (i) => 8 + 9 * i;
    const couleur = reponse ? "#08706c" : ENCRE;
    return `<svg class="droite" viewBox="0 0 106 34"><path d="M3 17h99M98 13.500l4.500 3.500-4.500 3.500" fill="none" stroke="${ENCRE}" stroke-width="1"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${x(i)} ${i % 5 ? 15 : 13.500}v${i % 5 ? 4 : 7}" stroke="${ENCRE}" stroke-width=".9"/>`).join("")}${bouts ? [0, 10].map((i) => `<text x="${x(i)}" y="30" text-anchor="middle">${debut + i}</text>`).join("") : [0, 10].map((i) => (donne !== null && debut + i !== donne ? `<text x="${x(i)}" y="30.500" text-anchor="middle">${debut + i}</text>` : `<rect x="${x(i) - 7}" y="22.500" width="14" height="10.500" rx="2" fill="#fff" stroke="#8ba0b5" stroke-width=".7"/>${ecrit ? `<text class="trouve" x="${x(i)}" y="30.500" text-anchor="middle">${debut + i}</text>` : ""}`)).join("")}${fleche === null ? "" : `<path d="M${x(fleche)} 1.500v9M${x(fleche) - 2.6} 7.500l2.600 3.200 2.600-3.200" fill="none" stroke="${couleur}" stroke-width="1.600" stroke-linecap="round"/>`}${ecrit && fleche % 10 ? `<text class="trouve" x="${x(fleche)}" y="27" text-anchor="middle">${debut + fleche}</text>` : ""}</svg>`;
  }
  // « place » : le nombre à placer. Sa case reste vide, même quand elle porte d'habitude un repère.
  const bande = (palier, n = null, ecrit = "", place = 0) => `<span class="bande">${Array.from({ length: Math.min(10, palier) }, (_, i) => `<b class="${i + 1 === n ? "ici" : ""}">${i + 1 === n ? ecrit : [1, 5, 10].includes(i + 1) && i + 1 !== place ? i + 1 : ""}</b>`).join("")}</span>`;
  const cadres = (cases, n = 0, bleu = false) => `<span class="cadres">${Array.from({ length: cases / 10 }, (_, k) => `<svg viewBox="0 0 101 41">${Array.from({ length: 10 }, (__, i) => { const [x, y] = [0.5 + 20 * (i % 5), 0.5 + 20 * Math.floor(i / 5)]; return `<rect x="${x}" y="${y}" width="20" height="20" fill="#fff" stroke="${ENCRE}" stroke-width="1"/>${10 * k + i < n ? `<circle cx="${x + 10}" cy="${y + 10}" r="7.500" fill="${i < 5 ? "#e23b3b" : bleu ? "#8cc3ee" : "#fff"}" stroke="${ENCRE}" stroke-width=".9"/>` : ""}`; }).join("")}</svg>`).join("")}</span>`;

  // ---- Les images du nombre du jour, au tableau comme sur papier ----
  // Sans nombre : deux mains ouvertes, deux dés sans point, dix canards ; c'est l'élève qui entoure ou dessine.
  const parts = (n) => (n <= 5 ? [n] : n <= 10 ? [5, n - 5] : [6, n - 6]);
  const LEVES = [[], [1], [1, 2], [1, 2, 3], [1, 2, 3, 4], [0, 1, 2, 3, 4]];
  const IMAGES = {
    doigts: (n) => (n === null ? [5, 5] : parts(n)).map((x, i, l) => uneMain({ doigts: LEVES[x], miroir: l.length > 1 && i === 0 })).join(""),
    des: (n) => (n === null ? [0, 0] : n <= 6 ? [n, 0] : parts(n)).map((x) => (x ? unDe({ points: x }) : `<svg viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="20" fill="#fff" stroke="${ENCRE}" stroke-width="3.5"/></svg>`)).join(""),
    canards: (n, bleu) => `<svg viewBox="-3 0 250 98">${Array.from({ length: 10 }, (_, i) => `<g transform="translate(${50 * (i % 5)} ${50 * Math.floor(i / 5)})"${n !== null && i >= n ? ' opacity=".25"' : ""}>${CANARD(i < 5 ? "#ef7a7a" : bleu ? "#8cc3ee" : "#fff")}</g>`).join("")}</svg>`,
    // Une barre pour dix, un rond pour un.
    dessin: (n) => { if (n === null) return ""; const [d, r] = [Math.floor(n / 10), n % 10]; const large = 14 * d + 14 * Math.min(5, r) + 6; return `<svg viewBox="0 0 ${large} 64">${Array.from({ length: d }, (_, i) => `<rect x="${14 * i + 2}" y="2" width="10" height="60" fill="#f6b26b" stroke="${ENCRE}" stroke-width="1"/>${Array.from({ length: 9 }, (__, k) => `<path d="M${14 * i + 2} ${6 * k + 8}h10" stroke="${ENCRE}" stroke-width=".6"/>`).join("")}`).join("")}${Array.from({ length: r }, (_, i) => `<circle cx="${14 * d + 10 + 14 * (i % 5)}" cy="${r > 5 ? 24 + 16 * Math.floor(i / 5) : 32}" r="5" fill="#f6b26b" stroke="${ENCRE}" stroke-width="1"/>`).join("")}</svg>`; },
  };
  const image = (genre, n, bleu) => `<span class="image-jour i-${genre}">${IMAGES[genre](n, bleu)}</span>`;
  // Un exemple de problème dont la réponse est le nombre du jour.
  const exemple = (n) => { const [a, b] = C.coupes(n)[0]; return HISTOIRES.ajoute[0](a, b); };

  // ---- La fiche du nombre du jour ----
  // Sans nombre, la fiche sert tous les jours : rien n'y dépend du nombre, l'élève l'écrit au milieu.
  function titreDuJour(genre, n, { classe, palier }) {
    if (genre === "ecrire" && classe === 0) return "Trace-le";
    if (genre === "doigts") return "Entoure les doigts";
    if (n !== null) return C.CASES[genre].titre({ n, classe, palier });
    if (genre === "lire") return "Construis-le";
    if (genre === "cadre") return `Cadre à ${palier > 10 ? 20 : 10} cases`;
    if (genre === "completer") return palier === 20 || palier === 59 ? "Complète à la dizaine suivante" : `Complète à ${palier}`;
    return genre === "savoir" ? `Qu’est-ce que tu sais sur ${boite()} ?` : C.CASES[genre].titre({ n: 0, classe, palier });
  }
  function caseDuJour(genre, n, reglage, vu) {
    const { classe, palier, bleu } = reglage;
    const N = n === null ? "" : n;
    const [a, b] = n === null ? ["", ""] : C.coupes(n)[0] || ["", ""];
    const T = (x) => boite(vu ? x : "");
    const D = boite(N, false);
    const vides = Array(rangees(palier)).fill(10);
    const billes = (choisies) => boulier(vides, { bleu, entoure: vu ? choisies : null, reponse: true });
    switch (genre) {
      case "lire": return n === null ? billes() : boulier(pose(n, palier), { poussees: true, bleu });
      case "construire": return billes(n && pose(n, palier));
      case "autrement": return billes(n && (M.facons(n, 2, 10).filter((f) => f.join() !== pose(n, 20).join()).at(-1) || pose(n, 20)));
      case "ecrire": return classe === 0 ? `<span class="modeles">${Array.from({ length: Math.min(20, palier) }, (_, i) => `<b>${chiffres(i + 1)}</b>`).join("")}</span>` : `<i class="boite haute${vu ? " trouve" : ""}">${vu ? n : ""}</i>`;
      case "cadre": return cadres(n === null ? (palier > 10 ? 20 : 10) : n > 10 ? 20 : 10, vu ? n : 0, bleu);
      case "completer": { const but = n === null ? ([20, 59].includes(palier) ? "" : palier) : C.but(n, palier); return somme(D, T(but - n), boite(but, false), classe); }
      case "lettres": return aEcrire(vu ? mot(n) : "");
      case "double": return (palier <= 20 ? billes(n && [n, n]) : "") + somme(D, D, T(2 * n), classe);
      case "moitie": return somme(T(n / 2), T(n / 2), D, classe);
      case "partage": return rond(N, vu ? `<em>${a}</em>` : "", vu ? `<em>${b}</em>` : "");
      case "barres": return `<span class="barres"><i>${N}</i><span><i${vu ? ` style="flex-grow:${Math.max(a, n / 4)}"` : ""}>${vu ? `<em>${a}</em>` : ""}</i><i${vu ? ` style="flex-grow:${Math.max(b, n / 4)}"` : ""}>${vu ? `<em>${b}</em>` : ""}</i></span></span>`;
      case "famille": return `<span class="famille">${ligne(T(a), "+", T(b), "=", D)}${ligne(T(b), "+", T(a), "=", D)}${ligne(D, "−", T(a), "=", T(b))}${ligne(D, "−", T(b), "=", T(a))}</span>`;
      case "decomposer": return `<span class="lignes">${(vu ? C.ecritures(n, palier) : Array(3).fill("")).slice(0, 3).map((e) => `<span>${D} = ${aEcrire(e)}</span>`).join("")}</span>`;
      case "dizaines": return ligne(T(Math.floor(n / 10)), pluriel(vu ? Math.floor(n / 10) : 2, "dizaine"), T(n % 10), pluriel(vu ? n % 10 : 2, "unité")).replace("calcul", "calcul long");
      case "voisins": case "dixautour": { const e = genre === "voisins" ? 1 : 10; const m = e === 1 ? ["juste avant", "juste après"] : ["dix de moins", "dix de plus"]; return `<span class="trois"><small>${m[0]}</small><small></small><small>${m[1]}</small>${T(n - e)}${D}${T(n + e)}</span>`; }
      case "ligne": return classe === 0 ? bande(palier, vu ? n : null, vu ? n : "", n) : droite(n === null ? 0 : n === 100 ? 90 : 10 * Math.floor(n / 10), { bouts: false, donne: n, ecrit: vu, reponse: true, fleche: vu ? (n === 100 ? 10 : n % 10) : null });
      case "doigts": case "des": case "canards": case "dessin": return image(genre, vu ? n : null, bleu);
      case "suite": case "rebours": return ligne(D, ...[1, 2, 3].map((k) => T(genre === "suite" ? n + k : n - k)));
      case "comparer": return ligne(T(n - 1), "&lt;", D, "&lt;", T(n + 1));
      case "encadrer": return ligne(T(10 * Math.floor(n / 10)), "&lt;", D, "&lt;", T(10 * Math.floor(n / 10) + 10));
      case "probleme": return vu ? `<span class="exemple">${exemple(n)}</span>` : `<span class="lignes">${aEcrire().repeat(3)}</span>`;
      case "parite": return `<span class="pair"><span class="${vu && n % 2 === 0 ? "entoure" : ""}">pair</span><span class="${vu && n % 2 ? "entoure" : ""}">impair</span></span>`;
      default: return classe === 0 && !vu ? "" : `<span class="lignes">${(vu ? C.savoirs({ n, classe, palier }) : Array(6).fill("")).map((x) => aEcrire(x)).join("")}</span>`;
    }
  }
  function ficheDuJour(cases, n, reglage, vu) {
    const devine = cases.includes("lire") && n !== null && !vu;
    const N = devine ? null : n;
    // Un nombre à deviner n'est écrit nulle part.
    const contenu = (g) => (devine && g !== "lire" ? caseDuJour(g, null, reglage, false) : caseDuJour(g, n, reglage, vu));
    const titre = (g) => titreDuJour(g, devine && g !== "lire" ? null : n, reglage);
    return `<div class="fiche${cases.length === 2 ? " deux-cases" : ""}${vu ? " corrigee" : ""}">${cases.map((g) => `<div class="case p-${g}"><b class="nom">${titre(g)}</b><span class="dedans">${contenu(g)}</span></div>`).join("")}
      ${cases.length === 2 ? "" : `<div class="centre"><small>Le nombre du jour</small><strong>${N === null ? "" : N}</strong></div>`}${LOGO}${SIGNATURE}</div>`;
  }
  // « fiches » : [{ cases, nombre }], le nombre est null pour une fiche vide. Une par feuille couchée, ou deux par feuille
  // debout, à couper au milieu ; une fiche seule y est en double. Les corrigés viennent après.
  function pagesDuJour({ fiches, parPage, corrige, ...reglage }) {
    const serie = (vu) => {
      const liste = fiches.filter(({ nombre }) => !vu || nombre !== null).map(({ cases, nombre }) => ficheDuJour(cases, nombre, reglage, vu));
      if (parPage === 1) return liste.map((f) => `<section class="page couchee">${f}</section>`);
      return Array.from({ length: Math.ceil(liste.length / 2) }, (_, i) => `<section class="page moities"><div>${liste[2 * i]}</div><div>${liste[2 * i + 1] || liste[2 * i]}</div></section>`);
    };
    return { couchee: parPage === 1, pages: [...serie(false), ...(corrige ? serie(true) : [])] };
  }

  // ---- Les questions ----
  function consigne(s) {
    const { activite: a, porte, nombre: n } = s;
    if (porte === "oreille") return a === M.CONSTRUIRE ? "Écoute le nombre. Entoure autant de billes." : "Écoute le nombre. Écris-le.";
    if (porte === "claps") return a === M.CONSTRUIRE ? "Écoute les claquements. Entoure autant de billes." : "Compte les claquements. Écris le nombre.";
    switch (a) {
      case M.LIRE: return porte === "lettres" ? "Combien de billes sont à gauche ? Écris le nombre en lettres." : "Combien de billes sont à gauche ?";
      case M.FLASH: return "Regarde le boulier un instant. Combien de billes as-tu vues ?";
      case M.CONSTRUIRE: return "Entoure le bon nombre de billes.";
      case M.CONTINUER: return `Des billes sont déjà entourées. Continue jusqu’au nombre.`;
      case M.MANUSCRIT: case M.ECRIRE: return "Écris le nombre en chiffres.";
      case M.TRACER: return "Repasse sur les chiffres, puis écris-les tout seul.";
      case M.MONTRER: return porte === "de" ? "Combien de points ?" : "Combien de doigts sont levés ?";
      case M.SUITE: return C.consigneComptine(porte);
      case M.RANG: return porte === "place" ? "Quelle est la place du canard entouré ?" : porte === "bille" ? `Pars d’en haut à gauche. Entoure la ${M.rang(n, "fr")} bille.` : `Entoure le ${M.rang(n, "fr")} canard en partant de la mare.`;
      case M.DIZAINES: return porte === "nombre" ? "Écris le nombre." : s.cherche === "dizaines" ? "Combien de dizaines entières ?" : "Quel est le chiffre des unités ?";
      case M.VOISIN: return porte.startsWith("apres") ? "Écris le nombre juste après." : "Écris le nombre juste avant.";
      case M.COMPARER: return porte === "autant" ? "Entoure la lettre où il y a autant de billes que de canards." : porte.startsWith("plus") ? "Entoure la lettre où il y a le plus de billes." : "Entoure la lettre où il y a le moins de billes.";
      case M.COUVERTS: return porte === "manque" ? "Combien de cuillères manque-t-il ?" : porte === "chiffres" ? `Il faut ${n} ${pluriel(n, "cuillère")}. Entoure-${n > 1 ? "les" : "la"}.` : "Une cuillère par assiette : combien en faut-il ?";
      case M.SIGNES: return "Écris le bon signe : < ou = ou >";
      case M.RANGER: return porte === "croissant" ? "Range du plus petit au plus grand." : "Range du plus grand au plus petit.";
      case M.DROITE: return porte === "entre" ? "Quelle dizaine vient juste avant ?" : porte === "placer" ? s.classe === 0 ? "Écris le nombre dans sa case." : "Place le nombre sur la ligne." : s.classe === 0 ? "Quel nombre va dans la case grise ?" : "Quel nombre est sous la flèche ?";
      case M.CACHEES: return `Il y a ${s.palier} billes en tout. Combien sont cachées ?`;
      case M.DECOMPOSER: return porte === "rond" ? "Trouve le nombre qui manque." : "Trouve plusieurs façons de faire ce nombre.";
      case M.DOUBLES: return "Trouve le double.";
      case M.MOITIES: return "Trouve la moitié.";
      case M.PARITE: return "Entoure « pair » ou « impair ».";
      case M.PROBLEMES: return s.classe === 0 ? "Écoute l’histoire, cherche, puis écris ta réponse." : "Lis, cherche, puis écris ta réponse.";
      case M.COLONNES: case M.RETRAIT: return porte === "posee" ? "Calcule." : "Pose l’opération et calcule.";
      default: return "Calcule.";
    }
  }
  function table(s) {
    const { large, haut } = M.TABLE;
    const [l, h] = [large + 12, (s.palier === 5 ? 2 : 3) * haut + 8];
    const la = s.porte === "manque" ? s.montre : 0;
    return `<svg class="table" viewBox="0 0 ${l} ${h}"><rect x="1" y="1" width="${l - 2}" height="${h - 2}" rx="7" fill="#fbf1e0" stroke="#a9814e" stroke-width="1.400"/>${s.assiettes.map(([px, py], i) => { const [x, y] = [px + 6, py + 6]; return `<circle cx="${x + 12}" cy="${y + 15.5}" r="9" fill="#fff" stroke="${ENCRE}" stroke-width="1"/><circle cx="${x + 12}" cy="${y + 15.5}" r="5.500" fill="none" stroke="#8ba0b5" stroke-width=".9"/>${i < la ? `<g transform="translate(${x + 22} ${y}) rotate(90) scale(.5)">${CUILLERE("#dfe6ec")}</g>` : ""}`; }).join("")}</svg>`;
  }
  function file(s, bleu) {
    const canards = Array.from({ length: Math.min(10, s.palier) }, (_, i) => `<svg class="${s.porte === "place" && i + 1 === s.attendu ? "entoure" : ""}" viewBox="-3 1 50 46">${CANARD(i < 5 ? "#ef7a7a" : bleu ? "#8cc3ee" : "#fff")}</svg>`);
    const rangs = [MARE, ...canards];
    return `<span class="file">${(s.porte === "droite" ? rangs.reverse() : rangs).join("")}</span>`;
  }
  // L'opération déjà posée dans le quadrillage : la première ligne reste libre pour la retenue.
  function dejaPosee(s) {
    const rang = (i) => 10 * i + 8.2;
    const chiffre = (x, y, c) => `<text x="${x}" y="${y}" text-anchor="middle">${c}</text>`;
    const bas = s.termes.length;
    return `${s.termes.map((n, i) => (n > 9 ? chiffre(25, rang(i + 1), Math.floor(n / 10)) : "") + chiffre(35, rang(i + 1), n % 10)).join("")}${chiffre(15, rang(bas), s.activite === M.RETRAIT ? "−" : "+")}<path class="trait" d="M10 ${10 * (bas + 1)}H40"/>`;
  }
  // L'énoncé d'une question, avec la place pour répondre. Le corrigé est à part, en toutes lettres.
  function enonce(s, bleu) {
    const { activite: a, porte, nombre: n, palier, classe } = s;
    const vide = boite();
    const donne = (x) => boite(x, false);
    const toutes = () => boulier(Array(palier > 10 ? rangees(palier) : 1).fill(10), { bleu });
    if (a === M.CONSTRUIRE) return (estOral(s) ? "" : porte === "lettres" ? `<b class="mot">${mot(n)}</b>` : donne(n)) + toutes();
    if (estOral(s)) return vide;
    switch (a) {
      case M.LIRE: return boulier(palier > 10 ? pose(n, palier) : [n], { poussees: true, bleu }) + (porte === "lettres" ? aEcrire() : vide);
      case M.CONTINUER: { const r = palier > 10 || n > 10 ? rangees(palier) : 1; return donne(n) + boulier(Array(r).fill(10), { bleu, entoure: M.ranger(s.montre, 10 * r) }); }
      case M.MANUSCRIT: case M.ECRIRE: return `<b class="mot">${mot(n)}</b>${vide}`;
      case M.TRACER: return `${chiffres(n, "modele")}${chiffres(n).repeat(n > 9 ? 3 : 5)}${'<i class="a-refaire"></i>'.repeat(3)}`;
      case M.MONTRER: return `<span class="images ${porte}">${s.images.map((x) => (porte === "de" ? unDe(x) : uneMain(x))).join("")}</span>${vide}`;
      case M.SUITE: return ligne(...s.bande.map(donne), vide);
      case M.RANG: return porte === "bille" ? boulier([10, 10], { bleu }) : file(s, bleu) + (porte === "place" ? vide : "");
      case M.DIZAINES: { const parts = [`${Math.floor(n / 10)} ${pluriel(Math.floor(n / 10), "dizaine")}`, `${n % 10} ${pluriel(n % 10, "unité")}`]; return porte === "nombre" ? `<b class="mot">${(s.unitesDabord ? parts.reverse() : parts).join(" et ")}</b>${vide}` : donne(n) + vide; }
      case M.VOISIN: return porte.startsWith("apres") ? ligne(donne(s.montre), vide) : ligne(vide, donne(s.montre));
      case M.COMPARER: return `${s.places ? `<svg class="troupe" viewBox="-2 0 104 ${26 * Math.ceil(s.places.length / 4) + 4}">${s.places.map((k, i) => `<g transform="translate(${(i % 4) * 25 + ((k * 7) % 5)} ${Math.floor(i / 4) * 26 + ((k * 5) % 5)}) scale(.46)">${CANARD("#f9c23c")}</g>`).join("")}</svg>` : ""}<span class="paires">${s.paire.map((x, i) => `<b>${"ABC"[i]}</b>${boulier(palier > 10 ? M.ranger(x, 20) : [x], { poussees: true, bleu })}`).join("")}</span>`;
      case M.COUVERTS: return porte === "chiffres" ? `<svg class="cuilleres" viewBox="0 0 ${14 * palier} 40">${Array.from({ length: palier }, (_, i) => `<g transform="translate(${14 * i + 2} 1)">${CUILLERE("#dfe6ec")}</g>`).join("")}</svg>` : table(s) + vide;
      case M.SIGNES: return ligne(s.termes[0], vide, s.termes[1]);
      case M.RANGER: return `${ligne(...s.cartes.map(donne))}<span class="fleche">→</span>${ligne(...s.cartes.map(() => vide).join(porte === "croissant" ? "|&lt;|" : "|&gt;|").split("|"))}`;
      case M.DROITE: {
        if (porte === "entre") return ligne(vide, donne(n));
        const dessin = classe === 0 ? bande(palier, porte === "lire" ? n : null, "", n) : droite(n === 100 ? 90 : 10 * Math.floor(n / 10), { fleche: porte === "lire" ? (n === 100 ? 10 : n % 10) : null });
        return porte === "lire" ? dessin + vide : donne(n) + dessin;
      }
      case M.CACHEES: return boulier(M.ranger(s.montre, palier), { bleu, cache: M.ranger(s.montre, palier) }) + vide;
      case M.DECOMPOSER: return porte === "rond" ? rond(n, s.montre, "") : donne(n) + `<span class="facons">${Array(Math.min(3, M.faconsDe(s).length)).fill(ligne(...Array(porte === "trois" ? 3 : 2).fill(vide).join(`|${classe ? "+" : "et"}|`).split("|"))).join("")}</span>`;
      case M.DOUBLES: return somme(n, n, vide, classe);
      case M.MOITIES: return somme(vide, vide, n, classe);
      case M.PARITE: return `<b class="nombre">${n}</b><span class="pair"><span>pair</span><span>impair</span></span>`;
      case M.PROBLEMES: return `<p>${HISTOIRES[s.facon][s.histoire](...s.termes)}</p><span class="recherche"><small>${classe ? "Mon calcul ou mon dessin" : "Mon dessin"}</small></span><span class="reponse"><small>Ma réponse</small>${vide}</span>`;
      case M.COLONNES: case M.RETRAIT: return `${porte === "posee" ? "" : `<b class="mot">${s.termes.join(a === M.RETRAIT ? " − " : " + ")}</b>`}<svg class="quadrillage" viewBox="-.5 -.5 41 ${10 * (s.termes.length + 2) + 1}">${Array.from({ length: s.termes.length + 3 }, (_, i) => `<path d="M0 ${10 * i}H40" />`).join("")}${Array.from({ length: 5 }, (_, i) => `<path d="M${10 * i} 0V${10 * (s.termes.length + 2)}"/>`).join("")}${porte === "posee" ? dejaPosee(s) : ""}</svg>`;
      default: { const signe = { [M.AJOUTER]: "+", [M.ENLEVER]: "−", [M.TABLES]: "×" }[a]; return ligne(s.termes[0], signe, s.trou ? vide : s.termes[1], "=", s.trou ? s.total : vide); }
    }
  }
  // La réponse, telle que le professeur la lit.
  function reponse(s) {
    const { activite: a, porte, nombre: n, attendu, classe } = s;
    const R = (x = attendu) => `<b>${x}</b>`;
    const egalite = (a, b, t) => (classe === 0 ? `${a} et ${b}, c’est ${t}` : `${a} + ${b} = ${t}`); // pas de signe en grande section
    if (porte === "claps") return `${R(n)} ${pluriel(n, "claquement")}`;
    if (porte === "oreille") return `${R(n)} ${mot(n)}`;
    switch (a) {
      case M.FLASH: case M.MONTRER: return R(n);
      case M.LIRE: return porte === "lettres" ? `${n} : ${R(mot(n))}` : R(n);
      case M.CONSTRUIRE: return `${R(n)} ${n > 10 ? `: ${M.ranger(n, 100).filter(Boolean).length > 2 ? `${Math.floor(n / 10)} rangées${n % 10 ? ` et ${n % 10} ${pluriel(n % 10, "bille")}` : ""}` : M.ranger(n, 20).filter(Boolean).join(" et ")}` : pluriel(n, "bille")}`;
      case M.CONTINUER: return `jusqu’à ${n} : encore ${R(n - s.montre)}`;
      case M.MANUSCRIT: case M.ECRIRE: return `${mot(n)} : ${R(n)}`;
      case M.SUITE: return `${s.bande.join(", ")}, ${R()}`;
      case M.RANG: return porte === "place" ? `${R()}<sup>${attendu === 1 ? "er" : "e"}</sup>` : porte === "bille" ? `la ${R(M.rang(n, "fr"))} bille${n > 10 ? `, la ${n - 10}<sup>${n === 11 ? "re" : "e"}</sup> en bas` : ""}` : `le ${R(M.rang(n, "fr"))}${porte === "droite" ? ", mare à droite" : ""}`;
      case M.DIZAINES: return porte === "nombre" ? R() : `${n} : ${R()} ${pluriel(attendu, s.cherche === "dizaines" ? "dizaine" : "unité")}`;
      case M.VOISIN: return porte.startsWith("apres") ? `${s.montre}, ${R()}` : `${R()}, ${s.montre}`;
      case M.COMPARER: return `${R("ABC"[s.paire.indexOf(attendu)])} (${s.paire.join(porte === "autant" ? ", " : " et ")})`;
      case M.COUVERTS: return porte === "chiffres" ? `${R(n)} ${pluriel(n, "cuillère")}` : porte === "manque" ? `${s.montre} sur ${n} : il en manque ${R()}` : R();
      case M.SIGNES: return `${s.termes[0]} ${R(["&lt;", "=", "&gt;"][attendu])} ${s.termes[1]}`;
      case M.RANGER: return R(s.ordre.join(porte === "croissant" ? " &lt; " : " &gt; "));
      case M.DROITE: return porte === "entre" ? `${R()}, ${n}` : R(n);
      case M.CACHEES: return egalite(s.montre, R(), s.palier);
      case M.DECOMPOSER: return porte === "rond" ? `${n}, c’est ${s.montre} et ${R()}` : `${n} : ${M.faconsDe(s).map((f) => f.join(classe ? " + " : " et ")).join(", ")}`;
      case M.DOUBLES: return egalite(n, n, R());
      case M.MOITIES: return egalite(R(), R(), n);
      case M.PARITE: return `${n} : ${R(n % 2 ? "impair" : "pair")}`;
      case M.PROBLEMES: return C.calculDuProbleme(s).replace(/\[(\d+)\]/g, "<b>$1</b>");
      case M.COLONNES: case M.RETRAIT: return `${s.termes.join(a === M.RETRAIT ? " − " : " + ")} = ${R()}`;
      default: { const signe = { [M.AJOUTER]: "+", [M.ENLEVER]: "−", [M.TABLES]: "×" }[a]; return `${s.termes[0]} ${signe} ${s.trou ? R() : s.termes[1]} = ${s.trou ? s.total : R()}`; }
    }
  }
  const aDire = (s) => (s.porte === "oreille" ? "À lire à la classe, deux fois chaque nombre." : s.porte === "claps" ? "À taper dans les mains, deux fois chaque nombre." : s.activite === M.FLASH ? `À montrer sur un vrai boulier pendant ${String(M.secondesFlash(s.porte)).replace(".", ",")} seconde${M.secondesFlash(s.porte) > 1 ? "s" : ""}, puis à cacher.` : "");

  // Une seule colonne pour ce qui est large, deux pour le reste.
  const LARGES = [M.PROBLEMES, M.RANG, M.RANGER, M.TRACER];
  const enUneColonne = (s) => LARGES.includes(s.activite) || (s.activite === M.DROITE && s.classe === 0);
  // En haut de la feuille : la classe et jusqu'où vont les nombres. « Je continue » à partir de 10 va jusqu'à 20 dès la grande
  // section, comme dans l'appli ; les tables de 6 à 9 viennent après le CE1. La feuille le dit.
  function niveau({ classe, palier }, questions = []) {
    const loin = Math.max(palier, ...questions.filter((s) => s.activite === M.CONTINUER || (s.activite === M.SUITE && palier === 5)).map((s) => 10 * Math.ceil(s.nombre / 10)));
    const plus = questions.some((s) => s.activite === M.TABLES && s.termes.some((x) => x > 5 && x < 10) && !["table-2", "table-3", "table-4", "table-5", "table-10"].includes(s.porte));
    return `${NOMS[classe]}${plus ? " et plus" : ""}, jusqu’à ${palier === 59 ? 59 : loin}`;
  }
  function lesQuestions(questions, { lignes, debut = 0, seule, bleu, haut = "" }) {
    const [s] = questions;
    return `<ol class="liste-questions q-${s.activite} m-${s.porte.replace("-tete", "")} p${s.palier}${s.palier > 20 ? " cent" : ""} c${s.classe}${enUneColonne(s) ? " une" : ""}${estOral(s) && s.activite !== M.CONSTRUIRE ? " oral" : ""}" style="--lignes:${lignes}${haut}" start="${debut + 1}">${questions.map((q, k) => `<li><b class="numero">${debut + k + 1}</b>${seule ? "" : `<h3>${consigne(q)}</h3>`}<div>${enonce(q, bleu)}</div></li>`).join("")}</ol>`;
  }
  function feuilles(questions, { titre, note, version, ...reglage }) {
    const [s] = questions;
    const parPage = s.activite === M.PROBLEMES ? 5 : questions.length;
    const consignes = new Set(questions.map(consigne));
    const seule = consignes.size === 1;
    const pages = [];
    for (let i = 0; i < questions.length; i += parPage) {
      const ici = questions.slice(i, i + parPage);
      const suite = i > 0;
      pages.push(`<section class="page"><header><div><h1>${titre}</h1><small>${niveau(reglage, questions)}</small></div>${version ? `<b class="version">${version}</b>` : ""}${note ? `<b class="note">${suite ? "suite" : "<i></i> / 10"}</b>` : ""}</header>
        <p class="qui"><span>Prénom</span><i></i><span>Date</span><i class="court"></i></p>${seule ? `<h2>${consigne(s)}</h2>` : ""}
        ${lesQuestions(ici, { lignes: Math.ceil(parPage / (enUneColonne(s) ? 1 : 2)), debut: i, seule, bleu: reglage.bleu })}${LOGO}${SIGNATURE}</section>`);
    }
    return pages;
  }
  // Sans corrigé, il reste la feuille du professeur quand les questions se disent ou se montrent.
  const enTete = (corrige) => (corrige ? "Corrigé" : "À lire par le professeur");
  function pageCorrige(titre, listes, noms, reglage, regle = "", corrige = true) {
    const dire = aDire(listes[0][0]);
    return `<section class="page corrige"><header><div><h1>${enTete(corrige)} · ${titre}</h1><small>${niveau(reglage, listes.flat())}</small></div></header>${dire ? `<h2>${dire}</h2>` : ""}
      <div class="colonnes-corrige${listes.length === 1 && listes[0].length > 10 ? " partage" : ""}">${listes.map((l, i) => `<div>${noms[i] ? `<h3>Version ${noms[i]}</h3>` : ""}<ol>${l.map((s) => `<li>${reponse(s)}</li>`).join("")}</ol></div>`).join("")}</div>${regle ? `<p>${regle}</p>` : ""}${LOGO}${SIGNATURE}</section>`;
  }
  function pagesExercice({ titre, questions, corrige, ...reglage }) {
    const aCorriger = (corrige || estOral(questions[0])) && questions[0].activite !== M.TRACER;
    return { couchee: false, pages: [...feuilles(questions, { titre, ...reglage }), ...(aCorriger ? [pageCorrige(titre, [questions], [""], reglage, "", corrige)] : [])] };
  }
  // Une dictée est lue à toute la classe en même temps : une seule version.
  const uneVersion = (questions) => estOral(questions[0]);
  function pagesEvaluation({ titre, versions, deuxVersions, corrige, ...reglage }) {
    const listes = deuxVersions && !uneVersion(versions[0]) ? versions : [versions[0]];
    const noms = listes.length > 1 ? ["A", "B"] : [""];
    return { couchee: false, pages: [...listes.flatMap((l, i) => feuilles(l, { titre: `Évaluation · ${titre}`, note: true, version: noms[i], ...reglage })),
      ...(corrige || estOral(listes[0][0]) ? [pageCorrige(titre, listes, noms, reglage, `Réussi à partir de ${M.REGLES.evaluation.valide} bonnes réponses sur ${M.REGLES.evaluation.questions}, comme dans l’appli.`, corrige)] : [])] };
  }

  // ---- La feuille mélangée ----
  // La hauteur d'une ligne de questions, en millimètres : c'est ce qui décide combien il y en a, et ce qui tient sur la page.
  function hauteur(s) {
    const cent = s.palier > 20;
    const petite = s.classe === 0 ? 21 : 16;
    if (s.activite === M.CONSTRUIRE) return cent ? (s.porte === "lettres" ? 48 : 42) : s.classe === 0 ? 35 : 33;
    if (estOral(s)) return 21;
    switch (s.activite) {
      case M.LIRE: case M.CONTINUER: return cent ? 42 : s.classe === 0 ? 38 : 34;
      case M.CACHEES: return cent ? 42 : s.classe === 0 ? 38 : 34;
      case M.TRACER: return 21;
      case M.MONTRER: return 31;
      case M.RANG: return s.porte === "place" ? 23 : 27;
      case M.COMPARER: return 36;
      case M.COUVERTS: return 36;
      case M.MANUSCRIT: case M.ECRIRE: return 25;
      case M.DIZAINES: return s.porte === "nombre" ? 26 : 22;
      case M.DROITE: return s.porte === "entre" ? petite : s.classe === 0 ? 24 : 42;
      case M.DECOMPOSER: return s.porte === "rond" ? 42 : s.classe === 0 ? 46 : 38;
      case M.COLONNES: case M.RETRAIT: return 10 * (s.termes.length + 2) * 0.9 + 5;
      case M.PROBLEMES: return 44;
      default: return petite;
    }
  }
  const colonnesDe = (s) => (enUneColonne(s) ? 1 : 2);
  const LIGNES = 5; // au plus, pour une activité
  const combienMelees = (s) => LIGNES * colonnesDe(s);
  const TITRE = 13;
  // Les pages : quatre exercices au plus sur chacune, et autant de lignes que la place le permet, partagées entre eux.
  function repartir(exercices) {
    const LIBRE = [238, 252]; // la première page porte aussi le prénom
    const pages = [];
    const poser = (ici) => {
      const libre = LIBRE[pages.length ? 1 : 0];
      const blocs = ici.map((e) => { const [l] = e.versions; return { ...e, h: hauteur(l[0]), lignes: 1, max: Math.min(LIGNES, Math.floor(l.length / colonnesDe(l[0]))) }; });
      const pris = () => blocs.reduce((t, b) => t + TITRE + b.lignes * b.h, 0);
      if (pris() > libre && ici.length > 1) { const k = Math.ceil(ici.length / 2); poser(ici.slice(0, k)); poser(ici.slice(k)); return; }
      for (;;) {
        const [b] = blocs.filter((x) => x.lignes < x.max && pris() + x.h <= libre).sort((x, y) => x.lignes * x.h - y.lignes * y.h);
        if (!b) break;
        b.lignes += 1;
      }
      const vide = TITRE * blocs.length;
      const large = Math.min(1.3, (libre - vide) / (pris() - vide)); // un peu plus d'air s'il reste de la place
      pages.push(blocs.map((b) => ({ ...b, haut: (large * b.lignes * b.h).toFixed(1), versions: b.versions.map((l) => l.slice(0, b.lignes * colonnesDe(l[0]))) })));
    };
    const parPage = Math.ceil(exercices.length / Math.ceil(exercices.length / 4));
    for (let i = 0; i < exercices.length; i += parPage) poser(exercices.slice(i, i + parPage));
    return pages;
  }
  // « exercices » : [{ nom, versions: [questions A, questions B] }]. « note » : une évaluation, avec ses points par exercice.
  function pagesMelange({ exercices, note, deuxVersions, corrige, ...reglage }) {
    const noms = note && deuxVersions ? ["A", "B"] : [""];
    const paquets = repartir(exercices.map((e, i) => ({ ...e, rang: i + 1 })));
    const poses = paquets.flat();
    const total = poses.reduce((t, e) => t + e.versions[0].length, 0);
    const titre = note ? "Évaluation" : "Exercices";
    const toutes = poses.flatMap((e) => e.versions.flat());
    const duProf = poses.filter((e) => corrige || estOral(e.versions[0][0]));
    const bloc = ({ rang, nom, versions, lignes, haut }, v) => {
      const l = versions[v];
      const seule = new Set(l.map(consigne)).size === 1;
      return `<div class="exercice"><h2><b class="rang">${rang}</b><span>${seule ? consigne(l[0]) : nom}</span>${note ? `<em class="points-exercice">… / ${l.length}</em>` : ""}</h2>${lesQuestions(l, { lignes, seule, bleu: reglage.bleu, haut: `;height:${haut}mm` })}</div>`;
    };
    const pages = noms.flatMap((nom, v) => paquets.map((paquet, k) => `<section class="page melee"><header><div><h1>${titre}${k ? " (suite)" : ""}</h1><small>${niveau(reglage, toutes)}</small></div>${nom ? `<b class="version">${nom}</b>` : ""}${note && !k ? `<b class="note"><i></i> / ${total}</b>` : ""}</header>
        <p class="qui">${k ? "" : '<span>Prénom</span><i></i><span>Date</span><i class="court"></i>'}</p>${paquet.map((e) => bloc(e, v)).join("")}${LOGO}${SIGNATURE}</section>`));
    const corriges = (corrige ? noms : [""]).map((nom, v) => `<section class="page corrige"><header><div><h1>${enTete(corrige)} · ${titre}</h1><small>${niveau(reglage, toutes)}</small></div>${nom ? `<b class="version">${nom}</b>` : ""}</header><div class="corrige-mele">${duProf.map((e) => { const l = e.versions[v].filter((s) => s.activite !== M.TRACER); return l.length ? `<div><h3>${e.rang}. ${e.nom}</h3>${aDire(l[0]) ? `<p>${aDire(l[0])}</p>` : ""}<ol>${l.map((s) => `<li>${reponse(s)}</li>`).join("")}</ol></div>` : ""; }).join("")}</div>${LOGO}${SIGNATURE}</section>`);
    return { couchee: false, pages: [...pages, ...(duProf.length ? corriges : [])] };
  }

  // Un « ? » ne passe jamais seul à la ligne.
  const soigner = (f) => (reglage) => { const { couchee, pages } = f(reglage); return { couchee, pages: pages.map((p) => p.replace(/ ([?:])(?=[ <])/g, "\u00a0$1")) }; };
  global.MonBoulierPapier = { pagesDuJour: soigner(pagesDuJour), pagesExercice: soigner(pagesExercice), pagesEvaluation: soigner(pagesEvaluation), pagesMelange: soigner(pagesMelange), combienMelees, uneVersion, titreDuJour, image, exemple };
})(globalThis);
