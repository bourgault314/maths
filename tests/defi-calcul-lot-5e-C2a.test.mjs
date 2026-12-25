// Lot 5e-C2a de Défi calcul (03/12/2026) : l'étoile « Équations : 𝑥 + b = c
// et a𝑥 = c » (E1-1), au bout de « La lettre et les équations » de « La
// 5e » (carte v3 du collège), dans la première place du module E1 réservé
// par le lot 5e-A : aucune donnée d'élève ne change. Les aides choisies par
// Gwenaël le 03/12 (planche « planche-5e-C2-1 ») : le schéma en barres
// pendant le calcul ; SPLAT! pas à pas dans la leçon et J'écris (la vraie
// tache, les jetons enlevés hachurés, une barre entre les deux plateaux) ;
// les deux côtés « ÷ 4 » pour la solution en fraction ; SPLAT! et les
// jetons des relatifs pour la solution négative. Et le 𝑥 rond : la police
// SplatLettres chargée par Défi calcul, ÉquaBarre et la page du professeur.
// Les bancs de tirage des règles de construction (partie 4).
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync, existsSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
// (Lot « les manques du collège » : dix étoiles neuves glissées dans les lignes du CM2 à la 4e ; l'ordre d'avant se lit sans elles.)
const MANQUES = new Set(["N2-1", "N1-1", "N2-2", "P7-1", "F11-4", "M15-1", "N1-2", "N1-3", "P7-2", "N1-4"]);
// (Lot « la seconde complète » : les sept étoiles neuves de la seconde, au bout, se lisent à part.)
const NEUVES_2DE = new Set(["X9-3", "E2-5", "L3-3", "G1-1", "G1-2", "G1-3", "G1-4"]);
const sansManques = ordre => ordre.filter(cle => !CORE.NEUVES_EM.includes(cle) && !CORE.NEUVES_MO.includes(cle) && !CORE.NEUVES_PB.includes(cle) && !MANQUES.has(cle) && !NEUVES_2DE.has(cle));
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");

const CLE = "E1-1";
const TIRAGES = 300;
const FORMES = ["e-plus", "e-plus-ech", "e-fois", "e-fois-ech", "e-frac", "e-neg"];
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const lire = t => Number(String(t).replace(/ /g, "").replace(",", ".").replace("−", "-"));
// Les nombres écrits de l'équation (« 4𝑥 = 28 » compte 4 et 28).
const nombresEnonce = c => (espaces(c.texte).split(" ; ")[0].match(/\d+/g) || []).map(lire);
const reponseLue = c => (c.ecrite || String(c.reponse));
const tenter = (g, essai = 0) => CORE.genererTentative(CLE, {graine: g, essai, base: g * 7 + 3});
const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
const lireFichier = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
function trouver(forme) {
  for (let g = 1; g <= 200; g += 1) {
    const c = tenter(g).find(x => x.forme === forme);
    if (c) return c;
  }
  throw new Error(forme);
}

test("E1-1 construite dans la première place réservée de E1, rien ne change dans les données", () => {
  const fiche = CORE.moduleDe("E1");
  assert.ok(fiche && fiche.construit, "E1 construit");
  assert.equal(fiche.niveaux.length, 6); // (lot 4e-B2 : E1-2 et E1-3 dans les places suivantes) // (lot 3e-B : E1-4, E1-5, E1-6)
  assert.equal(fiche.enReserve || 0, 0); // (lot 3e-B : plus rien en réserve)
  assert.equal(fiche.niveaux.length + (fiche.enReserve || 0), P.NIVEAUX.E1, "la taille de la progression ne bouge pas");
  const {niveau} = CORE.niveauDe(CLE);
  assert.equal(niveau.palier, 7, "la 5e");
  assert.equal(niveau.type, "P");
  assert.equal(espaces(niveau.nom), "Équations : 𝑥 + 7 = 5 et 3𝑥 = 18");
  assert.equal(CORE.VERSION_CARTE, 36, /* (lot « les manques du collège ») */ "VERSION_CARTE ne bouge pas");
  assert.match(lireFichier("outils/calcul_mental/defi_calcul_mon_parcours.js"), /const VERSION = 36;/ /* (lot « les manques du collège ») */, "la version de la progression ne bouge pas");
  assert.deepEqual(P.CODES.slice(0, 103).slice(-29, -23) /* (lot « la première » : sept codes de plus au bout) */, ["D16", "E1", "L1", "L2", "F15", "M14"], "l’ordre des modules ne bouge pas"); /* (lot « la seconde complète » : G1 au bout) */ // (lot « les manques du collège » : N1, N2, P7, M15 au bout) // (lot CP « Jusqu’à 20 » : sept modules neufs après M14 ; lot « corrections de la 3e » : quatre de plus)
  // (Le calcul littéral : au lot 5e-C2b, construit.)
  assert.ok(CORE.moduleDe("L2").construit);
});

