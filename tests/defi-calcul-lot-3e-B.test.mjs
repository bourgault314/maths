// Lot 3e-B de Défi calcul (09/12/2026) : la fin de « La 3e » — treize
// étoiles. « Fractions : les signes partout » (au bout de « Fractions et
// diviseurs »), « Calculs mélangés » (au bout de « Puissances »), et trois
// lignes neuves : « Racines et équations » (Équations avec des relatifs,
// 𝑥² = a, produit nul), « Calcul littéral » (Remplacer la lettre :
// puissances et négatifs, Factoriser : facteur commun et opposé, Développer
// deux parenthèses, Identités remarquables avec des nombres, avec des
// lettres, Simplifier un quotient littéral), « Pourcentages et ratios »
// (Retrouver le taux d'évolution, Partager selon un ratio). « La 3e » a
// alors 20 étoiles en six lignes. Toutes dans des places déjà créées par la
// version 20 (lot CP « Jusqu'à 20 ») : la version ne bouge pas.
//  - Ce qui fait foi : la conception (defi-calcul-3e-CARTE-ET-AIDES.md), le
//    hasard (LE-HASARD-3e.md : une sorte, un modèle, des nombres ; l'erreur
//    typique donne un autre nombre ; 2 000 « Je tente » par étoile, avec son
//    tableau), la couverture (COUVERTURE-3e.md : tous les cas de signes,
//    « tout à remplir » dans les développements, le signe dans la case).
//  - L'outil `equation` (sorte « cotes ») écrit « ÷ (−3) », plus « ÷ 3 ».
import {enX} from "./aide-defi-calcul-en-x.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = enX(require("../outils/calcul_mental/defi_calcul_core.js")); // (lot « les étoiles qui manquent » : les mêmes tirages, écrits en 𝑥)
const {part, seul} = require("./morceaux.cjs").morceaux(5); // (un fichier long : en CI, il se partage entre 5 lancements)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const espaces = t => String(t).replace(/[  ]/g, " ");
const SERIES = 2000;
const ETOILES = ["F15-3", "C2-5", "E1-4", "E1-5", "E1-6", "L1-4", "L2-9", "L2-7", "C5-2", "L2-8", "L2-10", "P4-4", "P5-1"];
const NOMS = ["Calculer avec des fractions négatives", "Priorités avec des puissances", "Équations avec des relatifs", "Équations : 𝑥² = 49", "Équations : produit nul",
  "Remplacer la lettre : puissances et négatifs", "Factoriser : facteur commun et opposé", "Développer deux parenthèses",
  "Identités remarquables avec des nombres", "Identités remarquables avec des lettres", "Simplifier un quotient avec 𝑥",
  "Retrouver le taux d’évolution", "Partager selon un ratio"];
const LONGUEURS = {"F15-3": 8, "C2-5": 8, "E1-4": 9, "E1-5": 8, "E1-6": 6, "L1-4": 7, "L2-9": 8, "L2-7": 8, "C5-2": 6, "L2-8": 8, "L2-10": 6, "P4-4": 6, "P5-1": 6};
const TOURS = [8, 8, 8, 6, 6, 7, 8, 7, 6, 8, 6, 6, 5];
// (La touche « − » : là où une réponse peut être négative.)
const SIGNEES = ["F15-3", "C2-5", "E1-4", "E1-5", "E1-6", "L1-4", "L2-9", "L2-7", "L2-8"];
const fiche = id => CORE.MODULES.find(m => m.id === id);
const imposé = (cle, texte) => CORE.niveauDe(cle).niveau.imposes.find(c => espaces(c.texte) === texte);
const cleReponse = c => JSON.stringify(c.attendus || c.reponse);
const reponsesDe = c => (Array.isArray(c.attendus) ? c.attendus : Array.isArray(c.reponse) ? c.reponse : [c.reponse]);
const DEJA = new Map();
const tenter = (cle, g) => {
  const k = `${cle}|${g}`;
  if (!DEJA.has(k)) DEJA.set(k, CORE.genererTentative(cle, {graine: g}));
  return DEJA.get(k);
};
// Tous les calculs d'une étoile, pris dans ses tirages, et ses imposés.
function tous(cle, n = 40) {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g), 120, []).forEach(c => vus.set(c.texte, c));
  niveau.imposes.forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
}
// Les nombres écrits dans un énoncé (les exposants à part : « 𝑥⁵ » n'écrit
// pas 5 comme un nombre du calcul).
const nombres = texte => (espaces(texte).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, " ").replace(/(\d) (?=\d{3}\b)/g, "$1").match(/\d+(?:,\d+)?/g) || [])
  .map(x => Number(x.replace(",", ".")));

// ------------------------------------------------------------- la carte

test("« La 3e » : six lignes, vingt étoiles, palier 9 ; P5 construit ; la version ne bouge pas", () => {
  assert.deepEqual(CORE.LIGNES[9].map(([nom]) => espaces(nom)),
    ["Fractions et diviseurs", "Puissances", "Notation scientifique", "Équations et inéquations", "Calcul littéral", "Pourcentages et ratios", "Mots et problèmes"]);
  assert.deepEqual(CORE.LIGNES[9].map(([, cles]) => [...cles]), [["M14-1", "F7-2", "F15-3"], ["X5-1", "X7-3", "X5-2", "C2-5"], ["X6-1", "X6-2"],
    ["E1-4", "E3-1", "E4-3", "E1-6", "E1-5"], ["L1-4", "L2-9", "L2-7", "L4-1", "C5-2", "L2-8", "L2-10"], ["P4-4", "P5-1", "P8-1"], ["O9-1"]]); // (ajouts de la 3e : une étoile neuve dans chacune des trois dernières lignes ; « produit nul » avant « 𝑥² = a »)
  assert.deepEqual(CORE.ORDRE.filter(c => !CORE.NEUVES_EM.includes(c) && !CORE.NEUVES_MO.includes(c) && !CORE.NEUVES_PB.includes(c)).slice(-63, -47) /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première » : neuf de plus au bout) */ /* (lot « la seconde complète » : sept de plus au bout) */.filter(c => ETOILES.includes(c)), ["F15-3", "C2-5", "E1-4", "E1-6", "E1-5", "L1-4", "L2-9", "L2-7", "C5-2", "L2-8", "L2-10", "P4-4", "P5-1"]);
  ETOILES.forEach((cle, i) => {
    const {module, niveau} = CORE.niveauDe(cle);
    assert.equal(module.construit, true, cle);
    assert.equal(niveau.palier, 9, cle);
    assert.equal(espaces(CORE.nomCompetence(module.id, niveau.n)), NOMS[i], cle);
  });
  // (Plus aucune place en réserve dans ces modules ; « Partager selon un
  // ratio » est le module P5, son code déjà gardé à la version 20.)
  ["F15", "C2", "E1", "L1", "L2", "C5", "P4", "P5"].forEach(id => assert.equal(fiche(id).enReserve || 0, 0, id));
  assert.ok(P.CODES.includes("P5"));
  assert.equal(P.VERSION, 36) /* (lot « la seconde complète » : 26) */ /* (lot « journal des étoiles » : 25) */ /* (lot « les manques du collège » : 24) */ /* (lot « la seconde » : 23) */;
});

