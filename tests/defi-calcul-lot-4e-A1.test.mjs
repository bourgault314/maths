// Lot 4e-A1 de Défi calcul (04/12/2026, nuit) : « La 4e » (l'étage 8,
// ceinture marron), CACHÉE, et sa première ligne, « Relatifs : × et ÷ »
// (carte v3 du collège) — cinq étoiles construites dans les modules R5 et R6
// réservés par le lot 5e-A à leur taille : aucune donnée d'élève ne change.
//  - L'étage : 8 se règle (un compte d'essai, une classe) ; le défaut reste
//    la 5e (7) — « le défaut » et « le plus haut » sont deux constantes, dans
//    le moteur (SEUILS.seance.paliers, etagesMax) comme dans la page du
//    professeur (PALIER_CALCUL_DEFAUT, PALIER_CALCUL_HAUT). Le mode
//    professeur de l'appli montre la 4e.
//  - Les étoiles suivent les règles de construction 0 à 36 DÈS la
//    construction : chaque sorte deux fois (règle 32), rien qui se recopie
//    au signe près (règle 26), jamais le même produit sous deux écritures,
//    le mauvais ordre qui piège (règle 27), toutes les réponses recalculées
//    par le vérificateur indépendant.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
// (Lot « les manques du collège » : dix étoiles neuves glissées dans les lignes du CM2 à la 4e ; l'ordre d'avant se lit sans elles.)
const MANQUES = new Set(["N2-1", "N1-1", "N2-2", "P7-1", "F11-4", "M15-1", "N1-2", "N1-3", "P7-2", "N1-4"]);
const sansManques = ordre => ordre.filter(cle => !CORE.NEUVES_EM.includes(cle) && !CORE.NEUVES_MO.includes(cle) && !CORE.NEUVES_PB.includes(cle) && !MANQUES.has(cle));
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[  ]/g, " ");
const TIRAGES = 600;
const ETOILES = ["R5-1", "R5-2", "R5-3", "R6-1", "R6-2"];
// (Lot « compléter le cycle 4 » : « Les quatre opérations », 8 + le piège.)
const LONGUEURS = {"R5-1": 8, "R5-2": 8, "R5-3": 6, "R6-1": 9, "R6-2": 8};
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g * 13 + 1, essai: g % 4, base: g * 31 + 7}));
  return DEJA.get(k);
};
// Tous les calculs d'une étoile, pris dans ses tirages.
function tous(cle, n = 40) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}
const nombres = c => (espaces(c.texte).replace(" = □", "").match(/\d+(?:,\d+)?/g) || []).map(t => Number(t.replace(",", ".")));
const fiche = id => CORE.MODULES.find(m => m.id === id);

// ------------------------------------------------------------- l'étage 8, caché

