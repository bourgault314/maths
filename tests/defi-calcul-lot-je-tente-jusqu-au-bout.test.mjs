// Lot « Je tente jusqu'au bout » (validé par Gwenaël le 23/12/2026) : tous les
// calculs se jouent, « J'arrête » montre la correction. Le parcours, lui,
// compte comme avant. (Les écrans : …-je-tente-jusqu-au-bout-ecrans.cjs.)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const PAGE = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
const CARTE = CORE.carte();
const JOUR = "2026-12-23";
const jouer = justes => P.appliquerTentative(P.creerParcours(), {module: "A1", niveau: 6, reponses: justes.map(juste => ({juste, ms: 900}))},
  {aujourdhui: JOUR, carte: CARTE, ouvertes: ["A1-6"]});
const corps = nom => { const i = PAGE.indexOf(`function ${nom}(`); return PAGE.slice(i, PAGE.indexOf("\n      }\n", i)); };

test("manquée, puis jouée jusqu'au bout : ratée une seule fois, comme quand la série s'arrêtait au 2e faux", () => {
  const avant = jouer([false, false]);
  const apres = jouer([false, false, true, true, true]);
  assert.equal(avant.reussi, false);
  assert.equal(apres.reussi, false);
  assert.deepEqual(apres.parcours, avant.parcours, "la même progression");
  assert.equal(P.gestesDe(apres.parcours.gestes).filter(g => g.quoi === "tenteRate").length, 1);
});

test("la page : plus d'arrêt au 2e faux ; « J'arrête » avant d'avoir manqué l'étoile n'enregistre pas de raté", () => {
  assert.doesNotMatch(corps("avancerSerie"), /fauxPermis/);
  assert.match(PAGE, /\$\("game-menu"\)\.addEventListener\("click", arreterTentative\);/);
  assert.match(corps("arreterTentative"), /!serie\.reponses\.length\) \{ quitterSerie\(\); return; \}/, "aucune réponse : la carte");
  const fin = corps("finish");
  const arret = fin.indexOf('serie.genre === "tente" && serie.arretee && !tentativeManquee(serie)');
  assert.ok(arret > 0 && arret < fin.indexOf("compterTentative(serie)"), "arrêtée sans être manquée : rien n'est compté");
  assert.ok(arret > fin.indexOf("pagePlusAncienne()"), "une page ancienne le dit d'abord");
});
