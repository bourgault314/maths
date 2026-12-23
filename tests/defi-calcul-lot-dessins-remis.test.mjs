// Lot « les types de J'apprends » (23/12/2026, demande de Gwenaël : aucune
// aide supprimée) : les tuiles du calcul littéral et sept autres dessins,
// qui ne servaient que dans l'ancienne leçon, ont leur onglet.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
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
      assert.ok(textes(facon).some(t => t.includes("?")), calcul.texte);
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
    assert.deepEqual([facon.a, Math.abs(facon.b)], reponses(calcul), calcul.texte);
    assert.ok(!textes(CORE.imageDeFacon(calcul, facon)).some(t => t.includes("?")), calcul.texte);
  }
});

test("chaque dessin remis a son nom d'onglet, et sa correction n'a plus de « ? »", () => {
  const noms = {"L2-1": "Tuiles", "L2-2": "Tuiles", "L2-3": "Tuiles", "L2-5": "Tuiles", "L2-6": "Tuiles", "E1-2": "Taches", "M4-8": "Bande", "F1-1": "Tableau", "F1-4": "Tableau", "D11-2": "Tableau", "P1-2": "Carré"};
  for (const [cle, nom] of Object.entries(noms)) {
    const avec = calculsDe(cle).filter(c => CORE.autresFaconsDe(c).length);
    assert.ok(avec.length > 5, cle);
    for (const calcul of avec) for (const facon of CORE.autresFaconsDe(calcul)) {
      assert.equal(TYPES.nomDeLAide(cle, CORE.outilDe(facon), {image: facon}), nom, `${cle} ${calcul.texte}`);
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

test("la dizaine pile et la dizaine cassée : le tableau à côté du calcul en ligne, juste, et jamais « 7 | 10 » seul", () => {
  const nombre = t => Number(String(t).replace(/[\s\u00a0\u202f]/g, ""));
  const poids = {"unités": 1, "dizaines": 10, "centaines": 100, "milliers": 1000};
  for (const cle of ["A5-1", "A5-3", "A5-5", "A10-1", "A10-3", "A10-4", "A11-2", "A11-3", "A11-4"]) {
    let vus = 0;
    for (const calcul of calculsDe(cle)) {
      const premiere = CORE.aideDe(calcul);
      if (!premiere || !premiere.ligneDizaine) continue;
      const facon = CORE.autresFaconsDe(calcul).find(f => f.outil === "tableau-rang");
      if (Math.abs(premiere.ligneDizaine.d) >= 10) { assert.equal(facon, undefined, calcul.texte); continue; }
      assert.ok(facon, `${cle} ${calcul.texte}`);
      const etapes = CORE.dessinAEtapes(facon, calcul.texte, calcul.reponse);
      const corrige = CORE.imageDeFacon(calcul, facon);
      const total = corrige.res.cells.reduce((s, c, i) => s + nombre(c.t) * poids[corrige.cols[i].nom], 0);
      assert.equal(total, calcul.reponse, calcul.texte);
      assert.equal(nombre(corrige.res.label), calcul.reponse, calcul.texte);
      // La réponse n'est jamais écrite avant la fin.
      for (const image of [facon, etapes.dessins[1], etapes.premier]) assert.equal(image.res.label, "", calcul.texte);
      for (const image of [facon, ...etapes.dessins, corrige]) for (const ligne of [...image.lignes, image.res]) for (const c of ligne.cells) if (c && nombre(c.t) === 10 && image.cols[ligne.cells.indexOf(c)].nom === "unités") assert.equal(c.mot, "unités", calcul.texte);
      vus += 1;
    }
    assert.ok(vus > 5, `${cle} : ${vus}`);
  }
});