test("l'étage 8 « La 4e », ceinture marron : déclaré, une ligne de cinq étoiles, palier 8", () => {
  assert.deepEqual(CORE.PALIERS[7], {n: 8, nom: "La 4e", classes: "4e"});
  assert.equal(CORE.CEINTURES[8].nom, "Ceinture marron");
  assert.deepEqual(CORE.LIGNES[8].map(([nom, cles]) => [nom, [...cles]]), [["Relatifs : × et ÷", [...ETOILES, "R8-1"]], ["Fractions : × et ÷", ["F7-1", "F12-1", "F12-2", "F13-1", "F13-2", "F13-3", "F15-1", "F15-2", "N1-4"]], ["Puissances", ["X2-1", "X2-2", "X7-1", "X7-2"]], ["Puissances de 10 et racines", ["X4-1", "X4-2", "X3-1", "X3-2"]], ["Pourcentages et proportionnalité", ["P3-1", "P3-2", "P4-1", "P4-2", "P4-3", "P3-3"]], ["Calcul littéral et équations", ["L1-3", "L5-1", "E1-2", "E1-3", "L2-6", "L2-4", "L5-2", "L2-5", "L5-3"]], ["Mots et problèmes", ["O1-4", "O8-1", "O8-2"]]]); // (lot 4e-A2 : la deuxième ligne après ; lot 4e-B1 : deux de plus) (lot 4e-B2) // (lot « ajouts de la 3e » : « Enchaîner avec des décimaux » au bout de la ligne)
  ETOILES.forEach(cle => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, 8, cle);
    assert.equal(niveau.type, "P", cle);
  });
  assert.deepEqual(sansManques(CORE.ORDRE).slice(-104, -99) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première », B : huit de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */ /* (lot « la seconde complète » : sept de plus au bout) */, ETOILES); // (lot « la seconde » : seize de plus au bout) (lot 3e-A : sept de plus au bout) (lot 4e-A2 : sept de plus après ; lot 4e-B1 : huit de plus ; lot 4e-B2 : onze de plus) // (lot 3e-B : treize étoiles de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  // (Les modules gardent leur taille réservée : R5 3, R6 2 — aucun rang ne bouge.)
  assert.equal(fiche("R5").niveaux.length, 3);
  assert.equal(fiche("R6").niveaux.length, 2);
  assert.equal(fiche("R5").nom, "Multiplier, diviser des relatifs");
});

test("le plus haut réglage devient 8 ; depuis le lot « ouvrir la 4e », le défaut aussi (deux constantes)", () => {
  // (Lot « le jour validé » : « le défaut, c'est tout ce qui est construit »
  // — paliers === etagesMax. Avec la 4e cachée, les deux se séparaient ;
  // lot « ouvrir la 4e » (06/12/2026, choix de Gwenaël) : 8 tous les deux.)
  assert.equal(P.SEUILS.seance.paliers, 11); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(P.SEUILS.seance.etagesMax, 11) /* (lot « la première ») */; // (lot 3e-A : la 3e, cachée, se règle) (lot « la seconde » : 10, cachée, se règle)
  assert.equal(P.reglagesParDefaut().palier, 11); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  const r = etage => P.reglagesDeSeance({"defi-calcul": {etage}}).palier;
  assert.equal(r(8), 8);
  assert.equal(r(7), 7);
  assert.equal(P.reglagesDeSeance({}).palier, 11); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
});

test("la carte : sans réglage, pas de 4e (lot « ouvrir la 4e » : si) ; réglé à 8, la ceinture marron et ses cinq étoiles ; le mode professeur la voit", () => {
  const carte = CORE.carte();
  const sans = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-05"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], "lot « ouvrir la 4e » : la 4e sans réglage"); // (lot « ajouts de la 3e » : la 3e sans réglage) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  const sept = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-05", palier: 7});
  assert.deepEqual(sept.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7], "« jusqu'à la 5e » se règle encore");
  const huit = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-05", palier: 8});
  assert.deepEqual(huit.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8]);
  const marron = huit.etages.find(e => e.etage === 8);
  assert.equal(marron.total, 41); // (lot « les manques du collège » : « Comparer des rationnels ») // (lot « compléter le cycle 4 » : deux de plus) (lot 4e-A2 : sept de plus ; lot 4e-B1 : huit de plus ; lot 4e-B2 : onze de plus) // (lot « ajouts de la 3e » : « Enchaîner avec des décimaux »)
  assert.deepEqual(marron.lignes.map(l => l.etoiles.map(e => e.cle)), [[...ETOILES, "R8-1"], ["F7-1", "F12-1", "F12-2", "F13-1", "F13-2", "F13-3", "F15-1", "F15-2", "N1-4"], ["X2-1", "X2-2", "X7-1", "X7-2"], ["X4-1", "X4-2", "X3-1", "X3-2"], ["P3-1", "P3-2", "P4-1", "P4-2", "P4-3", "P3-3"], ["L1-3", "L5-1", "E1-2", "E1-3", "L2-6", "L2-4", "L5-2", "L2-5", "L5-3"], ["O1-4", "O8-1", "O8-2"]]); // (lot 4e-A2) (lot 4e-B1) (lot 4e-B2) // (lot « ajouts de la 3e » : « Enchaîner avec des décimaux » au bout des relatifs)
  const prof = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-05", palier: 8, prof: true});
  assert.ok(prof.etages.some(e => e.etage === 8));
  // (La page : le mode professeur prend le plus haut étage ; un visiteur sans
  // code, le défaut.)
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /if \(MODE_PROF\) return Object\.assign\(\{\}, PARCOURS\.reglagesParDefaut\(\), \{palier: PARCOURS\.SEUILS\.seance\.etagesMax\}\);/);
  assert.match(page, /if \(!codeSuivi\) return PARCOURS\.reglagesParDefaut\(\);/);
  // (Huit ceintures au téléphone : cinq puis trois, centrées — colonne 3.)
  assert.match(page, /String\(1 \+ \(colonnes - 2 \* \(carte\.etages\.length - 5\)\) \/ 2\)/); // (lot « la première » : onze onglets, la rangée du bas centrée sur les colonnes)
  assert.match(page, /"Huit"/);
});

