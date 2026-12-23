// Défi calcul, relecture 1 : le lot « règles communes » (05/11/2026,
// décisions de Gwenaël sur les planches 1 à 5). Ce qui change dans tous les
// modules à la fois :
//  - J'écris annonce le but : au-dessus du dessin, le calcul cherché et son
//    découpage, en égalité, sans mot (« 236 + 7 = 236 + 4 + 3 ») ; jamais la
//    réponse (un trou : le calcul avec son « ? ») ;
//  - « À retenir » : la règle en phrase, puis le calcul seul sur sa ligne ;
//  - « d'un coup » seulement à partir de 2 perles ;
//  - Je m'entraîne : l'outil ne donne plus la réponse (sansReponse) ;
//  - J'écris fini reste à l'écran, avec « Suivant » ;
//  - la page mesure la hauteur visible de l'iPhone (100svh) ;
//  - les boutons choisis gardent un bord de 2 px ; les chiffres des
//    pastilles sont centrés.
// Ce qui se voit (écrans, mesures) : tests/defi-calcul-relecture-1-ecrans.cjs.

import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFile(new URL(chemin, import.meta.url), "utf8");

// (Lot V2 : les bases des tables n'ont pas de leçon ici — Défi tables.)
const NIVEAUX = CORE.MODULES.filter(fiche => fiche.construit)
  .flatMap(fiche => fiche.niveaux.filter(niveau => niveau.apprends).map(niveau => ({niveau, cle: `${fiche.id}-${niveau.n}`})));
const espaces = texte => String(texte).replace(/[  ]/g, " ");

