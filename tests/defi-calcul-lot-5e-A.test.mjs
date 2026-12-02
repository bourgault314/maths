// Défi calcul — lot 5e-A « l'étage de la 5e » (02/12/2026), première moitié :
// la table des modules de tout le collège (carte v3), la version 19 de la
// progression, la place sur le serveur, l'étoile de 6e « Quotient et reste :
// diviseur à deux chiffres » (M11-3), la 5e cachée (réglage 7, défaut 6,
// « ?essai=1 »), les ceintures du collège, les onglets en deux rangées et la
// classe sous le nom de la ceinture (choix de Gwenaël du 02/12).
//
// Les témoins de version 18 (tests/defi-calcul-lot-5e-A-version-18.json) sont
// des progressions JOUÉES par le moteur du main d'avant le lot (45032d97) :
// la 6e finie avec sa ceinture, une 6e commencée, un début. Les rangs de la
// version 18 (tests/defi-calcul-lot-5e-A-rangs-18.json) viennent du même
// moteur.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFile(new URL(chemin, import.meta.url), "utf8");
const V18 = JSON.parse(await lire("./defi-calcul-lot-5e-A-version-18.json"));
const RANGS_18 = JSON.parse(await lire("./defi-calcul-lot-5e-A-rangs-18.json")).rangs;
const CARTE = CORE.carte();
const copie = x => JSON.parse(JSON.stringify(x));
const PAR_ETOILE = ["b", "e", "a", "x", "r", "q", "pe", "d", "s", "ar", "g", "w"];

// ------------------------------------------------------------ la table v3

test("la table du collège (carte v3, partie 6) : chaque module à son nombre d'étoiles définitif, cinq modules neufs à la fin", () => {
  const attendu = {R1: 1, R2: 2, R3: 1, R4: 2, R5: 3, R6: 2, C2: 4, C5: 2, X1: 3, X2: 2, X3: 2, X4: 2, X5: 2, X6: 2, X7: 3,
    M4: 9, M11: 3, D11: 2, D13: 1, D15: 2, F7: 2, F10: 2, F12: 2, F13: 3, P1: 4, P2: 3, P3: 3, P4: 4, E1: 6, L1: 4, L2: 8, F15: 2, M14: 1};
  Object.entries(attendu).forEach(([id, n]) => assert.equal(P.NIVEAUX[id], n, id));
  assert.deepEqual(P.CODES.slice(-6), ["D16", "E1", "L1", "L2", "F15", "M14"], "les neufs après D16 : l'ordre d'avant ne bouge pas");
  assert.deepEqual(P.CODES.slice(0, -5), Object.keys(P.NIVEAUX_18), "les codes d'avant, dans le même ordre");
  // Le noyau et la progression disent la même table.
  CARTE.modules.forEach(m => assert.equal(m.niveaux, P.NIVEAUX[m.id], m.id));
  assert.equal(CARTE.modules.length, 80);
  // Rien de réservé n'est jouable : seules M11-3 et les étoiles d'avant le sont.
  const jouables = CARTE.modules.flatMap(m => m.paliers.map((pal, i) => (pal ? `${m.id}-${i + 1}` : null)).filter(Boolean));
  assert.equal(jouables.length, 170);
  assert.ok(jouables.includes("M11-3"));
  ["M4-9", "R1-1", "E1-1", "L2-8", "P4-4", "X6-2"].forEach(cle => assert.ok(!jouables.includes(cle), cle));
});

