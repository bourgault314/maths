// Défi calcul — lot « décomposition en deux cases » (02/12/2026).
//
// Décisions de Gwenaël du 01/12 (20 h 08-20 h 16 et 22 h 20) et du 02/12
// (questions à choix de 7 h 30 et 8 h 10) :
//   - « 51/7 = □ + □/7 » : l'élève écrit la décomposition EN ENTIER ; juste
//     seulement si les deux cases sont justes ; la correction case par case ;
//   - J'apprends : le multiple, l'entier, puis le reste — une case à la fois ;
//   - A : un calcul à deux cases reste une seule question (6 calculs, 1 faux) ;
//   - B : les demis restent ; C : « Quotient et reste » aussi, « 31 = □ × 4 + □ » ;
//   - la bulle : ce qui est juste, puis la case fausse ;
//   - au plus un calcul par « Je tente » dont la première case se recopie
//     (« 51/7 », « 16 = □ × 4 + □ »), un seul reste nul, un seul entier égal
//     à 1, un seul calcul en paquets de 2 ;
//   - les filtres du lot V2b (le reste égal à l'entier écrit, les demis à
//     part, les réponses écrites ailleurs dans l'égalité) sont retirés ;
//   - la forme « plusieurs cases sur un même calcul » est GÉNÉRALE (consigne
//     du 02/12) : elle servira au collège (« 56 = □ × □ », « □𝑥 + □ »,
//     « 𝑥² = 49 », « □ < √20 < □ », « □ × 10^□ »).
// Aucune donnée d'élève ne change : ni version de progression, ni
// VERSION_CARTE, ni numéros de sorte.

import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFile(new URL(chemin, import.meta.url), "utf8");
const SOURCES = {
  page: await lire("../outils/calcul_mental/defi_calcul_modules.html"),
  prof: await lire("../_serveur/public/prof/index.php"),
  core: await lire("../outils/calcul_mental/defi_calcul_core.js"),
  coreProf: await lire("../_serveur/public/prof/defi_calcul_core.js"),
  parcours: await lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"),
  parcoursProf: await lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"),
  css: await lire("../outils/calcul_mental/defi_calcul.css")
};
const espaces = t => String(t).replace(/[  ]/g, " ");
const CLES = ["F5-1", "F5-2", "M11-1", "M11-2"];
const tentatives = (cle, n = 300) => Array.from({length: n}, (_, g) => CORE.genererTentative(cle, {graine: g + 1, base: (g + 1) * 7}));
const grande51 = () => CORE.niveauDe("F5-2").niveau.composer(CORE.mulberry32(1), 600, []).find(x => espaces(x.texte) === "51/7 = □ + □/7");
const series = (cle, n = 40) => Array.from({length: n}, (_, g) => CORE.genererSerie(cle, {graine: g + 1, genre: "entraine", total: 25}));

// ------------------------------------------------- la forme générale

test("la forme générale : ordre fixe, ordre libre, décimaux et négatifs, la réponse lue, jamais un « + »", () => {
  // (Des calculs du collège, fabriqués ici : la forme doit les porter telle quelle.)
  const produit = Object.assign({texte: "56 = □ × □"}, CORE.avecCases([7, 8], {noms: ["un facteur", "l’autre facteur"], ordre: "libre", modele: "□ × □"}));
  assert.equal(CORE.estJuste(produit, null, "7/8"), true);
  assert.equal(CORE.estJuste(produit, null, "8/7"), true, "ordre libre");
  assert.equal(CORE.estJuste(produit, null, "7/7"), false, "une valeur attendue ne sert qu'une fois");
  assert.deepEqual(CORE.casesJustes(produit, "8/9"), [true, false]);
  const scientifique = Object.assign({texte: "0,00084 = □ × 10^□"}, CORE.avecCases([8.4, -4], {noms: ["la mantisse", "l’exposant"], modele: "□ × 10^□"}));
  assert.equal(CORE.estJuste(scientifique, null, "8,4/−4"), true);
  assert.equal(CORE.estJuste(scientifique, null, "8,4/-4"), true);
  assert.deepEqual(CORE.casesJustes(scientifique, "84/−4"), [false, true]);
  assert.deepEqual(CORE.lireReponseDe(scientifique, "8,4/−4"), [8.4, -4]);
  assert.equal(CORE.lireReponseDe(scientifique, "8,4/"), null, "une case vide");
  const racine = Object.assign({texte: "□ < √20 < □"}, CORE.avecCases([4, 5], {noms: ["l’entier d’avant", "l’entier d’après"], modele: "□ et □"}));
  assert.equal(CORE.reponseLisible(racine, "4/6"), "4 et 6");
  const trois = Object.assign({texte: "□ + □ + □"}, CORE.avecCases([1, 2, 3], {noms: ["a", "b", "c"], modele: "□ + □ + □"}));
  assert.deepEqual(CORE.casesJustes(trois, "1/5/3"), [true, false, true]);
  assert.equal(CORE.reponseLisible(trois, "1//3"), "1 + ? + 3");
  assert.equal(CORE.PARTIES_CASES.slice(0, 3).join(" "), "num den c2");
  // Une fraction « □/□ » (lot 6) n'est pas une liste de cases : elle se juge en entier.
  assert.equal(CORE.casesJustes({texte: "6 × □/□ = 5", reponse: 5 / 6, ecrite: "5/6"}, "5/6"), null);
});