test("cachée sans réglage ; réglée à 9, « La 3e » a vingt étoiles en six lignes", () => {
  const carte = CORE.carte();
  const sans = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-09"});
  assert.deepEqual(sans.etages.map(e => e.etage), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // (lot « ajouts de la 3e » : la 3e sans réglage) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  const neuf = P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-09", palier: 9});
  const noire = neuf.etages.find(e => e.etage === 9);
  assert.equal(noire.total, 25); // (ajouts de la 3e : trois de plus)
  assert.deepEqual(noire.lignes.map(l => l.etoiles.length), [3, 4, 2, 5, 7, 3, 1]);
  assert.equal(P.SEUILS.seance.paliers, 11); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
  assert.equal(P.SEUILS.seance.etagesMax, 11) /* (lot « la première ») */ /* (lot « la seconde » : 10) */;
});

test("la page : l'adresse de cache montée ; les copies du professeur identiques ; VERSION", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(page, /defi_calcul\.css\?v=20261230-1/);
  ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"].forEach(f =>
    assert.equal(lire(`_serveur/public/prof/${f}`), lire(`outils/calcul_mental/${f}`), f));
  assert.match(lire("_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|3e-B|pour-verifier|bande-a-trous|ce1-deux-cases|correctifs-3e-B|ajouts-3e|seconde|retouches|manques-college|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-ma-classe-lot-a$/m);
});

test("le tour des retours : figé pour les treize étoiles", () => {
  assert.deepEqual(ETOILES.map(cle => CORE.tourDeRetour(cle)), TOURS);
  ETOILES.forEach(cle => assert.equal(CORE.tourDeRetour(cle), CORE.tourDeRetourCalcule(cle), cle));
});

// ------------------------------------------------------------- les écritures

test("les textes : le 𝑥 rond, le signe dans la case, aucun « ^chiffre » ; seize mots ajoutés au bout de l'alphabet ; 39 morceaux au plus", () => {
  assert.deepEqual(P.MORCEAUX.slice(0, 94).slice(-20, -3), ["⁻", "ou", "De", "à", "une", "partagé", "en", "→", "En", "la", "re", "e", "part", "vaut", "La", "Le", "total"]);
  assert.ok(P.MORCEAUX.length <= 99);
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    assert.doesNotMatch(c.texte, /\^\d/, c.texte);
    assert.doesNotMatch(c.texte, /[a-wyz]\d|\dx\b|(^|[^A-Za-zé])x(?![a-z])/, `${c.texte} : le 𝑥 rond`);
    // (Une barre oblique : seulement dans « Fractions : les signes partout ».)
    if (cle !== "F15-3") assert.doesNotMatch(c.texte, /\//, c.texte);
    // (Une équation : le « ; » insécable, sur deux lignes à l'écran.)
    if (/ ?; 𝑥 = /u.test(c.texte)) assert.match(c.texte, / ; 𝑥 = /u, c.texte);
    // (Lot « les cas du brevet » : « nombre de solutions » se garde en court.)
    const m = P.enMorceaux(P.enCourt(c.texte));
    assert.ok(m, `${c.texte} : un mot hors de l'alphabet`);
    // (Le facteur apparent a plus de 39 morceaux : gardé sans son texte
    // dans les calculs ratés — tests/defi-calcul-lot-V3-calculs-rates.)
    if (c.forme !== "fa-apparent") assert.ok(m.length <= 39, `${c.texte} : ${m.length}`);
  }));
  // (Tout à remplir, choix de Gwenaël du 07/12 : « □𝑥² □𝑥 □ », même 1 et 0 ;
  // le signe dans la case, nombre sans signe affiché « + 9 ».)
  assert.equal(espaces(imposé("L2-8", "(2𝑥 − 3)² = □𝑥² □𝑥 □").texte), "(2𝑥 − 3)² = □𝑥² □𝑥 □");
  assert.deepEqual(imposé("L2-8", "(2𝑥 − 3)² = □𝑥² □𝑥 □").attendus, [4, -12, 9]);
  assert.ok(tous("L2-8").some(c => c.forme === "il-diff" && c.attendus[0] === 1 && c.attendus[1] === 0));
  assert.ok(tous("L2-8").some(c => /\(𝑥 □\)²$/u.test(espaces(c.texte))));
  [["L2-7", 1], ["L2-7", 2], ["L2-8", 1], ["L2-8", 2], ["L2-9", 1]].forEach(([cle, i]) => {
    const c = tous(cle).find(x => /□𝑥 □|□𝑥² □𝑥 □/u.test(x.texte));
    assert.equal(CORE.caseSignee(c.texte, i), true, `${cle} : la case ${i} porte son signe`);
  });
});

// ------------------------------------------------------------- le hasard (LE-HASARD § 2)