// Les consignes de J'écris gardées telles quelles (elles disent autre chose
// d'utile et l'égalité n'aurait pas de sens), et les niveaux sans ligne
// (une seule étape, ou le calcul cherché est déjà la 1re ligne écrite).
// (Lot 7e-2 : la fraction d'une quantité en mots, sans signe =, choix de
// Gwenaël — « Je partage 500 g en 10 parts égales. », « Un quart, c'est la
// moitié de la moitié. »)
// (Lot C4a : la ligne dit ce que vaut le nombre — « 768, c’est 76 dizaines
// et 8 unités. », « 20, c’est 2 dizaines ; 100, c’est 10 dizaines. »,
// « 350, c’est 35 dizaines. ».)
// (Lot C4b : A2-1 a sa phrase « Dans 433, le chiffre des unités est 3. », comme A2-2 au lot C4a.)
// (Lot K1b : A3-5 et A2-6, les moitiés du CE1 d'A3-1 et d'A2-1, gardent leur phrase — « Dans 234, le chiffre des dizaines est 3. »)
// (Lot 5e-C2a, retouche du 03/12 : « Équations » annonce l'équation seule,
// « 4𝑥 = 28 » — la page écrit dessous « 𝑥 = □ », les « = » alignés.)
const GARDEES = new Set([/* (lot « petits problèmes » : « Je cherche… ») */ ...CORE.NEUVES_PB, /* (lot « heures et durées » : une phrase, « Je compte de 35 à 60. ») */ "H1-1", "H1-2", "H1-3", "H1-4", "H1-5", "H1-6", "H1-7", "H1-8", "H1-9", "O1-1", "O1-2", "O1-3", "O1-4", "O2-1", "O2-2", "O2-3", "N1-5", "N1-6", "N1-7", "N1-8", "N2-3", "N2-4", "M15-2", "E4-1", "E4-2", "E4-3", "L5-1", "L5-2", "L5-3", /* (lot « la première », C : de même — « 135/180 », « cos(π/3) », « u′… », le calcul à faire) */ "T1-1", "T1-2", "T1-3", "W1-1", "W1-2", "W1-3", "P9-1", /* (lot « la première », B : de même — « f(2) − f(0) », « 5 × 3 », « u′v − uv′ », « 2 − (−4) ») */ "V1-1", "V1-2", "V1-3", "V1-4", "V1-5", "V1-6", "V2-1", "V2-2", /* (lot « la première » : la ligne annonce le calcul à faire, comme la seconde — « 21 − 9 », « 12 ÷ 4 », « a = −1, b = 4, c = −4 ») */ "S1-1", "S1-2", "S1-3", "S1-4", "Q1-1", "Q1-2", "Q1-3", "Q1-4", "Q1-5", /* (lot « la seconde » : la ligne annonce le calcul à faire, pas le calcul cherché, comme la 3e — « 2 × 3 », « 9 − 2 », « [7 − 4 ; 7 + 4] », « 100 × 1,1 × 1,2 », « 7 × 𝑥 = 35 », « ? × 3/5 = 90 », l’inéquation « 2𝑥 ⩽ 10 », la formule avec ses lettres « 12 = R × 3 » ; le test du lot vérifie chaque ligne) */ "X8-1", "P6-3", "P6-2", "L3-2", "L3-1", "E2-2", "E2-1", "X8-2", "X9-2", "R7-1", "R7-2", "E2-3", "E2-4", "P6-1", "P6-4", /* (lot « ajouts de la 3e » : l’expression à développer et réduire, l’équation avec parenthèses, recopiées, comme E1-4 ; le ratio en phrase, comme P5-1) */ "L4-1", "E3-1", "P8-1", /* (lot 3e-B : comme leurs pareilles de la 4e — « Pour 𝑥 = … », le taux, le ratio ; « 16 = ?² » d'abord pour le carré à factoriser) */ "L1-4", "L2-8", "P4-4", "P5-1", /* (lot 3e-B : l’équation recopiée, comme E1-1) */ "E1-4", "E1-5", "E1-6", "E1-1", "A3-1", "A3-5", "A3-2", "A3-3", "A3-4", "A2-1", "A2-6", "A2-2", "M12-1", "M4-1", "M4-10", "M4-2", "D1-1", "D1-2", "D1-3", "C1-1", "C1-2", "C1-3", "F3-1", "F3-2", "F3-3", "F4-1", "F4-2",
  // (Lot C4d : je compte dans le rang, comme C4a — « 5,73 + 0,6 : 7 dixièmes
  // + 6 dixièmes », « moitié de 15,8 = 158 dixièmes ÷ 2 ».)
  "D4-3", "D8-2", "D8-3", "D8-4", "D8-5",
  // (Lot « la seconde complète » : « 𝑥² = 18 », l’équation recopiée, comme E1-1.)
  "E2-5",
  // (Et « 2 = 2(𝑥 + 1)/(𝑥 + 1) », le premier pas de « La lettre en bas : même dénominateur », comme L3-2.)
  "L3-3",
  // (Et « Dans un repère » : la ligne annonce le calcul à faire, « 4 − 1 », « 1 × 1 − (−2) × 3 », « 2 = 3 × 1 + p », comme la seconde.)
  "G1-1", "G1-2", "G1-3", "G1-4",
  // (Lot « la 6e complète » : je compte en dixièmes, en centièmes ; j'arrondis ;
  // je partage et j'en prends — la phrase de la méthode, comme D8 et F4.)
  "D11-1", "D14-1", "D12-1", "D16-1", "F11-3", "P2-1",
  // (Lot 5e-B2 : « Dizaines × décimal » compte dans le rang, comme D11-1.)
  "D11-2",
  // (Lot « compléter le cycle 4 » : « Décimaux : les quatre opérations »
  // reprend la phrase de « Décimal × décimal », son J'écris.)
  "D14-2",
  // (Lot « Décimaux : un peu de tout » : D14-3 reprend la phrase de
  // « Décimal × un chiffre », son J'écris.)
  "D14-3",
  // (Lot 5e-C1 : 1 % d'un nombre — d'abord 1 %, comme P2-1 ; la lettre
  // remplacée — « 3𝑥 + 2 = 3 × 4 + 2 », la lettre ne se calcule pas.)
  "P2-2", "L1-1", "L1-2",
  // (Lot V2 : la proportion se dit en mots, comme F3 et F4 — « 3 sur 10, c'est ? %. »)
  "P1-1",
  // (Lot 4e-A2 : les fractions × et ÷ — la ligne est une égalité avec son
  // propre « ? », « 24/54 = (? × 6)/(? × 6) », « 0,4 × ? = 1 » ; contrôlée
  // dans defi-calcul-lot-4e-A2.test.mjs.)
  "F7-1", "F12-1", "F12-2", "F13-1", "F13-2", "F13-3", "F15-1", "F15-2",
  // (Lot 4e-B1 : « Encadrer une racine » annonce les deux carrés autour,
  // « 16 < 17 < 25 » — un encadrement, pas une égalité.)
  "X3-2",
  // (Lot 4e-B2 : les pourcentages se composent — « 15 % = 10 % + 5 % »,
  // « 220 + 5 % × 220 » — ; la quatrième proportionnelle passe par la
  // fraction simple, « 4/6 = 2/3 » ; la lettre remplacée et les équations,
  // comme L1-1 et E1-1. Contrôlées dans defi-calcul-lot-4e-B2.test.mjs.)
  "P3-1", "P3-2", "P4-1", "P4-2", "P4-3", "P3-3", "L1-3", "E1-2", "E1-3",
  // (Lot 3e-A : « Puissances de 10 : exposants relatifs » écrit les facteurs
  // en fraction, « (10 × 10)/(10 × 10 × … × 10) » — les « … » ne se
  // calculent pas ; contrôlée dans defi-calcul-lot-3e-A.test.mjs.)
  "X5-2",
  // (Lot 3e-A : « Notation scientifique » commence par la ligne de l'aide
  // choisie par Gwenaël — le premier chiffre seul, « 0,0008 = 8 × 0,0001 »
  // pour 0,00084 ; contrôlée dans defi-calcul-lot-3e-A.test.mjs.)
  "X6-1",
  // (Lot « les manques du collège » : la ligne annonce la méthode — « Je compare
  // rang par rang. », « 19,7 est entre deux unités. », « 3 parts = 18 », « 8 ÷ ? = 2 » —,
  // jamais la réponse d'une étape ; contrôlée dans defi-calcul-lot-manques-college.test.mjs.)
  "N1-1", "N1-2", "N1-3", "N1-4", "N2-1", "N2-2", "P7-1", "P7-2", "F11-4", "M15-1",
  // (Lot « la proportionnalité au CM1 et au CM2 » : « 4 × ? = 12 », « 15 ÷ 3 = 1 »… la
  // méthode, comme P7-1 et P7-2 ; contrôlée dans defi-calcul-lot-proportionnalite-cm1-cm2.test.mjs.)
  "P7-3", "P7-4"]);
