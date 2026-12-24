// Défi calcul, lot « relier » (31/10/2026, décision de Gwenaël) : dans
// J'apprends, ce que l'élève fait se voit dans le dessin.
//  - « J'écris » : chaque égalité juste fait apparaître SON morceau dans le
//    dessin au-dessus (la droite, le schéma en barres, le tableau) ; la
//    réponse n'y est jamais écrite avant que l'élève l'ait trouvée.
//  - « Je manipule » : chaque geste sur le boulier se reporte sur une droite,
//    un saut par geste, avec son point d'arrivée.

import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");

// (Lot V2 : les bases des tables n'ont pas de leçon ici — Défi tables.)
const NIVEAUX = CORE.MODULES.filter(fiche => fiche.construit)
  .flatMap(fiche => fiche.niveaux.filter(niveau => niveau.apprends).map(niveau => ({fiche, niveau, cle: `${fiche.id}-${niveau.n}`})));
const VERT = "#147447";

// Les nombres écrits dans un dessin (les textes du SVG) : « + 4 » → 4,
// « × 100 » → 100, « 1 000 » → 1000, « ? » et les noms de colonnes ne
// comptent pas.
function nombresDu(svg) {
  const nombres = new Set();
  for (const [, texte] of svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)) {
    const net = texte.replace(/[   ]/g, "").replace(/^[+−×÷-]/, "");
    if (/^\d+(,\d+)?$/.test(net)) nombres.add(Number(net.replace(",", ".")));
    // Modules lot 4 : un calcul écrit dans le dessin (« 46 × 10 = 460 »,
    // « 80 ÷ 8 = 10 ») : son résultat compte aussi.
    const resultat = texte.replace(/[\u202f\u00a0 ]/g, "").match(/=(\d+(,\d+)?)$/);
    if (resultat) nombres.add(Number(resultat[1].replace(",", ".")));
  }
  return nombres;
}
const vertsDe = svg => (svg.match(new RegExp(`(fill|stroke)="${VERT}"`, "g")) || []).length;
const viewBox = svg => svg.match(/viewBox="([^"]+)"/)[1];

