// Lot « aides validées » (15/12/2026, étape 6 du plan ; planches A-1, A-2 et
// A-3 du 15/12, conseils retenus par Gwenaël le 15/12) :
//  A-1) les décimaux qui se multiplient (D11-1, D11-2, D12-1) : « Avec le
//       dessin » en ligne, étape par étape, on tape dans le dessin —
//       « 0,3 × 7 = 3 dixièmes × 7 », « = □ dixièmes », puis « = □ » ;
//       « 200 × 0,3 = 200 × 3 × 0,1 », « = □ × 0,1 » ; « 0,3 × 0,4 = 3 × 4
//       × 0,1 × 0,1 », « = □ × 0,01 » ;
//  A-2) le tableau à flèches : chaque « ? » du bas porte son rang, la page y
//       écrit les chiffres tapés, de gauche à droite ;
//  A-3) F10-1 : sous le mur, la première égalité avec son « × 3 » ; avec les
//       bandes, le calcul réécrit (« 2/3 + 1/2 = 4/6 + 1/2 », puis
//       « 4/6 + 3/6 = □/6 ») et le « × 2 » de la fraction coupée.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const calculDe = (cle, texte) => {
  for (let g = 1; g < 60; g += 1) {
    const trouve = CORE.genererSerie(cle, {graine: g, total: 25}).find(c => c.texte === texte);
    if (trouve) return trouve;
  }
  throw new Error(`${cle} : ${texte} introuvable`);
};
const texteSvg = svg => svg.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

test("A-1 : D11-1, D11-2, D12-1 — deux étapes, une case dans le dessin, la phrase du haut s'efface", () => {
  const cas = [
    ["D11-1", "0,3 × 7 = □", ["3 × 7 = □", 21], "0,3, c’est 3 dixièmes.", /0,3 × 7 = 3 dixièmes × 7 = dixièmes/, /= 21 dixièmes =/],
    ["D11-2", "200 × 0,3 = □", ["200 × 3 = □", 600], "0,3 = 3 × 0,1 : je sors le × 0,1.", /200 × 0,3 = 200 × 3 × 0,1 = × 0,1/, /= 600 × 0,1 600 dixièmes =/],
    ["D12-1", "0,3 × 0,4 = □", ["3 × 4 = □", 12], "Les entiers ensemble, les 0,1 ensemble.", /0,3 × 0,4 = 3 × 4 × 0,1 × 0,1 = × 0,01/, /= 12 × 0,01 12 centièmes =/]
  ];
  for (const [cle, texte, [etape, rep], phrase, avant, apres] of cas) {
    const c = calculDe(cle, texte);
    const d = CORE.dessinAEtapesDe(c);
    assert.ok(d && d.tape, `${cle} : tapé dans le dessin`);
    assert.deepEqual(d.etapes.map(e => [e.texte, e.reponse]), [[etape, rep], [texte, c.reponse]], cle);
    assert.equal(d.dessins.length, 3);
    const s0 = AIDES.dessinerImage(d.dessins[0]);
    const s1 = AIDES.dessinerImage(d.dessins[1]);
    assert.ok(texteSvg(s0).includes(phrase), `${cle} : la phrase du haut`);
    assert.match(texteSvg(s0), avant, `${cle} : 1re étape`);
    assert.ok(!texteSvg(s1).includes(phrase), `${cle} : la phrase s'efface`);
    assert.match(texteSvg(s1), apres, `${cle} : 2e étape`);
    [s0, s1].forEach(s => assert.equal((s.match(/class="dc-case-tape"/g) || []).length, 1, `${cle} : une seule case`));
    assert.ok(!/>\?</.test(s0) && !/>\?</.test(s1), `${cle} : aucun « ? »`);
    assert.ok(!/dc-case-tape/.test(AIDES.dessinerImage(d.revele)), `${cle} : la correction écrite`);
  }
});

test("A-1 : toutes les sortes des trois étoiles ont leurs deux étapes", () => {
  for (const cle of ["D11-1", "D11-2", "D12-1"]) {
    for (let g = 1; g <= 4; g += 1) {
      for (const c of CORE.genererSerie(cle, {graine: g, total: 12})) {
        const d = CORE.dessinAEtapesDe(c);
        assert.ok(d && d.tape && d.etapes.length === 2, `${cle} ${c.texte}`);
        assert.equal(d.etapes[1].reponse, c.reponse);
        d.dessins.concat([d.revele]).forEach(x => assert.match(AIDES.dessinerImage(x), /^<svg class="dc-decimaux-en-ligne"/));
      }
    }
  }
});

test("A-2 : les « ? » du tableau à flèches de l'aide portent leur rang ; pas dans J'écris", () => {
  const c = calculDe("X4-2", "3,2 × 10⁴ = □");
  const svg = AIDES.dessinerImage(CORE.aideDe(c));
  const rangs = [...svg.matchAll(/class="dc-tf-a-remplir" data-ordre="(\d+)"/g)].map(m => Number(m[1]));
  assert.deepEqual(rangs, [0, 1, 2, 3, 4]);
  assert.ok(!/dc-tf-a-remplir/.test(AIDES.dessinerImage(Object.assign({}, CORE.aideDe(c), {trouves: []}))));
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /const chiffres = \(state\.answer \|\| ""\)\.replace\(\/\[\^0-9\]\/g, ""\);/);
  assert.match(page, /majMiroirSeul\(status\);\s*majChiffresTableau\(status\);/);
});

test("A-3 : sous le mur, « 1/2 = 3/6 » avec son « × 3 » à la 2e question", () => {
  const c = calculDe("F10-1", "1/2 + 1/3 = □/6");
  const d = CORE.dessinAEtapesDe(c);
  // (Lot « gestes et questions », 17/12/2026 : un geste avant chaque
  // question — le « × 3 » arrive avec le geste du tiers, 3e dessin.)
  assert.equal(d.dessins[2].fois, true);
  assert.equal(d.dessins[3].fois, true);
  const svg = AIDES.dessinerImage(d.dessins[3]);
  assert.match(svg, /class="dc-fois"/);
  assert.match(svg, /×\s3/);
  assert.match(texteSvg(svg), /même nombre au numérateur et au dénominateur/);
  assert.ok(!/dc-fois/.test(AIDES.dessinerImage(d.dessins[0])));
  assert.ok(!/dc-fois/.test(AIDES.dessinerImage(d.dessins[1])));
});

test("A-3 : avec les bandes, le calcul réécrit et le « × 2 »", () => {
  const m = CORE.manipulationDe(calculDe("F10-1", "2/3 + 1/2 = □/6"));
  assert.deepEqual(JSON.parse(JSON.stringify(m.ecritures)), {
    liste: [{apres: 4, texte: "2/3 + 1/2 = 4/6 + 1/2", fois: {k: 2, gauche: [2, 3], droite: [4, 6]}}],
    fin: {texte: "4/6 + 3/6 = □/6", ligne: ["2/3 = 4/6 (× 2)", "1/2 = 3/6 (× 3)"]}
  });
  assert.equal(m.etapes.length, 5);
  // (Une différence, une autre étoile : rien ne change.)
  assert.equal(CORE.manipulationDe(calculDe("F10-1", "1/2 − 1/5 = □/10")).ecritures, undefined);
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /surEcriture\(texte\) \{\s*renderExpression\(texte\);/);
});

test("la copie du moteur pour la page du professeur est identique", () => {
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
});