const SANS_LIGNE = new Set([/* (lot « petits problèmes » : le problème piège, l'aide ne dit rien d'avance) */ "O6-1", "M2-3", "M2-1", "M2-2", "D2-1", "D2-2", "D2-3", "D2-4", "D3-1", "D3-2", "D3-3",
  // (Lot « la 6e complète » : × 0,1, une seule étape, comme D2 et D3.)
  "D10-1"]);

// Un petit calcul exact : « 1 002 − 2 − 5 », « 6 × 10 + 6 × 4 », « 3/4 − 1/2 »,
// « moitié de 28 », « 1/2 de 6 L » (l'unité s'en va), « 58 × 10 ÷ 2 ».
function evaluer(texte) {
  // (Lot 3e-B : une ligne avec la lettre, « (3𝑥 − 2)(2𝑥 − 5) = 3𝑥 × 2𝑥 + … »,
  // se vérifie pour 𝑥 = 7 : 𝑥 remplacé, les produits sans « × » écrits.)
  const avecLettre = espaces(texte).replace(/\[/g, "(").replace(/\]/g, ")").replace(/(\d)𝑥/gu, "$1×𝑥").replace(/𝑥/gu, "(7)")
    .replace(/\)\s*\(/g, ")×(").replace(/(\d)\(/g, "$1×(");
  const jetons = avecLettre.replace(/\b(g|€|L|kg|m)\b/g, "").replace(/moitié de/g, "½").replace(/double de/g, "‼")
    .replace(/(\d+)\/(\d+) de/g, "($1/$2)*").replace(/(\d) (?=\d{3}\b)/g, "$1")
    // (Lot 4e-B1 : toutes les puissances, « 3⁴ », « (−5)² ».)
    // (Lot 3e-A : un exposant négatif, « 5⁻² ».)
    .replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, e => `^${[...e].map(c => (c === "⁻" ? "-" : "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c))).join("")}`)
    .match(/\^-?\d+|\d+(,\d+)?|[()+−×÷/*½‼²³]/g);
  let i = 0;
  const voir = () => jetons[i];
  const prendre = () => jetons[i++];
  function facteur() {
    const j = prendre();
    const puissance = v => (/^\^-?\d+$/.test(voir() || "") ? v ** Number(prendre().slice(1)) : v);
    if (j === "(") { const v = somme(); assert.equal(prendre(), ")"); return puissance(v); }
    // (Lot 5e-A2 : un nombre négatif, « −3 + 8 », « −(9 − 4) ».)
    if (j === "−") return -facteur();
    if (j === "½") return facteur() / 2;
    if (j === "‼") return facteur() * 2;
    // (Lot 5e-B1 : un carré, un cube — « 4² = 4 × 4 ».)
    const v = Number(j.replace(",", "."));
    if (voir() === "²") { prendre(); return v * v; }
    if (voir() === "³") { prendre(); return v * v * v; }
    return puissance(v);
  }
  function produit() {
    let v = facteur();
    while (["×", "÷", "/", "*"].includes(voir())) {
      const op = prendre();
      const w = facteur();
      v = op === "÷" || op === "/" ? v / w : v * w;
    }
    return v;
  }
  function somme() {
    let v = produit();
    while (["+", "−"].includes(voir())) {
      const op = prendre();
      const w = produit();
      v = op === "+" ? v + w : v - w;
    }
    return v;
  }
  const v = somme();
  assert.equal(i, jetons.length, `tout est lu : « ${texte} »`);
  return v;
}

// Le calcul cherché de J'écris : le texte de son exemple (sinon la dernière
// étape), sa case remplacée par « ? », sans « = ? » au bout.
function cherche(apprends) {
  const ecris = apprends.textes ? apprends.textes[apprends.textes.length - 1] : apprends.ecris.etapes[apprends.ecris.etapes.length - 1].texte;
  // (Lot 6 : la fraction à deux cases, « □/□ », se cherche en « ? ».)
  // (Lot 4e-B1 : « = 10^□ », « = □³ » : la case dans une puissance.)
  return espaces(ecris).replace("□/□", "?").replace(/ = □( \S+)?$/, "").replace(/ = (\d+\^□|□[⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/, "").replace(/□/g, "?");
}

test("J'écris annonce le but : une ligne pour chaque niveau construit, en égalité, sans mot", () => {
  assert.equal(NIVEAUX.length, 364, "lot « Décimaux : un peu de tout » : D14-3 ; lot « la première », C : sept de plus ; lot « la première », B : huit de plus ; lot « les manques du collège » : dix de plus ; lot « ajouts de la 3e » : quatre de plus ; lot 3e-A : sept de plus ; lot CP « Jusqu’à 20 » : A1-9 ; " + "lot « J'apprends des tables » : les six bases des tables ont leur leçon ; lot « compléter le cycle 4 » : trois de plus ; lot 4e-B2 : onze de plus ; lot 4e-B1 : huit de plus ; lot 4e-A2 : sept de plus ; lot 4e-A1 : cinq de plus ; lot 5e-C2b : trois de plus ; lot 5e-C2a : une de plus ; lot 5e-C1 : cinq de plus ; lot 5e-B2 : cinq de plus ; lot 5e-B1 : huit de plus ; lot 5e-A2 : six de plus ; 163 niveaux construits avec leur leçon (lot V2 : 169, dont six bases des tables ; lot « la 6e complète » : dix de plus ; lot K1b : neuf de plus ; 132 avant — lot 6 « programmes 2 » : F9-1, F6-2 ; lot « couverture » : A2-5 en plus, A8-3 et F5-3 réunis ; lot 7a : D5, D6, D7 ; lot 7b : D8, D9, M13 ; lot 7c : F4, F9, F11 ; lot 7d : M11, A9, C4, M9)"); // (lot 3e-B : treize de plus) // (lot « la première » : neuf de plus)
  NIVEAUX.forEach(({niveau, cle}) => {
    const apprends = niveau.apprends;
    const consigne = apprends.ecris.consigne ? espaces(apprends.ecris.consigne) : "";
    if (SANS_LIGNE.has(cle)) {
      assert.equal(consigne, "", `${cle} : pas de ligne`);
      const premiere = espaces(apprends.ecris.etapes[0].texte).replace(/□/g, "?");
      assert.ok(apprends.ecris.etapes.length === 1 || premiere === `${cherche(apprends)}`, `${cle} : une seule étape, ou le calcul cherché est la 1re ligne`);
      return;
    }
    assert.ok(consigne, `${cle} : J'écris annonce le but`);
    if (!/^N1-[5-8]$/.test(cle)) assert.doesNotMatch(consigne, /coup/i, // (lot « les étoiles qui manquent » : « plus on coupe, plus les parts sont petites », planche validée)
      `${cle} : « couper » n'est pas le mot officiel`);
    if (GARDEES.has(cle)) return;
    assert.match(consigne, /=/, `${cle} : une égalité`);
    assert.doesNotMatch(consigne.replace(/moitié de|double de|\bde\b|\b(g|€|L)\b/g, ""), /[A-Za-zÀ-ÖØ-öø-ÿ]/, `${cle} : sans mot (« ${consigne} »)`);
    // Lot 3b (fractions égales) : la ligne est le calcul « × 4 en haut et en
    // bas » — « 3/5 = (3 × 4)/(5 × 4) » —, vraie, sans la réponse.
    if (/^F6-/.test(cle)) {
      const [gauche, droite] = consigne.split(" = ");
      assert.match(droite, /^\(\d+ [×÷] \d+\)\/\(\d+ [×÷] \d+\)$/, `${cle} : « ${consigne} »`);
      assert.ok(Math.abs(evaluer(gauche) - evaluer(droite)) < 1e-9, `${cle} : « ${consigne} » est vraie`);
      assert.ok(cherche(apprends).startsWith(gauche) || cherche(apprends).endsWith(gauche), `${cle} : la fraction donnée`);
      return;
    }
    // (Lot 7c : « 3 × 7/4 = ?/4 » cherché, « 3 × 7/4 = 7/4 + 7/4 + 7/4 » écrit.)
    // (Lot 3e-A : la 3e a des cases dans les deux membres — « 60/84 = □/□ »,
    // « 200 = 2^□ × 5^□ », « … = □ × 10^□ » : la ligne commence par le
    // membre de gauche, « 200 = ».)
    const debut = ["M14-1", "F7-2", "X5-1", "X7-3", "X5-2", "X6-1", "X6-2", /* (lot 3e-B) */ "F15-3", "C2-5", "E1-4", "E1-5", "E1-6", "L2-9", "L2-7", "C5-2", "L2-10", /* (lot « la seconde complète » : « 𝑥² = 18 ») */ "E2-5"].includes(cle)
      ? `${cherche(apprends).split(" = ")[0]} = ` : cherche(apprends).replace(/ = \?\/\d+$/, "");
    if (apprends.textes) assert.ok(consigne.startsWith(debut), `${cle} : la ligne commence par le calcul cherché (« ${consigne} »)`);
    if (consigne.includes("?")) {
      // Un trou, un complément, un écart : le calcul cherché seul, avec son « ? ».
      assert.equal(consigne, apprends.textes ? cherche(apprends) + (cherche(apprends).includes("?") ? "" : " = ?") : consigne, `${cle} : un trou, le calcul seul`);
      return;
    }
    // Une égalité vraie, qui ne donne jamais la réponse.
    const membres = consigne.split(" = ");
    assert.ok(membres.length >= 2, cle);
    const valeur = evaluer(membres[0]);
    membres.forEach(m => assert.ok(Math.abs(evaluer(m) - valeur) < 1e-9, `${cle} : « ${m} » vaut ${valeur}`));
    const reponse = espaces(CORE.formaterNombre(apprends.ecris.reponse));
    assert.ok(!membres.slice(1).some(m => m.trim() === reponse), `${cle} : la réponse n'est pas écrite (« ${consigne} »)`);
  });
});