test("les rangs (règle 14) : chaque place de la version 18 garde son rang ; les places neuves viennent après, une fois chacune", () => {
  Object.entries(RANGS_18).forEach(([cle, rang]) => {
    const [id, n] = cle.split("-");
    assert.equal(P.rangDe(id, Number(n)), rang, cle);
  });
  // Les places d'aujourd'hui : chacune son rang, retrouvé par competenceDeRang.
  const vus = new Map();
  P.CODES.forEach(id => {
    for (let n = 1; n <= P.NIVEAUX[id]; n += 1) {
      const r = P.rangDe(id, n);
      assert.ok(!vus.has(r), `${id}-${n} et ${vus.get(r)} : le même rang ${r}`);
      vus.set(r, `${id}-${n}`);
      assert.deepEqual(P.competenceDeRang(r), {module: id, niveau: n});
    }
  });
  assert.ok(P.rangDe("M4", 9) >= 247 && P.rangDe("M11", 3) >= 247, "les deux places neuves jouables ou réservées viennent après la version 18");
  // Une place réservée disparue (R1-2) : son rang ne rend plus rien.
  assert.equal(P.competenceDeRang(RANGS_18["R1-2"]), null);
});

// ------------------------------------------------------------ la version 19

test("la version 19 : VERSION et VERSION_CARTE ensemble ; neuf ceintures ; le serveur refuse une page de version 18", async () => {
  assert.equal(P.VERSION, 19);
  assert.equal(CORE.VERSION_CARTE, 19);
  const neuf = P.creerParcours();
  assert.equal(neuf.ceintures.length, 9);
  assert.equal(neuf.paliers.length, 9);
  assert.equal(neuf.quarts.length, 9);
  const applis = await lire("../_serveur/public/lib/applis.php");
  assert.match(applis, /'version_min' => 19,/);
  const motif = applis.match(/'motifs' => \['\/\^\(\?:(A1\|[^)]*)\)\$\/'/)[1].split("|");
  assert.deepEqual(motif, [...P.CODES], "les cinq modules neufs sont dans la liste autorisée, dans l'ordre du moteur");
  // La copie du professeur, octet pour octet.
  assert.equal(await lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"), await lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"));
  assert.equal(await lire("../outils/calcul_mental/defi_calcul_core.js"), await lire("../_serveur/public/prof/defi_calcul_core.js"));
});

Object.entries(V18.temoins).forEach(([nom, t]) => {
  test(`version 18 « ${nom} » relue en version 19 sans rien perdre (${t.quoi})`, () => {
    assert.equal(t.parcours.version, 18);
    const avant = copie(t.parcours);
    const lu = P.normaliserParcours(t.parcours, {aujourdhui: t.vu.jour});
    assert.deepEqual(t.parcours, avant, "la copie lue n'est pas touchée");
    assert.equal(lu.version, 19);
    // Chaque place jouable en version 18 : tout est à sa place.
    Object.entries(avant.modules).forEach(([id, ligne]) => {
      PAR_ETOILE.forEach(champ => {
        // (Un module réservé raccourci — D11, R1… — : ses places coupées étaient vides.)
        const k = Math.min(ligne[champ].length, P.NIVEAUX[id]);
        assert.deepEqual(lu.modules[id][champ].slice(0, k), ligne[champ].slice(0, k), `${id}.${champ}`);
        ligne[champ].slice(k).forEach(v => assert.ok(!v, `${id}.${champ} : une place coupée n'était pas vide`));
      });
      assert.deepEqual(lu.modules[id].c, ligne.c, `${id}.c`);
    });
    // Les places neuves : vides.
    ["M4", "M11"].forEach(id => {
      const l = lu.modules[id];
      if (!l) return;
      const i = P.NIVEAUX[id] - 1;
      assert.deepEqual([l.b[i], l.d[i], l.r[i], l.g[i], l.w[i]], [0, null, 0, 0, 0], `${id}-${i + 1} vide`);
    });
    // La séance, le journal, les jours, les calculs ratés : tels quels ; les ceintures : six places, puis trois vides.
    ["seance", "seances", "journal", "jours", "rates", "epoque"].forEach(champ => assert.deepEqual(lu[champ], avant[champ], champ));
    assert.deepEqual(lu.ceintures, [...avant.ceintures, null, null, null]);
    assert.deepEqual(lu.paliers, [...avant.paliers, null, null, null]);
    assert.deepEqual(lu.quarts, [...avant.quarts, 0, 0, 0]);
    // Ce que l'élève voit : les mêmes états pour chaque étoile d'avant, les mêmes ceintures.
    const carte = P.carteEleve(lu, CARTE, {aujourdhui: t.vu.jour});
    const etats = Object.fromEntries(carte.etages.flatMap(e => e.lignes.flatMap(l => l.etoiles)).map(e => [e.cle, e.etat]));
    Object.entries(t.vu.etats).forEach(([cle, etat]) => assert.equal(etats[cle], etat, cle));
    carte.etages.forEach(e => {
      const vu = t.vu.etages.find(x => x[0] === e.etage);
      assert.equal(e.ceinture || null, vu[3], `ceinture de l'étage ${e.etage}`);
      if (e.etage < 6) assert.deepEqual([e.etoiles, e.total], [vu[1], vu[2]], `étage ${e.etage}`);
    });
    // Stable : relire la version 19 ne change rien.
    assert.deepEqual(P.normaliserParcours(lu, {aujourdhui: t.vu.jour}), lu);
  });
});

