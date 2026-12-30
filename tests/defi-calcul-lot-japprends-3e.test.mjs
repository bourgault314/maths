// Lot « revue des J'apprends, la 3e » (17/12/2026 ; planches J2a et J2b,
// validées par Gwenaël) : comme pour la 4e, dans toute la ceinture de 3e,
// le calcul que montre la leçon (« On te montre ») ne compte plus comme
// déjà fait : J'apprends passe aussi par son cas, une fois, seul. Rien
// n'est enlevé ; Je tente ne change pas.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");

const TROISIEME = ["E4-3", "F7-2", "P4-4", "X5-1", "X5-2", "X6-1", "X6-2", "X7-3", "C2-5", "C5-2", "E1-4", "E1-5", "E1-6",
  "L1-4", "L2-7", "L2-8", "L2-9", "L2-10", "F15-3", "M14-1", "P5-1", "L4-1", "E3-1", "P8-1"];

test("la liste du lot = toutes les étoiles de la ceinture de 3e", () => {
  const troisieme = CORE.carte().lignes.filter(l => l.etage === 9).flatMap(l => l.cles).filter(c => !CORE.NEUVES_PB.includes(c)).sort();
  assert.deepEqual(troisieme, TROISIEME.slice().sort());
});

test("3e : chaque axe de la leçon est fait seul dans un cas de J'apprends", () => {
  for (const cle of TROISIEME) {
    const apprends = CORE.niveauDe(cle).niveau.apprends;
    const lecon = apprends.calculs.montre;
    const cible = new Set(CORE.cibleTentative(cle).axes || []);
    const axesLecon = CORE.axesTentative(cle, lecon).filter(axe => cible.has(axe));
    for (let g = 1; g <= 8; g += 1) {
      const cas = CORE.casDApprendre(cle, {graine: g, exclure: apprends.textes || []});
      const faits = new Set(cas.flatMap(c => c.axes));
      axesLecon.forEach(axe => assert.ok(faits.has(axe), `${cle} graine ${g} : « ${axe} » (leçon ${lecon.texte}) jamais à faire`));
      cas.forEach(c => assert.ok(!c.calculs.some(x => (apprends.textes || []).includes(x.texte)), `${cle} : la leçon reprise`));
      // (Les J'apprends de la 3e sont déjà longs : 9 cas au plus.)
      assert.ok(cas.length <= 9, `${cle} graine ${g} : ${cas.length} cas`);
    }
  }
});

test("copie du prof, cache et VERSION du lot", () => {
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.match(lire("../outils/calcul_mental/defi_calcul_modules.html"), /defi_calcul_core\.js\?v=20261230-1/);
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes)$/m);
});