test("J'écris : les égalités d'exemple de la décision du 05/11", () => {
  const ligne = cle => espaces(CORE.niveauDe(cle).niveau.apprends.ecris.consigne);
  // (Lot K1b : A10-2 au CP, à 2 chiffres ; l'égalité du 05/11 est dans sa moitié du CE1, A10-5.)
  assert.equal(ligne("A10-2"), "36 + 7 = 36 + 4 + 3");
  assert.equal(ligne("A10-5"), "236 + 7 = 236 + 4 + 3");
  assert.equal(ligne("A5-5"), "128 + 9 = 128 + 10 − 1");
  assert.equal(ligne("A11-2"), "80 − 4 = 70 + 10 − 4", "au CP : je casse une dizaine, en une égalité");
  assert.equal(ligne("A11-4"), "532 − 7 = 532 − 2 − 5");
  // (Lot V2 : « passer 10 » est la leçon de « Passer 10 avec 9 et 8 » ; « 10 + un chiffre » retourne la somme.)
  assert.equal(ligne("A1-8"), "8 + 6 = 8 + 2 + 4");
  assert.equal(ligne("A1-2"), "7 + 10 = 10 + 7");
  assert.equal(ligne("M8-1"), "6 × 14 = 10 × 6 + 4 × 6", "dans l’ordre des étapes et du dessin (10 × 6, puis 4 × 6)");
  assert.equal(ligne("A5-1"), "28 + 9 = 28 + 10 − 1");
  assert.equal(ligne("A2-3"), "24 + ? = 100");
  assert.equal(ligne("A8-1"), "81 − 76 = ?");
  // Lot 3a (décision 5) : la leçon et J'écris sur le double.
  // (Lot K1b : au CP, M1-1 écrit le double d'une dizaine entière ; double de 14 est à M1-7, au CE2.)
  // (Lot V2 : les dizaines entières ont leur étoile, M1-10 ; M1-1 écrit le double de 9.)
  assert.equal(ligne("M1-1"), "double de 9 = 9 + 9");
  assert.equal(ligne("M1-10"), "double de 40 = 40 + 40");
  assert.equal(ligne("M1-7"), "double de 14 = 10 + 10 + 4 + 4");
});

