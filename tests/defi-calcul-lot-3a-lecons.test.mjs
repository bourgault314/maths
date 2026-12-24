// Défi calcul — lot 3a « Une leçon, une méthode » (13/11/2026).
//
// Décisions de Gwenaël (outils/calcul_mental, lot-3-lecons\defi-calcul-lot-3-DECISIONS.md) :
//  - À retenir reprend TOUJOURS le calcul de « On te montre » (décision 2) ;
//  - J'écris est de la même sorte que la leçon : la méthode ne change pas,
//    seuls les nombres grandissent (règle des leçons, plan directeur § 4) ;
//  - une égalité s'écrit en maths, une par ligne (« 100 = 4 × 25. 3 × 25 = 75. ») ;
//  - le double sur le rekenrek, les deux nombres déjà poussés (M1-1) ;
//  - les générateurs : « Nombres à 4 chiffres » passe le millier, « Milliers
//    dans les grands nombres » sans passage, « un calcul de l'autre côté »
//    dans « Égalités à trou simples », « Cinquièmes » sans « 1 = □ × 1/10 »,
//    « Repères » sans « × 1 » ;
//  - les cartes « par cœur » des doubles : tout ce que l'appli demande.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");

const NIVEAUX = CORE.ORDRE.map(cle => ({cle, trouve: CORE.niveauDe(cle)})).filter(({trouve}) => trouve && trouve.niveau.apprends);
const espaces = texte => String(texte).replace(/[  ]/g, " ");
// Les nombres d'un texte (« 1 000 » est un seul nombre).
const nombres = texte => (espaces(texte).replace(/ (?=\d{3}\b)/g, "").match(/\d+(,\d+)?/g) || []);
const tirages = (cle, n = 40) => {
  const {niveau} = CORE.niveauDe(cle);
  const vus = new Map();
  for (let g = 1; g <= n; g += 1) niveau.composer(CORE.mulberry32(g * 104729), 40, []).forEach(c => vus.set(c.cle, c));
  return [...vus.values()];
};

test("les leçons (163 depuis le lot V2) : À retenir reprend le calcul de « On te montre », et sa réponse", () => {
  assert.equal(NIVEAUX.length, 364, "lot « Décimaux : un peu de tout » : D14-3 ; lot « la première », C : sept de plus ; lot « la première », B : huit de plus ; lot « la seconde complète » : sept de plus ; lot « les manques du collège » : dix de plus ; lot « la seconde » : seize de plus ; lot « ajouts de la 3e » : quatre de plus ; lot 3e-B : treize de plus ; lot 3e-A : sept de plus ; lot CP « Jusqu'à 20 » : « Passer 10 avec 7 et 6 » ; lot « J'apprends des tables » : les six bases des tables ont leur leçon ; lot « compléter le cycle 4 » : trois de plus ; lot 4e-B2 : onze de plus ; lot 4e-B1 : huit de plus ; lot 4e-A2 : sept de plus ; lot 4e-A1 : cinq de plus ; lot 5e-C2b : trois de plus ; lot 5e-C2a : une de plus ; lot 5e-C1 : cinq de plus ; lot 5e-B2 : cinq de plus ; lot 5e-A2 : six de plus ; lot V2 « les étoiles coupées » : 169 étoiles, dont 6 bases des tables sans leçon (151 avant) ; lot « la 6e complète » : dix de plus (141 avant) ; lot 6 « programmes 2 » : F9-1 et F6-2 ; lot 7a : D5, D6, D7 en plus ; lot 7b : D8, D9, M13 ; lot 7c : F4, F9, F11 ; lot 7d : M11, A9, C4, M9 ; lot K1b : neuf de plus (132 avant)"); // (lot « la première » : neuf de plus)
  NIVEAUX.forEach(({cle, trouve}) => {
    const a = trouve.niveau.apprends;
    const montre = a.calculs.montre;
    assert.equal(espaces(montre.texte).replace(/ = □.*$/, "").replace("□", "?").split(" = ")[0], espaces(a.exemple.texte).split(" = ")[0], `${cle} : le calcul montré est celui de l'exemple`);
    // (Lot « mots et opérations » : la leçon dit ce que le mot veut dire, ou
    // quelle opération va avec la situation — sans les nombres du calcul.)
    if (/^O[1-9]-/.test(cle)) return; // (Lot « petits problèmes » : O3 à O9 aussi, la leçon dit comment chercher.)
    const dansBilan = nombres(a.bilan);
    // (Lot « la seconde » : la case du sens garde un code, 1 à 4 — pas un nombre du calcul. Lot « les manques
    // du collège » : la case de comparaison aussi, 1, 5 ou 3 pour < = >.)
    const sansNombre = CORE.avecCaseDeSens(montre.texte) || CORE.caseDeComparaison(montre.texte, 0) || cle === "L5-1"; // (lot « les étoiles qui manquent » : 𝑥, 2𝑥, 𝑥²… se choisissent, un code aussi)
    const attendus = [...nombres(montre.texte.replace("□", "")), ...(sansNombre ? [] : nombres(CORE.formaterNombre(montre.reponse)))];
    attendus.forEach(x => assert.ok(dansBilan.includes(x), `${cle} : À retenir (« ${espaces(a.bilan)} ») cite ${x} de « ${espaces(montre.texte)} »`));
  });
});

