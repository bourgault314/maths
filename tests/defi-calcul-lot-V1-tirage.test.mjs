// Défi calcul — lot V1 « le tirage » (30/11/2026, choix de Gwenaël du
// 29/11 au soir : d'accord avec les 17 points de « les seuls changements à
// voir »). Ce que le test garde :
//  - « Je tente » : tout tombe (sortes, écritures, places de la case, cas
//    nommés par la leçon) dans chaque tentative, sur 150 graines par étoile
//    (la notice du lot rend compte de 2 000 graines par étoile) ;
//  - jamais deux calculs presque pareils ; le nombre qui change tourne ;
//  - par cœur : un calcul par fait, chacun une fois, la moitié dans chaque
//    sens, qui change au « Je tente » suivant ;
//  - le compte : jusqu'au bout, une erreur permise jusqu'à 9 calculs, deux
//    à partir de 10 ; la carte donne les calculs de chaque étoile ;
//  - « jusqu'à la centaine » d'A10-3 enfin tiré ;
//    les numéros de sortes gardés dans les progressions ne bougent pas ;
//  - J'apprends et les retours : les cas nommés viennent aussi (25 %).
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {Script} from "node:vm";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const {part} = require("./morceaux.cjs").morceaux(5); // (un fichier long : en CI, il se partage entre 5 lancements)
const PARCOURS = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const PAGE = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
const AVANT = JSON.parse(readFileSync(new URL("./defi-calcul-lot-V1-sortes-avant.json", import.meta.url), "utf8"));
const CARTE = CORE.carte();
const espaces = t => String(t).replace(/[  ]/g, " ");
const graine = g => Math.imul(g, 2654435761) >>> 0;
const nombres = t => (espaces(t).match(/\d{1,3}(?: \d{3})+(?:,\d+)?|\d+(?:,\d+)?/g) || []).map(x => Number(x.replace(/ /g, "").replace(",", ".")));
const squelette = t => espaces(t).replace(/\d{1,3}(?: \d{3})+(?:,\d+)?|\d+(?:,\d+)?/g, "n").replace(/\s/g, "");
const unSeulDeUn = (a, b) => {
  if (squelette(a) !== squelette(b)) return false;
  const x = nombres(a);
  const y = nombres(b);
  const d = x.map((v, i) => i).filter(i => x[i] !== y[i]);
  return x.length === y.length && d.length === 1 && Math.abs(x[d[0]] - y[d[0]]) <= 1;
};
const PAR_COEUR = ["M1-7", "M1-8", "D8-1", "F1-2", "F1-3", "F2-1", "F2-2", "D10-2"];

test("lot V1 : dans chaque « Je tente », tout tombe (169 étoiles depuis le lot V2, 150 graines chacune)", () => {
  const rates = [];
  part(CARTE.ordre).forEach(cle => {
    const cible = CORE.cibleTentative(cle);
    const nombre = CORE.tailleTentative(cle);
    for (let g = 1; g <= 150; g += 1) {
      const serie = CORE.genererTentative(cle, {graine: graine(g), essai: g % 2});
      assert.equal(serie.length, nombre, cle);
      assert.equal(new Set(serie.map(c => c.texte)).size, serie.length, `${cle} : deux fois le même calcul`);
      const vus = new Set(serie.flatMap(c => CORE.axesDuJeTente(cle, c)));
      const manque = cible.axes.filter(a => !vus.has(a));
      if (manque.length) rates.push(`${cle} graine ${g} : ${manque.join(", ")}`);
    }
  });
  assert.deepEqual(rates, []);
});