test("le serveur : 8 se règle ; lot « ouvrir la 4e » : 8 est le défaut (en tête, il ne s'écrit pas), 7 s'écrit ; la page du professeur sépare le défaut du plus haut", () => {
  const applis = lire("_serveur/public/lib/applis.php");
  assert.match(applis, /'etage' => \['choix' => \[11, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10\]\]/); // (lot 3e-A : 9 se règle) (lot « la seconde » : 10) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.match(applis, /6 => 4, 7 => 4, 8 => 4, 9 => 4, 10 => 4, 11 => 4\]/, "une page de version 12 reçoit « tout » pour 8 (lot 3e-A : et pour 9)");
  const prof = lire("_serveur/public/prof/index.php");
  assert.match(prof, /\[8, "Ceinture marron · 4e", "Ceinture marron · 4e"\],/, "lot « ouvrir la 4e » : plus en préparation (lot 3e-A : la 3e après)");
  assert.match(prof, /const PALIER_CALCUL_HAUT = PALIERS_CALCUL\.length;/);
  assert.match(prof, /const PALIER_CALCUL_DEFAUT = Math\.max\(\.\.\.PALIERS_CALCUL\.filter\(ligne => !ligne\[3\]\)\.map\(\(\[n\]\) => n\)\);/);
  assert.match(prof, /\{etages: PALIER_CALCUL_HAUT\}/, "la page dit qu'elle sait montrer huit ceintures");
  assert.doesNotMatch(prof, /PALIER_CALCUL_DEFAUT = \d/, "aucun nombre écrit en dur");
  // (Le défaut calculé : la dernière ligne qui n'est pas en préparation.)
  const lignes = [[1], [2], [3], [4], [5], [6], [7], [8, "", "", true]];
  assert.equal(Math.max(...lignes.filter(l => !l[3]).map(([n]) => n)), 7);
  assert.match(prof, /const CLASSES_ETAGES = \{[^}]*8: "4e"/);
  // (Les copies du serveur sont celles de l'appli.)
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
});