// Les niveaux où J'écris est d'une autre sorte que la leçon, et pourquoi.
//  - « taille » : les nombres grandissent, la méthode ne change pas ;
//  - « décidé » : J'écris choisi par Gwenaël (cahier du lot 3a) ;
//  - « 3b » : à reprendre au lot 3b (chaque sorte annoncée, fractions).
const AUTRE_SORTE = Object.freeze({
  // (Lot « mots et opérations » : un autre mot, une autre opération — les
  // types sont vus un par un dans J'apprends.)
  "H1-3": "décidé : On te montre « 2 h 20 min = □ min », J'écris l'inverse — lot « heures et durées »",
  "H1-4": "décidé : On te montre le passage par l'heure pile, J'écris « jusqu'à l'heure pile » — lot « heures et durées »",
  "H1-5": "décidé : On te montre une durée courte, J'écris une longue — lot « heures et durées »",
  "H1-6": "décidé : On te montre des minutes, J'écris des heures et des minutes — lot « heures et durées »",
  "H1-7": "décidé : On te montre « 3 min 20 s = □ s », J'écris l'inverse — lot « heures et durées »",
  "H1-9": "décidé : On te montre une heure à virgule, J'écris 4 fois une durée — lot « heures et durées »",
  "O1-1": "décidé : On te montre une somme, J'écris un produit — lot « mots et opérations »",
  "O1-2": "décidé : On te montre un quotient, J'écris un produit — lot « mots et opérations »",
  "O1-3": "décidé : On te montre une somme, J'écris un produit avec des parenthèses — lot « mots et opérations »",
  "O1-4": "décidé : On te montre un produit, J'écris une différence — lot « mots et opérations »",
  "O2-1": "décidé : On te montre un partage, J'écris une réunion — lot « mots et opérations »",
  "O2-2": "décidé : On te montre « 3 fois plus », J'écris « 3 fois moins » — lot « mots et opérations »",
  "O2-3": "décidé : On te montre ce qui reste, J'écris un total — lot « mots et opérations »",
  // (Lot 3e-B : la leçon montre une sorte, J'écris en fait une autre — deux
  // sortes vues avant l'entraînement, comme au lot 3e-A ; exemples du
  // document de conception de la 3e.)
  "F15-3": "décidé : On te montre une soustraction, J'écris une multiplication (deux négatifs) — lot 3e-B",
  "C2-5": "décidé : On te montre (−3)² − 4 × 5, J'écris (−2)³ × 3 + 5 (un cube négatif) — lot 3e-B",
  "E1-4": "décidé : On te montre −6𝑥 = 42, J'écris 1 − 4𝑥 = −11 (deux étapes) — lot 3e-B",
  "E1-5": "décidé : On te montre 𝑥² = 49, J'écris 𝑥² − 15 = 49 (une étape avant) — lot 3e-B",
  "E1-6": "décidé : On te montre (𝑥 − 7)(𝑥 − 3) = 0, J'écris 𝑥(𝑥 + 4) = 0 (un facteur 𝑥) — lot 3e-B",
  "L2-9": "décidé : On te montre un facteur commun simple, J'écris un facteur entre parenthèses — lot 3e-B",
  "L2-7": "décidé : On te montre (𝑥 + 2)(𝑥 + 5), J'écris (3𝑥 − 2)(2𝑥 − 5) (tout à remplir) — lot 3e-B",
  "C5-2": "décidé : On te montre 31 × 29, J'écris 39² (un carré) — lot 3e-B",
  "L2-8": "décidé : On te montre (𝑥 + 3)², J'écris 𝑥² − 8𝑥 + 16 = (𝑥 □)² (dans l'autre sens) — lot 3e-B",
  "L2-10": "décidé : On te montre 12𝑥² ÷ (3𝑥), J'écris 𝑥⁵ ÷ 𝑥² (seulement l'exposant) — lot 3e-B",
  "P4-4": "décidé : On te montre une hausse, J'écris une baisse — lot 3e-B",
  // (Lot « la seconde » : la leçon montre une sorte, J'écris en fait une
  // autre — deux sortes vues avant l'entraînement, comme en 3e.)
  "X8-2": "décidé : On te montre une fraction de puissances, J'écris une puissance de puissance dans un produit — lot seconde",
  "X9-2": "décidé : On te montre √72 (un grand carré), J'écris √45 (un petit carré) — lot seconde",
  "R7-1": "décidé : On te montre des signes contraires, J'écris deux négatifs — lot seconde",
  "E2-1": "décidé : On te montre le plus de 𝑥 à gauche, J'écris le plus de 𝑥 à droite (solution en fraction) — lot « la seconde complète »",
  "E2-2": "décidé : On te montre une boîte, J'écris a/𝑥 = b — lot seconde",
  "E2-3": "décidé : On te montre un coefficient négatif (le sens se retourne), J'écris un coefficient positif — lot seconde",
  "E2-4": "décidé : On te montre deux gestes (P = 2(L + ℓ)), J'écris un produit — lot seconde",
  "L3-2": "décidé : On te montre une somme, J'écris une différence — lot seconde",
  "P6-1": "décidé : On te montre une hausse et une baisse, J'écris deux hausses — lot seconde",
  // (Lot « la seconde complète » : « Revenir au départ » — J'écris, « Hausse de 300 % », est maintenant de la même sorte que la leçon.)
  "P6-3": "décidé : On te montre une hausse, J'écris une baisse — lot seconde",
  "P6-4": "décidé : On te montre un pourcentage de pourcentage, J'écris le pourcentage cherché (□ % de 40 % = 10 %) — lot « la seconde complète »",
  // (Lot « la seconde complète » : les exemples de la conception relue par Fable.)
  "X9-3": "décidé : On te montre une somme au carré, J'écris un produit (a − b)(a + b) — lot « la seconde complète »",
  "G1-1": "décidé : On te montre le milieu, J'écris le vecteur AB⃗ — lot « la seconde complète »",
  "G1-2": "décidé : On te montre 3u⃗ − v⃗, J'écris le déterminant — lot « la seconde complète »",
  "G1-4": "décidé : On te montre la pente, J'écris l'ordonnée à l'origine p — lot « la seconde complète »",
  // (Lot 3e-A : la leçon montre une sorte, J'écris en fait une autre — deux
  // sortes vues avant l'entraînement, comme les relatifs.)
  "X5-1": "décidé : On te montre 2⁻³ = 1/□ (l'escalier), J'écris 0,0001 = 10^□ (une puissance de 10) — lot 3e-A",
  "X7-3": "décidé : On te montre 2³ ÷ 2⁷ (il en reste en bas), J'écris 5⁻² × 5⁻¹ (multiplier deux exposants négatifs) — lot 3e-A",
  "X5-2": "décidé : On te montre 10⁴ × 10⁻⁶ (multiplier), J'écris 10² ÷ 10⁶ (diviser) — lot 3e-A",
  "X6-1": "décidé : On te montre 347 200 (un grand nombre), J'écris 0,00084 (un petit nombre) — lot 3e-A",
  "X6-2": "décidé : On te montre un produit, J'écris un quotient — lot 3e-A",
  // (Lot 4e-A1 : les relatifs × et ÷ — On te montre et J'écris prennent
  // deux sortes, comme les relatifs + et −.)
  "R5-1": "décidé : On te montre 3 × (−5) (les paquets), J'écris (−7) × (−4) (deux négatifs) — lot 4e-A1",
  "R5-2": "décidé : On te montre un quotient, J'écris un facteur manquant — lot 4e-A1",
  // (Correctif 4e-A1 du 05/12 : « trois facteurs » est une seule sorte —
  // On te montre et J'écris en sont tous les deux.)
  "R6-1": "décidé : On te montre un produit, J'écris une somme — lot 4e-A1",
  "R6-2": "décidé : On te montre le produit d'abord, J'écris le quotient d'abord — lot 4e-A1",
  "L4-1": "décidé : On te montre 3𝑥 − 1 − 4(2𝑥 + 3) (un terme et une parenthèse), J'écris 2𝑥(𝑥 + 3) − 4𝑥 (avec des 𝑥²) — lot « ajouts de la 3e »",
  "P8-1": "décidé : On te montre 12 : 18 = 2 : □ (simplifier), J'écris l'écart entre les parts — lot « ajouts de la 3e »",
  "R8-1": "décidé : On te montre 2,5 − 5,5 + 3 × 4, J'écris −1,5 + 2 × (−3) (un négatif devant) — lot « ajouts de la 3e »",
  // (Lot 4e-A2 : « Simplifier avant » se montre sur un produit, J'écris
  // passe à « de » — les deux écritures de la carte, dans la leçon.)
  "F13-1": "décidé : On te montre l’inverse de 1/5 (l’unité coupée), J'écris l’inverse de 0,4 (le décimal, d'abord en fraction) — lot 4e-A2",
  "F13-2": "décidé : On te montre 3 ÷ 1/4 (un entier), J'écris 3/5 ÷ 1/10 (une fraction) — lot 4e-A2",
  "F13-3": "décidé : On te montre 4 ÷ 2/3 (un entier, le résultat entier), J'écris 5/6 ÷ 10/9 (deux fractions) — lot 4e-A2",
  "F15-1": "décidé : On te montre le produit d'abord, J'écris la parenthèse d'abord — lot 4e-A2",
  "F12-2": "décidé : On te montre 2/3 × 9/10 (barrer avant), J'écris 3/4 de 2/9 (« de », c'est ×) — lot 4e-A2",
  // (Lot V2 : la leçon des amis de 10, d'A1-1, passe à « Les amis de 10 », A1-6.)
  "A1-6": "taille : 10 = 8 + ?, la même paire écrite à l'envers",
  "A11-1": "taille", "A10-5": "taille : le saut grandit (+ 5, puis + 7)", "A11-4": "taille", "A11-3": "taille",
  // (Lot K1b : A2-6, la moitié CE1 d'A2-1 — la leçon complète de peu, J'écris de plus ;
  // A10-1, A10-2 et A11-2 sont au CP, leur J'écris est de la sorte de la leçon ;
  // A10-4, A10-5 et A11-4, leurs moitiés du CE1, gardent l'écart d'avant.)
  "A2-1": "taille", "A2-6": "taille", "A6-1": "taille", "M6-1": "taille", "M6-2": "taille", "M7-1": "taille", "M7-3": "taille",
  "D2-1": "taille", "M12-2": "taille", "C1-3": "taille", "F3-1": "taille : un partage", "F3-2": "taille : un partage",
  // (Lot 7c : On te montre sur des œufs, J'écris sur des grammes — la même méthode, une part puis les parts prises.)
  "F4-1": "taille : un partage, des objets puis une mesure",
  // (Lot 7e-2 : F3-3, la leçon et J'écris sur un quart, la moitié de la moitié.)
  "D1-2": "taille : chaque morceau dans sa colonne", "D1-3": "taille : chaque morceau dans sa colonne",
  // (Lot V2 : M4-1 et M4-2 montrent le facteur manquant, 4 × ? = 28.)
  "M4-1": "décidé : J'écris sur la division (remarque 61)", "M4-2": "décidé : J'écris sur la division (remarque 61)",
  // (Lot V2b, retouche D : plus de dénominateur à trouver — J'écris cherche
  // le décimal, l'égalité à l'envers, « ? = 7/10 ».)
  "F1-1": "décidé : ? = 7/10 (lot V2b)",
  // (Lot V2 : les centièmes, F1-4, la même leçon que les dixièmes.)
  "F1-4": "décidé : ? = 7/100 (lot V2b)",
  // (Lot 5e-B2 : la leçon montre une sorte, J'écris la suivante — la même méthode.)
  // (Lot 5e-C1 : la leçon montre une sorte, J'écris la suivante — la même méthode.)
  // (Lot 5e-D : un exemple moyen, plus grand que 1.)
  "F10-2": "taille : un résultat plus grand que 1 (5/6 + 3/8), puis une différence (5/6 − 3/8)",
  "P1-2": "taille : un décimal en fraction (1,4 = 7/5), puis un pourcentage en fraction (175 % = 7/4), les mêmes droites",
  "P2-2": "taille : 1 % (1 % de 600), puis 4 % (d'abord 1 %, puis 4 fois plus)",
  "L1-1": "taille : a𝑥 + b (3𝑥 + 2), puis une parenthèse (4(𝑥 + 5)), la même lettre remplacée",
  "L1-2": "taille : 𝑥² + b, puis a𝑥² — le carré d'abord dans les deux",
  // (Lot 5e-C2a : la leçon montre les deux gestes de SPLAT! — j'enlève, je partage.)
  "E1-1": "décidé : 𝑥 + 7 = 12 (j'enlève 7 de chaque côté), puis 4𝑥 = 28 (je partage 28 en 4), planche du 03/12",
  "M4-9": "taille : une seule façon (42 = 6 × ?), puis plusieurs (24 = 3 × 8 = 4 × 6), la même table",
  "D11-2": "taille : compter en dixièmes (300 × 0,7), puis en centièmes (40 × 0,03)",
  "D13-1": "taille : la moitié (× 0,5), puis le quart, la moitié de la moitié (× 0,25)",
  "D15-1": "taille : des demis dans 4 (÷ 0,5), puis des quarts dans 2 (÷ 0,25), les mêmes sauts",
  // (Lot V2b, point 1 : les sommes qui font 6 et 7, 8 et 9 ne posent plus
  // que des trous — On te montre « 5 + ? = 7 », J'écris « 7 = 1 + ? »,
  // comme les amis de 10.)
  "A1-4": "décidé : des trous, J'écris l'égalité à l'envers (lot V2b)",
  "A1-5": "décidé : des trous, J'écris l'égalité à l'envers (lot V2b)",
  // Lot 6 « fraction à deux cases » (18/11/2026, choix de Gwenaël) : On te
  // montre 7 × 3/7 = 3 (la définition), J'écris sur la fraction cherchée,
  // 3 × □ = 2.
  "F11-2": "décidé : J'écris sur la fraction cherchée (lot 6)",
  // Lot « la 6e complète » (27/11/2026) : J'écris prend une autre sorte du
  // niveau que « On te montre », pour que l'élève en rencontre deux.
  "D10-1": "décidé : On te montre × 0,1, J'écris × 0,001",
  "D10-2": "décidé : On te montre 0,1 × 0,1, J'écris l'écriture en fraction",
  "D16-1": "décidé : On te montre « proche de », J'écris « où va la virgule », l'arrondi en étapes",
  "F10-1": "décidé : On te montre le produit des dénominateurs, J'écris un dénominateur commun plus petit",
  // (Lot V2 : J'écris sur la proportion, « 3 sur 10, c'est ? % ».)
  "P1-1": "décidé : On te montre le décimal, J'écris la proportion",
  "P2-1": "décidé : On te montre 25 %, J'écris 75 %",
  // Lot 5e-A2 : les relatifs — J'écris prend un autre cas que « On te
  // montre », pour que l'élève en rencontre deux (le bilan dit les deux).
  "R1-1": "décidé : On te montre 4 − 9, J'écris −3 + 8 (lot 5e-A2)",
  "R2-1": "décidé : On te montre 5 + (−8), J'écris 11 + (−4) (lot 5e-A2)",
  "R3-1": "décidé : On te montre 3 − (−4), J'écris −2 − (−7) (lot 5e-A2)",
  "R2-2": "décidé : On te montre −2,5 + 4, J'écris −1,5 + (−2,3) (lot 5e-A2)",
  "R4-1": "décidé : On te montre sans parenthèses, J'écris avec (lot 5e-A2)",
  "R4-2": "décidé : On te montre −3 + □ = 5, J'écris □ − 7 = −12 (lot 5e-A2)",
  // Lot 5e-B1 : les priorités, les cubes — J'écris prend une autre place
  // que « On te montre » (le produit dans une différence, la parenthèse
  // puis une division, le carré dans un calcul) : l'élève en voit deux.
  "C2-1": "décidé : On te montre − puis +, J'écris − puis − (lot 5e-B1)",
  "C2-2": "décidé : On te montre 3 + 4 × 8, J'écris 30 − 4 × 5 (lot 5e-B1)",
  "C2-3": "décidé : On te montre 12 + 54 ÷ 9 (lot 5e-D : un calcul moyen), J'écris 18 − 12 ÷ 4 (lot 5e-B1)",
  "C2-4": "décidé : On te montre 3 × (5 + 7), J'écris (12 + 8) ÷ 4 (lot 5e-B1)",
  "C5-1": "décidé : On te montre le facteur à droite, J'écris le facteur à gauche (lot 5e-B1)",
  "X1-3": "décidé : On te montre 4³, J'écris 3 × 5² (lot 5e-B1)",
  // (Lot 4e-B1 : On te montre le carré d'un négatif entre parenthèses,
  // J'écris le piège sans parenthèses — les deux écritures de la carte.)
  "X7-1": "décidé : On te montre 3² × 3⁵, J'écris 10³ × 10⁴ (les puissances de 10 de la ligne suivante) (lot 4e-B1)",
  "X4-1": "décidé : On te montre 10⁴, J'écris 3 × 10⁴ (le tableau à flèches) (lot 4e-B1)",
  "X4-2": "décidé : On te montre 3,2 × 10³, J'écris 0,45 × 10² (un zéro devant la virgule) (lot 4e-B1)",
  "X3-1": "décidé : On te montre √81, J'écris √□ = 7 (les deux sens de la carte) (lot 4e-B1)",
  "X3-2": "décidé : On te montre 5 < √30 < □ (une case, règle 34), J'écris □ < √17 < □ (les deux cases) (lot 4e-B1)",
  "X2-2": "décidé : On te montre (−5)², J'écris −6² (lot 4e-B1)",
  // (Lot 4e-B2 : J'écris prend l'autre sorte que la leçon, pour que les deux
  // exemples couvrent la ligne — la règle reste la même.)
  "P3-1": "décidé : On te montre 30 % de 60 (des dizaines de %), J'écris 15 % de 30 (un résultat décimal) (lot 4e-B2)",
  "P3-2": "décidé : On te montre 21 = □ % de 60, J'écris 45 = □ % de 300 (une base plus grande) (lot 4e-B2)",
  "P4-1": "décidé : On te montre une baisse en coefficient, J'écris « × 1,3 : hausse de □ % » (lire le coefficient) (lot 4e-B2)",
  "P4-2": "décidé : On te montre + 25 %, J'écris + 5 % (lot 4e-B2)",
  "P4-3": "décidé : On te montre une baisse forte (− 75 %), J'écris − 25 % (lot 4e-B2)",
  "L1-3": "décidé : On te montre 10 − 3𝑥, J'écris 3𝑥 + 4 (lot 4e-B2)",
  "E1-2": "décidé : On te montre 3𝑥 + 5 = 20, J'écris 20 = 4𝑥 + 8 (les côtés échangés) (lot 4e-B2)",
  "E1-3": "décidé : On te montre 5𝑥 = 2𝑥 + 12, J'écris 6𝑥 + 1 = 5𝑥 + 9 (un 𝑥 d'écart) (lot 4e-B2)",
  "L2-4": "décidé : On te montre 3𝑥 × 2𝑥, J'écris 4 × 5𝑥 (lot 4e-B2)",
  "L2-5": "décidé : On te montre −2(𝑥 + 4), J'écris −3(2𝑥 − 5) (lot 4e-B2)",
  // (Lot « compléter le cycle 4 » : une étoile de mélange — les deux exemples
  // prennent une opération de chaque famille.)
  "D14-3": "décidé : On te montre 4,8 + 2,7 (une addition), J'écris 0,6 × 9 (une multiplication) (lot « Décimaux : un peu de tout », planche H1)",
  "D14-2": "décidé : On te montre 2,7 + 1,4 (une addition), J'écris 0,3 × 0,4 (une multiplication) (lot « compléter le cycle 4 »)",
  "F15-2": "décidé : On te montre 1/6 + 1/4 (une addition), J'écris 5/8 ÷ 3/4 (une division) (lot « compléter le cycle 4 »)",
  // (Lot CP « Jusqu'à 20 » : les deux exemples prennent une sorte chacun.)
  "A1-9": "décidé : On te montre 7 + 5 (10 et 2), J'écris 7 + 4 (10 et 1) (lot CP « Jusqu'à 20 »)",
  // (Lot « les manques du collège » : les deux exemples de la conception
  // validée le 09/12 — chacun montre un piège de la ligne.)
  "N1-1": "décidé : On te montre 3,5 □ 3,45 (le plus long n'est pas le plus grand), J'écris 4,36 □ 4,38 (les centièmes) (lot « les manques du collège »)",
  "N1-2": "décidé : On te montre −3 □ −5 (deux négatifs), J'écris −0,5 □ 0,2 (un positif, un négatif) (lot « les manques du collège »)",
  "N1-3": "décidé : On te montre 3/4 □ 7/8 (mettre en huitièmes), J'écris 5/7 □ 2/7 (même dénominateur) (lot « les manques du collège »)",
  "N1-4": "décidé : On te montre −3 □ −22/7 (un entier en fraction), J'écris 5/18 □ 7/12 (deux dénominateurs) (lot « les manques du collège »)",
  "N2-1": "décidé : On te montre 4,6 ≈ 5, J'écris 19,7 ≈ 20 (vers une dizaine) (lot « les manques du collège »)",
  "N2-2": "décidé : On te montre 3,147 ≈ 3,1, J'écris 12,96 ≈ 13,0 (le 9 qui passe au rang d'avant) (lot « les manques du collège »)",
  "P7-1": "décidé : On te montre 4 → 300 ; 6 → □ (la moitié en plus), J'écris 8 → 20 ; 2 → □ (÷ 4) (lot « les manques du collège »)",
  "P7-2": "décidé : On te montre 5 → 35 ; 3 → □, J'écris 5 → 7,5 ; 3 → □ (1 → 1,5, un décimal) (lot « les manques du collège »)",
  "F11-4": "décidé : On te montre 2/5 de □ = 12, J'écris 3/2 de □ = 18 (plus grand que le tout) (lot « les manques du collège »)",
  "N1-5": "décidé : On te montre deux fractions de même dénominateur, J'écris deux parts seules (lot « les étoiles qui manquent »)",
  "N2-3": "décidé : On te montre une somme à la centaine, J'écris un produit à la dizaine (lot « les étoiles qui manquent »)",
  "N2-4": "décidé : On te montre un décimal à intercaler, J'écris un encadrement au dixième (lot « les étoiles qui manquent »)",
  "N1-8": "décidé : On te montre une comparaison à 1, J'écris une comparaison à 1/2 (lot « les étoiles qui manquent »)",
  "E4-1": "décidé : On te montre 𝑥 divisé par un nombre, J'écris une équation avec des décimaux (lot « les étoiles qui manquent »)",
  "E4-2": "décidé : On te montre 3𝑥 vers 6𝑥, J'écris les deux à la suite, 6𝑥 − 1 (lot « les étoiles qui manquent »)",
  "L5-1": "décidé : On te montre 𝑥 + 𝑥, J'écris 𝑥 × 𝑥 (lot « les étoiles qui manquent »)",
  "L5-2": "décidé : On te montre que des 𝑥², J'écris des 𝑥² et des 𝑥 (lot « les étoiles qui manquent »)",
  "E4-3": "décidé : On te montre le sens qui change, J'écris le sens qui ne change pas (lot « les étoiles qui manquent »)",
  "M1-14": "décidé : On te montre un double, J'écris une moitié — l'étoile a les deux (lot « les étoiles qui manquent »)",
  "M15-1": "décidé : On te montre 6 et 8 (un diviseur commun), J'écris 4 et 10 (avec 10) (lot « les manques du collège »)",
  "P7-3": "décidé : On te montre le double (3 kg → 7 € ; 6 kg → □ €), J'écris × 3 (4 m → 7 € ; 12 m → □ €) — la même méthode, « je fais pareil en bas », un autre nombre de fois (lot « la proportionnalité au CM1 et au CM2 »)",
  // (Lot « la première » : la leçon montre le terme, J'écris la raison ou une autre forme — deux sortes vues avant
  // l'entraînement, comme la 3e ; document de conception de la première.)
  "S1-1": "décidé : On te montre u₁₀ depuis u₀, J'écris la raison entre deux termes (lot « la première »)",
  "S1-2": "décidé : On te montre u₄ depuis u₀, J'écris la raison q entre deux termes (lot « la première »)",
  "S1-4": "décidé : On te montre 1 + 2 + … + 20, J'écris 1 + 2 + 4 + … + 32 (une somme géométrique) (lot « la première »)",
  "Q1-1": "décidé : On te montre a = 1, J'écris a = −1 (le signe de a dans Δ) (lot « la première »)",
  "Q1-3": "décidé : On te montre l'autre racine, J'écris deux nombres de somme et produit donnés (lot « la première »)",
  // (Lot « la première », B : J'écris montre une deuxième sorte, comme la partie A.)
  "T1-2": "décidé : On te montre un cosinus, J'écris un sinus (lot « la première », C)",
  "W1-2": "décidé : On te montre le produit avec l'angle, J'écris ‖u⃗ + v⃗‖² (lot « la première », C)",
  "P9-1": "décidé : On te montre une hausse, J'écris deux évolutions qui se suivent (lot « la première », C)",
  "V1-1": "décidé : On te montre 𝑥², J'écris 𝑥³ (lot « la première », B)",
  "V1-2": "décidé : On te montre 𝑥⁵, J'écris 3𝑥⁵ (le nombre devant) (lot « la première », B)",
  "V1-3": "décidé : On te montre le degré 2, J'écris 𝑥³/3 (le rare, vu une fois) (lot « la première », B)",
  "V1-4": "décidé : On te montre un polynôme, J'écris une puissance en −2 (lot « la première », B)",
  "V1-5": "décidé : On te montre k sur une affine, J'écris le quotient de deux affines (lot « la première », B)",
  "V2-2": "décidé : On te montre k e^(a𝑥), J'écris e^(a𝑥 + b) (le rare, vu une fois) (lot « la première », B)",
  // Lot 3b : J'écris des demis et quarts, × 100, ÷ 10, millièmes, fractions
  // égales 2 et 3 sont de la sorte de la leçon. (Lot 7e : F6-1 aussi, depuis
  // qu'il s'arrête à 12 parts.)
});