test("la 6e finie en version 18 : la ceinture bleue reste portée ; « La 6e » redevient incomplète (règle 13) — 23 sur 24, l'étoile neuve à gagner", () => {
  const t = V18.temoins["sixieme-finie"];
  const lu = P.normaliserParcours(t.parcours, {aujourdhui: t.vu.jour});
  const carte = P.carteEleve(lu, CARTE, {aujourdhui: t.vu.jour});
  const sixieme = carte.etages.find(e => e.etage === 6);
  assert.deepEqual([sixieme.etoiles, sixieme.total], [23, 24]);
  assert.equal(sixieme.ceinture, t.parcours.ceintures[5], "la ceinture gagnée ne se reprend jamais (règle 12)");
  const m113 = sixieme.lignes.flatMap(l => l.etoiles).find(e => e.cle === "M11-3");
  assert.equal(m113.etat, "aGagner");
  assert.equal(carte.courant, 6, "la carte s'ouvre sur « La 6e », la première ceinture pas complète");
  assert.equal(P.etatCeintures(lu, CARTE).porte, 6);
  // « Je tente » sur M11-3 : elle se gagne, la ceinture ne bouge pas.
  const r = P.appliquerTentative(lu, {module: "M11", niveau: 3, reponses: Array.from({length: 6}, () => ({juste: true}))}, {aujourdhui: t.vu.jour, carte: CARTE});
  assert.ok(r.reussi);
  assert.equal(r.parcours.ceintures[5], t.parcours.ceintures[5]);
  assert.equal(P.carteEleve(r.parcours, CARTE, {aujourdhui: t.vu.jour}).etages.find(e => e.etage === 6).etoiles, 24);
});

test("la 6e commencée : M11-3 est au bout de « Je multiplie, je divise », fermée tant que l'étoile d'avant n'est pas gagnée", () => {
  const ligne = CARTE.lignes.find(l => l.etage === 6 && l.cles.includes("M11-3"));
  assert.deepEqual(ligne.cles, ["M9-1", "M10-3", "M12-3", "M9-2", "M11-3"]);
  assert.equal(ligne.nom, "Je multiplie, je divise");
  const t = V18.temoins["en-route-6e"];
  const lu = P.normaliserParcours(t.parcours, {aujourdhui: t.vu.jour});
  const etoile = P.carteEleve(lu, CARTE, {aujourdhui: t.vu.jour}).etages.find(e => e.etage === 6).lignes.flatMap(l => l.etoiles).find(e => e.cle === "M11-3");
  const avant = P.carteEleve(lu, CARTE, {aujourdhui: t.vu.jour}).etages.find(e => e.etage === 6).lignes.flatMap(l => l.etoiles).find(e => e.cle === "M9-2");
  assert.equal(etoile.etat, avant.etat === "gagnee" ? "aGagner" : "fermee");
  assert.equal(CORE.ORDRE[CORE.ORDRE.length - 1], "M11-3", "au bout de l'ordre de la carte : elle ne passe devant rien");
});

