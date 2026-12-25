// Défi calcul — lot 3b « Chaque sorte annoncée » (13/11/2026).
// Les sortes qui changent la méthode sont annoncées ; les presque-doubles
// sont une sorte de « Sommes jusqu'à 20 », sur le rekenrek ; les fractions
// égales se dessinent jusqu'à 12 parts, puis « × 4 en haut et en bas » ;
// J'écris de la même sorte que la leçon ; les niveaux « par cœur » : À
// retenir avec son schéma, puis « Ma carte à apprendre » ; des cartes où
// tout ce que le niveau demande se lit.
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const espaces = t => String(t).replace(/[  ]/g, " ");
const tirage = (cle, graines = 40) => {
  const {niveau} = CORE.niveauDe(cle);
  const vus = new Map();
  for (let g = 1; g <= graines; g += 1) niveau.composer(CORE.mulberry32(g * 7919), 40, []).forEach(c => vus.set(c.cle, c));
  return [...vus.values()];
};

test("chaque sorte annoncée a sa phrase, et la sorte de la leçon n'est jamais annoncée", () => {
  const attendues = {
    // (Lot V2 : « + 10 » et les presque-doubles ont leur étoile, A1-2 et A1-7 —
    // la leçon les montre, plus rien à annoncer.)
    // (Lot C4a : les nombres en 5 sont partis d'A2-2 ; A3 compte en dizaines,
    // casse une centaine depuis une centaine ronde.)
    // (Lot K1b : au CP, A3-1 n'a que des dizaines ; les trois annonces d'avant
    // sont dans sa moitié du CE1, A3-5.)
    "A3-1": ["on soustrait des dizaines"],
    "A3-5": ["on ajoute des centaines", "on soustrait des dizaines", "on soustrait des centaines"],
    // (Lot « aides de la recherche » V8, 18/12 : A3-2 et A3-3 ne « cassent »
    // plus ; leurs soustractions ont une consigne à chaque calcul — testée
    // dans defi-calcul-aides-recherche.test.mjs —, plus d'annonce « Nouveau ».)
    "A3-4": ["on passe la dizaine de mille : je compte en milliers"],
    "D3-1": ["le résultat est plus petit que 1"],
    "M2-1": ["× 100, chaque chiffre glisse de 2 colonnes"], "M2-2": ["× 1 000, chaque chiffre glisse de 3 colonnes"],
    "D2-2": ["× 1 000"], "D2-3": ["× 1 000"], "D3-2": ["÷ 1 000"], "D3-3": ["÷ 100", "÷ 1 000"],
    "C3-1": ["un calcul de l’autre côté"],
    // (Lot 7e : F6-1 au programme du CE2, tout se dessine ; A10-1 arrive pile sur la dizaine.)
    // (Lot K1b : et sa moitié du CE1, A10-4, à 3 chiffres.)
    "A10-1": ["j’arrive pile sur la dizaine"], "A10-4": ["j’arrive pile sur la dizaine"],
    // (Correctif « programmes 2 » : le CM2 n'a plus que des égalités au-delà
    // de 20 parts — le schéma s'annonce au CM1, dans les deux sens.)
    "F6-2": ["trop de parts pour les dessiner : je multiplie", "trop de parts pour les dessiner : je divise"]
  };
  Object.entries(attendues).forEach(([cle, phrases]) => {
    const textes = new Set(tirage(cle).map(c => CORE.nouveauteDe(c, cle)).filter(Boolean).map(n => espaces(n.texte)));
    phrases.forEach(p => assert.ok([...textes].some(t => t.includes(p)), `${cle} : « ${p} » jamais annoncé (${[...textes].join(" | ")})`));
    [...textes].forEach(t => assert.match(t, /^Nouveau : .+\.$/, cle));
    const lecon = CORE.niveauDe(cle).niveau.apprends.calculs.montre;
    assert.equal(CORE.nouveauteDe(lecon, cle), null, `${cle} : la leçon montre une sorte annoncée`);
  });
  // Une sorte où seuls les nombres grandissent n'est pas annoncée.
  // (Lot K1b : A10-5, la moitié CE1 d'A10-2 ; A2-1 et A2-6, où seul l'écart grandit.)
  ["A5-2", "A10-2", "A10-5", "A2-1", "A2-6", "M7-1", "D2-1"].forEach(cle => tirage(cle, 5).forEach(c => assert.equal(CORE.nouveauteDe(c, cle), null, `${cle} ${c.texte}`)));
});