test("« À retenir » : la règle en phrase, puis le calcul seul (le bilan ne change pas)", () => {
  let coupes = 0;
  NIVEAUX.forEach(({niveau, cle}) => {
    const bilan = niveau.apprends.bilan;
    const deux = AIDES.bilanEnDeux(bilan);
    if (!deux) return;
    coupes += 1;
    if (!deux.phrase) {
      // Un bilan qui n'est qu'un calcul (M12) : le calcul seul, sur sa ligne.
      assert.equal(espaces(`${deux.calcul}.`), espaces(bilan), cle);
      assert.doesNotMatch(deux.calcul, /[A-Za-zÀ-ÖØ-öø-ÿ:]/, cle);
      return;
    }
    assert.ok(deux.phrase.endsWith("."), `${cle} : la phrase se termine par un point`);
    assert.doesNotMatch(deux.phrase, /=/, `${cle} : la phrase n'a pas de calcul`);
    assert.match(deux.calcul, /=/, `${cle} : un calcul`);
    assert.doesNotMatch(deux.calcul.replace(/moitié de|double de/g, ""), /[A-Za-zÀ-ÖØ-öø-ÿ.:]/, `${cle} : le calcul seul (« ${deux.calcul} »)`);
    assert.equal(espaces(`${deux.phrase.slice(0, -1)} : ${deux.calcul}.`), espaces(bilan), `${cle} : rien ne se perd`);
  });
  // Relecture 2 (08/11/2026) : + 3, A2-1, A2-3 et A2-4 écrivent leur calcul.
  // Lot 3a : À retenir reprend toujours le calcul montré (76 bilans).
  // Lot 7e-2 : × 4, × 8, × 5, × 50 écrivent leurs étapes une par ligne
  // (« 2 × 23 = 46. », puis « 23 × 4 = 2 × 46 = 92. ») : 5 de moins ici, ils
  // passent par les lignes (lot 3a).
  // Lot 7b : D8-2 et D8-3 (« Je double chaque morceau : double de 13,6 = … »).
  // Lot 7c : F11-1 et F11-2 (« 3 fois 5 quarts, c’est 15 quarts : 3 × 5/4 = … »).
  // Lot 7d : M9-1 et M9-2 (« 9, c’est 10 − 1 : 45 × 9 = … »).
  // Lot C2 : les cinq niveaux de moitiés (M1-2, M1-4, M1-6, D8-3, D8-5).
  // Lot C4a : A3-2, A3-3 et M12-1 écrivent deux égalités, une par ligne
  // (« 74 + 8 = 82. », puis « 746 + 80 = 826. ») : 3 de moins ici.
  // (Lot C4d : « au-delà de 20 » devient un calcul seul, sous ses flèches.)
  // (Lot K1b : les neuf niveaux neufs écrivent chacun leur calcul — 89.)
  // (Lot V2 : 93 — les leçons neuves des sommes du CP, des doubles et moitiés, des centièmes.)
  // (Lot 5e-A2 : 94 — « Passer sous zéro » finit par son calcul.)
  // (Lot 5e-C2b : 96 — « Développer » et « Factoriser » finissent par leur calcul.)
  assert.equal(coupes, 102, "lot 3e-B : un bilan de la 3e finit par son calcul ; lot CP « Jusqu’à 20 » : + Passer 10 avec 7 et 6 ; " + "les bilans qui finissent par « : calcul. », et ceux qui ne sont qu'un calcul");
  ["A3-2", "A3-3", "M12-1"].forEach(cle => {
    const lignes = espaces(CORE.niveauDe(cle).niveau.apprends.bilan).split(/(?<=\.)\s+(?=[A-ZÀ-ÖØ-Þ\d])/).map(t => AIDES.bilanEnDeux(t));
    assert.equal(lignes.length, 2, cle);
    assert.ok(lignes.every(Boolean) && lignes[0].phrase && !lignes[1].phrase, `${cle} : la phrase et son calcul, puis le calcul seul`);
  });
  ["M6-1", "M6-2", "M7-1", "M7-2", "M7-3"].forEach(cle => {
    const lignes = espaces(CORE.niveauDe(cle).niveau.apprends.bilan).split(/(?<=\.)\s+(?=[A-ZÀ-ÖØ-Þ\d])/).map(t => AIDES.bilanEnDeux(t));
    assert.ok(lignes.length >= 2 && lignes.every(Boolean), `${cle} : une ligne par étape`);
  });
  const deux = AIDES.bilanEnDeux(CORE.niveauDe("A10-2").niveau.apprends.bilan);
  assert.deepEqual([espaces(deux.phrase), espaces(deux.calcul)],
    ["Pour passer la dizaine, je vais d’abord à la dizaine, puis j’ajoute le reste.", "47 + 8 = 47 + 3 + 5 = 55"]);
  // Inchangés : pas de calcul au bout, un calcul déjà dans la phrase, une
  // phrase après le calcul.
  // (Lot 3a : A1-1, A2-2 et M1-3 écrivent maintenant leur calcul au bout.)
  ["M4-1", "M10-1", "C3-1"].forEach(cle => assert.equal(AIDES.bilanEnDeux(CORE.niveauDe(cle).niveau.apprends.bilan), null, cle));
});

