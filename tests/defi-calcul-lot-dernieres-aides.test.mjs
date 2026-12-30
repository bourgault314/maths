// Lot « les dernières aides » (14/12/2026, planches validées par Gwenaël le
// 14/12 dans la relecture de l'audit GPT, LOTS-AIDES-VALIDEES.md, lots B, C,
// F et J). Deux règles pour toutes ces aides : jamais deux « ? » de valeurs
// différentes dans un même dessin ; jamais deux endroits où répondre.
//  B) × 5, × 50 (M7-1, M7-2, M7-3, et D9 qui partage le dessin) : une seule
//     bande ; « 16 × 10 = □ », puis « 16 × 5 = □ », la moitié ; ce qui est
//     tapé s'écrit dans la bande (planche 19, ligne 2) ;
//  C) Avec 2 et 5 (M10-1) : « 26 × 20 = 26 × 2 × 10 » donné, on tape dans
//     l'escalier (planche 19, ligne 3) ; Trous à deux opérations (C4-1,
//     C4-2) : on tape dans la chaîne, le milieu puis la gauche (planche 20) ;
//     Deux opérations sur les fractions (F15-1) : l'escalier se tape, une
//     ligne à la fois, fraction à deux cases (planche 10) ;
//  F) Notation scientifique (X6-1) : plus aucun « ? » ; l'exposant d'abord,
//     puis le nombre devant (planche 22) ;
//  J) Lisibilité (planche 28) : Comparer des relatifs (N1-2) en demis, gros ;
//     a² − b² (L3-1) en grand, sans « ? » ; Racines : sortir un carré (X9-2),
//     le tableau des carrés plus gros, une question « 32 = 16 × □ ».
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const graine = g => Math.imul(g, 2654435761) >>> 0;
const textes = svg => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1].trim());
const points = svg => textes(svg).filter(t => t === "?").length;

function calculsDe(cle, tours = 20) {
  const vus = new Map();
  for (let g = 1; g <= tours; g += 1) {
    const serie = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25});
    [...serie, ...(serie.reserve || [])].forEach(c => vus.set(c.texte, c));
  }
  return [...vus.values()];
}
const dessins = e => [...e.dessins, ...(Array.isArray(e.premier) ? e.premier : [e.premier]), e.revele, e.corrige].filter(Boolean);

test("B : × 5 et × 50 — une bande, deux questions, la case du dessin recopie la frappe", () => {
  for (const cle of ["M7-1", "M7-2", "M7-3", "D9-1", "D9-2"]) {
    const calculs = calculsDe(cle);
    assert.ok(calculs.length > 3, cle);
    for (const c of calculs) {
      const e = CORE.dessinAEtapesDe(c);
      assert.ok(e, `${cle} ${c.texte}`);
      assert.equal(e.etapes.length, 2);
      assert.match(e.etapes[0].texte, / × (10|100) = □$/, c.texte);
      assert.equal(e.etapes[1].texte, c.texte);
      assert.ok(e.enBas);
      const svg0 = AIDES.dessinerImage(e.dessins[0]);
      assert.match(svg0, /class="dc-miroir" data-case="seul" data-vide="\??"/, c.texte); // (règle du 23/12 : vide ou « ? »)
      dessins(e).forEach(d => assert.ok(points(AIDES.dessinerImage(d)) <= 1, `${c.texte} : un seul « ? »`));
      assert.match(AIDES.dessinerImage(e.revele), /la moitié de/);
    }
  }
});

test("C : Trous à deux opérations — on tape dans la chaîne, le milieu puis la gauche", () => {
  for (const cle of ["C4-1", "C4-2"]) {
    for (const c of calculsDe(cle)) {
      const e = CORE.dessinAEtapesDe(c);
      assert.ok(e && e.tape, `${cle} ${c.texte}`);
      assert.equal(e.etapes.length, 2);
      assert.equal(e.etapes[1].texte, c.texte);
      const svg0 = AIDES.dessinerImage(e.dessins[0]);
      assert.equal((svg0.match(/class="dc-case-tape"/g) || []).length, 1, c.texte);
      assert.equal(points(svg0), 0, `${c.texte} : pas de « ? », une case`);
      assert.equal((AIDES.dessinerImage(e.dessins[1]).match(/class="dc-case-tape"/g) || []).length, 1);
    }
  }
});

test("C : Avec 2 et 5 — « 26 × 20 = 26 × 2 × 10 » donné, l'escalier se tape", () => {
  const coupes = calculsDe("M10-1").filter(c => CORE.dessinAEtapesDe(c));
  assert.ok(coupes.length > 3);
  for (const c of coupes) {
    const e = CORE.dessinAEtapesDe(c);
    assert.ok(e.tape, c.texte);
    const svg = AIDES.dessinerImage(e.dessins[0]);
    // Le calcul de départ, en gris, devant le premier « = ».
    assert.ok(textes(svg).includes(c.texte.replace(/ = □$/, "")), `${c.texte} : ${textes(svg).join(" | ")}`);
    assert.equal(points(svg), 0, c.texte);
  }
});