test("J'écris : un dessin par étape, de la même taille, vide de vert au début", () => {
  assert.equal(NIVEAUX.length, 364, "lot « Décimaux : un peu de tout » : D14-3 ; lot « la première », C : sept de plus ; lot « la première », B : huit de plus ; lot « les manques du collège » : dix de plus ; lot « ajouts de la 3e » : quatre de plus ; lot 3e-A : sept de plus ; lot CP « Jusqu’à 20 » : A1-9 ; " + "lot « J'apprends des tables » : les six bases des tables ont leur leçon ; lot « compléter le cycle 4 » : trois de plus ; lot 4e-B2 : onze de plus ; lot 4e-B1 : huit de plus ; lot 4e-A2 : sept de plus ; lot 4e-A1 : cinq de plus ; lot 5e-C2b : trois de plus ; lot 5e-C2a : une de plus ; lot 5e-C1 : cinq de plus ; lot 5e-B2 : cinq de plus ; lot 5e-A2 : six relatifs ; les 53 modules construits (169 niveaux depuis le lot V2, dont six bases des tables sans leçon ; 151 niveaux depuis le lot « la 6e complète » ; 141 depuis le lot K1b ; 132 depuis le lot 6 « programmes 2 ») : A1, A10, A11, A2, A5, M1, M2, D2, A3, A4, A6, A7, A8 (modules lot 2), M3, M4, M5, M6, M8 (modules lot 3), M7, M10, M12, C1, C3 (modules lot 4), D1, D3, D4 (modules lot 5), F2, F5, F6, F8 (modules lot 6), puis F1, F3 (modules lot 6b), D5, D6, D7 (lot 7a), D8, D9, M13 (lot 7b), F4, F9, F11 (lot 7c), M11, A9, C4, M9 (lot 7d)"); // (lot 3e-B : treize de plus) // (lot « la première » : neuf de plus)
  NIVEAUX.forEach(({niveau, cle}) => {
    // (Lot « petits problèmes » : une leçon par type, sans dessin qui se remplit ; vérifiée dans son test.)
    if (CORE.estProblemes(cle)) return;
    const ecris = niveau.apprends.ecris;
    assert.equal(ecris.dessins.length, ecris.etapes.length + 1, `${cle} : un dessin avant la première étape, puis un par étape`);
    // (La flèche d'un vecteur, dessinée au-dessus de sa lettre : deux tspan
    // sans couleur dans le morceau, ils ne comptent pas.)
    const sansFleches = svg => svg.replace(/<tspan dx="[^"]*" dy="[^"]*" font-size="[^"]*">→<\/tspan>/g, "").replace(/<tspan dx="[^"]*" dy="[^"]*">([^<]*)<\/tspan>/g, "$1");
    const svgs = ecris.dessins.map(image => sansFleches(AIDES.dessinerImage(image)));
    const taille = viewBox(svgs[0]);
    svgs.forEach((svg, k) => assert.equal(viewBox(svg), taille, `${cle} : le dessin ${k} a la taille du premier (rien ne bouge)`));
    assert.equal(viewBox(AIDES.dessinerImage(ecris.solution.image)), taille, `${cle} : la réponse donnée au 2e essai faux est le même dessin`);
    // (Lot 3e-B : « J’enlève 5 de chaque côté : » est écrit en vert, comme la
    // maquette validée — une consigne, pas une réponse trouvée.)
    // (Lot « ajouts de la 3e » : « Tout d’un côté : » de 𝑥² = a, par la factorisation, aussi.)
    const consignesVertes = (svgs[0].match(/de chaque côté :|Tout d’un côté :/g) || []).length * 2;
    // (Lot « la seconde » : la phrase d'en-tête du dessin, écrite en vert — une ligne d'un seul morceau,
    // sans nombre trouvé ; « Intervalle autour d’un centre », l'intervalle en vert sur la droite, ses bornes en « ? ».)
    // (Lot « la seconde complète » : G1 aussi ; une phrase d'en-tête peut porter un exposant — « 𝑥² = 18 : … » de E2-5 —,
    // tous ses morceaux en vert : chaque morceau compte.)
    const enTete = /^(X8|X9|R7|E2|L3|P6|G1|S1|Q1|V1|V2|T1|W1|P9|E4)-/.test(cle) /* (lot « la première » : S1, Q1 ; B : V1, V2 ; C : T1, W1, P9) */ ? (svgs[0].match(new RegExp(`<text [^>]*fill="${VERT}">(?:<tspan[^>]*fill="${VERT}">[^<]*</tspan>)+</text>`, "g")) || []).reduce((n, t) => n + vertsDe(t), 0) : 0;
    // (T1 : « π, c'est 180° ; π/4, c'est ? °. », la ligne d'en-tête garde son « ? » jusqu'à la première étape.)
    const enTeteAngle = /^T1-/.test(cle) ? (svgs[0].match(/<text [^>]*>(?:<tspan[^>]*>[^<]*<\/tspan>)+<\/text>/g) || []).filter(t => /180°/.test(t) && />\?</.test(t)).reduce((n, t) => n + vertsDe(t), 0) : 0;
    const intervalle = cle === "R7-2" ? (svgs[0].match(new RegExp(`<(line|path)[^>]*stroke="${VERT}"`, "g")) || []).length : 0;
    // (Lot « soustraction en ligne », planche N12 : « 80, c’est 70 + 10. », la consigne du calcul en ligne, en vert.)
    const consigneEnLigne = /class="dc-decimaux-en-ligne"/.test(svgs[0]) ? (svgs[0].match(/>[^<]*c’est [^<]*<\/text>/g) || []).length : 0;
    assert.equal(vertsDe(svgs[0]) - consignesVertes - enTete - enTeteAngle - intervalle - consigneEnLigne - (cle === "E4-3" ? 1 : 0) /* (le sens, donné avant l’étape : « 𝑥 ⩾ ? ») */, 0, `${cle} : rien n'est trouvé avant la première étape`);
    // (Lot « la seconde » : l'intervalle de « Intervalle autour d’un centre » est vert sur la droite — l'outil, pas une réponse.)
    const solution = sansFleches(AIDES.dessinerImage(ecris.solution.image));
    // (Lot « petits textes » : une phrase d'en-tête trop longue se coupe en
    // plusieurs lignes vertes, déjà là au premier dessin — pas une réponse.)
    const enTeteCoupee = (premier, fin) => {
      const toutVert = new RegExp(`<text [^>]*fill="${VERT}">(?:<tspan[^>]*fill="${VERT}">[^<]*</tspan>)+</text>`, "g");
      const lignes = premier.match(toutVert) || [];
      return lignes.length > 1 ? (fin.match(toutVert) || []).filter(t => lignes.includes(t)).reduce((n, t) => n + vertsDe(t), 0) : 0;
    };
    assert.equal(vertsDe(solution) - (cle === "R7-2" ? (solution.match(new RegExp(`<(line|path)[^>]*stroke="${VERT}"`, "g")) || []).length : 0) - (cle === "E2-5" ? 2 : 0) - (cle === "P6-4" || /^(S1|Q1|V1|V2|T1|W1|P9|E4)-/.test(cle) /* (lot « la première » : la ligne d'en-tête, en vert) */ ? (solution.match(new RegExp(`<text [^>]*fill="${VERT}">(?:<tspan[^>]*fill="${VERT}">[^<]*</tspan>)+</text>`, "g")) || []).reduce((n, t) => n + vertsDe(t), 0) : enTeteCoupee(svgs[0], solution)) /* (lot « la seconde complète » : « □ % de 40 % = 10 % », ses deux lignes d'en-tête en vert) */ /* (lot « la seconde complète » : l'exposant de l'en-tête de E2-5, deux morceaux verts de plus) */ <= 2, true, `${cle} : la réponse donnée n'est pas peinte comme trouvée`);
    assert.notEqual(svgs[svgs.length - 1], svgs[0], `${cle} : le dessin se remplit`);
  });
});

