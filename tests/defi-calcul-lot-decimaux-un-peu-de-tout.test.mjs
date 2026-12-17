// Lot « Décimaux : un peu de tout » (17/12/2026 ; planche H1, validée par
// Gwenaël le 17/12 ; idée de l'audit « visuel des aides » du 08/12, lot H :
// « simple mais varié, pour voir s'ils ont compris le sens »). Une étoile de
// 6e, D14-3, au bout de « Décimaux : × et ÷ », dans la place réservée de
// D14 : + − × de décimaux simples, mélangés ; chaque calcul garde l'aide de
// l'étoile qui l'apprend. La progression passe en version 30 (la 6e a 30
// étoiles ; la ceinture qui se remplissait ne recule pas).
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const espaces = t => String(t).replace(/[\u202f\u00a0]/g, " ");
const tenter = (cle, g) => CORE.genererTentative(cle, {graine: g * 13 + 1, essai: g % 4, base: g * 31 + 7});
const decimales = x => (String(x).split(".")[1] || "").length;

test("D14-3 : en 6e, au bout de « Décimaux : × et ÷ », dans la place réservée", () => {
  const t = CORE.niveauDe("D14-3");
  assert.equal(espaces(t.niveau.nom), "Décimaux : un peu de tout");
  assert.equal(t.niveau.palier, 6);
  const ligne = CORE.LIGNES[6].find(([n]) => espaces(n) === "Décimaux : × et ÷")[1];
  assert.deepEqual([...ligne], ["D11-1", "D14-1", "D12-1", "D16-1", "D14-3"]);
  assert.equal(CORE.ORDRE.indexOf("D14-3"), CORE.ORDRE.indexOf("M11-3") + 1, "au bout de la 6e");
  assert.equal(CORE.moduleDe("D14").enReserve || 0, 0, "plus de place réservée");
  assert.equal(CORE.VERSION_CARTE, 30);
  assert.equal(P.VERSION, 30);
});

test("Je tente : deux +, deux −, deux ×, jamais de ÷ ; chaque calcul vient de son étoile", () => {
  for (let g = 1; g <= 120; g += 1) {
    const s = tenter("D14-3", g);
    assert.equal(s.length, 6);
    const ops = s.map(c => (/\+/.test(c.texte) ? "+" : /−/.test(c.texte) ? "−" : /×/.test(c.texte) ? "×" : "?"));
    assert.deepEqual(ops.slice().sort(), ["+", "+", "×", "×", "−", "−"].sort(), s.map(c => c.texte).join(" · "));
    s.forEach(c => {
      assert.ok(["D2", "D6", "D7", "D11"].includes(c.origine.module), c.texte);
      assert.ok(decimales(c.reponse) <= 2, `${c.texte} = ${c.reponse}`);
      assert.equal(c.module, "D14");
      assert.equal(c.niveau, 3);
    });
  }
  // (Règle 32 : six calculs, une erreur permise, trois sortes — +, −, ×.)
  assert.equal(CORE.tailleTentative("D14-3"), 6);
  assert.equal(CORE.fauxPermisTentative(6), 1);
  assert.deepEqual(CORE.sortesTentative("D14-3").map(g => g.nom), ["une addition", "une soustraction", "une multiplication"]);
});

test("chaque calcul garde l'aide et le retour de son étoile d'origine", () => {
  const vus = new Map();
  for (let g = 1; g <= 40; g += 1) tenter("D14-3", g).forEach(c => vus.set(c.origine.module, c));
  assert.deepEqual([...vus.keys()].sort(), ["D11", "D2", "D6", "D7"]);
  vus.forEach((c, m) => {
    const aide = CORE.aideDe(c);
    assert.ok(aide && aide.outil, `${m} : ${c.texte}`);
    if (m !== "D2") assert.ok(CORE.phraseDe(c), `${m} : sa phrase`); // (« Décimal × 10 » n’a pas de phrase, ici non plus.)
  });
  const d2 = vus.get("D2");
  assert.equal(CORE.aideDe(d2).outil, CORE.moduleDe("D2").aide(Object.assign({}, d2, {module: "D2", niveau: 1})).outil);
});

test("la 6e ne recule pas : une ceinture de 6e en cours garde son remplissage", () => {
  assert.equal(P.ETAGES_29[6].length, 29);
  assert.ok(!P.ETAGES_29[6].includes("D14-3"));
});