test("lot V1 : les cas que la leçon nomme sont dans la cible", () => {
  const cas = cle => CORE.cibleTentative(cle).axes.filter(a => a.startsWith("cas ")).map(a => a.slice(4)).sort();
  assert.deepEqual(cas("M2-2"), ["× 10", "× 100", "× 1000", "÷ 10"].sort());
  assert.deepEqual(cas("P2-1"), ["10 %", "20 %", "25 %", "50 %", "75 %"].sort());
  assert.deepEqual(cas("A3-4"), ["+ centaines", "+ dizaines", "+ milliers", "− centaines", "− dizaines", "− milliers"].sort());
  assert.deepEqual(cas("D4-2"), ["+ -1", "+ -2", "+ -3", "− -1", "− -2", "− -3"].sort());
  assert.deepEqual(cas("F4-1"), ["sur 10", "sur 3", "sur 4", "sur 5", "sur 6", "sur 8"].sort());
  assert.equal(cas("C1-1").length, 6, "les 6 formes de parenthèses");
  assert.deepEqual(cas("D2-1"), ["1 ou plus", "moins de 1"]);
  // « Compléments à 100 » : « 100 − a » (un grand tirage l'épuisait : la cible se lit sur des tirages de 12 et 40).
  assert.ok(CORE.cibleTentative("A2-3").axes.includes("écriture difference"));
  // A10-3 : « jusqu'à la centaine » (96 + 4) est tiré.
  assert.ok(CORE.cibleTentative("A10-3").axes.includes("sorte 0"));
  const pile = CORE.genererTentative("A10-3", {graine: 7}).filter(c => c.donnees.m % 100 === 0);
  assert.ok(pile.length >= 1, "un calcul qui arrive pile sur la centaine");
});

test("lot V1 : jamais deux calculs presque pareils, le nombre qui change tourne", () => {
  ["A5-1", "M3-1", "M1-4", "A8-1", "A2-1", "A2-6", "A10-3", "M7-3", "M8-1", "A1-3", "M9-2", "A10-1"].forEach(cle => {
    for (let g = 1; g <= 200; g += 1) {
      const s = CORE.genererTentative(cle, {graine: graine(g)}).map(c => c.texte);
      s.forEach((a, i) => s.slice(i + 1).forEach(b => assert.ok(!unSeulDeUn(a, b), `${cle} : ${espaces(a)} puis ${espaces(b)}`)));
    }
  });
  // « 994 + 8 » puis « 994 + 9 » : jamais le même départ.
  for (let g = 1; g <= 200; g += 1) {
    const departs = CORE.genererTentative("A10-3", {graine: graine(g)}).map(c => c.donnees.n);
    assert.equal(new Set(departs).size, departs.length);
  }
  // « Un chiffre × 11 à 19 » : six facteurs différents (lot CE1-6e : × 11 deux fois, cinq facteurs) ; × 11 (sa sorte) à chaque fois, et × 14 aussi
  // souvent que × 12, × 13… (avant : 7 « Je tente » sur 100 contre 100).
  const compte = new Map();
  for (let g = 1; g <= 900; g += 1) {
    const facteurs = CORE.genererTentative("M8-1", {graine: graine(g)}).map(c => c.donnees.b);
    // (Lot CE1-6e, règle 32 : × 11, sa sorte, deux fois ; les quatre autres
    // facteurs tous différents.)
    assert.equal(facteurs.filter(b => b === 11).length, 2);
    const autres = facteurs.filter(b => b !== 11);
    assert.equal(new Set(autres).size, autres.length);
    facteurs.forEach(b => compte.set(b, (compte.get(b) || 0) + 1));
  }
  assert.equal(compte.get(11), 1800);
  compte.delete(11);
  const valeurs = [...compte.values()];
  assert.equal(compte.size, 8);
  assert.ok(Math.min(...valeurs) > 0.75 * Math.max(...valeurs), JSON.stringify([...compte]));
});