// Modules lot 6 (les fractions) : « 1/2 » s'écrit en deux nombres, et la
// graduation « 1 » de la droite n'est pas la réponse « 1 quart » — leur
// contrôle, sur les morceaux du dessin, est dans defi-calcul-core.test.mjs
// (« le « ? » reste jusqu'à son étape »).
// Modules lot 6b : F1 et F3 aussi (« 0,03 = 3/□ » : 0,03 est écrit dans le
// tableau dès le début, c'est le calcul ; « 1/2 de 6 L » : 3 L n'est pas
// la réponse 3,5 L) — leur contrôle est dans « modules lot 6b » du même fichier.
// Lot 7c : F4, F9, F11 aussi (« 5 × 4/5 = □ » écrit 4/5 dès le début) —
// leur contrôle est dans defi-calcul-lot-7c.test.mjs.
// Lot 4e-A2 : F7, F12, F13, F15 aussi (« En haut, il reste : 3 » se lit sur
// les facteurs pas barrés) — leur contrôle est dans defi-calcul-lot-4e-A2.test.mjs.
const FRACTIONS = ["F2", "F5", "F6", "F8", "F1", "F3", "F4", "F9", "F11", "F7", "F12", "F13", "F15"];
test("J'écris : chaque égalité juste fait apparaître son morceau, jamais un nombre pas encore écrit", () => {
  NIVEAUX.filter(({fiche}) => !FRACTIONS.includes(fiche.id)).forEach(({niveau, cle}) => {
    const ecris = niveau.apprends.ecris;
    // (Lot C4a : le tableau des rangs écrit les chiffres du nombre — 21 462 a
    // un 4, comme 1 + 3 = 4 : seule sa case cherchée compte, « ? » jusqu'à
    // son étape, puis trouvée, en vert.)
    if (ecris.dessins[0].outil === "tableau-rang") {
      const cherchees = d => [...d.lignes, d.res].flatMap(l => l.cells.filter(cel => cel && cel.e === "cherche"));
      const trouvees = d => [...d.lignes, d.res].flatMap(l => l.cells.filter(cel => cel && cel.e === "trouve"));
      assert.deepEqual(cherchees(ecris.dessins[0]).map(cel => cel.t), ["?"], cle);
      ecris.dessins.slice(1).forEach(d => {
        assert.equal(cherchees(d).length, 0, cle);
        assert.deepEqual(trouvees(d).map(cel => cel.t.replace(/\s/g, "")), [String(ecris.etapes[0].reponse)], `${cle} : la case du rang, trouvée à la première étape`);
      });
      assert.equal(trouvees(ecris.solution.image).length, 0, `${cle} : révélé, sans le vert`);
      return;
    }
    const svgs = ecris.dessins.map(AIDES.dessinerImage);
    // (Une réponse à choisir : l'aide de « Où va la virgule ? » montre les choix, sans dire le bon.)
    const choisies = new Set(ecris.etapes.flatMap(etape => etape.choix || []));
    const reponses = ecris.etapes.map(etape => (choisies.has(Number(etape.reponse)) ? NaN : Number(etape.reponse)));
    svgs.forEach((svg, k) => {
      // Les réponses des étapes pas encore faites (236 + 4 = 240 : le 240
      // avant la 1re étape), sauf celles qu'une étape faite a déjà écrites.
      const trouvees = new Set(reponses.slice(0, k));
      const interdites = reponses.slice(k).filter(r => !trouvees.has(r));
      // (Lot 5e-A2 : la droite graduée écrit ses graduations — c'est l'outil ; la
      // réponse cachée est contrôlée par tests/defi-calcul-lot-5e-A2.test.mjs.)
      // (Lot 5e-B2 : la table de multiplication aussi — on y cherche ; la réponse
      // cachée est contrôlée par tests/defi-calcul-lot-5e-B2.test.mjs.)
      // (Lot 4e-B1 : la droite des carrés écrit ses carrés — c'est l'outil ; les
      // racines cachées sont contrôlées par tests/defi-calcul-lot-4e-B1.test.mjs.)
      // (Lot 3e-A : l'arbre des facteurs écrit les nombres premiers — 2 dans
      // 200 = 2³ × 5², comme l'exposant de 5 ; ce qui est cherché, « ? »,
      // est contrôlé par tests/defi-calcul-lot-3e-A.test.mjs, règle 40.)
      // (Lot « les manques du collège » : les deux lignes de multiples de « Le plus petit
      // multiple commun » écrivent le nombre commun — c'est l'outil ; le « ? » cherché
      // est contrôlé par tests/defi-calcul-lot-manques-college.test.mjs.)
      // (Lot 3e-B : le produit nul écrit « = 0 » — c'est l'équation ; la solution 0
      // de « 𝑥(𝑥 + 4) = 0 » est l'exception déclarée à la règle 26, et ce qui
      // est cherché est contrôlé par tests/defi-calcul-lot-3e-B.test.mjs, règle 40.)
      if (!["droite-relatifs", "table-produits", "droite-carres", "arbre-facteurs"].includes(ecris.dessins[0].outil)) for (const n of nombresDu(svg)) assert.ok(!interdites.includes(n) || (cle === "E1-6" && n === 0) || /^N1-[5-8]$/.test(cle) /* (lot « les étoiles qui manquent » : < = >, un code 1, 5 ou 3) */ || (cle === "M15-1" && ecris.dessins[0].outil === "multiples-communs"), `${cle} : ${n} est écrit dans le dessin ${k}, avant que l'élève l'ait trouvé`);
      // Le vert ne fait que grandir : ce qui est trouvé reste trouvé.
      if (k > 0) assert.ok(vertsDe(svg) >= vertsDe(svgs[k - 1]), `${cle} : le dessin ${k} perd un morceau trouvé`);
    });
  });
});

