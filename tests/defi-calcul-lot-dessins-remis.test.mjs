// Lot « les types de J'apprends » (23/12/2026, demande de Gwenaël : aucune
// aide supprimée) : les tuiles du calcul littéral et sept autres dessins,
// qui ne servaient que dans l'ancienne leçon, ont leur onglet.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";
import {enX} from "./aide-defi-calcul-en-x.mjs";

const require = createRequire(import.meta.url);
const CORE = enX(require("../outils/calcul_mental/defi_calcul_core.js")); // (les tirages écrits en 𝑥)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const TYPES = require("../outils/calcul_mental/defi_calcul_types.js");
const calculsDe = cle => [1, 2, 3, 4, 5].flatMap(graine => CORE.casDApprendre(cle, {graine})).flatMap(cas => cas.calculs);
const textes = image => [...AIDES.dessinerImage(image).matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map(m => m[1].replace(/<[^>]+>/g, "").trim());
// Ce que valent les tuiles dessinées : les 𝑥 et les 1, chacun avec son signe.
const compter = image => textes(image).reduce((total, t) => {
  if (/^−?𝑥$/.test(t)) total[0] += t.startsWith("−") ? -1 : 1;
  else if (/^−?1$/.test(t)) total[1] += t.startsWith("−") ? -1 : 1;
  return total;
}, [0, 0]);
const reponses = calcul => calcul.attendus || [calcul.reponse];

test("réduire et développer : les tuiles dessinées comptent la réponse, sans l'écrire", () => {
  for (const cle of ["L2-1", "L2-6", "L2-2", "L2-5"]) {
    let vus = 0;
    for (const calcul of calculsDe(cle)) {
      const [facon] = CORE.autresFaconsDe(calcul);
      if (!facon) continue;
      let [xs, uns] = compter(facon);
      if (facon.sorte === "rectangle") {
        // (Les bords du rectangle ne comptent pas.)
        xs -= facon.xNeg ? -facon.a : facon.a;
        uns -= facon.b + facon.k;
      }
      const attendu = facon.xNeg ? [uns, xs] : [xs, uns];
      // (Quand le signe est écrit dans le calcul, « □𝑥 − □ », la case reçoit le nombre.)
      reponses(calcul).forEach((r, i) => assert.ok(attendu[i] === r || (["L2-1", "L2-2"].includes(cle) && Math.abs(attendu[i]) === r), `${calcul.texte} : ${attendu}`));
      // (Le calcul est écrit au-dessus : sous les tuiles, il ne se répète pas.)
      assert.ok(textes(facon).every(t => /^−?[𝑥1]$|^= 0$/u.test(t)), calcul.texte);
      assert.ok(!textes(CORE.imageDeFacon(calcul, facon)).some(t => t.includes("?")), calcul.texte);
      vus += 1;
    }
    assert.ok(vus > 50, `${cle} : ${vus}`);
  }
});

test("factoriser : les bords à trouver, puis écrits dans la correction", () => {
  const avec = calculsDe("L2-3").filter(c => CORE.autresFaconsDe(c).length);
  assert.ok(avec.length > 20);
  for (const calcul of avec) {
    const [facon] = CORE.autresFaconsDe(calcul);
    // (Lot « les cas du brevet » : le facteur est cherché aussi, « □(□𝑥 + □) », ou une seule case, « 2(𝑥 + □) ».)
    const cherches = facon.ligne.filter(m => typeof m === "object").map(m => ({k: facon.k, h0: facon.a, h1: Math.abs(facon.b)})[m.id]);
    assert.deepEqual(cherches, reponses(calcul), calcul.texte);
    assert.ok(!textes(CORE.imageDeFacon(calcul, facon)).some(t => t.includes("?")), calcul.texte);
  }
});

test("chaque dessin remis a son nom d'onglet, et sa correction n'a plus de « ? »", () => {
  const noms = {"L2-1": "Tuiles", "L2-2": "Tuiles", "L2-3": "Tuiles", "L2-5": "Tuiles", "L2-6": "Tuiles", "E1-2": "Taches", "M4-8": "Bande", "F1-1": "Tableau", "F1-4": "Tableau", "P1-2": "Carré"};
  for (const [cle, nom] of Object.entries(noms)) {
    const avec = calculsDe(cle).filter(c => CORE.autresFaconsDe(c).length);
    assert.ok(avec.length > 5, cle);
    for (const calcul of avec) for (const facon of CORE.autresFaconsDe(calcul)) {
      const lu = TYPES.nomDeLAide(cle, CORE.outilDe(facon), {image: facon});
      // (« 4𝑥 + 7 = 43 » a gagné sa barre, le 23/12, à côté des taches.)
      if (!(cle === "E1-2" && lu === "Barre")) assert.equal(lu, nom, `${cle} ${calcul.texte}`);
      assert.ok(!textes(CORE.imageDeFacon(calcul, facon)).some(t => t.includes("?")), `${cle} ${calcul.texte}`);
    }
  }
});

test("Entier et reste : les bandes se touchent, pour les fractions qui tiennent sur la barre", () => {
  const calculs = calculsDe("F5-1");
  const avec = calculs.filter(c => CORE.manipulationDe(c));
  assert.ok(avec.length > 5);
  for (const calcul of avec) assert.equal(CORE.manipulationDe(calcul).outil, "bandes");
});

// Audit du 23/12/2026 : la phrase de la table de 10 parle de dizaines, le
// tableau vient donc avant la bande ; ailleurs, l'ordre ne change pas.
test("la table de 10 commence par le tableau des dizaines", () => {
  assert.ok(TYPES.rangDeLAide("Tableau", "M4-8") < TYPES.rangDeLAide("Bande", "M4-8"));
  assert.ok(TYPES.rangDeLAide("Bande", "M4-4") < TYPES.rangDeLAide("Tableau", "M4-4"));
});

// Le tableau de 0,4 × 3 a été enlevé exprès ; celui de 300 × 0,7 est le même.
test("les décimaux × un nombre : pas de tableau des rangs", () => {
  for (const cle of ["D11-1", "D11-2"]) for (const calcul of calculsDe(cle)) {
    // (Les pièces et les barres en dixièmes, ajoutées le 23/12 avec l'accord
    // de Gwenaël, ne sont pas un tableau.)
    const autres = CORE.autresFaconsDe(calcul).filter(f => f.sorte !== "concret" && !JSON.stringify(f).includes('"pieces"'));
    assert.deepEqual(autres, [], `${cle} ${calcul.texte}`);
  }
});

// Gwenaël, 23/12/2026 : « il faut les parenthèses autour du −6 ».
test("un négatif après ×, ÷ ou + a toujours ses parenthèses", () => {
  const faux = /[×÷][\s\u00a0\u202f]*−[\d𝑥]|\+[\s\u00a0\u202f]−[\d𝑥]|−−/u;
  for (const cle of ["R5-1", "R5-2", "R5-3", "R6-1", "V1-5", "V2-2", "W1-1", "W1-2"]) for (const calcul of calculsDe(cle)) {
    for (const image of [CORE.imageDe(calcul), CORE.aideDe(calcul)]) {
      const svg = image ? String(AIDES.dessinerImage(image)).replace(/<\/text>/g, " | ").replace(/<[^>]*>/g, "") : "";
      assert.ok(!faux.test(svg), `${cle} ${calcul.texte} : ${svg}`);
      assert.ok(!svg.includes("\u20d7"), `${cle} ${calcul.texte} : la flèche du vecteur est dessinée`);
    }
  }
});