// Les sortes de moins de 30 calculs (LE-HASARD règle 7 : « le dire ») —
// les plages de la conception ne donnent pas plus.
const PAUVRES = {
  "E1-5": {"eq-coef": 22, "eq-carre": 9}, // (correctifs relecture 3e-B : plus de 𝑥² = 4)
  "E1-6": {"pn-zero": 14},
  "L1-4": {"lp-carre": 9},
  "L2-7": {"dv-plus": 28},
  "L2-10": {"ql-sans": 10}
};
const RARES = {"E1-4": "une solution décimale", "L1-4": CORE.sortesTentative("L1-4").find(s => s.rare).nom};
test("2 000 « Je tente » par étoile : chaque sorte deux fois, chaque modèle, rien de pareil, jamais la même réponse ; le tableau de la notice", () => {
  const lignes = [];
  part(ETOILES).forEach(cle => {
    const sortes = CORE.sortesTentative(cle);
    const cible = CORE.cibleTentative(cle).axes;
    const parModele = new Map();
    const parSorte = new Map();
    let rareVu = 0;
    for (let g = 1; g <= SERIES; g += 1) {
      const t = tenter(cle, g);
      assert.equal(t.length, LONGUEURS[cle], `${cle} #${g}`);
      sortes.forEach(s => {
        const n = t.filter(c => CORE.sorteDeTentative(cle, c) === s.n).length;
        if (s.rare) { assert.ok(n <= 1, `${cle} #${g} : « ${s.nom} » ${n} fois`); rareVu += n; } else assert.equal(n, 2, `${cle} #${g} : « ${s.nom} » ${n} fois`);
      });
      const axes = new Set(t.flatMap(c => CORE.axesDuJeTente(cle, c)));
      cible.forEach(a => assert.ok(axes.has(a), `${cle} #${g} : ${a}`));
      assert.equal(new Set(t.map(c => c.texte)).size, t.length, `${cle} #${g} : deux fois le même calcul`);
      // (Règle 3. Exception de la conception : « Retrouver le taux » — ses
      // sortes A et B ne connaissent que 20 et 25 % ; une réponse revient,
      // jamais dans la même sorte.)
      if (cle !== "P4-4") assert.equal(new Set(t.map(cleReponse)).size, t.length, `${cle} #${g} : deux fois la même réponse (règle 3)`);
      // (Règle 4 : jamais 0 en réponse seule ; pas deux 1.)
      assert.ok(t.filter(c => c.reponse === 1 || c.reponse === -1).length <= 1, `${cle} #${g} : deux 1`);
      t.forEach(c => {
        if (!Array.isArray(c.attendus)) assert.ok(c.reponse !== 0 || c.forme === "eq-combien" /* (« 𝑥² = −4 ; nombre de solutions : 0 ») */, `${cle} : ${c.texte}`);
        const sorte = sortes.find(s => s.n === CORE.sorteDeTentative(cle, c));
        const k = `${sorte.nom}|${(c.donnees && c.donnees.modele) || "—"}`;
        if (!parModele.has(k)) parModele.set(k, {fois: 0, series: new Set(), exemples: []});
        const m = parModele.get(k);
        m.fois += 1;
        m.series.add(g);
        if (m.exemples.length < 3 && !m.exemples.includes(espaces(c.texte))) m.exemples.push(espaces(c.texte));
        if (!parSorte.has(c.forme)) parSorte.set(c.forme, new Set());
        parSorte.get(c.forme).add(c.texte);
      });
    }
    if (RARES[cle]) assert.ok(rareVu > SERIES / 2, `${cle} : le rare sort (${rareVu})`);
    // (Chaque modèle sort dans au moins 5 % des séries.)
    parModele.forEach((m, k) => assert.ok(m.series.size >= SERIES * 0.05, `${cle} « ${k} » : ${m.series.size} séries`));
    // (Au moins 30 calculs par sorte, sauf celles dites dans la notice.)
    parSorte.forEach((textes, forme) => {
      const pauvre = (PAUVRES[cle] || {})[forme];
      assert.ok(textes.size >= (pauvre || 30), `${cle} ${forme} : ${textes.size} calculs`);
    });
    lignes.push(`\n${cle} (${espaces(CORE.nomCompetence(...cle.split("-").map((x, i) => (i ? Number(x) : x))))}) — ${SERIES} « Je tente »`);
    [...parModele].sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([k, m]) => {
      const [sorte, modele] = k.split("|");
      lignes.push(`| ${sorte} | ${modele} | ${m.fois} | ${m.exemples.join(" · ")} |`);
    });
  });
  console.log(lignes.join("\n"));
});