test("J'écris : les morceaux attendus, module par module", () => {
  const ecris = cle => CORE.niveauDe(cle).niveau.apprends.ecris;
  const lus = cle => ecris(cle).dessins.map(d => AIDES.dessinerImage(d).match(/aria-label="([^"]*)"/)[1]);
  // A10-5 (A10-2 avant le lot K1b, qui l'a coupé en deux : le CP à 2 chiffres, le CE1 à 3) :
  // 236 + 4 = 240 (le saut + 4 et le point 240), 240 + 3 = 243, puis
  // 236 + 7 = 243 : le saut direct, dessous.
  assert.deepEqual(lus("A10-2").slice(0, 3), ["Droite : on part de 36.", "Droite : on part de 36. plus 4 : 40.", "Droite : on part de 36. plus 4 : 40. Puis plus 3 : 43."], "au CP : 36 + 7");
  const a10 = ecris("A10-5").dessins;
  assert.deepEqual(lus("A10-5").slice(0, 3), [
    "Droite : on part de 236.",
    "Droite : on part de 236. plus 4 : 240.",
    "Droite : on part de 236. plus 4 : 240. Puis plus 3 : 243."]);
  assert.deepEqual(a10.map(d => Boolean(d.directCache)), [true, true, true, false], "le saut direct vient avec la dernière égalité");
  assert.deepEqual(a10.map(d => d.inconnues), [[1, 2], [2], [], []]);
  // A10-4 (A10-1 avant le lot K1b) : 4 + 3 = 7, puis 254 + 3 = 257 — le tableau du chiffre qui
  // change, aux unités (lot C4b). Au CP, A10-1 : le même tableau, 64 + 3.
  const t254 = "Tableau, en unités. 254 : 2 centaines, 5 dizaines, 4 unités. + 3 : 3 unités. 2 centaines, 5 dizaines, ";
  assert.deepEqual(lus("A10-4"), [`${t254}les unités à trouver.`, `${t254}7 unités.`, `${t254}7 unités.`]);
  const t64 = "Tableau, en unités. 64 : 6 dizaines, 4 unités. + 3 : 3 unités. 6 dizaines, ";
  assert.deepEqual(lus("A10-1"), [`${t64}les unités à trouver.`, `${t64}7 unités.`, `${t64}7 unités.`]);
  // A11-2, au CP (lot K1b) : 80 − 4, une dizaine cassée — en ligne depuis la
  // planche N12 (19/12/2026) : 80 − 4 = 70 + 10 − 4 = 70 + 6 = 76.
  assert.deepEqual(lus("A11-2"), ["80, c’est 70 + 10. 80 − 4 = 70 + 10 − 4, = 70 + une case à remplir",
    "80 − 4 = 70 + 10 − 4, = 70 + 6, = une case à remplir", "80 − 4 = 70 + 10 − 4, = 70 + 6, = 76"]);
  // A2-3, un trou : les points sont là, chaque étape écrit son saut, puis le
  // complément entier (+ 76) dessous.
  const a2 = ecris("A2-3").dessins;
  assert.deepEqual(a2.map(d => d.sauts.map(s => (s.masque ? "?" : s.val))), [["?", "?"], [6, "?"], [6, 70], [6, 70]]);
  assert.deepEqual(a2.map(d => Boolean(d.directCache)), [true, true, true, false]);
  assert.equal(a2[3].direct, 76);
  assert.match(AIDES.dessinerImage(a2[2]), /^(?![\s\S]*\+ 76)/, "+ 76 n'est pas écrit avant la dernière égalité");
  assert.match(AIDES.dessinerImage(a2[3]), /\+ 76/);
  // M1-3, double de 36 (lot 3a, décision 5 : J'écris sur le double) :
  // 60 sous les deux 30, puis 12 sous les deux 6, puis l'accolade (72).
  // (Lot C3 : double de 49 — 80, puis 18, puis 98.)
  const m1 = ecris("M1-3").dessins;
  assert.deepEqual(m1.map(d => [d.trouves, d.fini]), [[[], false], [[0], false], [[0, 1], false], [[0, 1], true]]);
  const m1svg = m1.map(AIDES.dessinerImage);
  assert.ok(vertsDe(m1svg[1]) > vertsDe(m1svg[0]) && vertsDe(m1svg[2]) > vertsDe(m1svg[1]), "ce que l'élève trouve s'écrit en vert");
  const compte = (svg, n) => (svg.match(new RegExp(`>${n}<`, "g")) || []).length;
  assert.deepEqual(m1svg.map(svg => compte(svg, 80)), [0, 1, 1, 1], "2 × 40 = 80 sous les deux 40");
  assert.deepEqual(m1svg.map(svg => compte(svg, 18)), [0, 0, 1, 1], "2 × 9 = 18 sous les deux 9");
  assert.deepEqual(m1svg.map(svg => compte(svg, 98)), [0, 0, 0, 1], "la dernière égalité remplit l'accolade");
  // M1-5 (M1-2 avant le lot C2), double de 75 : 140, puis 10, puis l'accolade (150).
  // (Lot 3a : J'écris sur double de 250 — 400, 100, puis 500.)
  // (Lot V2 : double de 250 est le J'écris de « Doubles de 150, 250… 2 500 », M1-12.)
  const m12 = ecris("M1-12").dessins.map(AIDES.dessinerImage);
  assert.deepEqual(m12.map(s => [/>400</.test(s), />100</.test(s), />500</.test(s)]), [[false, false, false], [true, false, false], [true, true, false], [true, true, true]]);
  // Lot C2 : M1-2, moitié de 38 — 15 sous le 30 coupé en deux, puis 4, puis l'accolade (19).
  // (Lot K1b : moitié de 38 est à M1-8, au CE2 ; au CP, M1-2 écrit moitié de 18 — 5, puis 4, puis 9.)
  assert.deepEqual(lus("M1-2").map(t => t.replace(/^.*barres égales\. /, "")), ["Une barre : un nombre à trouver.", "Déjà écrit : 5. Une barre : un nombre à trouver.", "Déjà écrit : 5 et 4. Une barre : un nombre à trouver.", "Une barre : 9."]);
  const moities = ecris("M1-8").dessins;
  assert.deepEqual(moities.map(d => [d.trouves, d.fini]), [[[], false], [[0], false], [[0, 1], false], [[0, 1], true]]);
  const m2svg = moities.map(AIDES.dessinerImage);
  assert.deepEqual(m2svg.map(svg => compte(svg, 15) > 0), [false, true, true, true], "moitié de 30 = 15, écrit dès la première égalité");
  assert.deepEqual(m2svg.map(svg => compte(svg, 4) > 0), [false, false, true, true], "moitié de 8 = 4 à la deuxième");
  assert.deepEqual(m2svg.map(svg => compte(svg, 19)), [0, 0, 0, 1], "la dernière égalité remplit l'accolade");
  // D2-1, 72,41 × 10 : une seule étape (décision du 04/11, modules lot 5) —
  // tous les chiffres glissent ensemble, le tableau se remplit d'un coup.
  const d2 = ecris("D2-1").dessins;
  assert.deepEqual(d2.map(d => d.trouves.filter(r => r >= -1 && r <= 2)), [[], [2, 1, 0, -1]]);
  // (Lot « des cases, plus de ? », 19/12 : quatre cases vides, plus de « ? ».)
  assert.equal((AIDES.dessinerImage(d2[0]).match(/>\?</g) || []).length, 4); // (règle du 23/12 : chaque chiffre à trouver du nombre, « ? », comme avant le 19/12)
  assert.equal((AIDES.dessinerImage(d2[0]).match(/stroke="#0755b8" stroke-width="(2|3)"[^>]*\/>(?!<text)/g) || []).length >= 4, true);
  assert.equal((AIDES.dessinerImage(d2[1]).match(/>\?</g) || []).length, 0);
  // D2-3 (lot 3b : × 100, comme la leçon) : 4,5 × 100 = 450, le zéro avec le reste.
  assert.deepEqual(ecris("D2-3").dessins[1].trouves.filter(r => r >= 0 && r <= 2), [2, 1, 0]);
  // D3-1, 52,7 ÷ 10 : de même, d'un coup.
  assert.deepEqual(ecris("D3-1").dessins.map(d => d.trouves.filter(r => r >= -2 && r <= 1)), [[], [1, 0, -1, -2]]);
  // Modules lot 5 : le tableau de numération. D1-1, 4 + 6/10 : « 6/10 = 0,6 »
  // écrit les dixièmes, « 4 + 6/10 = 4,6 » les unités.
  assert.deepEqual(ecris("D1-1").dessins.map(d => d.trouves), [[], [-1], [0, -1]]);
  assert.deepEqual(ecris("D1-3").dessins.map(d => d.trouves), [[], [-1, -2, -3], [0, -1, -2, -3]]);
  // D4-2 (lot 3b : on ajoute un décimal, comme la leçon), 1,624 + 0,005 :
  // « 0,004 + 0,005 = 0,009 » les millièmes, puis tout.
  const d4 = ecris("D4-2").dessins;
  assert.deepEqual(d4.map(d => d.trouves), [[], [-3], [0, -1, -2, -3]]);
  assert.deepEqual(d4[0].garder.sort(), [-1, -2, 0], "les chiffres qui ne changent pas, en gris dès le début");
  // M2-2 (lot C4c : J'écris 470 × 1 000, comme la leçon sur × 1 000) : les
  // chiffres glissent vers la gauche, « ? » puis le résultat.
  const m2 = ecris("M2-2").dessins.map(AIDES.dessinerImage);
  assert.match(m2[0], /× 1\u00a0?000|× 1 000/);
  // (Lot « des cases, plus de ? », 19/12 : des cases vides, plus de « ? ».)
  // (Règle du 23/12 : la case garde son « ? », comme dans la leçon C4c.)
  assert.match(m2[0], />\?</);
  assert.doesNotMatch(m2[0], /y="155"[^>]*>4</, "le 4 du bas n'est pas écrit");
  assert.doesNotMatch(m2[1], />\?</);
});