// ------------------------------------------------- les étoiles touchées

test("« Fraction = un entier + une fraction » : toutes les fractions en deux cases, juste seulement si les deux sont justes", () => {
  const vus = new Set();
  series("F5-1").flat().forEach(c => {
    assert.match(espaces(c.texte), /^(\d+)\/(\d+) = □ \+ □\/\2$/, c.texte);
    const [, a, d] = /^(\d+)\/(\d+)/.exec(c.texte).map(Number);
    assert.deepEqual(c.attendus, [Math.floor(a / d), a % d]);
    assert.deepEqual(c.reponse, c.attendus, "la réponse n'est pas un nombre");
    assert.equal(c.forme, "decomposer");
    vus.add(c.texte);
  });
  // Les fractions que le lot V2b écartait sont revenues (question 4 du 02/12).
  const vivier = CORE.niveauDe("F5-1").niveau.composer(CORE.mulberry32(2), 400, []).map(x => espaces(x.texte));
  ["8/3 = □ + □/3", "5/2 = □ + □/2", "3/2 = □ + □/2"].forEach(t => assert.ok(vivier.includes(t), t));
  assert.ok(vus.size > 60);
  // (Choix du 02/12 : les fractions jusqu'à 5 unités ici ; les grandes,
  // de 6 à 9, à « décomposer, recomposer, encadrer » — aucun calcul commun.)
  series("F5-1").flat().forEach(x => assert.ok(x.attendus[0] <= 5, x.texte));
  const c = grande51();
  assert.ok(c, "51/7 est dans « décomposer, recomposer, encadrer »");
  assert.equal(CORE.estJuste(c, CORE.lireReponseDe(c, "7/2"), "7/2"), true);
  assert.equal(CORE.estJuste(c, CORE.lireReponseDe(c, "14/4"), "14/4"), false, "« 14 + 4/7 » ne vaut pas « 7 + 2/7 »");
  assert.equal(CORE.estJuste(c, CORE.lireReponseDe(c, "7/0"), "7/0"), false);
  assert.deepEqual(CORE.lireReponseDe(c, "7/0"), [7, 0], "un reste de 0 se tape");
  assert.deepEqual(CORE.casesJustes(c, "7/3"), [true, false]);
  assert.equal(CORE.reponseLisible(c, "7/3"), "7 + 3/7");
  assert.equal(CORE.ecrireReponse(c, c.reponse), "7/2");
});

test("« décomposer, recomposer, encadrer » : la sorte « entier » en deux cases ; recomposer et encadrer ne changent pas", () => {
  const formes = new Map();
  series("F5-2").flat().forEach(c => {
    formes.set(c.forme, c.texte);
    if (c.forme === "entier") { assert.match(espaces(c.texte), /^\d+\/(\d+) = □ \+ □\/\1$/); assert.ok(c.attendus[0] >= 6 && c.donnees.d >= 3, c.texte); }
    if (c.forme === "recomposer") { assert.match(espaces(c.texte), /^\d+ \+ \d+\/(\d+) = □\/\1$/); assert.equal(typeof c.reponse, "number"); }
    if (c.forme === "encadrer") { assert.match(c.texte, /^□ < \d+\/\d+ < □$/); assert.equal(c.encadre, true); assert.equal(typeof c.reponse, "number", "l'encadrement garde sa valeur du lot V2b"); }
  });
  assert.deepEqual([...formes.keys()].sort(), ["encadrer", "entier", "recomposer"]);
});