test("J'écris est de la même sorte que la leçon (ou l'écart est noté)", () => {
  const ecarts = [];
  NIVEAUX.forEach(({cle, trouve}) => {
    if (CORE.estProblemes(cle)) return; // (Lot « petits problèmes » : une leçon par type, sans J'écris de la carte.)
    const {montre, ecris} = trouve.niveau.apprends.calculs;
    if (CORE.sorteDansNiveau(cle, montre) !== CORE.sorteDansNiveau(cle, ecris)) ecarts.push(cle);
  });
  ecarts.forEach(cle => assert.ok(AUTRE_SORTE[cle], `${cle} : J'écris change de sorte sans raison notée`));
  Object.keys(AUTRE_SORTE).forEach(cle => assert.ok(ecarts.includes(cle), `${cle} : noté à tort (même sorte maintenant)`));
});

test("les leçons du cahier 3a : la sorte du calcul montré et de J'écris", () => {
  const meme = ["A1-3", "M1-1", "M1-2", "M1-3", "M1-4", "M1-5", "M1-6", "A3-1", "A3-2", "A3-3", "A3-4", "M2-1", "M2-2", "M3-2", "M3-3", "M5-1", "M12-1", "F2-2", "F1-3", "C3-1", "C3-2", "C3-3"];
  meme.forEach(cle => {
    const {montre, ecris} = CORE.niveauDe(cle).niveau.apprends.calculs;
    assert.equal(CORE.sorteDansNiveau(cle, ecris), CORE.sorteDansNiveau(cle, montre), `${cle} : ${espaces(montre.texte)} / ${espaces(ecris.texte)}`);
  });
  // On ajoute avant de retirer (décision 3) : A3-1 montre 46 + 30.
  assert.equal(espaces(CORE.niveauDe("A3-1").niveau.apprends.exemple.texte), "46 + 30");
  // Le double avant la moitié (décision 5) ; lot C2 (choix de Gwenaël) :
  // chacun son niveau et sa leçon.
  ["M1-1", "M1-3", "M1-5", "M1-2", "M1-4", "M1-6"].forEach((cle, i) => {
    const {montre, ecris} = CORE.niveauDe(cle).niveau.apprends.calculs;
    const forme = i < 3 ? "double" : "moitie";
    assert.equal(montre.forme, forme, cle);
    assert.equal(ecris.forme, forme, cle);
    // (Lot C4a : M1-5, le double d'un nombre rond.)
    // (Lot K1b : M1-1 et M1-2, au CP, montrent en plus la dizaine entière —
    // double de 40, moitié de 80 —, la même opération.)
    // (Lot V2 : les dizaines entières passent à leur étoile, M1-10 ; M1-1 et
    // M1-2 n'ont plus de deuxième façon.)
    if (cle !== "M1-5") assert.equal(CORE.niveauDe(cle).niveau.apprends.autre, undefined, `${cle} : plus de deuxième façon`);
  });
  // Lot K1b : les trois moitiés du haut, la même règle (le double : M1-7 ; la moitié : M1-8, M1-9).
  ["M1-7", "M1-8", "M1-9"].forEach((cle, i) => {
    const {montre, ecris} = CORE.niveauDe(cle).niveau.apprends.calculs;
    assert.equal(montre.forme, i < 1 ? "double" : "moitie", cle);
    assert.equal(ecris.forme, montre.forme, cle);
    assert.equal(CORE.sorteDansNiveau(cle, ecris), CORE.sorteDansNiveau(cle, montre), cle);
    assert.equal(CORE.niveauDe(cle).niveau.apprends.autre, undefined, `${cle} : pas de deuxième façon`);
  });
  // (Lot V2 : M1-10, les dizaines entières — le double montré, la moitié en deuxième façon.)
  assert.equal(espaces(CORE.niveauDe("M1-10").niveau.apprends.autre.phrase), "Pour la moitié, je coupe les dizaines en deux :");
  ["M1-10", "M1-11", "M1-12", "M1-13"].forEach(cle => {
    const {montre, ecris} = CORE.niveauDe(cle).niveau.apprends.calculs;
    assert.equal(ecris.forme, montre.forme, cle);
    assert.equal(CORE.sorteDansNiveau(cle, ecris), CORE.sorteDansNiveau(cle, montre), cle);
  });
  // La leçon des moitiés : on coupe chaque morceau en deux — moitié de 12 au CP
  // (lot K1b : jusqu'à 20), moitié de 26 au CE2 (de 22 à 40 ; moitié de 34
  // avant le lot : J'écris tiré n'avait plus que « moitié de 36 »).
  assert.deepEqual(CORE.niveauDe("M1-2").niveau.apprends.represente.etapes.map(e => [espaces(e.texte), e.reponse]),
    [["moitié de 10 = □", 5], ["moitié de 2 = □", 1], ["moitié de 12 = □", 6]]);
  assert.deepEqual(CORE.niveauDe("M1-8").niveau.apprends.represente.etapes.map(e => [espaces(e.texte), e.reponse]),
    [["moitié de 20 = □", 10], ["moitié de 6 = □", 3], ["moitié de 26 = □", 13]]);
  // × 10 et ÷ 10 (décision 6).
  assert.equal(espaces(CORE.niveauDe("M2-1").niveau.apprends.exemple.texte), "45 × 10");
  // (Lot C4c : la leçon du niveau 2 multiplie, × 1 000 — le nom du niveau.)
  assert.equal(espaces(CORE.niveauDe("M2-2").niveau.apprends.exemple.texte), "250 × 1 000");
  // L'exemple de « Garder l'égalité, grands nombres » : avec son « = ».
  assert.equal(espaces(CORE.niveauDe("C3-3").niveau.apprends.exemple.texte), "144 + 237 = ? + 239");
});