test("au bout de « La lettre et les équations » ; la 5e a vingt-cinq étoiles, cachée par défaut", () => {
  const lignes = CORE.LIGNES[7];
  assert.deepEqual([...lignes[5][1]], ["L1-1", "L1-2", CLE, "E4-1", "E4-2", "L2-1", "L2-2", "L2-3"]); // (lot 5e-C2b : le calcul littéral au bout)
  assert.equal(sansManques(CORE.ORDRE)[sansManques(CORE.ORDRE).length - 101] /* (lot « la première », C : sept de plus au bout) */ /* (lot « la première », B : huit de plus au bout) */ /* (lot « la première » : neuf de plus) */, CLE); /* (lot « la seconde » : seize étoiles de plus au bout) */ /* (lot 3e-B : treize étoiles de plus au bout) */ /* (lot 3e-A : sept étoiles de plus au bout) */ /* (lot « compléter le cycle 4 » : deux étoiles de plus au bout) */ /* (lot 4e-B2 : onze étoiles et six morceaux de plus au bout) */ // (lot 4e-B1 : huit étoiles et dix morceaux de plus au bout) // (lot 4e-A1 : les cinq de la 4e après ; lot 4e-A2 : sept de plus) // (lot 5e-C2b : le calcul littéral après) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  const carte = CORE.carte();
  const etages = palier => P.carteEleve(P.creerParcours(), carte, {aujourdhui: "2026-12-03", palier}).etages;
  assert.ok(!etages(6).some(e => e.etage === 7), "réglé sur la 6e : pas de 5e");
  assert.equal(etages(7).find(e => e.etage === 7).total, 38); // (lot « les manques du collège » : trois de plus) // (lot 5e-C2b : trois de plus)
  assert.equal(P.reglagesParDefaut().palier, 11, "lot « le jour validé » : le défaut est la 5e ; lot « ouvrir la 4e » : la 4e"); // (lot « ajouts de la 3e » : la 3e ouverte, 9 par défaut) (lot « un seul ? dans les flèches » : la seconde ouverte, 10 par défaut)
});

test("les touches : la touche « − » pour toute l'étoile (la solution négative), jamais la virgule", () => {
  for (let g = 1; g <= 30; g += 1) tenter(g).forEach(c => {
    assert.equal(CORE.signeDuTexte("E1", c.texte, 1), true, c.texte);
    assert.equal(CORE.virguleDuTexte("E1", c.texte, 1), false, c.texte);
  });
  // (Les étoiles d'avant de la ligne n'ont toujours pas de « − ».)
  assert.equal(CORE.signeDuTexte("L1", "Pour 𝑥 = 4\u00a0: 3𝑥 + 2 = □", 1), false);
});

test("bancs de tirage : quatre sortes et six écritures tombent, pas de recopie, pas deux réponses égales à la suite, pas de blocs, premier calcul variable", () => {
  const sortes = CORE.sortesDe(CLE).map(s => s.n);
  assert.deepEqual(CORE.sortesDe(CLE).map(s => espaces(s.nom)), ["𝑥 + b = c", "a𝑥 = c", "une solution en fraction", "une solution négative"]);
  const premiers = new Map();
  for (let g = 1; g <= TIRAGES; g += 1) {
    const t = tenter(g);
    assert.ok(t.length >= 6, `${t.length} calculs`);
    const vues = new Set(t.map(c => CORE.sorteDe(c)));
    sortes.forEach(n => assert.ok(vues.has(n), `graine ${g} : la sorte ${n} tombe`));
    const formes = new Set(t.map(c => c.forme));
    FORMES.forEach(forme => assert.ok(formes.has(forme), `graine ${g} : l'écriture ${forme} tombe`));
    assert.equal(new Set(t.map(c => espaces(c.texte))).size, t.length, `graine ${g} : jamais deux fois le même calcul`);
    t.forEach((c, i) => {
      assert.match(espaces(c.texte), /^.+ = .+ ; 𝑥 = □(\/□)?$/, c.texte);
      // Ni la réponse, ni son opposé, dans l'équation (règles 16 et 26).
      assert.ok(!nombresEnonce(c).some(x => Math.abs(x - Math.abs(c.reponse)) < 1e-9), `${c.texte} → ${c.reponse} se recopie`);
      assert.ok(Number.isFinite(c.reponse) && c.reponse !== 0, c.texte);
      if (i > 0) assert.notEqual(reponseLue(c), reponseLue(t[i - 1]), `graine ${g} : deux réponses égales à la suite`);
      if (i > 1) assert.ok(!(CORE.sorteDe(c) === CORE.sorteDe(t[i - 1]) && CORE.sorteDe(c) === CORE.sorteDe(t[i - 2])), `graine ${g} : trois calculs de la même sorte à la suite`);
      assert.ok(!espaces(c.texte).includes("69") && !reponseLue(c).includes("69"), c.texte);
    });
    premiers.set(t[0].texte, (premiers.get(t[0].texte) || 0) + 1);
  }
  const plus = Math.max(...premiers.values());
  assert.ok(plus <= TIRAGES * 0.1, `le premier calcul change (${plus} fois le même)`);
});