test("une copie de version 18 trafiquée ne donne rien aux places qu'une page d'avant ne jouait pas (M4-9, M11-3, R1, E1…)", () => {
  const J = "2026-12-02";
  const brut = copie(V18.temoins.debut.parcours);
  brut.modules.M11 = {vu: J, b: [5, 5, 7], d: [J, J, J], e: [J, J, J]};
  brut.modules.M4 = {vu: J, b: [0, 0, 0, 0, 0, 0, 0, 0, 6], d: [null, null, null, null, null, null, null, null, J]};
  brut.modules.R1 = {vu: J, b: [7, 7], d: [J, J]};
  brut.modules.E1 = {vu: J, b: [7, 7, 7, 7, 7, 7], d: [J, J, J, J, J, J]};
  brut.modules.P1 = {vu: J, b: [3, 7, 7, 3], d: [J, J, J, J]};
  const lu = P.normaliserParcours(brut, {aujourdhui: J});
  assert.deepEqual(lu.modules.M11.b, [5, 5, 0], "M11-3 vide");
  assert.deepEqual(lu.modules.M4.b, [0, 0, 0, 0, 0, 0, 0, 0, 0], "M4-9 vide");
  assert.deepEqual(lu.modules.R1.b, [0], "R1 réservé : vide, coupé à sa taille");
  assert.ok(!lu.modules.E1, "un module neuf n'existe pas dans une copie d'avant");
  assert.deepEqual(lu.modules.P1.b, [3, 0, 0, 3], "P1-2 et P1-3 étaient réservés");
  // En version 19, une copie qui porte M11-3 la garde (c'est une étoile).
  const v19 = Object.assign(copie(lu), {modules: Object.assign(copie(lu.modules), {M11: {vu: J, b: [5, 5, 4], d: [J, J, J], e: [J, J, J]}})});
  assert.deepEqual(P.normaliserParcours(v19, {aujourdhui: J}).modules.M11.b, [5, 5, 4]);
});

test("deux appareils : une copie de version 18 et une de version 19 se réunissent dans les deux sens, sans rien perdre", () => {
  const t = V18.temoins["en-route-6e"];
  const J = t.vu.jour;
  const v19 = P.normaliserParcours(t.parcours, {aujourdhui: J});
  const gagne = P.appliquerTentative(v19, {module: "A1", niveau: 1, reponses: [{juste: true}]}, {aujourdhui: J, carte: CARTE}).parcours;
  const ab = P.fusionner(gagne, t.parcours, {aujourdhui: J, carte: CARTE});
  const ba = P.fusionner(t.parcours, gagne, {aujourdhui: J, carte: CARTE});
  assert.deepEqual(ab, ba);
  assert.equal(ab.version, 19);
  assert.deepEqual(ab.rates, P.normaliserParcours(t.parcours, {aujourdhui: J}).rates);
  // Un onglet de version 18 resté ouvert : la case de l'appareil en 19 est « plus récente » pour lui ; ici, la case de 18 est
  // relue et réécrite en 19 (caseAncienne).
  const stockage = new Map();
  const s = {getItem: k => (stockage.has(k) ? stockage.get(k) : null), setItem: (k, v) => stockage.set(k, String(v)), removeItem: k => stockage.delete(k), key: i => [...stockage.keys()][i], get length() { return stockage.size; }};
  s.setItem(P.CLE_STOCKAGE, JSON.stringify(t.parcours));
  assert.equal(P.caseAncienne(s, ""), true);
  assert.equal(P.versionEnAvance(s, ""), false);
  s.setItem(P.CLE_STOCKAGE, JSON.stringify(Object.assign(copie(t.parcours), {version: 20})));
  assert.equal(P.versionEnAvance(s, ""), true, "une case plus récente : la page passe en lecture seule");
});