test("les égalités en maths : « 100 = 4 × 25 », puis « 3 × 25 = 75 », une par ligne", async () => {
  const lignes = cle => espaces(CORE.niveauDe(cle).niveau.apprends.bilan).split(/(?<=\.)\s+(?=[A-ZÀ-ÖØ-Þ\d])/).map(t => AIDES.bilanEnDeux(t));
  // (Lot V2 : la table de 25 passe à M5-2 ; M5-1 fait 60 et 100.)
  assert.deepEqual(lignes("M5-2").map(l => l.calcul), ["100 = 4 × 25", "3 × 25 = 75"]);
  assert.deepEqual(lignes("M5-1").map(l => l.calcul), ["60 = 2 × 30 = 3 × 20 = 4 × 15", "60 = 5 × 12 = 6 × 10", "100 = 2 × 50 = 4 × 25 = 5 × 20"]);
  assert.deepEqual(lignes("F8-2").map(l => l.calcul), ["1 = 3/3", "1 − 2/3 = 3/3 − 2/3 = 1/3"]);
  assert.deepEqual(lignes("F1-1").map(l => l.calcul), ["1/10 = 0,1", "3/10 = 0,3", "9/10 = 0,9"]);
  assert.deepEqual(lignes("F1-4").map(l => l.calcul), ["1/100 = 0,01", "7/100 = 0,07"]);
// (Lot « diviser avec les tables » : « ÷ » attend le CE2 ; au CE1, une phrase seule finit le bilan.)
  assert.deepEqual(lignes("M4-1").map(l => l && l.calcul), ["4 × 7 = 7 × 4 = 28", null]);
  assert.deepEqual(lignes("M4-10").map(l => [l.phrase, l.calcul]), [["", "7 × 3 = 21"], ["Dans 21, il y a 7 fois 3.", "21 ÷ 3 = 7"]]);
  // La page écrit chaque calcul sur sa ligne dès qu'un bilan a plusieurs phrases qui finissent par un calcul.
  const page = await readFile(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.match(page, /if \(lignes\.length > 1 && lignes\.every\(Boolean\)\)/);
  assert.match(page, /\$\(id\)\.querySelectorAll\("\.dc-retenir-calcul"\)/, "chaque ligne de calcul rapetisse si elle ne tient pas");
});

test("le double sur le rekenrek (M1-1, et M1-7 depuis le lot K1b) : les deux nombres déjà poussés, rien à pousser", () => {
  // Lot K1b : « Doubles de 11 à 20 » (M1-7, CE2) garde la leçon d'avant ;
  // « Doubles jusqu'à 10 et des dizaines » (M1-1, CP) montre 7 et encore 7.
  const m = CORE.niveauDe("M1-7").niveau.apprends.manipule;
  // (Lot C3 : la leçon passe de 17, un des plus durs du niveau, à 12.)
  assert.deepEqual([...m.rangees], [10, 2, 10, 2]);
  assert.deepEqual([...m.gestes], []);
  assert.deepEqual(m.traces.map(t => [t.apres, espaces(t.texte)]), [[0, "10 + 10 = 20"], [0, "2 + 2 = 4"], [0, "double de 12 = 20 + 4 = 24"]]);
  const cp = CORE.niveauDe("M1-1").niveau.apprends.manipule;
  assert.deepEqual([[...cp.rangees], [...cp.gestes], cp.traces.map(t => [t.apres, espaces(t.texte)])], [[7, 7], [], [[0, "double de 7 = 7 + 7 = 14"]]]);
  // À l'entraînement : les doubles jusqu'à 50 aux niveaux 1 et 7 ; ni la moitié, ni les autres niveaux.
  ["M1-1", "M1-7"].forEach(cle => assert.ok(tirages(cle).some(c => c.forme === "double" && CORE.manipulationDe(c)), cle));
  tirages("M1-7").forEach(c => {
    const outil = CORE.manipulationDe(c);
    if (c.forme === "double") assert.equal(outil.rangees.reduce((a, b) => a + b, 0), c.reponse, c.texte);
    else assert.equal(outil, null, c.texte);
  });
  ["M1-8", "M1-3", "M1-9"].forEach(cle => tirages(cle).forEach(c => assert.equal(CORE.manipulationDe(c), null, c.texte)));
  tirages("M1-1").forEach(c => {
    const outil = CORE.manipulationDe(c);
    if (c.forme === "double" && c.donnees.n <= 50) {
      assert.equal(outil.rangees.reduce((a, b) => a + b, 0), c.reponse, c.texte);
      assert.deepEqual(outil.rangees.slice(0, outil.rangees.length / 2), outil.rangees.slice(outil.rangees.length / 2), `${c.texte} : deux fois le même nombre`);
    } else assert.equal(outil, null, c.texte);
  });
  // (Lot « aides concrètes », Gwenaël, 23/12 : des billes pour les petites
  // moitiés, jusqu'à 20 ; au-dessus, toujours rien.)
  tirages("M1-2").forEach(c => { if (c.donnees.n > 20) assert.equal(CORE.manipulationDe(c), null, c.texte); });
});

test("le rekenrek accepte des rangées données, sans geste : fini dès le départ", () => {
  // (Le moteur : `rangees` remplace le départ en rangées pleines.)
  const source = require("node:fs").readFileSync(new URL("../outils/calcul_mental/defi_calcul_aides.js", import.meta.url), "utf8");
  assert.match(source, /const etatsDepart = Array\.isArray\(options\.rangees\)/);
  assert.match(source, /etats: etatsDepart, etape: 0, finie: !gestes\.length,/);
  assert.match(source, /if \(boulier\.finie\) \{\n\s+bloc\.classList\.add\("est-finie"\);/);
});

test("les générateurs du cahier 3a", () => {
  const passe = (n, d, u) => Math.floor(n / u) !== Math.floor((n + d) / u);
  // « Nombres à 4 chiffres » : le millier passé, ou (lot 6 « programmes 2 »,
  // choix de Gwenaël) gardé — trois sortes.
  const a33 = tirages("A3-3");
  a33.forEach(c => assert.ok(c.donnees.n % 1000 !== 0, c.texte));
  assert.ok(a33.some(c => passe(c.donnees.n, c.donnees.d, 1000)) && a33.some(c => !passe(c.donnees.n, c.donnees.d, 1000)));
  assert.deepEqual([...new Set(a33.map(c => CORE.sorteDe(c)))].sort(), [0, 1, 2]);
  // « Milliers dans les grands nombres » : jamais de passage, sauf (lot 6
  // « programmes 2 ») les milliers avec une retenue, leur sorte à part.
  tirages("A3-4").filter(c => CORE.sorteDe(c) !== 3).forEach(c => {
    const u = Math.abs(c.donnees.d) >= 1000 ? 1000 : Math.abs(c.donnees.d) >= 100 ? 100 : 10;
    // (Arriver pile sur le rang du dessus, 75 300 + 700 = 76 000, n'est pas
    // le passer : la convention du moteur, comme 350 + 60 = 400.)
    const pile = c.donnees.d > 0 && (c.donnees.n + c.donnees.d) % (10 * u) === 0;
    assert.ok(!passe(c.donnees.n, c.donnees.d, 10 * u) || pile, c.texte);
  });
  // « Un calcul de l'autre côté » : dans « Égalités à trou simples » seulement.
  const formes = cle => new Set(tirages(cle).map(c => c.forme));
  assert.ok(formes("C3-1").has("retire-produit") && formes("C3-1").has("difference-quotient"));
  assert.ok(!formes("C3-2").has("retire-produit") && !formes("C3-2").has("difference-quotient"));
  assert.deepEqual(CORE.sortesDe("C3-1").map(s => s.nom), ["a = b + □", "□ − b = a", "a − □ = b", "un calcul de l’autre côté"]);
  // « Cinquièmes » sans « 1 = □ × 1/10 », « Repères » sans « × 1 ».
  tirages("F1-3").forEach(c => assert.doesNotMatch(espaces(c.texte), /× 1\/(10|100|1 000)/, c.texte));
  tirages("M5-1").forEach(c => assert.doesNotMatch(espaces(c.texte), /(^|[^\d])1 ×|= 1 ×/, c.texte));
  // Les sortes d'A3 lisent le saut sans son signe (− centaines existe).
  // (Lot 6 « programmes 2 » : A3-3 n'a plus de sorte « − centaines ».)
  // (Lot K1b : les centaines sont dans sa moitié du CE1, A3-5 ; au CP, A3-1 n'a que des dizaines.)
  tirages("A3-1").forEach(c => assert.ok(Math.abs(c.donnees.d) < 100 && c.donnees.n < 100 && c.donnees.m <= 100, c.texte));
  ["A3-5"].forEach(cle => assert.ok(tirages(cle).some(c => c.donnees.d <= -100 && CORE.sortesDe(cle)[CORE.sorteDe(c)].nom === "− centaines"), cle));
  assert.ok(tirages("A3-3").some(c => c.donnees.d <= -100 && CORE.sortesDe("A3-3")[CORE.sorteDe(c)].nom === "− en passant le millier"), "A3-3");
});

// (Lot C2 : une carte des doubles, une des moitiés, pour chaque niveau « par cœur ».)
test("les cartes « par cœur » des doubles : tout ce que l'appli demande s'y lit", () => {
  ["M1-1", "M1-2", "M1-5", "M1-6"].forEach(cle => {
    const carte = CORE.carteParCoeur(cle);
    // Le nombre et son double, que la carte les écrive « sous chaque nombre,
    // son double » ou « sa moitié ».
    const paires = new Map();
    carte.blocs.forEach(b => b.table[0].forEach((n, j) => (b.moitie ? paires.set(b.table[1][j], n) : paires.set(n, b.table[1][j]))));
    tirages(cle).forEach(c => {
      // Le nombre et son double : le plus petit des deux est le nombre.
      const n = Math.min(c.donnees.n, c.reponse);
      assert.equal(paires.get(n), 2 * n, `${cle} : ${espaces(c.texte)} (double de ${n})`);
    });
  });
  // « Sous chaque nombre, son double » : pas de case en petit gris au début.
  const page = require("node:fs").readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.match(page, /if \(bloc\.ligneTete\) table\.className = "sans-coin";/);
  const css = require("node:fs").readFileSync(new URL("../outils/calcul_mental/defi_calcul.css", import.meta.url), "utf8");
  assert.match(css, /\.dc-coeur table\.sans-coin th:first-child \{ font-size: inherit; \}/);
});