test("les nombres : 𝑥 + b sans dizaine entière, a𝑥 dans les tables, la fraction irréductible plus petite que 4, le négatif de −1 à −9", () => {
  for (let g = 1; g <= 150; g += 1) tenter(g).forEach(c => {
    const {a, b, c: cc, x} = c.e1;
    if (c.forme === "e-plus" || c.forme === "e-plus-ech") {
      assert.ok(b % 10 !== 0 && cc <= 60 && x >= 3 && Number.isInteger(x), c.texte);
    } else if (c.forme === "e-fois" || c.forme === "e-fois-ech") {
      assert.ok(a >= 2 && a <= 9 && x >= 2 && x <= 12 && x !== 10 && Number.isInteger(x), c.texte);
    } else if (c.forme === "e-frac") {
      assert.ok(cc % a !== 0 && pgcd(a, cc) === 1 && cc >= 2 && cc / a < 4, c.texte);
      assert.equal(c.ecrite, `${cc}/${a}`);
      assert.ok(CORE.estJuste(c, CORE.lireReponse(c.ecrite), c.ecrite));
      const double = `${2 * cc}/${2 * a}`;
      assert.ok(CORE.estJuste(c, CORE.lireReponse(double), double), `${double} est juste`);
      assert.ok(!CORE.estJuste(c, CORE.lireReponse(`${a}/${cc}`), `${a}/${cc}`), "la fraction à l'envers est fausse");
    } else {
      assert.ok(x <= -1 && x >= -9 && cc >= 1 && b <= 15, c.texte);
    }
  });
});

test("aucune écriture dont la réponse ne change jamais ; aucun calcul commun avec les deux étoiles de la lettre", () => {
  const parForme = new Map();
  for (let g = 1; g <= 100; g += 1) tenter(g).forEach(c => {
    if (!parForme.has(c.forme)) parForme.set(c.forme, new Set());
    parForme.get(c.forme).add(reponseLue(c));
  });
  parForme.forEach((reponses, forme) => assert.ok(reponses.size >= 6, `${forme} : ${[...reponses].join(", ")}`));
  const autres = new Set();
  ["L1-1", "L1-2"].forEach(cle => { for (let g = 1; g <= 100; g += 1) CORE.genererTentative(cle, {graine: g}).forEach(c => autres.add(espaces(c.texte))); });
  for (let g = 1; g <= 100; g += 1) tenter(g).forEach(c => assert.ok(!autres.has(espaces(c.texte)), c.texte));
});

test("les erreurs connues : l'opération à l'envers, la fraction à l'envers, le signe oublié ; aucune ne tombe sur la bonne réponse", () => {
  ["e-plus", "e-plus-ech", "e-fois", "e-fois-ech", "e-neg"].forEach(forme => {
    const c = trouver(forme);
    assert.equal(CORE.diagnostiquer(c, c.donnees.envers).c, 1, `${c.texte} : ${c.donnees.envers}`);
  });
  const f = trouver("e-frac");
  assert.equal(CORE.diagnostiquer(f, f.donnees.renverse).c, 2, f.texte);
  const n = trouver("e-neg");
  assert.equal(CORE.diagnostiquer(n, n.donnees.oubli).c, 3, n.texte);
  assert.ok(espaces(CORE.diagnostiquer(n, n.donnees.oubli).texte).includes("négatif"));
  for (let g = 1; g <= 40; g += 1) tenter(g).forEach(c => assert.equal(CORE.diagnostiquer(c, c.reponse), null, c.texte));
  // Les nombres qui donnent chaque erreur sont positifs (la page du
  // professeur cherche ses exemples parmi eux).
  for (let g = 1; g <= 40; g += 1) tenter(g).forEach(c => {
    ["envers", "renverse", "oubli"].forEach(k => {
      if (c.donnees[k] !== undefined) assert.ok(c.donnees[k] > 0, `${c.texte} : ${k}`);
    });
  });
});