test("« À retenir » : un calcul resté dans la phrase ne se coupe pas", () => {
  const soude = texte => AIDES.souderCalculs(texte).replace(/\u00a0/g, "_");
  assert.equal(soude("1/2 de 18 billes, c’est 18 ÷ 2 = 9 billes."), "1/2 de 18 billes, c’est 18_÷_2_=_9 billes.");
  assert.equal(soude("Chaque parenthèse d’abord : (2 × 9) − (3 + 4) = 18 − 7 = 11."), "Chaque parenthèse d’abord : (2_×_9)_−_(3_+_4)_=_18_−_7_=_11.");
  assert.equal(soude("+ 9, c’est + 10 puis − 1."), "+ 9, c’est + 10 puis − 1.", "un signe sans nombre devant : rien ne change");
  const page = readFile(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  return page.then(html => assert.match(html, /AIDES\.ecrireTexte\(zone\.phrase, AIDES\.souderCalculs\(serie\.apprends\.bilan\)\)/));
});

test("Les perles : « d'un coup » seulement à partir de 2 perles", () => {
  let vus = 0;
  NIVEAUX.forEach(({cle}) => {
    for (let graine = 1; graine <= 30; graine += 1) {
      CORE.genererSerie(cle, {graine}).forEach(calcul => {
        const m = CORE.manipulationDe(calcul);
        if (!m || m.outil !== "perles") return;
        const consigne = espaces(m.consigne);
        assert.doesNotMatch(consigne, /\b1 perle d’un coup/, `${cle} : « ${consigne} » (${calcul.texte})`);
        if (/^(Finis|Vide) la rangée d’un coup, puis (pousse|retire) le reste\.$/.test(consigne)) assert.ok(Math.abs(m.gestes[0]) > 1, `${cle} : « ${consigne} » pour ${calcul.texte}`);
        if (/^(Finis|Vide) la rangée, puis/.test(consigne)) { vus += 1; assert.equal(Math.abs(m.gestes[0]), 1, `${cle} : ${calcul.texte}`); }
      });
    }
  });
  assert.ok(vus > 0, "des rangées finies d'une seule perle ont été vues");
  // « 80 − 1 », « 69 + 1 » : une seule perle.
  const uns = new Set();
  ["A10-1", "A10-2", "A11-1", "A11-2"].forEach(cle => {
    for (let graine = 1; graine <= 60; graine += 1) {
      CORE.genererSerie(cle, {graine}).forEach(calcul => {
        const m = CORE.manipulationDe(calcul);
        if (m && m.outil === "perles" && m.gestes.length === 1 && Math.abs(m.gestes[0]) === 1) uns.add(espaces(m.consigne));
      });
    }
  });
  assert.deepEqual([...uns].sort(), ["Pousse 1 perle.", "Retire 1 perle."]);
});

test("Je m'entraîne : l'outil ne donne pas la réponse (tous les outils)", async () => {
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  const aides = await lire("../outils/calcul_mental/defi_calcul_aides.js");
  // L'entraînement (et le rattrapage) demande l'outil sans réponse ; J'apprends non.
  const entraine = page.slice(page.indexOf("function montrerOutil("), page.indexOf("function renderQuestion("));
  assert.match(entraine, /sansReponse: true,/);
  const apprends = page.slice(page.indexOf("function renderTemps("), page.indexOf("function renderEtapes("));
  assert.doesNotMatch(apprends, /sansReponse/);
  // Chaque outil qui écrit sous lui connaît l'option.
  ["perles100", "glisseNombres", "toucherCalcul", "carreManip", "jetonsManip", "bandesManip", "billesManip"].forEach(nom => {
    const debut = aides.indexOf(`function ${nom}(zone, options)`);
    assert.ok(debut > 0, nom);
    assert.match(aides.slice(debut, debut + 400), /sansReponse = false\} = options;/, `${nom} : l'option sansReponse`);
  });
});