test("chaque calcul : juste (vérificateur indépendant), rien qui se devine, l'erreur typique donne un autre nombre", () => {
  let n = 0;
  ETOILES.forEach(cle => {
    tous(cle, 40).forEach(c => {
      const v = verifier(c);
      assert.ok(v.ok, `${cle} : ${c.texte} → ${cleReponse(c)} (${v.detail})`);
      n += 1;
      const reponses = reponsesDe(c);
      // (Règle 3. Exceptions déclarées : le produit nul — la solution se lit
      // dans la parenthèse, c'est la méthode ; l'opposé — « −(3𝑥 + 8) »
      // donne −3 et −8 ; 𝑥 = a et les coefficients 1 des développements ne
      // s'écrivent pas.)
      if (!["E1-6"].includes(cle) && c.forme !== "fa-oppose") {
        const gauche = espaces(c.texte).split(/ = | ; | → |, c’est| vaut □/)[0].replace(/^Pour 𝑥 = −?\d+ : /u, "");
        const ecrits = nombres(gauche);
        reponses.forEach(r => assert.ok(!ecrits.some(x => CORE.memeNombre(x, Math.abs(r))) || Math.abs(r) === 1 && Array.isArray(c.attendus),
          `${cle} : ${c.texte} → ${r} se lit dans l'énoncé`));
      }
      // (Règle 8 : chaque erreur typique notée donne un autre nombre.)
      Object.entries(c.donnees || {}).forEach(([k, x]) => {
        if (["modele", "rare", "a", "b", "x", "r"].includes(k)) return;
        if (typeof x === "number" && x !== -1 && x !== -999 && x !== -999999 && reponses.length === 1) assert.ok(!CORE.memeNombre(x, c.reponse), `${cle} : ${c.texte}, ${k} = la réponse`);
        // (Deux solutions : dans n'importe quel ordre.)
        const range = l => (c.cases && c.cases.ordre === "libre" ? [...l].sort((u, w) => u - w) : l);
        if (Array.isArray(x) && Array.isArray(c.attendus) && x.length === c.attendus.length) assert.ok(!range(x).every((y, i) => CORE.memeNombre(y, range(c.attendus)[i])), `${cle} : ${c.texte}, ${k} = la réponse`);
      });
    });
    const a = CORE.niveauDe(cle).niveau.apprends;
    [a.calculs.montre, a.calculs.ecris].forEach(c => assert.ok(verifier(c).ok, c.texte));
  });
  assert.ok(n > 4000, `${n} calculs`);
  // (Il lit les deux solutions, le taux, le ratio, le quotient en 𝑥.)
  const v = (texte, r) => verifier(Array.isArray(r) ? {texte, reponse: r, attendus: r} : {texte, reponse: r}).ok;
  assert.equal(v("𝑥² = 49 ; 𝑥 = □ ou 𝑥 = □", [-7, 7]), true);
  assert.equal(v("𝑥² = 49 ; 𝑥 = □ ou 𝑥 = □", [7, 7]), false);
  assert.equal(v("(𝑥 + 5)(𝑥 − 2) = 0 ; 𝑥 = □ ou 𝑥 = □", [5, -2]), false);
  assert.equal(v("De 80 à 68, c’est une baisse de □ %.", 15), true);
  assert.equal(v("De 80 à 68, c’est une hausse de □ %.", 15), false);
  assert.equal(v("60 partagé en 1 : 2 : 3 → □, □ et □", [10, 30, 20]), false);
  assert.equal(v("En 2 : 3, la 1re part vaut 12. Le total vaut □.", 30), true);
  assert.equal(v("12𝑥³ ÷ (6𝑥²) = □𝑥", 2), true);
  assert.equal(v("(2𝑥 − 3)² = □𝑥² □𝑥 □", [4, -6, 9]), false);
});