test("« Quotient et reste » : « 31 = □ × 4 + □ », le reste nul compris ; les deux à trouver", () => {
  ["M11-1", "M11-2"].forEach(cle => {
    const formes = new Set();
    series(cle).flat().forEach(c => {
      assert.match(espaces(c.texte), /^(\d+) = □ × (\d) \+ □$/, c.texte);
      const {n, q, d, r} = c.donnees;
      assert.equal(n, q * d + r);
      assert.deepEqual(c.attendus, [q, r]);
      assert.equal(c.forme, r === 0 ? "reste-nul" : "reste");
      formes.add(c.forme);
    });
    assert.deepEqual([...formes].sort(), ["reste", "reste-nul"], cle);
  });
  const c = CORE.niveauDe("M11-1").niveau.composer(CORE.mulberry32(5), 400, []).find(x => espaces(x.texte) === "31 = □ × 4 + □");
  assert.ok(c);
  assert.equal(CORE.reponseLisible(c, "7/3"), "7 × 4 + 3");
  assert.equal(CORE.estJuste(c, CORE.lireReponseDe(c, "7/3"), "7/3"), true);
  assert.deepEqual(CORE.casesJustes(c, "6/7"), [false, false]);
});

// ------------------------------------------------- aucune donnée ne change

test("aucune donnée d'élève ne change : versions, numéros de sorte", () => {
  assert.equal(CORE.VERSION_CARTE, 36);
  assert.equal(P.creerParcours().version, 36);
  assert.deepEqual(CORE.sortesNumerotees("F5-1").map(p => `${p.sorte}|${p.forme}`), ["0|decomposer", "1|decomposer", "1|entier"]);
  assert.deepEqual(CORE.sortesNumerotees("F5-2").map(p => `${p.sorte}|${p.forme}`), ["0|recomposer", "1|entier", "2|encadrer", "2|encadrer-bas"]);
  ["M11-1", "M11-2"].forEach(cle => assert.deepEqual(CORE.sortesNumerotees(cle).map(p => `${p.sorte}|${p.forme}`), ["0|reste", "1|reste-nul", "2|quotient"], cle));
  // Un calcul de chaque étoile garde un numéro de sorte vu avant le lot.
  CLES.forEach(cle => tentatives(cle, 20).flat().forEach(c => assert.ok(CORE.numeroDeSorte(c) >= 1, `${cle} : ${c.texte}`)));
});

// ------------------------------------------------- les bancs de tirage, case par case

test("les « Je tente » : 6 calculs, 1 faux ; tout tombe ; au plus un de chaque genre rare ; jamais deux réponses égales à la suite", () => {
  CLES.forEach(cle => {
    assert.equal(CORE.tailleTentative(cle), 6, cle);
    assert.equal(CORE.fauxPermisTentative(cle), 1, cle);
    const cible = CORE.cibleTentative(cle);
    tentatives(cle).forEach(t => {
      assert.equal(t.length, 6);
      const axes = new Set(t.flatMap(c => CORE.axesDuJeTente(cle, c)));
      cible.axes.forEach(a => assert.ok(axes.has(a), `${cle} : ${a}`));
      CORE.RARES_TENTATIVE.forEach(rare => assert.ok(t.filter(rare).length <= 1, `${cle} : ${t.map(c => c.texte).join(" · ")}`));
      t.forEach((c, i) => { if (i) assert.notDeepEqual(CORE.casesAttendues(c), CORE.casesAttendues(t[i - 1]), `${cle} : ${t.map(x => x.texte).join(" · ")}`); });
    });
  });
});

test("les bancs regardent chaque case : aucune case à valeur constante, rien ne se recopie, sauf les cas nommés", () => {
  CLES.forEach(cle => {
    const parEcriture = new Map();
    tentatives(cle).flat().filter(CORE.enPlusieursCases).forEach(c => {
      const cle2 = `${c.forme}|${c.donnees.d}`;
      if (!parEcriture.has(cle2)) parEcriture.set(cle2, [new Set(), new Set()]);
      c.attendus.forEach((v, i) => parEcriture.get(cle2)[i].add(v));
      // La seconde case (le reste) n'est jamais écrite dans le calcul ;
      // la première ne l'est que dans le genre rare nommé (51/7 → 7).
      const nombres = espaces(c.texte).match(/\d+/g).map(Number);
      if (!CORE.recopieUneCase(c)) assert.ok(!nombres.includes(c.attendus[0]) || c.attendus[0] === nombres[0], `${cle} : ${c.texte}`);
    });
    // Par écriture et par diviseur : la première case varie ; la seconde aussi,
    // sauf les cas nommés — les demis et les paquets de 2 (reste 1, décision B),
    // le reste nul (0, c'est la sorte).
    parEcriture.forEach(([premiere, seconde], cle2) => {
      const [forme, d] = cle2.split("|");
      assert.ok(premiere.size > 1, `${cle} ${cle2} : la première case varie`);
      if (forme !== "reste-nul" && d !== "2") assert.ok(seconde.size > 1, `${cle} ${cle2} : la seconde case varie`);
    });
  });
});