test("la page annonce une sorte nouvelle, même au premier calcul après la leçon, et fait revenir le dessin", async () => {
  const page = await readFile(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.match(page, /function nouveauteNouvelle\(serie, question\)/);
  // (Lot C3 : « À toi », après un exemple résolu, a déjà son annonce.)
  assert.match(page, /const sorteNouvelle = question\.aToi \? "" : nouveauteNouvelle\(serie, question\);\s*if \(question\.aToi\) nouveau = true;\s*else if \(sorteNouvelle\) \{\s*annonce\.textContent = sorteNouvelle;\s*annonce\.hidden = false;\s*nouveau = true;/);
  assert.match(page, /if \(lecon\) vues\.push\(lecon\);/);
});

// (Lot V2 : les presque-doubles ont leur étoile, « Doubles et presque-doubles » ;
// passer 10, la sienne, « Passer 10 avec 9 et 8 ».)
test("presque-doubles : une sorte de « Doubles et presque-doubles », 8 en haut, 7 en dessous", () => {
  // (Lot CP « Jusqu'à 20 » : 7 + 4 et 7 + 5 passent dans « Passer 10 avec 7 et 6 » — leur sorte garde
  // son numéro (SORTES_FIGEES), vide : sortesDe ne la montre plus. « Passer 10 avec 7 et 6 » : ce qui
  // reste après 10, 1 ou bien 2 ou 3.)
  assert.deepEqual(CORE.sortesDe("A1-7").map(s => s.nom), ["un double", "les deux nombres se suivent"]);
  assert.ok(tirage("A1-7").every(c => CORE.sorteDe(c) < 2), "la 3e sorte d'A1-7 est vide");
  assert.deepEqual(CORE.sortesDe("A1-9").map(s => s.nom), ["10 et 1", "10 et 2, 10 et 3"]);
  const calcul = tirage("A1-7").find(c => espaces(c.texte) === "8 + 7 = □");
  assert.ok(calcul);
  assert.equal(CORE.sorteDe(calcul), 1);
  const perles = CORE.manipulationDe(calcul);
  assert.deepEqual([...perles.rangees], [8, 7]);
  assert.deepEqual([...perles.gestes], []);
  assert.match(espaces(perles.traces[0].attente), /^7 \+ 7 \+ 1 = …$/);
  const aide = CORE.aideDe(calcul);
  assert.equal(aide.outil, "presque-double");
  assert.equal(aide.plus, 0, "la perle en plus sur la rangée du 8");
  assert.match(espaces(AIDES.dessinerImage(aide)), /7 \+ 7 \+ 1 = \?/);
  assert.match(espaces(AIDES.dessinerImage(CORE.imageDe(calcul))), /8 \+ 7 = 7 \+ 7 \+ 1 = 15/);
  // La leçon des presque-doubles montre 8 + 7 ; celle de « Passer 10 », 8 + 5.
  const d = CORE.niveauDe("A1-7").niveau.apprends;
  assert.equal(espaces(d.exemple.texte), "8 + 7");
  assert.match(espaces(d.bilan), /7 \+ 8 = 7 \+ 7 \+ 1 = 15\.$/);
  const a = CORE.niveauDe("A1-8").niveau.apprends;
  assert.equal(espaces(a.exemple.texte), "8 + 5");
  assert.match(espaces(a.bilan), /8 \+ 5 = 8 \+ 2 \+ 3 = 13\.$/);
  assert.equal(a.autre, undefined);
  // Passer 10 : la rangée finie s'entoure (seulement dans A1).
  assert.equal(a.manipule.entourerDix, true);
  assert.equal(CORE.niveauDe("A10-2").niveau.apprends.manipule.entourerDix, false);
});

test("fractions égales : le dessin jusqu'à 12 parts, puis les deux flèches", () => {
  ["F6-1", "F6-3", "F6-4"].forEach(cle => {
    const a = CORE.niveauDe(cle).niveau.apprends;
    const montre = a.calculs.montre;
    // (Correctif « programmes 2 » : au CM2, la leçon dépasse 20 parts — sa
    // barre en a 24 ou 21, au plus 30.)
    assert.ok(Math.ceil(montre.donnees.a / montre.donnees.d) * montre.donnees.k * montre.donnees.d <= (cle === "F6-1" ? 12 : 30), `${cle} : la leçon a trop de parts`);
    // (Lot C4d, règle des 12 parts choisie par Gwenaël le 25/11 : au CM2,
    // la leçon passe aussi aux flèches — À retenir et Je représente.)
    assert.equal(a.image.outil, cle === "F6-1" ? "barre-droite" : "fois-fraction", cle);
    assert.equal(a.represente.outil, cle === "F6-1" ? "barre-droite" : "fois-fraction", cle);
    // Lot 7e : F6-1 (programme du CE2) n'a plus que 12 parts au plus — J'écris sur les bandes.
    assert.ok(a.ecris.dessins.every(d => d.outil === (cle === "F6-1" ? "barre-droite" : "fois-fraction")), `${cle} : J'écris sur le calcul`);
    tirage(cle, 10).forEach(c => {
      const parts = Math.max(1, Math.ceil(c.donnees.a / c.donnees.d - 1e-9)) * c.donnees.k * c.donnees.d;
      assert.equal(CORE.aideDe(c).outil, parts > 12 ? "fois-fraction" : "barre-droite", `${cle} ${c.texte}`);
      if (parts > 12) assert.equal(CORE.manipulationDe(c), null, `${cle} ${c.texte} : pas de bandes au-delà de 12 parts`);
    });
  });
  assert.equal(espaces(CORE.niveauDe("F6-3").niveau.apprends.ecris.consigne), "10/25 = (10 ÷ 5)/(25 ÷ 5)");
  // Le dessin : « × ? » avant, « × 4 » une fois trouvé, la case « ? ».
  const svg = espaces(AIDES.foisFraction({op: "×", k: 4, gauche: [3, 5], droite: [12, 20], cache: "dn", montre: false, haut: false, bas: true}));
  assert.match(svg, />× \?</);
  assert.match(svg, />× 4</);
  assert.doesNotMatch(svg, />12</);
});

test("une fraction écrite entre parenthèses s'écrit sans elles, sur la barre", async () => {
  const aides = await readFile(new URL("../outils/calcul_mental/defi_calcul_aides.js", import.meta.url), "utf8");
  const motif = /const MOTIF_FRACTION = (\/.+\/g);/.exec(aides);
  assert.ok(motif);
  const re = eval(motif[1]);
  const m = [..."3/5 = (3 × 4)/(5 × 4)".matchAll(re)].map(x => [x[1], x[2]]);
  assert.deepEqual(m, [["3", "5"], ["(3 × 4)", "(5 × 4)"]]);
  assert.match(aides, /num\.textContent = insecable\(sansParentheses\(m\[1\]\)\)/);
});

test("J'écris de la même sorte que la leçon : demis et quarts, × 100, ÷ 10, millièmes", () => {
  ["F2-1", "D2-3", "D3-3", "D4-2", "F6-3", "F6-4"].forEach(cle => {
    const {montre, ecris} = CORE.niveauDe(cle).niveau.apprends.calculs;
    assert.equal(CORE.sorteDansNiveau(cle, ecris), CORE.sorteDansNiveau(cle, montre), `${cle} : ${espaces(ecris.texte)}`);
  });
});

test("niveaux « par cœur » : À retenir avec son schéma, puis « Ma carte à apprendre »", async () => {
  const page = await readFile(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.match(page, /"Ma carte à apprendre →"/);
  assert.match(page, /"Je la note dans mon cahier et je l’apprends par cœur\."/);
  ["A1-1", "A1-2", "A1-3", "A2-1", "A2-2", "M1-1", "M1-2", "M4-1", "M4-2", "M5-1", "F2-1", "F2-2", "F1-1", "F1-2", "F1-3"].forEach(cle => {
    const schema = CORE.schemaParCoeur(CORE.niveauDe(cle).niveau.apprends);
    assert.ok(schema, cle);
    assert.ok(AIDES.dessinerImage(schema).startsWith("<svg"), cle);
  });
  // (Lot C3 : 12, plus 17. Lot K1b : au CP, M1-1 montre 7 et encore 7 ; « Doubles de 11 à 20 », M1-7, garde 12.)
  assert.deepEqual([...CORE.schemaParCoeur(CORE.niveauDe("M1-1").niveau.apprends).rangees], [7, 7]);
  assert.deepEqual([...CORE.schemaParCoeur(CORE.niveauDe("M1-7").niveau.apprends).rangees], [10, 2, 10, 2]);
  ["M1-7", "M1-8"].forEach(cle => assert.ok(AIDES.dessinerImage(CORE.schemaParCoeur(CORE.niveauDe(cle).niveau.apprends)).startsWith("<svg"), cle));
  assert.deepEqual(CORE.schemaParCoeur(CORE.niveauDe("A2-2").niveau.apprends).paires.map(p => [...p]), [[40, 60]]);
});

test("les cartes « par cœur » : tout ce que le niveau demande s'y lit", () => {
  const cellules = cle => CORE.carteParCoeur(cle).blocs.flatMap(b => (b.table || []).flat().map(v => (v && typeof v === "object" ? v.texte : v)));
  const lignes = cle => CORE.carteParCoeur(cle).blocs.flatMap(b => b.liste || []).map(espaces);
  // (Lot V2 « les étoiles coupées » : une carte par étoile du CP.)
  // Sommes jusqu'à 5 : la table de 1 à 4. (Lot « réparations de l'audit » :
  // plus de « + 0 » dans l'étoile, ni sur sa carte.)
  const a11 = CORE.carteParCoeur("A1-1").blocs.find(b => b.table).table;
  assert.deepEqual(a11[0], ["+", 1, 2, 3, 4]);
  assert.equal(a11[1][1], 2, "1 + 1");
  assert.equal(a11[3][2], 5, "3 + 2");
  assert.equal(a11[4][3], "", "4 + 3 n'est pas jusqu'à 5");
  assert.deepEqual(lignes("A1-4"), ["5 = 4 + 1 = 3 + 2", "6 = 5 + 1 = 4 + 2 = 3 + 3", "7 = 6 + 1 = 5 + 2 = 4 + 3"]);
  assert.deepEqual(lignes("A1-5"), ["6 = 5 + 1 = 4 + 2 = 3 + 3", "7 = 6 + 1 = 5 + 2 = 4 + 3", "8 = 7 + 1 = 6 + 2 = 5 + 3 = 4 + 4", "9 = 8 + 1 = 7 + 2 = 6 + 3 = 5 + 4"]);
  assert.ok(lignes("A1-6").includes("3 + 7 = 10"));
  assert.deepEqual(lignes("A1-2").slice(-1), ["10 + 10 = 20"]);
  assert.ok(lignes("A1-7").includes("8 + 7 = 15") && lignes("A1-7").includes("7 + 6 = 13"));
  assert.ok(!lignes("A1-7").includes("7 + 5 = 12") && !lignes("A1-7").includes("7 + 4 = 11"), "lot CP « Jusqu'à 20 » : 7 + 4 et 7 + 5 sont dans « Passer 10 avec 7 et 6 »");
  assert.deepEqual(CORE.carteParCoeur("A1-9").blocs[0].table, [["+", 4, 5, 6], [7, 11, 12, 13], [6, "", 11, ""]]);
  assert.deepEqual(CORE.carteParCoeur("A1-8").blocs[0].table[0], ["+", 2, 3, 4, 5, 6, 7]);
  assert.equal(CORE.carteParCoeur("A1-3"), null);
  // (Lot V2 : « Tables de 2 à 5 » et « Toutes les tables », des procédures, sans carte.)
  ["M4-1", "M4-2"].forEach(cle => assert.equal(CORE.carteParCoeur(cle), null, cle));
  // (Lot « J'apprends des tables » : chaque base a sa carte — chacun de ses faits s'y lit, dans un sens ou dans l'autre.)
  ["M4-3", "M4-4", "M4-5", "M4-6", "M4-7", "M4-8"].forEach(cle => {
    const lu = new Set(lignes(cle).flatMap(l => l.split(" = ").slice(0, -1)));
    const vus = new Set();
    for (let g = 1; g <= 30; g += 1) CORE.genererSerie(cle, {graine: g, total: 20}).forEach(c => vus.add(c));
    [...vus].filter(c => c.donnees.p !== 0).forEach(c => {
      const {a, b} = c.donnees;
      assert.ok(lu.has(`${a} × ${b}`) || lu.has(`${b} × ${a}`), `${cle} : ${a} × ${b} sur la carte`);
    });
  });
  assert.ok(cellules("M5-2").includes(75), "3 × 25");
  assert.ok(lignes("F2-2").includes("3/4 + 3/4 = 6/4 = 3/2"));
  assert.ok(lignes("F1-2").some(l => l.includes("750/1 000")));
  assert.ok(lignes("F1-2").includes("4/2 = 2"));
  assert.ok(lignes("F1-3").includes("2/5 = 4/10 = 0,4"));
});