test("la couverture (COUVERTURE-3e) : les cas de signes dans chaque « Je tente », et tous sur 200", seul(2, () => {
  const sur200 = new Map(ETOILES.map(cle => [cle, new Set()]));
  const vu = (cle, cas) => sur200.get(cle).add(cas);
  const signes = c => reponsesDe(c).map(Math.sign);
  for (let g = 1; g <= 200; g += 1) {
    // Fractions : un négatif dans chaque calcul.
    tenter("F15-3", g).forEach(c => assert.match(c.texte, /−/, c.texte));
    // Calculs mélangés : le piège, −a² et (−a)², un de chaque.
    const piege = tenter("C2-5", g).filter(c => c.forme === "cm-piege").map(c => espaces(c.texte));
    assert.ok(piege.some(t => /^−\d²/.test(t)) && piege.some(t => /^\(−\d\)²/.test(t)), `C2-5 #${g}`);
    // Équations avec des relatifs : un coefficient négatif, une solution
    // positive et une négative, une solution décimale.
    const e14 = tenter("E1-4", g);
    assert.ok(e14.some(c => /−\d*𝑥/u.test(espaces(c.texte).split(" =")[0])), `E1-4 #${g} : coefficient négatif`);
    assert.ok(e14.some(c => c.reponse > 0) && e14.some(c => c.reponse < 0), `E1-4 #${g} : les deux signes`);
    // (Lot « les cas du brevet » : 6𝑥 + 9 = 8𝑥 − 2 → 5,5 ; et 2,5𝑥 − 10 = 0 → 4, un coefficient décimal.)
    const dec = e14.filter(c => !Number.isInteger(c.reponse) || /\d,\d+𝑥/u.test(c.texte)).length;
    assert.ok(dec >= 1 && dec <= 3, `E1-4 #${g} : une solution décimale (${dec})`);
    // 𝑥² = a : une étape avant, avec + b et − b.
    const e15 = tenter("E1-5", g).filter(c => c.forme === "eq-etape").map(c => espaces(c.texte));
    assert.ok(e15.some(t => /𝑥² \+/u.test(t)) && e15.some(t => /𝑥² −/u.test(t)), `E1-5 #${g}`);
    // Produit nul : une solution positive et une négative ; 0 dans 𝑥(𝑥 ± a).
    const e16 = tenter("E1-6", g);
    assert.ok(e16.some(c => c.attendus.some(x => x > 0)) && e16.some(c => c.attendus.some(x => x < 0)), `E1-6 #${g}`);
    e16.filter(c => c.forme === "pn-zero").forEach(c => assert.ok(c.attendus.includes(0), c.texte));
    e16.filter(c => c.forme === "pn-simple").forEach(c => {
      const m = /^\(𝑥 ([+−]) \d+\)\(𝑥 ([+−]) \d+\)/u.exec(espaces(c.texte));
      vu("E1-6", `${m[1]}${m[2]}`);
    });
    // Remplacer la lettre : 𝑥 négatif, −𝑥² et (−𝑥)², un cube négatif.
    // (Lot « les mots du programme » : « f(𝑥) = … ; image de −2 : □ » se lit
    // « Pour 𝑥 = −2 : … = □ », le même calcul dit avec f.)
    const l14 = tenter("L1-4", g).map(c => espaces(c.texte).replace(/^f\(𝑥\) = (.*) ; image de (\S+) : □$/u, "Pour 𝑥 = $2 : $1 = □"));
    assert.ok(l14.some(t => /𝑥 = −/u.test(t)), `L1-4 #${g} : 𝑥 négatif`);
    assert.ok(l14.some(t => /: −𝑥²/u.test(t)) && l14.some(t => /\(−𝑥\)²/u.test(t)), `L1-4 #${g} : −𝑥² et (−𝑥)²`);
    assert.ok(l14.some(t => /𝑥 = −\d : .*𝑥³/u.test(t)), `L1-4 #${g} : un cube négatif`);
    // Factoriser : un − dans la parenthèse, le facteur apparent avec un −
    // (un coefficient ≠ 1 au moins une fois, LE-HASARD), l'opposé.
    const l29 = tenter("L2-9", g);
    assert.ok(l29.some(c => c.forme === "fa-commun" && c.attendus[1] < 0), `L2-9 #${g} : un − dans la parenthèse`);
    const app = l29.filter(c => c.forme === "fa-apparent");
    assert.ok(app.some(c => c.attendus[1] < 0 || / − \(/.test(espaces(c.texte))), `L2-9 #${g} : le facteur apparent avec un −`);
    assert.ok(app.some(c => c.attendus[0] !== 1), `L2-9 #${g} : un coefficient ≠ 1`);
    assert.equal(l29.filter(c => c.forme === "fa-oppose").length, 2, `L2-9 #${g} : l'opposé`);
    // Développer : les cas du tableau, sur 200.
    tenter("L2-7", g).forEach(c => {
      const t = espaces(c.texte).split(" =")[0];
      const coef = (t.match(/\d𝑥/gu) || []).length;
      const moins = (t.match(/−/g) || []).length;
      vu("L2-7", /\(\d+ − 𝑥\)/u.test(t) ? "𝑥 retranché" : coef === 2 ? `coefficients, ${moins} −` : `${moins} −`);
      assert.equal(c.attendus.length, 3, c.texte);
    });
    // Identités avec des lettres : A une somme et une différence ; D une de
    // chaque ; a = 1 deux fois au moins et a ≥ 2 deux fois au moins.
    const l28 = tenter("L2-8", g);
    const carres = l28.filter(c => c.forme === "il-carre").map(c => espaces(c.texte));
    assert.ok(carres.some(t => / \+ \d\)²/.test(t)) && carres.some(t => / − \d\)²/.test(t)), `L2-8 #${g} : A`);
    const fact = l28.filter(c => c.forme === "il-fact-carre");
    assert.ok(fact.some(c => reponsesDe(c).every(x => x > 0)) && fact.some(c => reponsesDe(c).every(x => x < 0)), `L2-8 #${g} : D`);
    const unA = l28.filter(c => /^\(?𝑥|^𝑥²|^\d+ − 𝑥²/u.test(espaces(c.texte))).length;
    assert.ok(unA >= 2 && l28.length - unA >= 2, `L2-8 #${g} : a = 1 (${unA})`);
    l28.filter(c => c.forme === "il-fact-diff").forEach(c => vu("L2-8", /^𝑥²|^\d+ − 𝑥²/u.test(espaces(c.texte)) ? "a² − b², a = 1" : "a² − b², a ≥ 2"));
    l28.filter(c => c.forme === "il-diff").forEach(c => assert.equal(c.attendus[1], 0, c.texte));
    // Le taux : A 20 et 25 % (hausse), B 20 et 25 % (baisse), C deux autres
    // taux ; un départ de 20 à 400, jamais 100.
    const p44 = tenter("P4-4", g);
    const taux = forme => p44.filter(c => c.forme === forme).map(c => c.reponse).sort((x, y) => x - y);
    assert.deepEqual(taux("te-hausse"), [20, 25], `P4-4 #${g} : A`);
    assert.deepEqual(taux("te-baisse"), [20, 25], `P4-4 #${g} : B`);
    const autres = taux("te-autre");
    assert.ok(autres[0] !== autres[1] && autres.every(t => [5, 10, 15, 30, 40, 50, 60, 75].includes(t)), `P4-4 #${g} : C ${autres}`);
    p44.forEach(c => {
      const d = nombres(c.texte)[0];
      assert.ok(d >= 20 && d <= 400 && d !== 100, c.texte);
    });
    // Le ratio : deux parts, trois parts, une part donnée.
    const p51 = tenter("P5-1", g);
    assert.ok(p51.some(c => c.attendus && c.attendus.length === 3), `P5-1 #${g}`);
    // Les signes des réponses : deux positives et deux négatives au moins
    // (règle 37), là où une réponse peut être négative.
    ["C2-5", "E1-4", "F15-3", "L1-4"].forEach(cle => {
      const t = tenter(cle, g);
      assert.ok(t.filter(c => c.reponse > 0).length >= 2 && t.filter(c => c.reponse < 0).length >= 2, `${cle} #${g} : les signes`);
    });
    void signes;
  }
  assert.deepEqual([...sur200.get("E1-6")].sort(), ["++", "+−", "−+", "−−"]);
  assert.deepEqual([...sur200.get("L2-7")].sort(), ["0 −", "1 −", "2 −", "coefficients, 1 −", "coefficients, 2 −", "𝑥 retranché"].sort());
  assert.deepEqual([...sur200.get("L2-8")].sort(), ["a² − b², a = 1", "a² − b², a ≥ 2"]);
  // (La touche « − » : là où une réponse peut être négative.)
  ETOILES.forEach(cle => tous(cle, 4).forEach(c => assert.equal(CORE.signeDuTexte(c.module, c.texte, c.niveau), SIGNEES.includes(cle), `${cle} : ${c.texte}`)));
}));

test("les plages de la conception (LE-HASARD)", () => {
  // Identités avec des nombres : a + b = 100 ou a − b ∈ {2, 4, 6} ; n rond,
  // d de 1 à 3 ; (n ± 1)², (n ± 2)² ; réponse ≤ 10 000.
  tous("C5-2").forEach(c => {
    const t = espaces(c.texte);
    assert.ok(c.reponse <= 10000, t);
    let m;
    if ((m = /^(\d+)² − (\d+)² = □$/.exec(t))) assert.ok(+m[1] + +m[2] === 100 || [2, 4, 6].includes(m[1] - m[2]), t);
    else if ((m = /^(\d+) × (\d+) = □$/.exec(t))) { const [a, b] = [+m[1], +m[2]]; const n = (a + b) / 2; assert.ok(n % 10 === 0 && n >= 20 && n <= 90 && Math.abs(a - b) / 2 <= 3, t); }
    else if ((m = /^(\d+)² = □$/.exec(t))) { const r = Math.round(+m[1] / 10) * 10; assert.ok([1, 2].includes(Math.abs(+m[1] - r)), t); }
    else assert.fail(t);
  });
  // Quotient littéral : quotient entier de 2 à 9, exposants de 1 à 7,
  // jamais 𝑥¹ écrit.
  tous("L2-10").forEach(c => {
    const t = espaces(c.texte);
    assert.doesNotMatch(t, /¹/, t);
    (t.match(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g) || []).forEach(e => assert.ok("²³⁴⁵⁶⁷".includes(e) && e.length === 1, t));
    if (Array.isArray(c.attendus)) assert.ok(c.attendus[0] >= 2 && c.attendus[0] <= 9, t);
  });
  // 𝑥² = a : solutions de ±2 à ±12 ; produit nul : de −9 à 9, distinctes.
  tous("E1-5").filter(c => c.forme !== "eq-combien" && !/= 169/.test(c.texte)).forEach(c => assert.ok(c.attendus.every(x => Math.abs(x) >= 3 && Math.abs(x) <= 12) /* (correctifs relecture 3e-B : plus de ±2) */ && c.attendus[0] === -c.attendus[1], c.texte));
  tous("E1-6").forEach(c => assert.ok(c.attendus.every(x => Math.abs(x) <= 9) && c.attendus[0] !== c.attendus[1], c.texte));
  // Remplacer la lettre : réponse de −60 à 60, jamais 0.
  tous("L1-4").forEach(c => assert.ok(c.reponse !== 0 && Math.abs(c.reponse) <= 60, c.texte));
});