test("lot V1 : par cœur, un calcul par fait, la moitié dans chaque sens, qui change au « Je tente » suivant", () => {
  const attendus = {"M1-7": 9, "M1-8": 9, "D8-1": 8, "F1-2": 10, "F1-3": 8, "F2-1": 9, "F2-2": 10, "D10-2": 6};  // (Lot V2b : D10-2 — les trois « n × 1/n = 1 » ne font plus qu’un calcul.)
  PAR_COEUR.forEach(cle => {
    const faits = CORE.cibleTentative(cle).faits;
    assert.equal(faits.length, attendus[cle], cle);
    assert.equal(CORE.tailleTentative(cle), attendus[cle], cle);
    let change = 0;
    for (let g = 1; g <= 100; g += 1) {
      const a = new Map(CORE.genererTentative(cle, {graine: graine(g), essai: 0}).map(c => CORE.faitDeTentative(cle, c)));
      const b = new Map(CORE.genererTentative(cle, {graine: graine(g), essai: 1}).map(c => CORE.faitDeTentative(cle, c)));
      assert.deepEqual([...a.keys()].sort(), faits.slice().sort(), `${cle} : chaque fait une fois`);
      change += faits.filter(f => a.get(f) !== b.get(f)).length / faits.length;
    }
    // (Quand un fait n'a qu'un sens — « 1/4 + 1/4 + 1/2 » —, il ne peut pas changer.)
    assert.ok(change / 100 >= (["F2-1", "F2-2"].includes(cle) ? 0.3 : 0.55), `${cle} : ${change}`);
  });
  // Le double de 20 et la moitié de 40 restent aux niveaux des dizaines (un fait ne se gagne pas deux fois).
  assert.ok(!CORE.cibleTentative("M1-7").faits.includes("20"));
  assert.ok(!CORE.cibleTentative("M1-8").faits.includes("40"));
  // Une moitié des doubles de 11 à 20 dans chaque sens.
  const sens = CORE.genererTentative("M1-7", {graine: 5}).map(c => CORE.faitDeTentative("M1-7", c)[1]);
  assert.ok(sens.filter(x => x === "inverse").length >= 4 && sens.filter(x => x === "direct").length >= 4, sens.join(" "));
});

test("lot V1 : les numéros de sortes gardés dans les progressions ne bougent pas", () => {
  // (Lot V2 « les étoiles coupées » : les onze étoiles dont le contenu change gardent leur clé, et
  // la relecture de la version 16 efface la sorte ratée de leur `x` ; les dix-huit neuves n'ont pas
  // d'avant.)
  // (Lot CP « Jusqu'à 20 » : « Passer 10 avec 7 et 6 » est neuve, sans numéros d'avant.)
  // (Lot « Décimaux : un peu de tout » : D14-3 est neuve aussi, sans numéros d'avant.)
  const CHANGEES = ["A1-1", "A1-2", "M1-1", "M1-2", "M1-5", "M1-6", "M4-1", "M4-2", "M5-1", "F1-1", "P1-1"];
  // (Lot « les étoiles qui manquent » : A5-6, M2-3, M1-14, E4 et L5 sont neuves ; version 35 : H1 et M4-10 aussi.)
  const SANS_CALCUL = {"M1-9": ["3|division"]};
  assert.equal(CARTE.ordre.filter(cle => !CORE.NEUVES_V2.includes(cle) && cle !== "M11-3" && cle !== "A1-9" && !/^(O[1-9]|H1|R[1-6]|C2|C5|X1|D13|D15|L1|E1|L2|F7|F12|F13|F15|X2|X3|X4|X5|X6|X7|M14|P3|P4|P5|E3|L4|P8|R8|X8|X9|R7|E2|L3|P6)-|^(M4-9|D11-2|D14-2|D14-3|F10-2|P1-2|P2-2|F11-4)$|^(N1|N2|P7|M15|G1|S1|Q1|V1|V2|T1|W1|P9|E4|L5)-|^(A5-6|M2-3|M1-14|M4-10)$/.test(cle) /* (lot « la première » : S1, Q1 neuves ; B : V1, V2) */).length, 151); /* (lot « la seconde complète » : G1 neuve ; X9-3, E2-5, L3-3 déjà dans leurs modules neufs) */ /* (lot « les manques du collège » : ses dix neuves, sans numéros d’avant) */ // (lot « la seconde » : les seize neuves, sans numéros d’avant) // (lot 5e-B2 : les cinq neuves, sans numéros d'avant) // (lot 5e-A2 : les relatifs sont neufs, sans numéros d'avant) // (lot 3e-A : X5, X6, M14 et X7-3, neuves, sans numéros d'avant) // (lot 5e-A : M11-3 est neuve, sans numéros d'avant)
  CARTE.ordre.filter(cle => !CORE.NEUVES_V2.includes(cle) && !CHANGEES.includes(cle) && cle !== "M11-3" && cle !== "A1-9" && !/^(O[1-9]|H1|R[1-6]|C2|C5|X1|D13|D15|L1|E1|L2|F7|F12|F13|F15|X2|X3|X4|X5|X6|X7|M14|P3|P4|P5|E3|L4|P8|R8|X8|X9|R7|E2|L3|P6)-|^(M4-9|D11-2|D14-2|D14-3|F10-2|P1-2|P2-2|F11-4)$|^(N1|N2|P7|M15|G1|S1|Q1|V1|V2|T1|W1|P9|E4|L5)-|^(A5-6|M2-3|M1-14|M4-10)$/.test(cle) /* (lot « la première ») */).forEach(cle => {
    // (Lot « faisable de tête » : une sorte n'a plus de calcul. Son numéro n'est pas repris par
    // une autre, et un retour d'avant qui le porte retombe sur un calcul de la même étoile.)
    assert.ok(AVANT[cle], cle);
    const avant = AVANT[cle].filter(x => !(SANS_CALCUL[cle] || []).includes(x));
    const apres = CORE.sortesNumerotees(cle).map(p => `${p.sorte}|${p.forme}`);
    assert.deepEqual(apres.slice(0, avant.length), avant, cle);
  });
  Object.entries(SANS_CALCUL).forEach(([cle, [x]]) => {
    const sorte = Number(x.split("|")[0]);
    assert.ok(!CORE.sortesNumerotees(cle).some(p => p.sorte === sorte), `${cle} : le numéro ${sorte} n'est pas repris`);
    for (let g = 1; g <= 30; g += 1) assert.ok(CORE.genererUn(cle, g, {tour: g, sorte}), `${cle} : un retour d'avant`);
  });
  // A10-3 : la sorte neuve prend le numéro 3, après les deux d'avant.
  assert.deepEqual(CORE.sortesNumerotees("A10-3").map(p => `${p.sorte}|${p.forme}`), ["1|somme", "2|somme", "0|somme"]);
});

