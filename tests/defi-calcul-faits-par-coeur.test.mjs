// « À retenir » des étoiles par cœur : tous les faits, dans les deux sens
// (Gwenaël, 25/12/2026 : « tu n'as pas mis toutes les sommes […] tu n'as pas
// écrit 2 plus 5 égale 7 »), et jamais « je les sais par cœur » pour règle.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const RETENIR = require("../outils/calcul_mental/defi_calcul_retenir.js");
const PAGE = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
const net = t => String(t).replace(/\s/g, "");
const sommes = cle => new Set(RETENIR.faits(cle).groupes.flat(2).flatMap(([a, b]) => [`${a}+${b}`, `${b}+${a}`]));

test("les sommes : toutes celles que l'étoile demande sont sur sa carte, dans les deux sens", () => {
  for (const cle of ["A1-1", "A1-4", "A1-5", "A1-6", "A1-7"]) {
    const carte = sommes(cle);
    for (let graine = 1; graine <= 30; graine += 1) for (const calcul of CORE.genererSerie(cle, {graine, genre: "entraine", total: 20, exclure: []})) {
      const m = net(calcul.texte).replace("□", String(calcul.reponse)).match(/(\d+)\+(\d+)/);
      if (m) assert.ok(carte.has(`${m[1]}+${m[2]}`), `${cle} : ${calcul.texte}`);
    }
  }
  const jusqua7 = sommes("A1-4");
  for (const s of [5, 6, 7]) for (let a = 1; a < s; a += 1) assert.ok(jusqua7.has(`${a}+${s - a}`), `${a} + ${s - a} = ${s}`);
});

test("les listes écrites à la main sont justes", () => {
  for (const cle of ["F1-2", "F1-3"]) for (const fait of RETENIR.faits(cle).liste) {
    const [, n, d, v] = net(fait).match(/^(\d+)\/(\d+)=([\d,]+)$/);
    assert.ok(Math.abs(n / d - Number(v.replace(",", "."))) < 1e-9, fait);
  }
});

test("chaque étoile de la liste a sa carte ; aucune règle ne dit « par cœur »", () => {
  for (const [cle, faits] of Object.entries(RETENIR.FAITS)) {
    assert.ok(CORE.niveauDe(cle), cle);
    if (faits.coeur) assert.ok(CORE.carteParCoeur(cle).blocs.length, cle);
  }
  for (const [cle, carte] of Object.entries(RETENIR.CARTES)) if (RETENIR.faits(cle)) assert.doesNotMatch(carte.phrase || "", /par cœur|je les (sais|connais)/i, cle);
});

test("la page les pose sous la règle, dans « À retenir »", () => {
  assert.match(PAGE, /const faits = tousLesFaits\(cleDe\(id, n\)\);/);
});