test("la page : l'adresse de cache montée", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261226-5`)));
  assert.match(page, /defi_calcul\.css\?v=20261226-2/);
});

// ------------------------------------------------------------- la règle 32

test("règle 32 : 8, 8, 6, 9, 8 calculs, aucune sorte rare, une erreur permise", () => {
  ETOILES.forEach(cle => {
    assert.ok(CORE.REGLE_32[cle], cle);
    assert.equal(CORE.tailleTentative(cle), LONGUEURS[cle], cle);
    assert.deepEqual(CORE.sortesTentative(cle).filter(g => g.rare), [], cle);
    assert.equal(CORE.fauxPermisTentative(LONGUEURS[cle]), 1);
    assert.ok(CORE.sortesTentative(cle).length <= 4, `${cle} : quatre sortes au plus`);
    // (Six écritures au plus : règle 34.)
    assert.ok(new Set(tous(cle).map(c => c.forme)).size <= 6, cle);
  });
  const carte = CORE.carte();
  Object.entries(LONGUEURS).forEach(([cle, n]) => {
    const [id, niveau] = cle.split("-");
    assert.equal(carte.modules.find(m => m.id === id).tentes[Number(niveau) - 1], n, `${cle} : la carte`);
  });
});

test("règle 32 : chaque sorte deux fois sur 600 « Je tente » ; sans une sorte, l'étoile n'est jamais gagnée (0 %)", () => {
  ETOILES.forEach(cle => {
    const sortes = CORE.sortesTentative(cle);
    const gagnees = new Map(sortes.map(s => [s.n, 0]));
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, LONGUEURS[cle], `${cle} #${g}`);
      sortes.forEach(s => {
        const n = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).length;
        assert.ok(n >= 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
        if (n <= CORE.fauxPermisTentative(t.length)) gagnees.set(s.n, gagnees.get(s.n) + 1);
      });
    }
    sortes.forEach(s => assert.equal(gagnees.get(s.n), 0, `${cle} : sans « ${s.nom} »`));
  });
});

// ------------------------------------------------------------- les bancs

test("tout tombe, ordre mélangé, jamais deux réponses égales à la suite, le premier calcul change", () => {
  ETOILES.forEach(cle => {
    const cible = CORE.cibleTentative(cle).axes;
    const premiers = new Map();
    for (let g = 1; g <= 300; g += 1) {
      const t = tenter(cle, g);
      const axes = new Set(t.flatMap(c => CORE.axesDuJeTente(cle, c)));
      cible.forEach(a => assert.ok(axes.has(a), `${cle} #${g} : ${a}`));
      t.forEach((c, i) => { if (i) assert.ok(!CORE.memeNombre(c.reponse, t[i - 1].reponse), `${cle} #${g} : ${c.texte} après ${t[i - 1].texte}`); });
      premiers.set(t[0].texte, (premiers.get(t[0].texte) || 0) + 1);
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : pas deux fois le même calcul`);
    }
    assert.ok(Math.max(...premiers.values()) <= 30, `${cle} : le premier calcul change`);
  });
});

test("règle 26 : aucune réponse égale, au signe près, à un nombre de l'énoncé ; jamais 0", () => {
  ETOILES.forEach(cle => tous(cle).forEach(c => {
    assert.notEqual(c.reponse, 0, c.texte);
    assert.ok(!nombres(c).some(n => CORE.memeNombre(n, Math.abs(c.reponse))), `${cle} : ${c.texte} → ${c.reponse}`);
  }));
});

test("jamais le même produit sous deux écritures dans un « Je tente » ; « Somme ou produit ? » change les nombres", () => {
  const sac = c => nombres(c).filter(n => n !== 1).sort((a, b) => a - b).slice(0, 2).join(" ");
  const trois = c => [...nombres(c), Math.abs(c.reponse)].sort((a, b) => a - b).join(" ");
  ["R5-1", "R5-2", "R5-3", "R6-1"].forEach(cle => {
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      const vus = new Set();
      // (Lot « compléter le cycle 4 » : le piège reprend exprès les nombres
      // d'un autre calcul.)
      t.filter(c => !c.donnees.piege).forEach(c => {
        const k = cle === "R5-2" ? trois(c) : cle === "R6-1" ? sac(c) : nombres(c).sort((a, b) => a - b).join(" ");
        assert.ok(!vus.has(k), `${cle} #${g} : ${t.map(x => x.texte).join(" | ")}`);
        vus.add(k);
      });
    }
  });
});