test("règle 23 : les exemples de la leçon ne reviennent pas au « Je tente »", () => {
  const sacs = {"F5-1": ["17|5|5|3|2", "11|4|4|2|3", "23|6|6|3|5"], "M11-1": ["17|3|5|2", "23|4|5|3"], "M11-2": ["46|6|7|4", "51|8|6|3"]};
  Object.entries(sacs).forEach(([cle, interdits]) => {
    const est = CORE.exempleDeLecon(cle);
    tentatives(cle, 200).flat().forEach(c => assert.ok(!est(c), `${cle} : ${c.texte}`));
    assert.ok(interdits.length);
  });
  // (Le calcul de J'écris de la leçon, en deux cases, est bien repéré.)
  assert.equal(CORE.exempleDeLecon("F5-1")(CORE.niveauDe("F5-1").niveau.apprends.calculs.ecris), true);
});

test("J'apprends : jamais deux calculs de suite dont la première case se recopie, sans défaire la montée", () => {
  // (Dans la montée du plus facile au plus dur — les premiers calculs, règle
  // du lot C1 —, deux peuvent rester de suite quand rien ne peut s'intercaler
  // sans la défaire : « 11 = □ × 3 + □ » puis « 4 = □ × 2 + □ ». Ailleurs, jamais.)
  let vus = 0;
  let deSuite = 0;
  let total = 0;
  CLES.forEach(cle => series(cle, 100).forEach(s => {
    total += 1;
    s.forEach((c, i) => {
      if (CORE.recopieUneCase(c)) vus += 1;
      if (!i || !(CORE.recopieUneCase(c) && CORE.recopieUneCase(s[i - 1]))) return;
      deSuite += 1;
      assert.ok(i < (s.fenetre || 9), `${cle} : ${s[i - 1].texte} puis ${c.texte}, après la montée`);
    });
  }));
  assert.ok(vus > 100, "ils restent dans les séries");
  assert.ok(deSuite / total < .15, `${deSuite} sur ${total} séries`);
});

// ------------------------------------------------- J'apprends : une case à la fois

test("J'apprends, avec le dessin : le multiple, l'entier (le quotient), puis la ligne du calcul — une case à la fois", () => {
  // (Correctif 5e-A, choix de Gwenaël du 02/12 : quand ça tombe juste, pas d'étape du multiple — le test du lot 5e-A
  // le vérifie ; ici, les calculs avec un reste.)
  CLES.forEach(cle => series(cle, 20).flat().filter(CORE.enPlusieursCases).filter(c => !(c.module === "M11" && c.donnees.r === 0)).forEach(c => {
    const e = CORE.dessinAEtapesDe(c);
    assert.ok(e, `${cle} : ${c.texte}`);
    assert.equal(e.etapes.length, 3, c.texte);
    const [m, q, fin] = e.etapes;
    const {d} = c.donnees;
    const a = c.module === "F5" ? c.donnees.a : c.donnees.n;
    assert.equal(espaces(m.texte), `Dans la table de ${d}, juste avant ${a} : □`);
    assert.equal(m.reponse, c.attendus[0] * d);
    assert.equal(q.reponse, c.attendus[0]);
    assert.equal((q.texte.match(/□/g) || []).length, 1);
    assert.equal(fin.texte, c.texte);
    assert.equal(fin.prerempli, String(c.attendus[0]), "l'entier trouvé est déjà écrit : on tape le reste");
    assert.deepEqual(fin.attendus, c.attendus);
    // Aucune étape n'écrit une réponse que l'étape suivante demande (sauf
    // la recopie nommée : 51/7, la table de 7).
    if (!CORE.recopieUneCase(c)) assert.ok(!espaces(m.texte).match(/\d+/g).map(Number).includes(q.reponse), c.texte);
    assert.ok(!espaces(q.texte).match(/\d+/g).map(Number).includes(c.attendus[1]) || c.attendus[1] === c.attendus[0] * d, c.texte);
    assert.equal(e.dessins.length, 4);
    // Des bandes à toucher seulement pour « Entier et reste » (F5-1), comme
    // dans son ancienne leçon (23/12/2026 : aucune aide supprimée).
    const bandes = CORE.manipulationDe(c);
    if (cle === "F5-1") assert.ok(!bandes || bandes.outil === "bandes", c.texte);
    else assert.equal(bandes, null, c.texte);
  }));
});