// ------------------------------------------------------------ la place sur le serveur

test("la place : le pire cas de toute la table du collège tient sous les plafonds de Défi calcul (3 000 clés, 60 000 octets)", async () => {
  const {parcoursComplet} = await import("../scripts/generer-parcours-reference-defi-calcul.mjs");
  const pire = P.mesurer(parcoursComplet({pire: true, causes: P.SEUILS.causes}));
  assert.deepEqual(pire, {cles: 2191, octets: 43507}, "la carte v3 l'estimait à 2 190 clés et 47 500 octets");
  assert.ok(pire.cles < 3000 && pire.octets < 60000);
  const applis = await lire("../_serveur/public/lib/applis.php");
  assert.match(applis, /'cles_max' => 3000,\s*'octets_max' => 60000,/);
});

// ------------------------------------------------------------ la 5e cachée

test("« La 5e » est cachée : le défaut reste la 6e, le réglage 7 l'ouvre ; un étage sans étoile ne se montre jamais", async () => {
  assert.equal(P.SEUILS.seance.paliers, 6, "le défaut");
  assert.equal(P.SEUILS.seance.etagesMax, 7, "le plus haut réglage");
  assert.deepEqual(P.reglagesParDefaut(), {minutes: 10, palier: 6});
  assert.equal(P.reglagesDeSeance({"defi-calcul": {etage: 7}}).palier, 7);
  assert.equal(P.reglagesDeSeance({"defi-calcul": {etage: 8}}).palier, 6, "8 n'existe pas encore : la 6e");
  assert.equal(P.reglagesDeSeance({}).palier, 6);
  const p = P.creerParcours();
  const parDefaut = P.carteEleve(p, CARTE, {aujourdhui: "2026-12-02"});
  assert.deepEqual(parDefaut.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6]);
  // En mode professeur aussi : jusqu'à la 6e, sauf « ?essai=1 ».
  assert.deepEqual(P.carteEleve(p, CARTE, {aujourdhui: "2026-12-02", prof: true}).etages.map(e => e.etage), [1, 2, 3, 4, 5, 6]);
  // Les étages 7 à 9 sont déclarés, sans étoile dans ce lot : jamais montrés, même au réglage 7, et leur ceinture ne se gagne pas.
  assert.deepEqual(P.carteEleve(p, CARTE, {aujourdhui: "2026-12-02", palier: 7}).etages.map(e => e.etage), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(CORE.PALIERS.slice(6).map(x => [x.n, x.nom]), [[7, "La 5e"], [8, "La 4e"], [9, "La 3e"]]);
  // Le serveur : 7 est un choix, 6 le défaut.
  const applis = await lire("../_serveur/public/lib/applis.php");
  assert.match(applis, /'etage' => \['choix' => \[6, 1, 2, 3, 4, 5, 7\]\]/);
  // La page : « ?essai=1 » seulement sans code (ni code, ni billet dans l'onglet).
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /const ESSAI_5E = !eleveDansOnglet && REQUETE\.get\("essai"\) === "1";/);
  // La page du professeur : le choix 7, et la carte de la classe jusqu'au plus haut réglage.
  const prof = await lire("../_serveur/public/prof/index.php");
  assert.match(prof, /\[7, "Ceinture violette · 5e \(en préparation\)", "Ceinture violette · 5e"\]\]/);
  assert.match(prof, /haut = Math\.max\(6, c\.palier, \.\.\.c\.elevePalier\.values\(\)\);/);
  // (Rien d'écrit : la 6e, pas le dernier choix de la liste — trouvé par la recette d'écrans.)
  assert.match(prof, /const PALIER_CALCUL_DEFAUT = 6;\s+const palierValable = n => \(Number\.isInteger\(n\) && n >= 1 && n <= PALIERS_CALCUL\.length \? n : PALIER_CALCUL_DEFAUT\);/);
});

