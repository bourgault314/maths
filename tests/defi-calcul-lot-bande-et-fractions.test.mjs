// Lot « bande et fractions » (11/12/2026 ; planche 14 de l'audit « visuel
// des aides », validée par Gwenaël le 11/12) :
//  1) la bande des tables (« Les tables dans tous les sens ») : les
//     additions faites restent écrites l'une sous l'autre — 0 + 2 = 2,
//     2 + 2 = 4, 4 + 2 = 6 —, puis 3 × 2 ; celles d'après n'arrivent qu'à
//     leur tour ;
//  2) « Dénominateurs différents » et « Dénominateurs multiples » : on tape
//     le numérateur dans la fraction du dessin, une case à la fois, puis la
//     somme ; un seul « ? » à la fois (les cases pas encore atteintes sont
//     vides) ; en bas, le calcul de départ en petit.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const graine = g => Math.imul(g, 2654435761) >>> 0;
const cases = svg => (svg.match(/class="dc-case-tape"/g) || []).length;
const points = svg => (svg.match(/>\?</g) || []).length;

test("fractions : une case où l'on tape par étape, plus aucun « ? » ; aucune case à la fin", () => {
  let vus = 0;
  for (const cle of ["F10-1", "F9-3"]) {
    for (let g = 1; g <= 10; g += 1) {
      const serie = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25});
      for (const c of [...serie, ...(serie.reserve || [])]) {
        const r = CORE.dessinAEtapesDe(c);
        if (!r || r.dessins[0].outil !== "fois-fractions") continue;
        assert.ok(r.tape, `${cle} ${c.texte}`);
        vus += 1;
        const n = r.etapes.length;
        r.dessins.forEach((d, k) => {
          const svg = AIDES.dessinerImage(d);
          assert.equal(cases(svg), k < n ? 1 : 0, `${cle} ${c.texte} étape ${k}`);
          assert.equal(points(svg), 0, `${cle} ${c.texte} étape ${k}`);
        });
        r.premier.slice(1, n).forEach((d, k) => assert.equal(cases(AIDES.dessinerImage(d)), 1, `${cle} ${c.texte} donné ${k}`));
      }
    }
  }
  assert.ok(vus > 40, `fractions vues : ${vus}`);
});

test("fractions : sans `tape` (On te montre, J'écris), le dessin ne change pas", () => {
  const c = CORE.genererSerie("F10-1", {graine: graine(1), genre: "entraine", total: 25}).find(x => { const e = CORE.dessinAEtapesDe(x); return e && !e.seule; });
  // (Lot « fractions une case à la fois » : les petits dénominateurs passent
  // par le mur, on prend une conversion à flèches.)
  const d = CORE.dessinAEtapesDe(c).dessins[0];
  const sans = AIDES.dessinerImage(Object.assign({}, d, {tape: false}));
  assert.equal(cases(sans), 0);
  assert.ok(points(sans) >= 2);
});

// (Lot « une question à la fois », demande de Gwenaël du 23/12/2026 : seule la
// dernière trouvée reste au-dessus de la question — defi-calcul-lot-une-question-a-la-fois.)
test("bande des tables : le cache et la copie du professeur", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.equal(lire("../outils/calcul_mental/defi_calcul_core.js"), lire("../_serveur/public/prof/defi_calcul_core.js"), "la copie du professeur");
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-ma-classe-lot-a$/m);
});