test("la variété : le calcul le plus fréquent, et deux « Je tente » de suite", () => {
  // (Règle 38 : un calcul dans un « Je tente » sur six au plus ; deux « Je
  // tente » de suite qui partagent plus d'un calcul : rare. Exceptions : les
  // sortes que la conception rend petites, dites dans la notice.)
  const plafonds = {"E1-5": 60 /* (correctifs relecture 3e-B : un carré de moins, 6𝑥² en plus) */, "E1-6": 40, "L1-4": 60, "L2-8": 55, "L2-10": 72};
  const suites = {"E1-5": 0.2 /* (lot « les cas du brevet » : 8 calculs au lieu de 6) */, "L1-4": 0.13, "L2-8": 0.16, "L2-10": 0.17};
  ETOILES.forEach(cle => {
    const vus = new Map();
    let partages = 0;
    for (let g = 1; g <= 200; g += 1) {
      const t = tenter(cle, g);
      t.forEach(c => vus.set(c.texte, (vus.get(c.texte) || 0) + 1));
      if (g > 1) {
        const avant = new Set(tenter(cle, g - 1).map(c => c.texte));
        if (t.filter(c => avant.has(c.texte)).length > 1) partages += 1;
      }
    }
    const [texte, n] = [...vus].sort((x, y) => y[1] - x[1])[0];
    assert.ok(n <= (plafonds[cle] || 33), `${cle} : « ${espaces(texte)} » dans ${n} « Je tente » sur 200`);
    assert.ok(partages <= 199 * (suites[cle] || 0.06), `${cle} : ${partages} paires de suite`);
  });
});

// ------------------------------------------------------------- les aides

const textesDe = svg => (svg.match(/>([^<>]+)</g) || []).map(t => espaces(t.slice(1, -1)).trim()).filter(Boolean);
test("les aides : la pile de la planche, ce qui est cherché en « ? », la correction écrit tout, jamais de barre oblique", () => {
  ETOILES.forEach(cle => tous(cle, 6).forEach(c => {
    const f = fiche(c.module);
    const aide = f.aide(c);
    assert.ok(aide, `${c.texte} : une aide`);
    const svg = AIDES.dessinerImage(aide);
    assert.ok(svg.startsWith("<svg"), c.texte);
    assert.ok(textesDe(svg).some(t => /[?□]/.test(t)) || svg.includes("data-cherche"), `${c.texte} : ce qui est cherché`); // (lot « des cases, plus de ? » : ou une case vide)
    assert.ok(!/\d\s*\/\s*\d/.test(textesDe(svg).join(" ")), `${c.texte} : une barre oblique dans le dessin`);
    assert.match(svg, /aria-label="[^"]{10,}"/, `${c.texte} : se lit au lecteur d'écran`);
    // (La loupe peut poser sa question : « moins de parts qu'il n'en faut ? ».)
    const fin = AIDES.dessinerImage(f.image(c));
    assert.ok(!/\?/.test(textesDe(fin).filter(t => !/[A-Za-zé]{3,}/.test(t)).join(" ")), `${c.texte} : la correction écrit tout (${textesDe(fin).join(" | ")})`);
    assert.ok(f.phrase(c).length > 20, `${c.texte} : la phrase`);
  }));
});

test("règle 40 : l'aide ne donne pas la réponse", () => {
  ETOILES.forEach(cle => tous(cle, 10).forEach(c => {
    const vus = textesDe(AIDES.dessinerImage(fiche(c.module).aide(c)));
    const tout = ` ${vus.join(" | ")} `;
    const ecrits = nombres(c.texte);
    // (Une réponse seule : jamais écrite telle quelle, ni en fin de ligne
    // après « = ».)
    if (!Array.isArray(c.attendus) && !c.ecrite) {
      const ecrit = espaces(CORE.formaterNombre(c.reponse)).replace("-", "−");
      if (ecrits.some(x => CORE.memeNombre(x, Math.abs(c.reponse)))) return;
      // (Un exposant « ² » s'écrit à part dans le dessin, comme un 2.)
      if (Math.abs(c.reponse) === 2 && /²/.test(c.texte)) return;
      assert.ok(!vus.includes(ecrit) && !new RegExp(`= ${ecrit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |\\|)`).test(tout),
        `${cle} : ${c.texte} → ${ecrit} dans l'aide (${vus.join(" | ")})`);
    }
  }));
});