test("J'écris des modules lot 2 (A3, A4, A6, A7, A8) : les morceaux attendus", () => {
  const dessins = cle => CORE.niveauDe(cle).niveau.apprends.ecris.dessins;
  const vus = d => d.sauts.map(s => (s.cache ? "·" : s.masque ? "?" : s.val));
  // Lot C4a : A3, le tableau des rangs — A3-2, 768 + 50 : « 76 + 5 = 81 »
  // remplit la case des dizaines ; A3-1, 234 + 60 : « 3 + 6 = 9 ».
  const caseDe = d => [...d.lignes, d.res].flatMap(l => l.cells.filter(cel => cel && (cel.e === "cherche" || cel.e === "trouve")).map(cel => cel.t));
  assert.deepEqual(dessins("A3-2").map(caseDe), [["?"], ["81"], ["81"]]);
  assert.deepEqual(dessins("A3-1").map(caseDe), [["?"], ["9"], ["9"]]);
  // A4-2, 58 + 34 (lot C4a : deux sauts) : « 58 + 30 = 88 », puis « 88 + 4
  // = 92 » fait le petit saut d'un coup, 90 en repère, puis + 34 dessous.
  assert.deepEqual(dessins("A4-2").map(vus), [["·", "·"], [30, "·"], [30, 4], [30, 4]]);
  assert.deepEqual(dessins("A4-2").map(d => d.inconnues), [[1, 2], [2], [], []]);
  assert.deepEqual(dessins("A4-2").map(d => d.repere), [90, 90, 90, 90]);
  // A7-3, 615 − 38 : − 30, puis − 8 (580 en repère).
  assert.deepEqual(dessins("A7-3").map(vus), [["·", "·"], [-30, "·"], [-30, -8], [-30, -8]]);
  assert.equal(dessins("A7-3")[0].repere, 580);
  // A6-1, 142 − 9 : − 10 (132), puis + 1 (133), puis − 9 dessous.
  assert.deepEqual(dessins("A6-1").map(vus), [["·", "·"], [-10, "·"], [-10, 1], [-10, 1]]);
  assert.equal(dessins("A6-1")[3].direct, -9);
  // A8-1, 81 − 76 : les points sont là ; « 76 + □ = 80 » écrit + 4,
  // « 80 + □ = 81 » + 1, puis 81 − 76 = 5 : le saut direct + 5 dessous.
  assert.deepEqual(dessins("A8-1").map(vus), [["?", "?"], [4, "?"], [4, 1], [4, 1]]);
  assert.deepEqual(dessins("A8-1").map(d => Boolean(d.directCache)), [true, true, true, false]);
  // A2-5 (lot « couverture »), 748 + □ = 1 200 : les points sont là, chaque
  // étape écrit son saut (+ 2, + 50, + 400), la dernière le saut direct.
  assert.deepEqual(dessins("A2-5").map(vus), [["?", "?", "?"], [2, "?", "?"], [2, 50, "?"], [2, 50, 400], [2, 50, 400]]);
  assert.deepEqual(dessins("A2-5").map(d => Boolean(d.directCache)), [true, true, true, true, false]);
});