test("J'écris : la leçon et les calculs tirés passent par le multiple, l'entier, puis le reste", () => {
  const lecon = CORE.niveauDe("F5-1").niveau.apprends.ecris;
  assert.deepEqual(lecon.etapes.map(e => [espaces(e.texte), e.reponse]),
    [["Dans la table de 6, juste avant 23 : □", 18], ["18/6 = □", 3], ["23/6 − 18/6 = □/6", 5]]);
  assert.equal(espaces(lecon.consigne), "23/6 = ? + ?/6");
  const m11 = CORE.niveauDe("M11-1").niveau.apprends.ecris;
  assert.deepEqual(m11.etapes.map(e => [espaces(e.texte), e.reponse]),
    [["Dans la table de 4, juste avant 23 : □", 20], ["20 = □ × 4", 5], ["23 − 20 = □", 3]]);
  // On te montre et Je représente gardent leur calcul à une case.
  assert.equal(espaces(CORE.niveauDe("F5-1").niveau.apprends.represente.texte), "11/4 = 2 + □/4");
  assert.equal(espaces(CORE.niveauDe("M11-1").niveau.apprends.represente.texte), "17 = 3 × 5 + □");
  ["F5-1", "M11-1", "M11-2"].forEach(cle => {
    for (let g = 1; g <= 40; g += 1) {
      const tire = CORE.ecrisTire(cle, {graine: g});
      assert.ok(tire, `${cle} ${g}`);
      assert.equal(tire.ecris.etapes.length, 3);
      assert.equal(tire.ecris.etapes[1].reponse, tire.calcul.attendus[0]);
      assert.equal(tire.ecris.etapes[2].reponse, tire.calcul.attendus[1]);
      assert.equal(espaces(tire.ecris.consigne), espaces(tire.calcul.texte).replace(/□/g, "?"));
    }
  });
});

// ------------------------------------------------- les messages, case par case

test("les messages : ce qui est juste, puis la case fausse ; les erreurs connues sur les deux cases", () => {
  const f5 = grande51();
  const v = e => CORE.lireReponseDe(f5, e);
  assert.equal(espaces(CORE.retourDeuxCases(f5, v("7/3"))), "L’entier est juste : 49/7 = 7. Le reste : 51/7 − 49/7 = 2/7.");
  assert.equal(espaces(CORE.retourDeuxCases(f5, v("6/2"))), "Le reste est juste. L’entier : 49/7 = 7.");
  assert.equal(espaces(CORE.retourDeuxCases(f5, v("6/3"))), "49/7 = 7, et il reste 2/7.");
  assert.equal(CORE.retourDeuxCases(f5, v("7/2")), "");
  assert.equal(CORE.diagnostiquer(f5, v("2/7"), "2/7").c, 1, "inversés");
  assert.equal(espaces(CORE.diagnostiquer(f5, v("2/7"), "2/7").texte), "Tu as inversé l’entier et le reste.");
  // (Lot G « C'est vrai, mais… », 14/12 : 6 + 9/7 = 51/7 est VRAI — refusé
  // sans compter, la page le dit ; le diagnostic, lu sur les cases, reste.)
  assert.equal(v("6/9"), null);
  assert.equal(espaces(CORE.refusDesCases(f5, "6/9")), "6 + 9/7 = 51/7, c’est vrai. Mais 9/7 est plus grand que 1 : on peut encore faire une unité.");
  assert.equal(espaces(CORE.diagnostiquer(f5, Object.freeze([6, 9]), "6/9").texte), "9/7, c’est plus qu’une unité : le reste est toujours plus petit que 7/7.");
  // (Un nombre seul n'a pas de sens pour un calcul à deux cases.)
  assert.equal(CORE.diagnostiquer(f5, 7), null);
  assert.equal(CORE.diagnostiquer(f5, Object.freeze([6, 9]), "6/9").c, 2, "un reste trop grand");
  assert.equal(CORE.diagnostiquer(f5, v("6/3"), "6/3"), null);
  const m11 = CORE.niveauDe("M11-1").niveau.composer(CORE.mulberry32(5), 400, []).find(x => espaces(x.texte) === "31 = □ × 4 + □");
  const w = e => CORE.lireReponseDe(m11, e);
  assert.equal(espaces(CORE.retourDeuxCases(m11, w("7/4"))), "Le quotient est juste : 7 × 4 = 28. Le reste : 31 − 28 = 3.");
  assert.equal(espaces(CORE.retourDeuxCases(m11, w("6/3"))), "Le reste est juste. Le quotient : 31 − 3 = 28, et 28 = 7 × 4.");
  assert.equal(CORE.diagnostiquer(m11, w("3/7"), "3/7").c, 3, "inversés");
  // (Lot G : 6 × 4 + 7 = 31 est vrai — refusé sans compter.)
  assert.equal(w("6/7"), null);
  assert.match(espaces(CORE.refusDesCases(m11, "6/7")), /^6 × 4 \+ 7 = 31, c’est vrai\. Mais 7 est plus grand que 4/);
  assert.equal(CORE.diagnostiquer(m11, Object.freeze([6, 7]), "6/7").c, 2, "un reste qui fait encore un paquet");
});