test("l'outil des équations écrit « ÷ (−3) », plus « ÷ 3 » ; la solution négative avec le vrai « − »", () => {
  const svg = AIDES.dessinerImage({outil: "equation", sorte: "cotes", a: -3, c: 4, membre: "−3𝑥", valeur: "-4/3", decimal: null, fini: true});
  const t = textesDe(svg);
  assert.equal(t.filter(x => x === "÷ (−3)").length, 2, t.join(" | "));
  assert.ok(!t.includes("÷ 3"), t.join(" | "));
  assert.ok(t.some(x => /4 ÷ \(−3\)/.test(x)) && t.includes("−4") && !t.includes("-4"), t.join(" | "));
  assert.match(svg, /aria-label="[^"]*divise par −3[^"]*𝑥 = −4 sur 3/u);
  const dec = textesDe(AIDES.dessinerImage({outil: "equation", sorte: "cotes", a: -4, c: -6, membre: "−4𝑥", valeur: "3/2", decimal: 1.5, fini: true}));
  assert.ok(dec.includes("÷ (−4)") && dec.some(x => /1,5 × \(−4\) = −6/.test(x)), dec.join(" | "));
});

test("les erreurs connues : le signe, l'inverse, −a² lu (−a)², une seule solution, le double produit, le taux, le ratio", () => {
  const d = (c, v, e) => (CORE.diagnostiquer(c, v, e) || {}).nom;
  const lu = (c, e) => d(c, CORE.lireReponseDe(c, e), e);
  const f1 = imposé("F15-3", "3/4 ÷ (−9/8) = □/□");
  assert.equal(lu(f1, "2/3"), "le signe");
  assert.equal(lu(f1, "−27/32"), "pas l’inverse");
  assert.equal(lu(imposé("F15-3", "−2/3 + 1/4 = □/□"), "−1/7"), "les dénominateurs ajoutés");
  const c25 = imposé("C2-5", "−3² + 2 × (−4) = □");
  assert.equal(d(c25, 1, "1"), "−a² lu (−a)²");
  assert.equal(d(c25, 28, "28"), "les priorités oubliées");
  assert.equal(d(imposé("C2-5", "2 × (1 − 3)³ = □"), 16, "16"), "le signe de la puissance");
  const e14 = imposé("E1-4", "8 − 2𝑥 = 20 ; 𝑥 = □".replace(" ", " "));
  assert.equal(d(e14, 6, "6"), "le signe de la solution");
  const e15 = imposé("E1-5", "𝑥² + 7 = 88 ; 𝑥 = □ ou 𝑥 = □");
  assert.equal(d(e15, [9, 9], "9/9"), "une seule des deux solutions");
  assert.equal(d(e15, [40.5, -40.5], "40,5/−40,5"), "la moitié au lieu de la racine");
  assert.equal(d(imposé("E1-6", "(𝑥 + 5)(𝑥 − 2) = 0 ; 𝑥 = □ ou 𝑥 = □"), [5, -2], "5/−2"), "les signes à l’envers");
  const l14 = imposé("L1-4", "Pour 𝑥 = −3 : 𝑥² − 𝑥 = □");
  assert.equal(d(l14, 6, "6"), "le signe de 𝑥 oublié");
  assert.equal(d(imposé("L2-9", "−(3𝑥 + 8) = □𝑥 □"), [3, -8], "3/−8"), "un signe oublié");
  assert.equal(d(imposé("L2-7", "(𝑥 − 6)(𝑥 + 2) = □𝑥² □𝑥 □"), [1, 0, -12], "1/0/−12"), "le double produit oublié");
  const l28 = imposé("L2-8", "(2𝑥 − 3)² = □𝑥² □𝑥 □");
  assert.equal(d(l28, [4, 0, 9], "4/0/9"), "le double produit oublié");
  assert.equal(d(l28, [4, 12, 9], "4/12/9"), "le signe du double produit");
  const l210 = imposé("L2-10", "15𝑥³ ÷ (5𝑥) = □𝑥^□");
  assert.equal(d(l210, [3, 3], "3/3"), "les exposants divisés ou multipliés");
  assert.equal(d(l210, [10, 2], "10/2"), "les nombres soustraits");
  assert.equal(d(imposé("C5-2", "99² = □"), 10001, "10001"), "un carré de trop ou une case oubliée");
  const p44 = imposé("P4-4", "De 250 à 200, c’est une baisse de □ %.");
  assert.equal(d(p44, 25, "25"), "divisé par l’arrivée");
  assert.equal(d(p44, 80, "80"), "le coefficient au lieu du taux");
  assert.equal(d(p44, 50, "50"), "l’écart au lieu du taux");
  assert.equal(d(imposé("P5-1", "60 partagé en 1 : 2 : 3 → □, □ et □"), [60, 30, 20], "60/30/20"), "divisé par un nombre du ratio");
  assert.equal(d(imposé("P5-1", "En 2 : 3, la 1re part vaut 12. La 2e vaut □."), 36, "36"), "une part prise pour une case");
  // (Les causes d'avant ne parlent jamais d'un calcul neuf.)
  ETOILES.forEach(cle => tous(cle, 4).forEach(c => {
    const faux = Array.isArray(c.attendus) ? c.attendus.map(x => x + 1) : c.reponse + 1;
    const r = CORE.diagnostiquer(c, faux, String(faux));
    assert.ok(!r || r.c >= 20 || ["P5"].includes(c.module), `${cle} : ${c.texte} → une cause d'avant (${r && r.nom})`);
  }));
});

// ------------------------------------------------------------- J'apprends

test("J'apprends : « On te montre » à une case (règle 34), un dessin par étape, un bilan court ; les exemples ne reviennent pas", () => {
  const montres = {"F15-3": "−5/6 − (−1/3) = □/2", "C2-5": "(−3)² − 4 × 5 = □", "E1-4": "−6𝑥 = 42 ; 𝑥 = □", "E1-5": "𝑥² = 49 ; 𝑥 = □ ou 𝑥 = 7",
    "E1-6": "(𝑥 − 7)(𝑥 − 3) = 0 ; 𝑥 = □ ou 𝑥 = 7", "L1-4": "Pour 𝑥 = −4 : −𝑥² = □", "L2-9": "6𝑥² − 9𝑥 = 3𝑥(2𝑥 □)", "L2-7": "(𝑥 + 2)(𝑥 + 5) = 𝑥² □𝑥 + 10",
    "C5-2": "31 × 29 = □", "L2-8": "(𝑥 + 3)² = 𝑥² □𝑥 + 9", "L2-10": "12𝑥² ÷ (3𝑥) = □𝑥", "P4-4": "De 40 à 50, c’est une hausse de □ %.", "P5-1": "30 partagé en 2 : 3 → □ et 18"};
  ETOILES.forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    assert.equal(espaces(a.represente.texte), montres[cle], cle);
    assert.equal(CORE.nombreDeCases(a.represente.texte), 1, `${cle} : une case`);
    assert.equal(a.ecris.dessins.length, a.ecris.etapes.length + 1, `${cle} : un dessin par étape, puis le dessin fini`);
    assert.ok(a.bilan.length < 330, `${cle} : un bilan court (${a.bilan.length})`);
    const textes = [a.calculs.montre, a.calculs.ecris].map(c => espaces(c.texte));
    for (let g = 1; g <= 200; g += 1) assert.ok(!tenter(cle, g).some(c => textes.includes(espaces(c.texte))), `${cle} #${g}`);
    const e = CORE.ecrisTire(cle, {graine: 5});
    assert.ok(e && e.calcul.forme === a.calculs.ecris.forme, `${cle} : J'écris tiré`);
  });
});

