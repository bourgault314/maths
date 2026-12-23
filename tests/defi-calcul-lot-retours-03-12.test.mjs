// Défi calcul — lot « retours d'élèves du 03/12/2026 ».
//
// 1. « Pour les 2 bulles c'est pas clair laquelle on tape » : le bord bleu
//    de la case où l'on tape n'était dessiné que dans la fraction à deux
//    cases (□/□). Il manquait à « 31 = □ × 4 + □ » (Quotient et reste, la
//    ligne « Je multiplie, je divise » de la 6e), « 51/7 = □ + □/7 »,
//    « □ < 30/9 < □ » et « 56 = □ × □ ». La classe `est-active` était bien
//    posée (les recettes la lisaient : on croyait que c'était fait), mais la
//    feuille de style ne la dessinait que dans `.dc-frac-cases`.
// 2. « Quand on a tout fini, il marque qu'on est blanc jaune » : quand toutes
//    les étoiles sont gagnées, `carteEleve` rendait le PREMIER étage comme
//    étage en cours ; la tuile de Mon espace montrait la ceinture
//    blanche-jaune. C'est maintenant le dernier étage.
//
//   node --test tests/defi-calcul-lot-retours-03-12.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const CARTE = CORE.carte();
const J = "2026-12-03";
const de = k => { const [module, n] = k.split("-"); return {module, niveau: Number(n)}; };
const ETAGE = {};
CARTE.modules.forEach(m => m.paliers.forEach((palier, i) => { if (palier) ETAGE[`${m.id}-${i + 1}`] = palier; }));

// Un élève qui gagne, par « Je tente », toutes les étoiles jusqu'à la 6e
// (dans l'ordre de la carte : celle d'avant ouvre la suivante).
function toutGagne(jusqua = 6) {
  let p = P.creerParcours();
  const cles = CARTE.ordre.filter(k => ETAGE[k] <= jusqua);
  for (let tour = 0; tour < 4; tour += 1) {
    for (const k of cles) {
      const n = CORE.tailleTentative(k);
      const r = P.appliquerTentative(p, Object.assign(de(k), {reponses: Array.from({length: n}, () => ({juste: true, ms: 1500}))}), {aujourdhui: J, carte: CARTE, palier: jusqua});
      if (r && r.parcours && r.reussi) p = r.parcours;
    }
  }
  return p;
}

test("tout gagné jusqu'à la 6e : l'étage en cours est la 6e, pas le CP", () => {
  const p = toutGagne(6);
  const carte = P.carteEleve(p, CARTE, {aujourdhui: J, palier: 6});
  assert.ok(carte.etages.every(e => e.etoiles === e.total), JSON.stringify(carte.etages.map(e => [e.etage, e.etoiles, e.total])));
  assert.equal(carte.courant, 6);
  // Une étoile qui manque encore : l'étage en cours redevient le premier qui en a une à gagner.
  const neuf = P.carteEleve(P.creerParcours(), CARTE, {aujourdhui: J, palier: 6});
  assert.equal(neuf.courant, 1, "un élève neuf : le CP");
});