test("les ceintures du collège : violette, marron, noire, le nom écrit à côté ; la page du professeur les nomme", async () => {
  assert.deepEqual(CORE.CEINTURES.slice(7).map(c => [c.n, c.nom, c.couleur]), [[7, "Ceinture violette", "#7b42b4"], [8, "Ceinture marron", "#8a4c0a"], [9, "Ceinture noire", "#10294a"]]);
  const prof = await lire("../_serveur/public/prof/index.php");
  assert.match(prof, /const CLASSES_CEINTURES = \["CP", "CE1", "CE2", "CM1", "CM2", "6e", "5e", "4e", "3e"\];/);
});

// ------------------------------------------------------------ l'étoile de 6e

test("M11-3 « Quotient et reste : diviseur à deux chiffres » : deux cases, le diviseur de 11 à 49, jamais rond, un quotient de 2 à 9", () => {
  const trouve = CORE.niveauDe("M11-3");
  assert.equal(trouve.niveau.nom, "Quotient et reste : diviseur à deux chiffres");
  assert.equal(trouve.niveau.palier, 6);
  const tous = trouve.niveau.composer(CORE.mulberry32(7), 4000, []);
  tous.forEach(c => {
    const {n, q, d, r} = c.donnees;
    assert.ok(d >= 11 && d <= 49 && d % 10 !== 0, `diviseur ${d}`);
    assert.ok(q >= 2 && q <= 9 && r >= 0 && r < d && n === q * d + r && n < 200, c.texte);
    assert.deepEqual(c.attendus, [q, r]);
    assert.match(c.texte, /^\d+ = □ × \d+ \+ □$/);
    if (r === 0) assert.ok(q >= 3, `${c.texte} : un double n'est pas « la division qui tombe juste »`);
  });
});

test("M11-3, les bancs de tirage (règles de construction, partie 4) : tout tombe, rien de constant, pas de blocs, premier calcul variable, pas deux réponses égales", () => {
  const premiers = new Map();
  const sortes = new Set();
  for (let g = 1; g <= 300; g += 1) {
    const t = CORE.genererTentative("M11-3", {graine: g * 7919, base: g});
    assert.ok(t.length >= 6, `${g} : ${t.length} calculs`);
    const s = t.map(c => CORE.sorteDansNiveau("M11-3", c));
    // Les quatre cas tombent ; le reste nul une fois au plus.
    assert.deepEqual([...new Set(s)].sort(), [0, 1, 2, 3], `${g} : ${s}`);
    assert.ok(t.filter(c => c.attendus[1] === 0).length <= 1, `${g} : deux restes nuls`);
    // Pas deux réponses égales à la suite (le quotient et le reste ensemble, ou le reste seul).
    for (let i = 1; i < t.length; i += 1) assert.notEqual(t[i].attendus.join("/"), t[i - 1].attendus.join("/"), `${g} : deux fois ${t[i].attendus}`);
    // Pas de blocs : jamais trois calculs de la même sorte à la suite.
    for (let i = 2; i < s.length; i += 1) assert.ok(!(s[i] === s[i - 1] && s[i] === s[i - 2]), `${g} : un bloc ${s}`);
    premiers.set(t[0].texte, (premiers.get(t[0].texte) || 0) + 1);
    s.forEach(x => sortes.add(x));
  }
  assert.ok(Math.max(...premiers.values()) <= 6, "le premier calcul change d'un « Je tente » à l'autre");
  // Aucune case dont la réponse ne change jamais.
  const tous = CORE.niveauDe("M11-3").niveau.composer(CORE.mulberry32(3), 2000, []);
  assert.ok(new Set(tous.map(c => c.attendus[0])).size >= 6 && new Set(tous.map(c => c.attendus[1])).size >= 20);
  // Rien ne se recopie : ni le quotient, ni le reste n'est un nombre de l'énoncé (hors reste égal au quotient, rare).
  const recopies = tous.filter(c => c.attendus.some(a => a === c.donnees.d || a === c.donnees.n));
  assert.ok(recopies.length / tous.length < 0.02, `${recopies.length} calculs qui recopient`);
});