test("C : Deux opérations sur les fractions — l'escalier se tape, une ligne à la fois", () => {
  const calculs = calculsDe("F15-1");
  assert.ok(calculs.length > 10);
  for (const c of calculs) {
    const e = CORE.dessinAEtapesDe(c);
    assert.ok(e && e.tape && e.garderTapes, c.texte);
    assert.equal(e.etapes.length, 2);
    assert.equal(e.etapes[1].texte, c.texte);
    // L'étape 1 : l'opération de l'accolade ; sa réponse est acceptée non
    // simplifiée.
    const [n, d] = c.fq.image.accolade.q;
    assert.ok(CORE.estJuste(e.etapes[0], n / d, d === 1 ? String(n) : `${n}/${d}`), e.etapes[0].texte);
    if (d !== 1) assert.ok(CORE.estJuste(e.etapes[0], n / d, `${2 * n}/${2 * d}`), `${e.etapes[0].texte} : ${2 * n}/${2 * d}`);
    // Les cases vides du dessin, aucune « ? » ; la ligne d'après pas encore là.
    const svg0 = AIDES.dessinerImage(e.dessins[0]);
    assert.equal(points(svg0), 0, c.texte);
    assert.equal((svg0.match(/class="dc-case-frac"/g) || []).length, d === 1 ? 1 : 2, c.texte);
    const svg1 = AIDES.dessinerImage(Object.assign({}, e.dessins[1], {tapes: [d === 1 ? String(n) : `${2 * n}/${2 * d}`]}));
    assert.equal((svg1.match(/class="dc-case-frac"/g) || []).length, 2, c.texte);
    // Ce qui a été tapé reste tel quel, en vert.
    if (d !== 1) assert.ok(textes(svg1).includes(String(2 * d)), `${c.texte} : ${2 * d} écrit`);
    const fin = AIDES.dessinerImage(Object.assign({}, e.dessins[2], {tapes: [null, c.ecrite]}));
    assert.equal((fin.match(/class="dc-case-frac"/g) || []).length, 0);
    assert.equal(points(fin), 0);
  }
  // Le jumeau « On te montre » (une case) garde l'aide d'avant.
  const jumeau = Object.assign({}, calculs[0], {texte: calculs[0].texte.replace("□/□", `□/${calculs[0].fq.r[1]}`)});
  assert.equal(CORE.dessinAEtapesDe(jumeau), null);
});

test("F : notation scientifique — l'exposant d'abord, plus aucun « ? »", () => {
  // (Les écritures à remettre d'aplomb, « 0,47 × 10¹ », gardent leur aide.)
  const calculs = calculsDe("X6-1").filter(c => ["s-grand", "s-petit"].includes(c.forme));
  assert.ok(calculs.length > 5);
  for (const c of calculs) {
    const x = CORE.exposantDabord(c);
    assert.ok(x, c.texte);
    [...x.dessins, x.donne, x.revele].forEach(d => {
      const svg = AIDES.dessinerImage(d);
      assert.equal(points(svg), 0, c.texte);
      assert.doesNotMatch(svg, /Exposants négatifs/);
    });
    assert.match(AIDES.dessinerImage(x.dessins[1]), /10/);
  }
});

test("J : Comparer des relatifs — en demis, plus gros, quand les nombres sont loin", () => {
  const calculs = calculsDe("N1-2", 40);
  const gros = calculs.filter(c => JSON.stringify(CORE.aideDe(c)).includes("\"gros\":true"));
  assert.ok(gros.length, "des droites en demis");
  gros.forEach(c => {
    const svg = AIDES.dessinerImage(CORE.aideDe(c));
    assert.match(svg, /font-size="27"/, c.texte);
  });
});

test("J : a² − b² — la formule en grand, sans « ? »", () => {
  const diff = calculsDe("L3-1").filter(c => /²\s*−\s*\d+(?!.*[𝑥𝑎𝑦𝑛])/u.test(c.texte) || c.forme === "id-diff");
  assert.ok(diff.length, "des cas a² − b²");
  diff.forEach(c => {
    const svg = AIDES.dessinerImage(CORE.aideDe(c));
    assert.ok(svg.includes("a² − b² = (a − b)(a + b)"), c.texte);
  });
});

test("J : Racines, sortir un carré — une question, puis le calcul", () => {
  for (const c of calculsDe("X9-2")) {
    const e = CORE.dessinAEtapesDe(c);
    if (!e) continue;
    assert.ok(e.enBas, c.texte);
    assert.match(e.etapes[0].texte, /^\d+ = \d+ × □$/, c.texte);
    dessins(e).forEach(d => assert.ok(points(AIDES.dessinerImage(d)) <= 1, c.texte));
  }
});

test("la page : une question à la fois, l'exposant d'abord, les cases du dessin, ce qui est tapé reste", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.ok(page.includes("function repondreExposant(question)"));
  assert.ok(page.includes("CORE.exposantDabord(question.calcul)"));
  assert.ok(page.includes("function brancherCasesDuDessin()"));
  assert.ok(page.includes("question.tapes = [...(question.tapes || []), juste ? state.answer : null]"));
  assert.ok(page.includes("brancherCasesDuDessin();"));
  const css = lire("../outils/calcul_mental/defi_calcul.css");
  assert.match(css, /\.dc-case-frac\.est-active rect/);
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$/m);
  // La copie du moteur pour le professeur est la même.
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
});