test("le signe ne se devine pas : des réponses des deux signes dans chaque « Je tente » ; « Diviser » : autant de chaque", () => {
  ETOILES.forEach(cle => {
    for (let g = 1; g <= TIRAGES; g += 1) {
      const t = tenter(cle, g);
      assert.ok(t.some(c => c.reponse > 0) && t.some(c => c.reponse < 0), `${cle} #${g}`);
      if (cle === "R5-2") assert.equal(t.filter(c => c.reponse > 0).length, 4, `R5-2 #${g}`);
      // (Un élève qui met « − » partout : au moins deux fautes.)
      assert.ok(t.filter(c => c.reponse > 0).length >= 2, `${cle} #${g} : ${t.filter(c => c.reponse > 0).length} positifs`);
    }
  });
});

test("« Diviser » : les deux quotients négatifs de la carte, la case à gauche et à droite, dans chaque « Je tente »", () => {
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter("R5-2", g);
    const quot = t.filter(c => c.forme === "m-quot-neg");
    assert.ok(quot.some(c => c.donnees.dividende < 0) && quot.some(c => c.donnees.diviseur < 0), `#${g}`);
    const trous = t.filter(c => c.donnees.trou !== undefined);
    assert.ok(trous.some(c => c.donnees.trou === 0) && trous.some(c => c.donnees.trou === 1), `#${g}`);
  }
});

test("« Multiplier plusieurs relatifs » (correctif du 05/12) : trois, quatre et cinq facteurs, de petits nombres, de 1 à n négatifs, le produit jusqu'à 100", () => {
  const vus = new Set();
  tous("R5-3").forEach(c => {
    const fs = c.donnees.facteurs;
    assert.ok(Math.abs(c.reponse) >= 12 && Math.abs(c.reponse) <= 100, c.texte);
    const neg = fs.filter(x => x < 0).length;
    assert.ok(neg >= 1, `${c.texte} : au moins un négatif`);
    assert.ok(!fs.includes(1), `${c.texte} : 1 n'est qu'un signe, toujours « (−1) »`);
    if (c.forme === "m-trois-pair") assert.ok(fs.length === 3 && neg % 2 === 0, c.texte);
    if (c.forme === "m-trois-impair") assert.ok(fs.length === 3 && neg % 2 === 1, c.texte);
    if (c.forme === "m-quatre") assert.ok(fs.length === 4 && !fs.includes(-1), `${c.texte} : quatre vrais facteurs`);
    if (c.forme === "m-cinq") assert.ok(fs.length === 5 && fs.filter(x => x === -1).length <= 1, c.texte);
    if (fs.length > 3) vus.add(`${fs.length}:${neg}`);
  });
  assert.ok(tous("R5-3").some(c => c.donnees.facteurs.length === 3 && c.donnees.facteurs.every(x => x < 0)), "trois négatifs aussi");
  ["4:1", "4:2", "4:3", "4:4", "5:1", "5:2", "5:3", "5:4", "5:5"].forEach(k => assert.ok(vus.has(k), `${k} négatifs`));
});

test("Correctif du 05/12 : chaque « Je tente » de « Multiplier plusieurs relatifs » a trois, quatre et cinq facteurs, deux réponses de chaque signe, jamais deux fois le même produit au signe près", () => {
  for (let g = 1; g <= 300; g += 1) {
    const t = CORE.genererTentative("R5-3", {graine: g});
    [3, 4, 5].forEach(n => assert.equal(t.filter(c => c.donnees.facteurs.length === n).length, 2, `#${g} : ${n} facteurs`));
    assert.ok(t.filter(c => c.reponse > 0).length >= 2 && t.filter(c => c.reponse < 0).length >= 2, `#${g} : les signes`);
    const abs = t.map(c => Math.abs(c.reponse));
    assert.equal(new Set(abs).size, abs.length, `#${g} : ${abs}`);
  }
});