test("M11-3, l'aide : l'échelle des multiples sous la barre, dans la leçon et le dessin ; J'apprends en trois étapes d'une case", () => {
  const c = CORE.niveauDe("M11-3").niveau.composer(CORE.mulberry32(5), 1, [])[0];
  const fiche = CORE.moduleDe("M11");
  assert.equal(fiche.image(c).echelle, true);
  // (Choix de Gwenaël du 02/12 : la barre pleine du tout, collée au-dessus des parts, pour les trois étoiles.)
  ["M11-1", "M11-2", "M11-3"].forEach(cle => CORE.niveauDe(cle).niveau.composer(CORE.mulberry32(2), 20, []).forEach(x => {
    assert.equal(fiche.image(x).tout, true, cle);
    if (cle !== "M11-3") assert.ok(!fiche.image(x).echelle, `${cle} : pas d'échelle pour un diviseur à un chiffre`);
  }));
  const svg = CORE.MODULES && typeof globalThis.MATHSGO_DEFI_CALCUL_AIDES === "undefined" ? require("../outils/calcul_mental/defi_calcul_aides.js").dessinerImage(fiche.image(c)) : "";
  assert.match(svg, new RegExp(`<rect x="[\\d.]+" y="8" width="[\\d.]+" height="42" fill="#fff"`), "la barre du tout");
  assert.match(svg, new RegExp(`height="42" fill="#fff" stroke="#143451" stroke-width="2.5"/><text [^>]*>${c.donnees.n}</text>`), "le tout écrit dans sa barre");
  assert.match(fiche.phrase(c), /^Regarde[\s\u00a0\u202f]*:[\s\u00a0\u202f]*\d+, \d+/);
  const lecon = CORE.niveauDe("M11-3").niveau.apprends;
  assert.ok(!/\b69\b/.test(JSON.stringify(lecon)), "aucun 69 dans un exemple mis en avant");
  assert.match(lecon.bilan, /17, 34, 51, 68, 85/);
});

// ------------------------------------------------------------ la carte : les onglets et la classe

test("la carte : plus de six étages, deux rangées (l'école, puis le collège centré) ; six ou moins, une rangée comme avant ; la classe sous le nom de la ceinture", async () => {
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  const css = await lire("../outils/calcul_mental/defi_calcul.css");
  assert.match(page, /const deuxRangs = carte\.etages\.length > 6;/);
  assert.match(page, /if \(deuxRangs && rang === 5\) bouton\.style\.setProperty\("--depart", String\(6 - \(carte\.etages\.length - 5\)\)\);/);
  assert.match(css, /\.ck-etages\.deux-rangs \{ grid-template-columns: repeat\(10, minmax\(0, 1fr\)\); \}/);
  assert.match(css, /\.ck-etages\.deux-rangs > \.ck-onglet:nth-child\(6\) \{ grid-column: var\(--depart, 1\) \/ span 2; \}/);
  assert.match(css, /\.ck-etages \{ display: grid; grid-template-columns: repeat\(6, minmax\(0, 1fr\)\); gap: 4px; \}/, "six étages : la rangée d'avant");
  assert.match(page, /compte\.textContent = soude\(`\$\{CORE\.PALIERS\[etage\.etage - 1\]\.nom\} · \$\{texteCompte\(etage\)\}`\);/);
  // La place : « Ceinture blanche-jaune » et « Le CM2 · 43 étoiles sur 43 » ont été mesurés sur une ligne (planche des onglets).
  assert.ok(CORE.PALIERS.every(x => x.nom.length <= 6));
});