test("la leçon : « On te montre » SPLAT! à étapes (𝑥 + 7 = 12), J'écris SPLAT! (4𝑥 = 28) ; deux lignes, un dessin de la même taille", () => {
  const lecon = CORE.niveauDe(CLE).niveau.apprends;
  assert.ok(!/undefined|NaN/.test(JSON.stringify(lecon)), "rien d'indéfini");
  assert.equal(espaces(lecon.represente.texte), "𝑥 + 7 = 12 ; 𝑥 = □");
  assert.deepEqual(lecon.represente.etapes.map(e => [espaces(e.texte), e.reponse]), [["12 = 7 + □", 5], ["𝑥 + 7 = 12 ; 𝑥 = □", 5]]);
  assert.equal(espaces(lecon.ecris.consigne), "4𝑥 = 28");
  // (La ligne du but : l'équation, sans la réponse — test relecture-1, GARDEES.)
  assert.deepEqual(lecon.ecris.etapes.map(e => [espaces(e.texte), e.reponse]), [["28 = 4 × □", 7], ["4𝑥 = 28 ; 𝑥 = □", 7]]);
  [lecon.represente, lecon.ecris].forEach(temps => {
    assert.equal(temps.dessins.length, temps.etapes.length + 1, "un dessin par étape");
    const boites = temps.dessins.map(d => /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(AIDES.dessinerImage(d)).slice(1).join("×"));
    assert.equal(new Set(boites).size, 1, `la même taille du début à la fin (${boites.join(", ")})`);
    temps.dessins.forEach(d => {
      assert.equal(d.outil, "equation");
      assert.equal(d.sorte, "splat");
    });
  });
  // La tache est celle de SPLAT! Équations ; les jetons enlevés sont hachurés.
  const svg = AIDES.dessinerImage(lecon.represente.dessins[1]);
  assert.ok(svg.includes('fill="#000" stroke="rgba(0,0,0,0.18)" stroke-width="5"'), "la vraie tache");
  assert.ok(/fill="url\(#dc-hachure-\d+\)"/.test(svg), "le 7 enlevé est hachuré");
  assert.ok(!/<line[^>]*stroke="#c62828"/.test(svg), "jamais barré");
  assert.ok(svg.includes(">𝑥<"), "la tache porte le 𝑥 rond");
  // Les calculs de la leçon ne reviennent pas au « Je tente ».
  const vus = [lecon.calculs.montre.texte, lecon.calculs.ecris.texte].map(espaces);
  for (let g = 1; g <= 100; g += 1) tenter(g).forEach(c => assert.ok(!vus.includes(espaces(c.texte)), c.texte));
});

test("J'écris tiré : SPLAT! sur un autre calcul de la même écriture ; la fraction, le calcul seul ; la solution négative avec les relatifs", () => {
  for (let g = 1; g <= 30; g += 1) {
    const tire = CORE.ecrisTire(CLE, {graine: g});
    assert.ok(tire, "J'écris tiré");
    assert.equal(tire.calcul.forme, "e-fois");
    assert.equal(tire.ecris.etapes.length, 2, "deux lignes");
    assert.ok(Math.abs(tire.ecris.etapes[1].reponse - tire.calcul.reponse) < 1e-9);
    assert.equal(tire.ecris.dessins.length, 3);
    assert.ok(!espaces(tire.ecris.consigne).split(" = ").slice(1).some(m => m.trim() === String(tire.calcul.reponse)), tire.ecris.consigne);
  }
  const f = trouver("e-frac");
  const ef = CORE.ecrisDuCalcul(CLE, f);
  assert.equal(ef.etapes.length, 1, "la fraction : une ligne");
  assert.equal(espaces(ef.consigne), espaces(f.e1.eq));
  assert.equal(ef.etapes[0].ecrite, f.ecrite);
  const n = trouver("e-neg");
  const en = CORE.ecrisDuCalcul(CLE, n);
  assert.equal(espaces(en.etapes[0].texte), `${n.e1.c} + (−${n.e1.b}) = □`);
  assert.ok(en.dessins.every(d => d.rel), "les jetons des relatifs");
});

