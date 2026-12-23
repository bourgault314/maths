// Défi calcul, lot « séries gardées » (23/12/2026) : le tirage d'une série
// choisie, pris dans la page elle-même — jamais deux fois le même calcul.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const EVAL = require("../outils/calcul_mental/defi_calcul_evaluation.js");
const page = fs.readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
const source = /function tirerLaSerie\([\s\S]*?\n {6}\}\n/.exec(page)[0];
const tirer = new Function("EVAL", "CORE", `${source}; return tirerLaSerie;`)(EVAL, CORE);
const ETOILES = EVAL.etoilesDeLaCarte(CORE.carte());

test("une série choisie ne pose pas deux fois le même calcul", () => {
  const cles = new Set(["R1-1", "R2-1", "R3-1", "C2-2", "L2-1", "E1-1"]);
  const etoiles = ETOILES.filter(x => cles.has(x.cle));
  assert.equal(etoiles.length, 6);
  for (let graine = 1; graine <= 60; graine += 1) {
    const textes = tirer(etoiles, graine, 30).map(x => x.calcul.texte);
    assert.equal(textes.length, 30);
    assert.equal(new Set(textes).size, 30, `graine ${graine}`);
  }
});

test("une étoile à petit répertoire ne se répète pas tant qu'il lui reste des calculs", () => {
  const f61 = ETOILES.filter(x => x.cle === "F6-1");
  for (const graine of [1, 7, 8, 9]) assert.equal(new Set(tirer(f61, graine, 30).map(x => x.calcul.texte)).size, 30, `graine ${graine}`);
});

test("une étoile qui a peu de calculs donne quand même la série entière", () => {
  for (const x of ETOILES.filter((_, i) => i % 12 === 0)) assert.equal(tirer([x], 7, 30).length, 30, x.cle);
});

test("la même graine redonne la même série", () => {
  const etoiles = ETOILES.slice(0, 5);
  const textes = () => tirer(etoiles, 99, 20).map(x => x.calcul.texte);
  assert.deepEqual(textes(), textes());
});

const lire = chemin => fs.readFileSync(new URL(chemin, import.meta.url), "utf8");
const maClasse = lire("../_serveur/public/prof/index.php");
const serveur = lire("../_serveur/public/lib/series_calcul.php");

test("Ma classe tire une série comme la page de l'élève, sans doublon", () => {
  const debut = maClasse.indexOf("  function calculsProjection(");
  const corps = maClasse.slice(debut, maClasse.indexOf("\n  }\n", debut) + 5);
  const calculs = new Function("CALCUL_EVAL", "CALCUL_CORE", "etoilesEval", "reponseProjetee", `${corps}; return calculsProjection;`)(EVAL, CORE, ETOILES, c => String(c.reponse).replace("-", "−"));
  // Une réponse négative après un signe se lit entre parenthèses : −2 − (−10) = 8.
  const relatifs = [1, 2, 3, 4, 5, 6].flatMap(graine => calculs(["R4-2"], 30, graine)).filter(x => /[+−×÷]\s*□/.test(x.texte) && /−/.test(x.reponse));
  assert.ok(relatifs.length);
  for (const x of relatifs) assert.match(x.dansCase, /^\(−.*\)$/, x.texte);
  const cles = ["R1-1", "R2-1", "R3-1", "C2-2", "L2-1", "E1-1"];
  const etoiles = ETOILES.filter(x => cles.includes(x.cle));
  for (let graine = 1; graine <= 20; graine += 1) {
    const textes = calculs(cles, 30, graine).map(x => x.texte);
    assert.equal(new Set(textes).size, 30, `graine ${graine}`);
    assert.deepEqual(textes, tirer(etoiles, graine, 30).map(x => x.calcul.texte), `graine ${graine} : la même série des deux côtés`);
  }
});

test("le serveur et Ma classe ont les mêmes réglages de tableau", () => {
  const nombres = (texte, motif) => JSON.parse(motif.exec(texte)[1]);
  assert.deepEqual(nombres(serveur, /const SECONDES_SERIE_CALCUL = (\[[^\]]*\]);/), nombres(maClasse, /const SECONDES_PROJECTION = (\[[^\]]*\]);/));
});

test("les séries gardées ne portent aucune donnée d'élève", () => {
  const table = /CREATE TABLE IF NOT EXISTS series_calcul \(([\s\S]*?)\n\) /.exec(lire("../_serveur/sql/schema-mysql.sql"))[1];
  assert.deepEqual([...table.matchAll(/^ {2}([a-z_]+) /gm)].map(m => m[1]), ["id", "prof_id", "nom", "contenu", "cree_le", "modifie_le"]);
  assert.match(lire("../_serveur/public/sauvegarde.php"), /const TABLES_SAUVEGARDEES = \[[^\]]*'series_calcul'/);
});

test("une session finie ne laisse pas la série d'un professeur au suivant", () => {
  assert.match(maClasse, /function oublierEtat\(\) \{[\s\S]{0,400}?evalApercu = null;\s+seriesEval = null;/);
});
