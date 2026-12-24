// Défi calcul, lot « petites réparations » (23/12/2026).
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

const exiger = createRequire(import.meta.url);
const CORE = exiger("../outils/calcul_mental/defi_calcul_core.js");
const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), "utf8");
const PAGE = lire("outils/calcul_mental/defi_calcul_modules.html");

// La fonction de la page, avec une graine choisie.
const debut = PAGE.indexOf("      function secondPasPose(");
const source = PAGE.slice(debut, PAGE.indexOf("\n      }\n", debut) + 9);
const secondPasPose = (graine, calcul, questions) =>
  new Function("CORE", "cleDe", "nouvelleGraine", "questionDejaVue", `${source}; return secondPasPose;`)(CORE, (m, n) => `${m}-${n}`, () => graine, () => () => false)(calcul, questions);

test("Mes calculs du jour : le 2e calcul, après un faux, n'est pas un calcul déjà posé dans le paquet", () => {
  assert.ok(debut > 0);
  assert.match(PAGE, /const autre = secondPasPose\(question\.calcul, serie\.questions\);/);
  let avant = 0;
  for (const cle of ["F4-1", "M4-3", "M1-1", "A1-6", "X1-1", "D10-2", "P2-1"]) {
    for (let graine = 1; graine <= 12; graine += 1) {
      const questions = CORE.genererSerie(cle, {graine: graine * 131, genre: "entraine", total: 4, ordonne: false}).map(calcul => ({calcul}));
      const rate = questions[questions.length - 1].calcul;
      const poses = new Set(questions.map(q => q.calcul.texte));
      const brut = CORE.genererUn(cle, graine * 977, {autreQue: rate, memeSorte: true, autreFait: true});
      if (brut && poses.has(brut.texte)) avant += 1;
      const second = secondPasPose(graine * 977, rate, questions);
      assert.ok(second, `${cle} : un 2e calcul`);
      assert.equal(poses.has(second.texte), false, `${cle}, graine ${graine} : « ${second.texte} » déjà posé`);
    }
  }
  assert.ok(avant > 0, "sans la recherche, il en revenait");
});

test("Défi tables : pas de trait noir autour du calcul, qui reçoit le focus à chaque question", () => {
  const tables = lire("outils/calcul_mental/defi_tables.html");
  assert.match(tables, /<[^>]+id="expression"[^>]*tabindex="-1"/);
  assert.match(tables, /#expression:focus \{ outline: none; \}/);
});