test("« Un exemple » : chaque écriture que la leçon ne montre pas a sa phrase", () => {
  const montrees = CORE.niveauDe(CLE).niveau.apprends.calculs;
  FORMES.filter(forme => ![montrees.montre.forme, montrees.ecris.forme].includes(forme)).forEach(forme => {
    const c = trouver(forme);
    const m = CORE.methodeExemple(c);
    assert.ok(m && m.length > 10 && m.endsWith("."), `${forme} : ${m}`);
    assert.ok(!/undefined|NaN/.test(m), m);
  });
});

test("les dessins : la barre (𝑥 + b, a𝑥, les côtés échangés), les deux côtés (la fraction), SPLAT! des relatifs (le négatif) ; l'aide cache la réponse, la correction la montre", () => {
  const sorte = {"e-plus": "barre", "e-plus-ech": "barre", "e-fois": "barre", "e-fois-ech": "barre", "e-frac": "cotes", "e-neg": "splat"};
  for (let g = 1; g <= 60; g += 1) tenter(g).forEach(c => {
    const aide = CORE.aideDe(c);
    const image = CORE.imageDe(c);
    assert.equal(aide.outil, "equation");
    assert.equal(aide.sorte, sorte[c.forme], c.texte);
    const svgAide = AIDES.dessinerImage(aide);
    const svgImage = AIDES.dessinerImage(image);
    [svgAide, svgImage].forEach(svg => {
      assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
      assert.ok(!/undefined|NaN|null/.test(svg), `${c.texte} : ${svg.slice(0, 200)}`);
    });
    const textesAide = [...espaces(svgAide).matchAll(/>([^<]+)</g)].map(m => m[1].trim());
    const textesImage = [...espaces(svgImage).matchAll(/>([^<]+)</g)].map(m => m[1].trim());
    assert.ok(textesAide.some(t => t.endsWith("?")), `${c.texte} : l'aide a son « ? »`);
    assert.ok(!svgAide.includes("#147447"), `${c.texte} : rien de trouvé dans l'aide`);
    assert.ok(svgImage.includes("#147447"), `${c.texte} : la correction en vert`);
    if (c.forme === "e-frac") {
      const [num, den] = c.ecrite.split("/");
      assert.ok(textesImage.includes(num) && textesImage.includes(den), `${c.texte} : la fraction écrite`);
      assert.ok(svgAide.includes(`÷ ${c.e1.a}`), "÷ a des deux côtés");
      const d = [2, 4, 5].includes(c.e1.a);
      assert.equal(textesImage.some(t => t.startsWith("en décimal")), d, `${c.texte} : le décimal quand il tombe juste`);
    } else {
      const ecrit = espaces(CORE.formaterNombre(c.reponse));
      assert.ok(!textesAide.some(t => t === ecrit || t.endsWith(`= ${ecrit}`)), `${c.texte} : l'aide écrit la réponse`);
      assert.ok(textesImage.some(t => t.endsWith(`= ${ecrit}`)), `${c.texte} : la correction montre ${ecrit}`);
    }
    if (c.forme === "e-neg") {
      assert.ok(svgAide.includes("#c62828") && svgAide.includes("#1e7a46"), "les jetons rouges et verts des relatifs");
      assert.ok(textesAide.some(t => t.includes(`(−${c.e1.b})`)), "j'ajoute −b de chaque côté");
    }
    assert.ok(espaces(CORE.phraseDe(c)).includes(c.forme === "e-frac" ? `${c.e1.c}/${c.e1.a}` : espaces(CORE.formaterNombre(c.reponse))), `${c.texte} : la phrase dit la réponse`);
  });
  // La barre ne change pas quand les côtés s'échangent.
  const sansEq = o => JSON.stringify(Object.assign({}, o));
  const a = CORE.imageDe(CORE.genererTentative(CLE, {graine: 1}).find(c => c.forme === "e-fois"));
  const echange = Object.values(CORE.niveauDe(CLE).niveau.composer(CORE.mulberry32(5), 200, [])).find(c => c.forme === "e-fois-ech" && c.e1.a === a.parts.length && c.e1.c === a.tout);
  if (echange) assert.equal(sansEq(CORE.imageDe(echange)), sansEq(a));
});

