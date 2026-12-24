// Lot « taper dans le dessin » (11/12/2026 ; planches 8b, 8c, 8d, 9, 11 et
// 12 de l'audit « visuel des aides », validées par Gwenaël une à une) :
//  1) « Avec le dessin » de l'escalier des priorités et des flèches des
//     équations se tape DANS LE DESSIN : la case cherchée est la case où
//     l'on écrit ; les lignes d'après (l'escalier) n'apparaissent qu'une fois
//     la case trouvée ; en bas, le calcul de départ en petit, « = ? », qui se
//     remplit à la fin ;
//  2) J'apprends de « Multiplier deux relatifs », « Diviser, le facteur
//     manquant » et « Le produit d'abord » fait aussi le cas de la leçon
//     (5 × (−3) ; 32 ÷ (−8) et −28 ÷ (−7) en entiers ; 4 + 6 × 4), les
//     décimaux à la fin.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const graine = g => Math.imul(g, 2654435761) >>> 0;

const ESCALIERS = ["C1-1", "C1-2", "C1-3", "C2-1", "C2-2", "C2-3", "C2-4", "C2-5", "R6-1", "R6-2", "L1-1", "L1-2", "L1-3", "L1-4", "R8-1"];
const FLECHES = ["E1-2", "E1-4", "E3-1", "E2-1", "E2-2", "E2-4"];
const calculsDe = (cle, tours = 6) => {
  const vus = [];
  for (let g = 1; g <= tours; g += 1) {
    const serie = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25});
    vus.push(...serie, ...(serie.reserve || []));
  }
  return vus;
};
const cases = svg => (svg.match(/class="dc-case-tape"/g) || []).length;

test("escalier : une seule case où l'on tape, à chaque étape ; aucune à la fin", () => {
  let vus = 0;
  for (const cle of ESCALIERS) {
    for (const c of calculsDe(cle)) {
      const r = CORE.dessinAEtapesDe(c);
      if (!r || !r.tape) continue;
      vus += 1;
      const n = r.etapes.length;
      assert.equal(r.dessins.length, n + 1, c.texte);
      r.dessins.forEach((d, k) => {
        const svg = AIDES.dessinerImage(d);
        assert.equal(cases(svg), k < n ? 1 : 0, `${cle} ${c.texte} étape ${k}`);
        // (Un seul « ? » : la case où l'on tape n'en a pas, les autres non plus.)
        if (k < n) assert.doesNotMatch(svg.slice(svg.indexOf('class="dc-escalier"')), />\?</, `${cle} ${c.texte} étape ${k}`);
      });
      // Une case donnée (deux fautes) : la suivante reste la case où l'on tape.
      r.premier.slice(1, n).forEach((d, k) => assert.equal(cases(AIDES.dessinerImage(d)), 1, `${cle} ${c.texte} donné ${k}`));
    }
  }
  assert.ok(vus > 300, `escaliers vus : ${vus}`);
});

test("escalier : la ligne d'après n'apparaît qu'une fois la case trouvée", () => {
  const c = calculsDe("C1-3").find(x => (CORE.dessinAEtapesDe(x) || {etapes: []}).etapes.length === 3);
  assert.ok(c);
  const r = CORE.dessinAEtapesDe(c);
  // (Les accolades : celles des lignes faites ; la ligne en cours n'a pas
  // encore la sienne.)
  const accolades = d => (AIDES.dessinerImage(d).match(/<path d="M[^"]+Q[^"]+" fill="none" stroke="#143451"/g) || []).length;
  assert.deepEqual(r.dessins.map(accolades), [1, 2, 3, 3]);
});

test("équations en flèches : on tape dans l'équation ; pas les inéquations (deux cases)", () => {
  let vus = 0;
  for (const cle of FLECHES) {
    for (const c of calculsDe(cle, 4)) {
      const r = CORE.dessinAEtapesDe(c);
      if (!r || !r.tape) continue;
      vus += 1;
      const n = r.etapes.length;
      r.dessins.forEach((d, k) => assert.equal(cases(AIDES.dessinerImage(d)), k < n ? 1 : 0, `${cle} ${c.texte} étape ${k}`));
      r.premier.slice(1, n).forEach((d, k) => assert.equal(cases(AIDES.dessinerImage(d)), 1, `${cle} ${c.texte} donné ${k}`));
    }
  }
  assert.ok(vus > 100, `équations vues : ${vus}`);
  for (const c of calculsDe("E2-3", 3)) {
    const r = CORE.dessinAEtapesDe(c);
    if (r) assert.ok(!r.tape, c.texte);
  }
});