test("J'écris fini reste à l'écran ; « À retenir » sur iPhone ; boutons et pastilles", async () => {
  const page = await lire("../outils/calcul_mental/defi_calcul_modules.html");
  const css = await lire("../outils/calcul_mental/defi_calcul.css");
  const tables = await lire("../outils/calcul_mental/defi_tables.html");
  // J'écris juste jusqu'au bout : « Suivant », pas de passage tout seul.
  const repondre = page.slice(page.indexOf("function repondreTemps("), page.indexOf("function secouerConsigne("));
  assert.match(repondre, /if \(ecris\) \{\n[^}]*\$\("validate"\)\.focus\?\.\(\{preventScroll: true\}\);\n\s*ajusterEchelle\(\);\n\s*return;\n\s*\}\n\s*\$\("validate"\)\.style\.visibility = "hidden";\n\s*scheduleAutoAdvance\(avancerTemps\);/);
  // Au téléphone, le travail se colle en haut, « Suivant » en bas.
  assert.match(css, /\.challenge-playing \.question\.ecrit-fini\.aide-image > \.dc-aide \{ margin-top: 0; \}/);
  // La hauteur visible de l'iPhone : 100svh après 100vh, pour le corps et le cadre.
  assert.match(css, /min-height: 100vh;\n  min-height: 100svh;/);
  assert.match(css, /\.panel \{ min-height: calc\(100vh - 96px\); min-height: calc\(100svh - 96px\);/);
  // Le calcul du bilan sur sa ligne, d'un seul tenant.
  assert.match(css, /\.dc-retenir \.dc-retenir-calcul \{ display: block; margin-top: \.3em; white-space: nowrap; \}/);
  // Les boutons choisis : le même bord que les autres, la sélection par une ombre.
  assert.doesNotMatch(css, /\.dc-(niveaux|paliers) button\.ici \{ border: 3px/);
  // Les pastilles (Défi calcul et Défi tables) : le chiffre centré.
  assert.match(css, /\.seance-fil li \{ display: inline-block; align-content: center; text-align: center; text-box: trim-both cap alphabetic; \}/);
  assert.match(tables, /\.seance-fil li \{ display: inline-block; align-content: center; text-align: center; text-box: trim-both cap alphabetic; \}/);
  // Une seule progression pendant J'apprends (choix du 06/11) : le nom du
  // temps au-dessus de la barre, plus de 2e ligne de pastilles.
  const fil = page.slice(page.indexOf("function renderFilApprends("), page.indexOf("function creerManip("));
  assert.doesNotMatch(fil, /createElement\("(ol|li)"\)/);
  assert.match(fil, /fil\.replaceChildren\(titre, nom\);/);
  // J'apprends sur ordinateur : une taille de cadre pour toute la leçon.
  assert.match(page, /mesurerLecon\(\);\n\s*if \(!state\.lecon\) renderTemps\(\);/);
});