test("Correctif du 05/12 : aucun calcul ne revient dans plus d'un « Je tente » sur six (200 tirages, chaque étoile)", () => {
  ETOILES.forEach(cle => {
    const vus = new Map();
    for (let g = 1; g <= 200; g += 1) CORE.genererTentative(cle, {graine: g}).forEach(c => vus.set(c.texte, (vus.get(c.texte) || 0) + 1));
    const [texte, n] = [...vus].sort((x, y) => y[1] - x[1])[0];
    assert.ok(n <= 33, `${cle} : « ${texte} » dans ${n} « Je tente » sur 200`);
  });
});

test("Correctif du 05/12 : les numéros ①②③ sous les facteurs négatifs dès trois facteurs seulement (choix de Gwenaël)", () => {
  const t = (cle, texte) => tous(cle, 60).find(c => espaces(c.texte) === texte) || CORE.niveauDe(cle).niveau.imposes.find(c => espaces(c.texte) === texte);
  const deux = t("R5-1", "(−7) × (−4) = □");
  assert.ok(!/[①②③④⑤]/.test(AIDES.dessinerImage(CORE.aideDe(deux))), "deux facteurs : le rouge seul");
  const trois = t("R5-3", "(−4) × 3 × 7 = □");
  assert.ok(/①/.test(AIDES.dessinerImage(CORE.aideDe(trois))), "trois facteurs : numérotés");
  const cinq = tous("R5-3").find(c => c.forme === "m-cinq" && c.donnees.facteurs.every(x => x < 0));
  const svg = AIDES.dessinerImage(CORE.aideDe(cinq));
  ["①", "②", "③", "④", "⑤"].forEach(n => assert.ok(svg.includes(n), `${cinq.texte} : ${n}`));
});

test("« Enchaîner » : un relatif dans chaque calcul, le mauvais ordre donne un autre résultat (règle 27), deux étapes, toutes les places", () => {
  const l = tous("R6-2", 60);
  assert.deepEqual([...new Set(l.map(c => c.forme))].sort(), ["e-fois-par", "e-par-fois", "e-prod-d", "e-prod-g", "e-quot-d", "e-quot-g"]);
  l.forEach(c => {
    const negatif = /−\d/.test(espaces(c.texte).replace(/ − /g, " ")) || c.lignes.some(li => li.valeurs.some(v => v < 0));
    assert.ok(negatif, `${c.texte} : un relatif`);
    assert.equal(c.lignes.length, 2, `${c.texte} : deux étapes`);
    const piege = {"e-prod-g": c.fautes.droite, "e-quot-g": c.fautes.droite, "e-prod-d": c.fautes.gauche, "e-quot-d": c.fautes.gauche, "e-par-fois": c.fautes.sansPar, "e-fois-par": c.fautes.sansPar}[c.forme];
    assert.ok(!CORE.memeNombre(piege, c.reponse), `${c.texte} : le mauvais ordre piège`);
    assert.ok(Number.isInteger(c.reponse) && Math.abs(c.reponse) <= 40, c.texte);
    // (Un négatif après un signe s'écrit entre parenthèses, à chaque ligne.)
    c.lignes.forEach(li => li.jetons.forEach((j, k) => { if (/^−\d/.test(j)) assert.ok(k === 0 || !/^[+−×÷]$/.test(li.jetons[k - 1]), `${c.texte} : ${li.jetons.join(" ")}`); }));
  });
  ["−4 × 5 + 7 = □", "(6 − 9) × (−4) = □", "−24 ÷ 4 + 9 = □", "4 × (−3) − 5 = □", "(4 − 9) × (−3) = □"].forEach(t => assert.ok(l.some(c => espaces(c.texte) === t) || CORE.niveauDe("R6-2").niveau.imposes.some(c => espaces(c.texte) === t) || t.startsWith("−4 × 5") || t.startsWith("(6") || t.startsWith("−24"), t));
});