test("les calculs ratés : tous les textes s'écrivent dans l'alphabet fermé (« ; » au bout)", () => {
  for (let g = 1; g <= 80; g += 1) tenter(g).forEach(c => assert.ok(P.enMorceaux(c.texte), `${c.texte} : s'écrit`));
  assert.equal(P.MORCEAUX[94 - 38] /* (lot 4e-B2 : six mots de plus au bout) */, ";", "un morceau neuf, au bout (lot 4e-A2 : « l’inverse » après)"); // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : seize morceaux de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  assert.deepEqual(P.MORCEAUX.slice(0, 94).slice(-40, -38), ["Pour", "𝑥"], "rien ne se décale"); // (lot 3e-A : sept étoiles et un morceau de plus au bout) // (lot 3e-B : seize morceaux de plus au bout) // (lot « ajouts de la 3e » : quatre étoiles et trois morceaux de plus au bout)
  assert.ok(P.enMorceaux("−5"), "une réponse négative s'écrit");
});

test("l'équation s'écrit sur deux lignes, les « = » alignés (retouche du 03/12) ; le texte garde son « ; »", () => {
  const page = lireFichier("outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /function equationEnDeuxLignes\(texte\)/);
  assert.match(page, /const equation = equationEnDeuxLignes\(texte\);\n\s+if \(equation && !choixDuMoment\(\)\)/, "Je tente, l'aide, l'exemple");
  assert.match(page, /const rangees = rangeesDe\(etape\.texte\);/, "J'écris et « On te montre »");
  assert.match(lireFichier("outils/calcul_mental/defi_calcul.css"), /\.expression\.dc-equation \.dc-equation-lignes \{ display: inline-grid; grid-template-columns: auto auto auto;/);
  for (let g = 1; g <= 40; g += 1) tenter(g).forEach(c => assert.match(c.texte, /^(.+?) = (.+?)\u00a0; 𝑥 = □(\/□)?$/u, c.texte));
});

test("le 𝑥 rond : SplatLettres chargée par Défi calcul, ÉquaBarre et la page du professeur, en tête des listes de polices", () => {
  const regles = texte => [...texte.matchAll(/@font-face\s*\{[^}]*SplatLettres[^}]*\}/g)].map(m => m[0]);
  const verifier = (chemin, texte) => {
    const faces = regles(texte);
    assert.equal(faces.length, 4, `${chemin} : quatre @font-face (fin et gras, droite et italique)`);
    faces.forEach(face => {
      assert.match(face, /unicode-range:\s*U\+1D434-1D467,\s*U\+210E/, `${chemin} : seulement les lettres mathématiques`);
      const url = /url\(['"]?([^'")?]+)/.exec(face)[1];
      const fichier = new URL(url, new URL(`../${chemin}`, import.meta.url));
      assert.ok(existsSync(fichier), `${chemin} : ${url} existe`);
    });
    assert.equal(faces.filter(f => /font-style:\s*italic/.test(f)).length, 2, `${chemin} : déclarée italique aussi`);
  };
  const css = lireFichier("outils/calcul_mental/defi_calcul.css");
  verifier("outils/calcul_mental/defi_calcul.css", css);
  [...css.matchAll(/:root\s*\{[^}]*font-family:\s*([^;]+);/g)].forEach(m => assert.match(m[1], /^(?:SignesNets, )?SplatLettres, Inter/, m[1]));
  const equabarre = lireFichier("outils/equabarre.html");
  verifier("outils/equabarre.html", equabarre);
  [...equabarre.matchAll(/font-family:\s*([^;{}]+);/g)].map(m => m[1]).filter(v => !/Emoji/.test(v)).forEach(v => assert.match(v, /^SplatLettres/, v));
  const prof = lireFichier("_serveur/public/prof/index.php");
  verifier("_serveur/public/prof/index.php", prof);
  assert.match(prof, /body \{ font-family: SplatLettres, var\(--sans\); \}/);
  // (La copie des polices pour le serveur : les mêmes fichiers que le site.)
  ["SplatLettres-Italic.woff2", "SplatLettres-BoldItalic.woff2"].forEach(nom => {
    assert.deepEqual(readFileSync(new URL(`../_serveur/public/polices/${nom}`, import.meta.url)), readFileSync(new URL(`../assets/fonts/${nom}`, import.meta.url)), nom);
  });
});