test("lot V1 : le compte — jusqu'au bout, une erreur permise, deux à partir de 10 calculs", () => {
  assert.deepEqual(PARCOURS.compteDeTentative(6), {calculs: 6, fauxPermis: 1, justes: 5});
  assert.deepEqual(PARCOURS.compteDeTentative(8), {calculs: 8, fauxPermis: 1, justes: 7});
  assert.deepEqual(PARCOURS.compteDeTentative(10), {calculs: 10, fauxPermis: 2, justes: 8});
  assert.deepEqual(PARCOURS.compteDeTentative(11), {calculs: 11, fauxPermis: 2, justes: 9});
  assert.equal(CORE.fauxPermisTentative(9), 1);
  assert.equal(CORE.fauxPermisTentative(10), 2);
  // La carte donne les calculs de chaque étoile ; le moteur des progressions les lit.
  CARTE.ordre.forEach(cle => {
    const [id, n] = [cle.split("-")[0], Number(cle.split("-")[1])];
    assert.equal(PARCOURS.calculsDeTentative(CARTE, id, n), CORE.tailleTentative(cle), cle);
  });
  const jouer = (cle, justes, faux) => {
    const [module, niveau] = [cle.split("-")[0], Number(cle.split("-")[1])];
    const reponses = [...Array(justes).fill({juste: true, ms: 2000}), ...Array(faux).fill({juste: false, ms: 2000})];
    return PARCOURS.appliquerTentative(PARCOURS.normaliserParcours(null, {aujourdhui: "2026-11-30"}), {module, niveau, reponses}, {aujourdhui: "2026-11-30", carte: CARTE});
  };
  assert.equal(jouer("F2-2", 8, 2).reussi, true, "8 justes sur 10");
  assert.equal(jouer("F2-2", 7, 3).reussi, false, "7 justes sur 10");
  assert.equal(jouer("F2-2", 6, 0).reussi, false, "6 justes : pas au bout");
  assert.equal(jouer("M1-7", 8, 1).reussi, true, "8 justes sur 9");
  assert.equal(jouer("M1-7", 7, 2).reussi, false, "7 justes sur 9 : une erreur permise jusqu'à 9 calculs");
  assert.equal(jouer("D8-1", 7, 1).reussi, true, "7 justes sur 8");
  assert.equal(jouer("D8-1", 6, 2).reussi, false, "6 justes sur 8");
  assert.equal(jouer("A10-3", 5, 1).reussi, true, "5 justes sur 6");
  assert.equal(jouer("A10-3", 4, 2).reussi, false);
});