test("J'écris de chaque calcul : une égalité sans mot, chaque ligne juste, une case par ligne dans l'ordre", () => {
  let n = 0;
  ETOILES.forEach(cle => tous(cle, 20).forEach(c => {
    const e = CORE.ecrisDuCalcul(cle, c);
    assert.ok(e, `${cle} : ${c.texte} sans J'écris`);
    assert.doesNotMatch(espaces(e.consigne || "").replace(/𝑥/gu, ""), /[A-Za-zÀ-ÖØ-öø-ÿ]{3,}/, `${cle} : ${espaces(e.consigne)}`);
    if (Array.isArray(c.attendus)) {
      const trouves = e.etapes.map(s => Number(s.reponse)).filter(x => !Number.isNaN(x));
      c.attendus.forEach(x => assert.ok(trouves.some(y => CORE.memeNombre(x, y)), `${cle} : ${c.texte}, la case ${x} trouvée`));
    }
    e.etapes.forEach(s => {
      const t = espaces(s.texte);
      if (!(t.includes("□") && t.includes("=")) || /□\/□/.test(t)) return;
      // (« −5𝑥 = 49 − 9 = □ » : la ligne calcule ce qui suit le 𝑥.)
      const chaine = /^[^=]*𝑥[^=]* = ([^𝑥]+ = □)$/u.exec(t);
      // (« 𝑥 = 8 ou 𝑥 = □ » : l'autre solution, l'opposée.)
      const ou = /^𝑥 = (−?\d+) ou 𝑥 = □$/u.exec(t);
      if (ou) { assert.equal(Number(s.reponse), -Number(ou[1].replace("−", "-")), `${cle} J'écris : ${t}`); return; }
      // (Lot « retouches », v24, 𝑥² = a : « Un positif : 𝑥 = □ », « Un
      // négatif : 𝑥 = □ » — les deux cases du schéma ; le carré du nombre est
      // celui de l'équation, son signe celui de la ligne.)
      const signe = /^Un (positif|négatif) : 𝑥 = □$/u.exec(t);
      if (signe) {
        assert.equal(Number(s.reponse) ** 2, c.px.carre, `${cle} J'écris : ${t}`);
        assert.equal(Number(s.reponse) > 0, signe[1] === "positif", `${cle} J'écris : ${t}`);
        return;
      }
      assert.ok(verifier({texte: chaine ? chaine[1] : s.texte, reponse: s.reponse}).ok, `${cle} J'écris : ${t} → ${s.reponse}`);
      n += 1;
    });
  }));
  assert.ok(n > 1000, `${n} lignes vérifiées`);
});

test("les clés des calculs : stables ; une clé, un calcul", () => {
  ETOILES.forEach(cle => {
    const vus = new Map();
    tous(cle).forEach(c => {
      assert.match(c.cle, new RegExp(`^${cle}-[\\w-]+$`), c.cle);
      if (vus.has(c.cle)) assert.equal(vus.get(c.cle), c.texte, c.cle);
      vus.set(c.cle, c.texte);
    });
  });
});

test("plusieurs cases : la réponse écrite (la correction), une case par « / », relue juste ; dans les calculs ratés, relue comme à l'écran", seul(1, () => {
  ETOILES.forEach(cle => {
    for (let graine = 1; graine <= 200; graine += 1) {
      const serie = CORE.genererSerie(cle, {graine});
      assert.equal(new Set(serie.map(c => c.cle)).size, serie.length, `${cle} graine ${graine} : aucune répétition`);
      [...serie, ...CORE.genererTentative(cle, {graine})].forEach(c => {
        if (!CORE.enPlusieursCases(c)) return;
        const ecrite = CORE.reponseEcrite(c);
        assert.equal(ecrite.split("/").length, c.attendus.length, `${c.texte} : ${ecrite}`);
        assert.ok(CORE.estJuste(c, CORE.lireReponseDe(c, ecrite), ecrite), `${c.texte} : ${ecrite}`);
      });
    }
  });
  // (« 𝑥 = □ ou 𝑥 = □ » : les deux solutions dans n'importe quel ordre.)
  const e15 = imposé("E1-5", "𝑥² + 7 = 88 ; 𝑥 = □ ou 𝑥 = □");
  assert.ok(CORE.estJuste(e15, [9, -9], "9/−9") && CORE.estJuste(e15, [-9, 9], "−9/9"));
  const rate = (c, ecrit) => P.ratesDe(P.noterRate(P.creerParcours(), {module: c.module, niveau: c.niveau, texte: c.texte, ecrit, attendue: CORE.ecrireReponse(c, c.reponse), activite: 1},
    {aujourdhui: "2026-12-09", minute: 600}).rates)[0];
  assert.deepEqual([rate(e15, "9/9").donnee, rate(e15, "9/9").attendue], ["𝑥 = 9 ou 𝑥 = 9", "𝑥 = −9 ou 𝑥 = 9"]);
  const p51 = imposé("P5-1", "60 partagé en 1 : 2 : 3 → □, □ et □");
  assert.equal(rate(p51, "10/20/30").attendue, "10, 20 et 30");
  assert.equal(rate(imposé("L2-8", "(2𝑥 − 3)² = □𝑥² □𝑥 □"), "4/12/9").donnee, "4𝑥² + 12𝑥 + 9");
}));