test("la tuile de Mon espace : la ceinture bleue, pleine, et les étoiles de la 6e", () => {
  const page = lire("../_serveur/public/index.php");
  const debut = page.indexOf('    "defi-calcul": {');
  const corps = page.slice(page.indexOf("lecteur: (P, brut, reglages) => {", debut) + "lecteur: ".length);
  // La fonction fléchée entière : jusqu'à l'accolade qui la ferme.
  let niveau = 0;
  let fin = corps.indexOf("{");
  for (; fin < corps.length; fin += 1) {
    if (corps[fin] === "{") niveau += 1;
    if (corps[fin] === "}") { niveau -= 1; if (niveau === 0) break; }
  }
  const source = corps.slice(0, fin + 1);
  const window = {MATHSGO_DEFI_CALCUL_CORE: CORE};
  const lecteur = vm.runInNewContext(`(${source})`, {window});
  const p = toutGagne(6);
  // (Lot « le jour validé » : une classe réglée sur la 6e — par défaut, la 5e est ouverte.)
  const vu = lecteur(P, p, {"defi-calcul": {etage: 6}});
  const sixieme = P.carteEleve(p, CARTE, {aujourdhui: J, palier: 6}).etages.find(e => e.etage === 6);
  assert.deepEqual([vu.ceinture.n, vu.ceinture.rempli], [6, 1]);
  assert.equal(vu.compte, `${CORE.CEINTURES[6].nom} · ${sixieme.total} étoiles sur ${sixieme.total}`);
  assert.doesNotMatch(vu.compte, /blanche-jaune/);
  // Par défaut (lot « le jour validé ») : la 5e est ouverte, la violette est à gagner.
  const cinquieme = P.carteEleve(p, CARTE, {aujourdhui: J}).etages.find(e => e.etage === 7);
  assert.equal(lecteur(P, p, {}).compte, `${CORE.CEINTURES[7].nom} · 0 étoile sur ${cinquieme.total}`);
});

test("les cases à toucher : le bord bleu sur toutes, pas seulement dans la fraction", () => {
  const css = lire("../outils/calcul_mental/defi_calcul.css");
  // (Lot 5e-D, idée d'un élève du 04/12 : la même règle pour une case seule.)
  assert.match(css, /\n\.inline-answer\.est-active \{ border-color: var\(--blue\); background: #f2f7ff; box-shadow: inset 0 0 0 \.03em var\(--blue\), 0 0 0 \.07em #d5e5fb; \}/);
  assert.match(css, /\n\.inline-answer\[data-partie\] \{ cursor: pointer;/);
  assert.doesNotMatch(css, /\.dc-frac-cases \.inline-answer\.est-active/, "plus de règle réservée à la fraction");
  // Toutes les écritures à plusieurs cases de la carte : chaque case porte
  // `data-partie` (elle se touche, elle a le bord bleu quand on y tape).
  const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
  const textes = new Set();
  CARTE.ordre.forEach(k => {
    for (const graine of [1, 2, 3, 4, 5]) CORE.genererTentative(k, {graine}).forEach(c => { if ((String(c.texte).match(/□/g) || []).length >= 2) textes.add(c.texte); });
  });
  assert.ok(textes.size >= 5, [...textes].join(" | "));
  const formes = new Set();
  for (const texte of textes) {
    const parties = [];
    globalThis.document = {
      createTextNode: t => ({nodeType: 3, textContent: t}),
      createElement: () => ({classList: {add() {}}, setAttribute() {}, append() {}, nodeType: 1, childNodes: []})
    };
    AIDES.noeudsCalcul(texte, {caseReponse: partie => { parties.push(partie); return {nodeType: 1, childNodes: []}; }});
    delete globalThis.document;
    assert.ok(parties.length >= 2 && parties.every(Boolean), `${texte} : chaque case a sa partie (${JSON.stringify(parties)})`);
    assert.equal(new Set(parties).size, parties.length, `${texte} : des parties différentes`);
    formes.add(texte.replace(/\d+/g, "n"));
  }
  // Les écritures vues : quotient et reste, décomposition, fraction à deux cases…
  ["n = □ × n + □", "n/n = □ + □/n"].forEach(f => assert.ok(formes.has(f), `${f} dans ${[...formes].join(" | ")}`));
});

test("la page : le cache monté ; les copies du professeur identiques", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261223-31`)));
  assert.match(page, /defi_calcul\.css\?v=20261223-31/);
  for (const f of ["defi_calcul_core.js", "defi_calcul_mon_parcours.js"]) {
    assert.equal(lire(`../outils/calcul_mental/${f}`), lire(`../_serveur/public/prof/${f}`), f);
  }
});