test("lot V1 : la page — jusqu'au bout, le compte de l'étoile, pas de « Jusqu'à 6 »", () => {
  assert.doesNotMatch(PAGE, /Jusqu’à 6/);
  // (Lot « Je tente jusqu'au bout », 23/12/2026 : même manquée, on finit.)
  assert.match(PAGE, /if \(serie\.genre === "tente"\) \{\s*if \(serie\.index \+ 1 >= serie\.questions\.length\) \{ finish\(\); return; \}/);
  assert.doesNotMatch(PAGE, /justes >= PARCOURS\.SEUILS\.tente\.justes/);
  assert.match(PAGE, /\$\{PARCOURS\.compteDeTentative\(serie\.total\)\.justes\} justes pour l’étoile/);
  assert.match(PAGE, /\$\{compte\.calculs\}\\u00a0calculs · \$\{compte\.justes\}\\u00a0justes pour\\u00a0gagner/);
  assert.match(PAGE, /CORE\.genererTentative\(cle, \{graine: nouvelleGraine\(\), essai: memoire\.essai, base: memoire\.base, deja[^}]*\}\)/);
  assert.match(PAGE, /<script src="\.\/defi_calcul_core\.js\?v=20261224-11"><\/script>/);
  assert.match(PAGE, /<script src="\.\/defi_calcul_mon_parcours\.js\?v=20261224-11"><\/script>/);
});

test("lot V1 : les retours — le cas, le fait, le nombre tournent d'un jour à l'autre", () => {
  const jours = (cle, combien) => Array.from({length: combien}, (_, tour) => CORE.genererUn(cle, graine(tour + 1), {tour}));
  const pourcents = new Set(jours("P2-1", 10).map(c => CORE.casDe(c, "P2-1")));
  assert.deepEqual([...pourcents].sort(), ["10 %", "20 %", "25 %", "50 %", "75 %"].sort());
  const doubles = new Set(jours("M1-7", 18).map(c => CORE.faitDeTentative("M1-7", c)[0]));
  assert.equal(doubles.size, 9);
  // Le même jour, le même calcul (deux appareils).
  assert.equal(CORE.genererUn("P2-1", 77, {tour: 3}).texte, CORE.genererUn("P2-1", 77, {tour: 3}).texte);
});

test("lot V1 : J'apprends — les cas nommés viennent aussi sans aide (25 % compris)", () => {
  // La fonction de la page, telle quelle (comme l'audit de Codex du 29/11).
  const debut = PAGE.indexOf("      function varierLaSuite(");
  const fin = PAGE.indexOf("\n      }", debut) + "\n      }".length;
  const contexte = {CORE, PARCOURS, nouvelleGraine: null};
  const varier = new Script(PAGE.slice(debut, fin) + "\nvarierLaSuite").runInNewContext(contexte);
  const cle = "P2-1";
  const lecon = CORE.niveauDe(cle).niveau.apprends;
  let complets = 0;
  for (let g = 1; g <= 60; g += 1) {
    const rng = CORE.mulberry32(graine(g));
    contexte.nouvelleGraine = () => Math.floor(rng() * 2 ** 32);
    const calculs = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: PARCOURS.SEUILS.entraine.maximum, exclure: lecon.textes, aides: null});
    const serie = {module: "P2", niveau: 1, questions: calculs.map(calcul => ({calcul})), reponses: [], index: 0};
    const regles = {genre: "apprends", manip: false, depart: 0};
    while (serie.index < serie.questions.length) {
      const suivi = PARCOURS.suivreEntrainement(serie.reponses, regles);
      if (suivi.fini) break;
      serie.reponses.push({juste: true, outil: suivi.outil, calcul: serie.questions[serie.index].calcul});
      const apres = PARCOURS.suivreEntrainement(serie.reponses, regles);
      if (!apres.fini && apres.outil === "aucun") varier(serie);
      serie.index += 1;
    }
    const seuls = new Set(serie.reponses.filter(r => r.outil === "aucun").map(r => CORE.casDe(r.calcul, cle)));
    if (["10 %", "20 %", "25 %", "50 %", "75 %"].every(p => seuls.has(p))) complets += 1;
  }
  assert.ok(complets >= 55, `${complets} sur 60`);
});