test("la droite du boulier : un saut par geste, son point d'arrivée, rien avant", () => {
  const gestes = [3, 10, 10, 10, 10, 10, 10];
  const droite = faits => AIDES.droiteSauts({
    depart: 37, boulier: true,
    sauts: gestes.map((val, i) => (i < faits ? {val} : {val, cache: true})),
    caches: gestes.map((_, i) => i + 1).filter(i => i > faits),
    acquis: faits ? [faits] : []
  });
  const avant = droite(0);
  assert.equal((avant.match(/marker-end/g) || []).length, 0, "aucun saut avant le premier geste");
  assert.deepEqual([...nombresDu(avant)], [37], "seul le départ est écrit");
  const un = droite(1);
  assert.equal((un.match(/marker-end/g) || []).length, 1);
  assert.deepEqual([...nombresDu(un)].sort((a, b) => a - b), [3, 37, 40]);
  const tout = droite(7);
  assert.equal((tout.match(/marker-end/g) || []).length, 7);
  assert.ok(nombresDu(tout).has(100));
  assert.equal(viewBox(avant), viewBox(tout), "la droite garde sa taille");
  // Les places sont celles de tous les gestes : le 40 ne bouge pas.
  const x40 = svg => svg.match(/<rect x="([\d.]+)"[^>]*\/><text[^>]*>40</)[1];
  assert.equal(x40(un), x40(tout));
  // La droite ordinaire (Je représente, l'entraînement) ne change pas.
  assert.equal(AIDES.droiteSauts({depart: 37, sauts: [{val: 3}, {val: 60}]}).match(/viewBox="([^"]+)"/)[1], "0 0 560 158");
});