test("la droite à sauts, le tableau des rangs : rien ne change (choix du 11/12)", () => {
  // (Lot « bande et fractions », planche 14 : les fractions se tapent aussi
  // dans le dessin — voir son test.)
  for (const cle of ["A1-8", "A10-3", "M4-3", "M11-1", "F5-1"]) {
    for (const c of calculsDe(cle, 3)) {
      const r = CORE.dessinAEtapesDe(c);
      if (!r) continue;
      // (Lot « calcul en ligne », 18/12/2026 : 97 + 3 = 90 + 7 + 3 = 90 + □
      // — plus le tableau, la ligne se tape comme les décimaux en ligne.)
      if (r.dessins[0].ligneDizaine) {
        assert.ok(r.tape, `${cle} ${c.texte}`);
        continue;
      }
      assert.ok(!r.tape, `${cle} ${c.texte}`);
      r.dessins.forEach(d => assert.equal(cases(AIDES.dessinerImage(d)), 0, `${cle} ${c.texte}`));
    }
  }
});

test("J'apprends : le cas de la leçon se fait aussi, les décimaux à la fin", () => {
  const textes = cle => g => CORE.casDApprendre(cle, {graine: g}).map(x => x.calculs[0].texte);
  for (let g = 1; g <= 60; g += 1) {
    const r51 = textes("R5-1")(g);
    assert.ok(r51.some(t => /^\d+ × \(−\d+\)/.test(t) || /^\(−\d+\) × \d+ /.test(t)), `R5-1 ${g} ${r51}`);
    assert.ok(r51.some(t => /^\d+ × \(−\d+\)/.test(t)), `R5-1 positif × négatif, ${g} : ${r51}`);
    const r52 = textes("R5-2")(g);
    assert.equal(r52.length, 7, `R5-2 ${g} ${r52}`);
    assert.ok(r52.some(t => /^\d+ ÷ \(−\d+\)/.test(t)), `R5-2 + ÷ −, ${g} : ${r52}`);
    assert.ok(r52.some(t => /^−\d+ ÷ \(−\d+\) =/.test(t)), `R5-2 − ÷ − entier, ${g} : ${r52}`);
    for (const liste of [r51, r52]) {
      const dec = liste.map(t => /\d,\d/.test(t));
      const premier = dec.indexOf(true);
      if (premier >= 0) assert.ok(dec.slice(premier).every(Boolean), `décimaux à la fin : ${liste}`);
    }
    const c22 = textes("C2-2")(g);
    assert.ok(c22.some(t => /^\d+ \+ \d+ × \d+ =/.test(t)), `C2-2 « 4 + 6 × 4 », ${g} : ${c22}`);
  }
  // Les autres étoiles : la leçon compte toujours (on les regardera une à une).
  const src = lire("../outils/calcul_mental/defi_calcul_core.js");
  assert.match(src, /const LECON_A_REFAIRE = new Set\(\[\.\.\.PB\.cles, (?:"(?:H1-\d|M4-10)",\s*)*"O1-1", "O1-2", "O1-3", "O1-4", "O2-1", "O2-2", "O2-3",[^\]]*"R5-1", "R5-2", "C2-2",/);
});

test("la page : le calcul du bas en petit, la case du dessin recopie la frappe (cache 20261219-6)", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /if \(question\.dessinEtapes\.tape\) \{ renderTapeQuestion\(question, \{revelees\}\); return; \}/);
  assert.match(page, /function majCaseTape\(status\)/);
  assert.match(page, /majCaseTape\(status\);\s*ajusterCalcul\(\);/);
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261223-35`)));
  const css = lire("../outils/calcul_mental/defi_calcul.css");
  assert.match(css, /\.dc-case-tape\.a-texte \.dc-case-curseur \{ display: none; \}/);
  assert.equal(lire("../outils/calcul_mental/defi_calcul_core.js"), lire("../_serveur/public/prof/defi_calcul_core.js"), "la copie du professeur");
});