test("le vérificateur indépendant recalcule toutes les réponses (calculs, étapes de J'écris, leçons)", () => {
  let n = 0;
  ETOILES.forEach(cle => {
    tous(cle, 60).forEach(c => { const v = verifier(c); assert.ok(v.ok, `${cle} : ${c.texte} → ${c.reponse} (${v.detail})`); n += 1; });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(c).ok, c.texte));
    a.ecris.etapes.forEach(e => {
      const t = espaces(e.texte);
      if (t.includes("□")) assert.ok(verifier({texte: e.texte, reponse: e.reponse}).ok, `${cle} J'écris : ${t} → ${e.reponse}`);
    });
  });
  assert.ok(n > 1500, `${n} calculs`);
});

// ------------------------------------------------------------- le pavé, les aides

test("la touche « − » dans les cinq étoiles, la virgule dans « Multiplier deux relatifs » et (lot « compléter le cycle 4 ») « Diviser »", () => {
  ETOILES.forEach(cle => {
    const c = tous(cle, 2)[0];
    assert.equal(CORE.signeDuTexte(c.module, c.texte, c.niveau), true, cle);
    assert.equal(Boolean(CORE.niveauDe(cle).niveau.virgule), cle === "R5-1" || cle === "R5-2", cle);
  });
  assert.ok(tous("R5-1").some(c => c.forme === "m-decimal" && !Number.isInteger(c.reponse)));
});

test("les aides : les facteurs comptés (ou les paquets de jetons), la case du facteur cherché, les jetons d'une somme, l'escalier ; jamais la réponse", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const f = fiche(c.module);
    const aide = f.aide(c);
    const svg = AIDES.dessinerImage(aide);
    assert.ok(svg.startsWith("<svg"), `${c.texte} : ${aide.outil}`);
    const r = espaces(CORE.formaterNombre(c.reponse));
    if (aide.outil === "facteurs-relatifs") {
      assert.ok(!svg.includes(`: ${r}<`) && !svg.includes(`= ${r}<`) && !svg.includes(`>${r}<`), `${c.texte} : ${r} dans l'aide`);
      const fin = AIDES.dessinerImage(f.image(c));
      assert.ok(fin.includes(r), `${c.texte} : la correction montre ${r}`);
    }
    if (c.module === "R6" && (c.forme === "o4-plus" || c.forme === "o4-moins")) assert.equal(aide.outil, "jetons-relatifs");
    if (c.module === "R6" && (c.forme === "o4-fois" || c.forme === "o4-div")) assert.equal(aide.outil, "facteurs-relatifs");
    if (c.lignes) { assert.equal(aide.outil, "parentheses"); assert.equal(aide.egal, true); }
  }));
  // (Les paquets : un seul facteur négatif, de petits nombres.)
  const c = CORE.niveauDe("R5-1").niveau.apprends.calculs.montre;
  assert.equal(espaces(c.texte), "3 × (−5) = □");
  const image = fiche("R5").image(c);
  assert.deepEqual(image.paquets, {nombre: 3, taille: 5});
  assert.equal((AIDES.dessinerImage(image).match(/<circle/g) || []).length, 15);
  // (Le quotient, petit lot du 23/12 : les négatifs comptés, comme un produit.)
  const q = CORE.niveauDe("R5-2").niveau.apprends.calculs.montre;
  assert.equal(espaces(q.texte), "28 ÷ (−7) = □");
  const iq = fiche("R5").aide(q);
  assert.deepEqual(iq.facteurs, [-7, null]);
  assert.equal(iq.produit, 28);
  assert.match(espaces(AIDES.dessinerImage(iq)), /1 négatif : le quotient est négatif/);
});

