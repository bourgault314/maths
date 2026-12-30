// Défi calcul — lot « ouverture rapide » (14/12/2026).
//
// La page mettait 21 s à s'ouvrir dans le Chrome de Gwenaël (mesure du
// 14/12 sur mathsgo.re : réseau 0,6 s, lecture de la progression 1 s, le
// reste dans defi_calcul_core.js). Le noyau fabriquait au chargement les
// viviers de TOUTES les étoiles, puis la carte (planDeCarte → la taille du
// « Je tente » de chaque étoile) les redemandait tous.
//   - les viviers sont fabriqués à leur première lecture (`paresseux`) ;
//   - les composeurs, les calculs imposés et la leçon d'un niveau lisent le
//     vivier au premier tirage ;
//   - carte().tentes/tours et, dans le moteur, la taille du « Je tente » et
//     le tour des retours d'une étoile sont lus à la première demande ;
//   - formaterNombre écrit un entier sans passer par toFixed.
// Les calculs ne changent pas : les générateurs sont déterministes, l'ordre
// de fabrication ne compte pas (vérifié avant la PR sur les 283 étoiles :
// séries, « Je tente », genererUn, leçons, tests de module, carte — mêmes
// empreintes que main 97aa485, même en lisant les étoiles à l'envers).
// Aucune donnée d'élève ne change.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";

const require = createRequire(import.meta.url);
const CHEMIN_CORE = require.resolve("../outils/calcul_mental/defi_calcul_core.js");
const CHEMIN_PARCOURS = require.resolve("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
// Un noyau tout neuf (aucun vivier encore fabriqué).
function neuf(chemin) {
  delete require.cache[chemin];
  return require(chemin);
}
const empreinte = v => createHash("md5").update(JSON.stringify(v, (k, x) => (typeof x === "function" ? "[fn]" : x))).digest("hex");

test("à l'ouverture, aucun vivier n'est fabriqué : ni le noyau, ni la carte, ni l'état de la séance", () => {
  const CORE = neuf(CHEMIN_CORE);
  assert.equal(CORE.viviersPrepares(), 0, "chargement du noyau");
  const carte = CORE.carte();
  assert.equal(CORE.viviersPrepares(), 0, "carte()");
  globalThis.MATHSGO_DEFI_CALCUL_CORE = CORE;
  const PARCOURS = neuf(CHEMIN_PARCOURS);
  PARCOURS.etatSeance(null, carte, {aujourdhui: "2026-12-14"});
  PARCOURS.etatCeintures(null, carte);
  assert.equal(CORE.viviersPrepares(), 0, "etatSeance / etatCeintures (ce que fait la page à l'ouverture)");
  CORE.genererSerie("D7-3", {graine: 1});
  assert.ok(CORE.viviersPrepares() > 0, "ouvrir une étoile fabrique son vivier");
  delete globalThis.MATHSGO_DEFI_CALCUL_CORE;
});

test("l'ordre dans lequel on ouvre les étoiles ne change aucun calcul (toutes les étoiles, à l'endroit et à l'envers)", () => {
  const tirer = (CORE, cles) => Object.fromEntries(cles.map(cle => [cle, empreinte([
    CORE.niveauDe(cle),
    CORE.genererSerie(cle, {graine: 3}),
    CORE.genererTentative(cle, {graine: 5}),
    CORE.exempleDeLecon(cle)
  ])]));
  const A = neuf(CHEMIN_CORE);
  const cles = A.MODULES.flatMap(m => m.niveaux.map(n => `${m.id}-${n.n}`));
  assert.ok(cles.length > 250);
  const endroit = tirer(A, cles);
  const B = neuf(CHEMIN_CORE);
  const envers = tirer(B, cles.slice().reverse());
  cles.forEach(cle => assert.equal(envers[cle], endroit[cle], cle));
  // Et la carte, lue après coup, donne les mêmes tailles de « Je tente ».
  const C = neuf(CHEMIN_CORE);
  assert.deepEqual(JSON.parse(JSON.stringify(C.carte())), JSON.parse(JSON.stringify(B.carte())));
});

test("la carte : tentes et tours, lus à la demande, valent tailleTentative et tourDeRetour", () => {
  const CORE = neuf(CHEMIN_CORE);
  const carte = CORE.carte();
  carte.modules.filter(m => m.construit).forEach(m => {
    const fiche = CORE.moduleDe(m.id);
    fiche.niveaux.forEach(niveau => {
      assert.equal(m.tentes[niveau.n - 1], CORE.tailleTentative(`${m.id}-${niveau.n}`), `${m.id}-${niveau.n}`);
      assert.equal(m.tours[niveau.n - 1], CORE.tourDeRetour(`${m.id}-${niveau.n}`), `${m.id}-${niveau.n}`);
    });
  });
});

test("formaterNombre : le chemin rapide des entiers écrit comme avant", () => {
  const CORE = neuf(CHEMIN_CORE);
  const avant = nombre => {
    const n = Number(nombre);
    if (!Number.isFinite(n)) return "";
    const signe = n < 0 ? "−" : "";
    const [entiere, decimales = ""] = Math.abs(n).toFixed(6).split(".");
    const groupes = entiere.replace(/\B(?=(\d{3})+(?!\d))/g, CORE.ESPACE_FINE);
    const reste = decimales.replace(/0+$/, "");
    return signe + groupes + (reste ? "," + reste : "");
  };
  const valeurs = [0, -0, 1, -1, 999, 1000, -1000, 123456789, 1e15, 9007199254740993, 1e20, -5e20, 1e21, 1e22, 2.5, 0.1 + 0.2, -3.0000001, 1e-7, -1e-7, NaN, Infinity, "12", "abc", null, undefined];
  for (let i = -20000; i <= 20000; i += 7) valeurs.push(i, i * 1013, i / 8, i / 1000);
  valeurs.forEach(v => assert.equal(CORE.formaterNombre(v), avant(v), String(v)));
});

test("la page, le cache, les copies du noyau et du moteur pour le professeur, VERSION", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(page, /defi_calcul\.css\?v=20261230-1/);
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.equal(lire("../_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("../outils/calcul_mental/defi_calcul_mon_parcours.js"));
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$/m);
});