// ------------------------------------------------- les calculs ratés (lot V3)

test("les calculs ratés : la réponse en cases dans l'alphabet fermé, jamais un « + » ; relue dans son écriture", () => {
  let p = P.creerParcours();
  const f5 = grande51();
  const m11 = CORE.niveauDe("M11-1").niveau.composer(CORE.mulberry32(5), 400, []).find(x => espaces(x.texte) === "31 = □ × 4 + □");
  [[f5, "7/3"], [m11, "7/0"], [f5, ""]].forEach(([c, ecrit]) => {
    p = P.noterRate(p, {module: c.module, niveau: c.niveau, texte: c.texte, ecrit, attendue: CORE.ecrireReponse(c, c.reponse), activite: 1}, {aujourdhui: "2026-12-02"});
  });
  const lus = P.ratesDe(p.rates);
  assert.equal(lus.length, 3);
  const passe = lus.find(r => r.donnee === "");
  const division = lus.find(r => r.module === "M11");
  const decomposition = lus.find(r => r.module === "F5" && r.donnee);
  assert.deepEqual([decomposition.texte, decomposition.donnee, decomposition.attendue], [f5.texte, "7 + 3/7", "7 + 2/7"]);
  assert.deepEqual([division.donnee, division.attendue], ["7 × 4 + 0", "7 × 4 + 3"]);
  assert.equal(passe.donnee, "");
  // Ce qui part au serveur : des nombres seulement, dans les bornes d'avant.
  assert.ok(p.rates.every(n => Number.isInteger(n) && n >= 0 && n <= 999999));
  assert.match(SOURCES.page, /attendue: CORE\.ecrireReponse\(calcul, calcul\.reponse\)/, "la réponse rangée est celle des cases, « 7/2 »");
});

// ------------------------------------------------- la page, la page prof, les copies

test("la page : la saisie à plusieurs cases, la correction case par case, la ligne préremplie ; cache, copies prof", () => {
  const {page, prof, core, coreProf, parcours, parcoursProf, css} = SOURCES;
  assert.equal(core, coreProf, "la copie du moteur dans prof/ est identique");
  assert.equal(parcours, parcoursProf, "la copie de la progression dans prof/ est identique");
  assert.match(page, /const PARTIES = CORE\.PARTIES_CASES;/);
  assert.match(page, /CORE\.casesJustes\(calcul, state\.answer\)/);
  assert.match(page, /CORE\.retourDeuxCases\(question\.calcul, valeur\)/);
  assert.match(page, /state\.answer = `\$\{prerempli\}\/`;/);
  // Un reste de 0 n'est pas refusé comme un dénominateur nul.
  assert.match(page, /\(encadrement \|\| !CORE\.enPlusieursCases\(calcul\)\) && den !== "" && Number\(den\) === 0/);
  // Le bilan écrit les fractions à la française (défaut d'avant le lot).
  assert.match(page, /AIDES\.ecrireTexte\(donnee, lue, \{signes: true\}\)/);
  assert.match(css, /\.inline-answer\[data-partie\]\.is-wrong \{ border-style: dashed; \}/);
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261225-3`)));
  assert.match(page, /defi_calcul\.css\?v=20261225-6/);
  // La page prof : les exemples d'erreur à la française, « 3 et 3 », jamais « 3/3 ».
  assert.doesNotMatch(prof, /exemple\.texte\.replace\(\/□\/g, "\?"\)/);
  assert.match(prof, /CALCUL_CORE\.reponseLisible\(calcul, ecrite\)/);
});