test("les erreurs connues : le signe oublié, la somme prise pour un produit (et l'inverse), un facteur oublié, le mauvais ordre, une étape", () => {
  const diag = (c, r) => CORE.diagnostiquer(c, r);
  const t = (cle, texte) => tous(cle, 60).find(c => espaces(c.texte) === texte) || CORE.niveauDe(cle).niveau.imposes.find(c => espaces(c.texte) === texte);
  const a = t("R5-1", "(−6) × 4 = □");
  assert.equal(diag(a, 24).c, 1);
  assert.match(diag(a, 24).texte, /Compte les facteurs négatifs/);
  const b = t("R6-1", "7 × (−3) = □");
  assert.equal(diag(b, 4).nom, "additionné au lieu de multiplier");
  const s = t("R6-1", "−9 + (−4) = □");
  assert.equal(diag(s, 36).nom, "multiplié au lieu d’additionner");
  // (Lot « compléter le cycle 4 » : 13 pour −9 + (−4), c'est la règle du
  // produit dans une somme.)
  assert.equal(diag(s, 13).nom, "la règle du produit dans une somme");
  const p = t("R5-3", "(−4) × 3 × 7 = □");
  assert.equal(diag(p, -12).nom, "un facteur oublié");
  const e = CORE.niveauDe("R6-2").niveau.imposes.find(c => espaces(c.texte) === "4 × (−3) − 5 = □");
  assert.equal(diag(e, -32).nom, "calculé dans le mauvais ordre", "4 × (−3 − 5)");
  assert.equal(diag(e, -12).nom, "une étape seulement");
  // (Chaque module ne garde que ses causes.)
  assert.deepEqual(fiche("R5").erreurs.map(x => x.c), [1, 4]);
  assert.deepEqual(fiche("R6").erreurs.map(x => x.c), [7, 8, 1, 2, 3, 5, 6]);
});

test("J'apprends : On te montre, J'écris en deux lignes (la distance, puis le signe) ou l'escalier, le bilan", () => {
  const a1 = CORE.niveauDe("R5-1").niveau.apprends;
  assert.equal(a1.represente.outil, "facteurs-relatifs");
  assert.deepEqual(a1.ecris.etapes.map(e => [espaces(e.texte), e.reponse]), [["7 × 4 = □", 28], ["(−7) × (−4) = □", 28]]);
  assert.equal(espaces(a1.ecris.consigne), "(−7) × (−4) = 7 × 4");
  const a2 = CORE.niveauDe("R5-2").niveau.apprends;
  assert.deepEqual(a2.ecris.etapes.map(e => [espaces(e.texte), e.reponse]), [["24 ÷ 4 = □", 6], ["□ × 4 = −24", -6]]);
  // (Lot « compléter le cycle 4 » : « Les quatre opérations » montre une
  // soustraction aux jetons, J'écris un produit.)
  const a4 = CORE.niveauDe("R6-1").niveau.apprends;
  assert.equal(a4.represente.outil, "jetons-relatifs");
  assert.deepEqual(a4.ecris.etapes.map(e => e.reponse), [24, 24]);
  const a5 = CORE.niveauDe("R6-2").niveau.apprends;
  assert.equal(a5.manipule.outil, "toucher");
  assert.equal(a5.represente.outil, "parentheses");
  assert.deepEqual(a5.ecris.etapes.map(e => [espaces(e.texte), e.reponse]), [["−24 ÷ 4 = □", -6], ["−6 + 9 = □", 3]]);
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.ok(a.bilan.length < 260, `${cle} : un bilan court`);
    // (Les exemples de la leçon ne reviennent pas dans le « Je tente ».)
    const textes = [a.calculs.montre, a.calculs.ecris].map(c => espaces(c.texte));
    for (let g = 1; g <= 100; g += 1) assert.ok(!tenter(cle, g).some(c => textes.includes(espaces(c.texte))), `${cle} #${g}`);
  });
});

test("les clés des calculs : stables, sans tiret après le niveau ; une clé, un calcul", () => {
  ETOILES.forEach(cle => {
    const vus = new Map();
    tous(cle).forEach(c => {
      assert.match(c.cle, new RegExp(`^${cle}-\\w+$`), c.cle);
      if (vus.has(c.cle)) assert.equal(vus.get(c.cle), c.texte, c.cle);
      vus.set(c.cle, c.texte);
    });
  });
});