test("la droite du boulier, modules lot 2 : le petit saut d'un détour (A6 : − 10 puis + 1) a son étiquette au-dessus de son arc, sans chevaucher", () => {
  // Les pilules des étiquettes de sauts : [gauche, haut, droite, bas] et le texte.
  const pilules = svg => [...svg.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="[\d.]+" fill="#(?:fff3e0|eaf2ff)"[^>]*\/><text[^>]*>([^<]*)<\/text>/g)]
    .map(([, x, y, w, h, texte]) => ({texte: texte.replace(/[\u00a0\u202f]/g, " "), g: +x, h: +y, d: +x + +w, b: +y + +h}));
  const touche = (a, b) => a.g < b.d && b.g < a.d && a.h < b.b && b.h < a.b;
  for (const [depart, gestes] of [[63, [-10, 1]], [72, [-10, -10, -10, 1]], [73, [-10, -10, 2]], [41, [-10, 1]]]) {
    const svg = AIDES.droiteSauts({depart, boulier: true, sauts: gestes.map(val => ({val})), acquis: [gestes.length]});
    const liste = pilules(svg);
    assert.equal(liste.length, gestes.length, `${depart} : une étiquette par geste`);
    const petit = liste[liste.length - 1];
    assert.match(petit.texte, /^\+ \d$/);
    liste.slice(0, -1).forEach(autre => assert.ok(!touche(petit, autre), `${depart} : « ${petit.texte} » chevauche « ${autre.texte} »`));
    const [, , largeur] = svg.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
    assert.ok(petit.h >= 0 && petit.g >= 0 && petit.d <= largeur, `${depart} : « ${petit.texte} » sort du dessin`);
    // Son arc est court : l'étiquette posée dessus le cacherait. Elle est
    // au-dessus du sommet de l'arc (la courbe va de y0 à y0, contrôle yc :
    // sommet (y0 + yc) / 2).
    const arcs = [...svg.matchAll(/<path d="M[-\d.]+ ([-\d.]+) Q[-\d.]+ ([-\d.]+) /g)].map(([, y0, yc]) => (+y0 + +yc) / 2);
    assert.equal(arcs.length, gestes.length);
    assert.ok(petit.b <= arcs[arcs.length - 1], `${depart} : « ${petit.texte} » cache son arc`);
  }
});

test("J'apprends : le boulier de « Je manipule » a sa droite, celui de l'entraînement seulement dans l'onglet Perles", async () => {
  const {readFile} = await import("node:fs/promises");
  const page = await readFile(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  const manipule = page.slice(page.indexOf("if (nom === \"manipule\") {"), page.indexOf("} else if (nom === \"represente\") {"));
  assert.match(manipule, /droite: avecDroite\(apprends\.manipule\)/, "Je manipule : le boulier reporte ses gestes sur une droite");
  assert.match(page, /droite: Boolean\(serie\.points\) && avecDroite\(manipulation\)/, "ailleurs, seulement dans l'onglet Perles");
  // J'écris montre son dessin, et le remplit à chaque étape juste.
  // (Correctif « programmes 2 » : la consigne peut changer à chaque ligne faite.)
  assert.match(page, /montrerImage\(dessinEcris\(0\), consigneEcris\(0\)\)/);
  assert.match(page, /return consignes && consignes\.length \? consignes\[Math\.max\(0, Math\.min\(consignes\.length - 1, faites\)\)\] : ecris\.consigne \|\| "";/);
  assert.match(page, /renderEtapes\(\);\n\s*majDessinEcris\(serie\.etape\);/);
});
