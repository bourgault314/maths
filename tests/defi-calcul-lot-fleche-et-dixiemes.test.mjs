// Lot « la flèche en cours et les dixièmes qui s'écrivent » (18/12/2026),
// planches de nuit validées par Gwenaël le 18/12 :
//  - N3 : dans la droite à sauts à étapes, seule la flèche du calcul en
//    cours se trace (~1 s), celles d'avant pâlissent, celles d'après
//    attendent ; le saut direct se trace à la fin (25 − 8 : − 10, + 2, − 8).
//  - N1 : le carré de 100 à colorier (D1, Je manipule) écrit « 1 » sous
//    chaque carré plein, et 0,1 ; 0,2 ; … sous le carré colorié.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const compte = (svg, motif) => (svg.match(motif) || []).length;

const A6 = {outil: "droite-sauts", depart: 25, sauts: [{val: -10}, {val: 2}], direct: -8, inconnues: [1, 2]};

test("N3 : la flèche en cours se trace, celles d'avant pâlissent, celles d'après attendent", () => {
  const d = CORE.dessinAEtapes(A6, "25 − 8 = □", 17);
  assert.deepEqual(d.etapes.map(e => e.texte), ["25 − 10 = □", "25 − 8 = □"]);
  assert.deepEqual(d.dessins[0].enCours, [1]);
  assert.deepEqual(d.dessins[1].enCours, [2]);
  assert.equal(d.dessins[2].directEnCours, true);
  const [debut, milieu, fin] = d.dessins.map(dessin => AIDES.dessinerImage(dessin));
  // 1er calcul : une seule flèche, qui se trace ; pas de + 2 ni de − 8.
  assert.equal(compte(debut, /class="dc-fl-trace"/g), 1);
  assert.match(debut, /− 10/);
  assert.doesNotMatch(debut, />\+ 2</);
  assert.doesNotMatch(debut, />− 8</);
  assert.doesNotMatch(debut, /stroke-dasharray="7 5"/, "la flèche en cours est pleine");
  // 2e calcul : − 10 pâle, + 2 se trace, − 8 attend.
  assert.equal(compte(milieu, /class="dc-fl-trace"/g), 1);
  assert.match(milieu, /<g opacity="\.3">[^]*− 10/);
  assert.match(milieu, />\+ 2</);
  assert.doesNotMatch(milieu, />− 8</);
  // La fin : tout pâle, le saut direct se trace vite.
  assert.equal(compte(fin, /class="dc-fl-trace dc-fl-vite"/g), 1);
  assert.equal(compte(fin, /<g opacity="\.3">/g), 2);
  assert.match(fin, />− 8</);
  // Le dessin garde sa taille d'une étape à l'autre.
  assert.equal(new Set(d.dessins.map(x => /viewBox="([^"]+)"/.exec(AIDES.dessinerImage(x))[1])).size, 1);
  // Donné ou révélé : tout le dessin, comme avant (aucune flèche ne se trace).
  [d.premier, d.revele].forEach(x => assert.doesNotMatch(AIDES.dessinerImage(x), /dc-fl-trace/));
  // Sans étapes (l'aide seule), rien ne change.
  const seule = AIDES.dessinerImage(A6);
  assert.doesNotMatch(seule, /dc-fl-trace|opacity="\.3"/);
  assert.match(seule, /stroke-dasharray="7 5"/);
});

test("N3 : sans saut direct, la fin montre tous les sauts comme avant", () => {
  const sans = {outil: "droite-sauts", depart: 48, sauts: [{val: 2}, {val: 1}], inconnues: [1, 2]};
  const d = CORE.dessinAEtapes(sans, "48 + 3 = □", 51);
  assert.ok(d);
  assert.ok(!d.dessins[2].enCours && !d.dessins[2].directEnCours);
  assert.doesNotMatch(AIDES.dessinerImage(d.dessins[2]), /dc-fl-trace|opacity="\.3"/);
});

test("N3 : l'animation (et sa version sans mouvement)", () => {
  const css = lire("../outils/calcul_mental/defi_calcul.css");
  assert.match(css, /\.dc-fl-trace \{ stroke-dasharray: 1; stroke-dashoffset: 1; animation: dc-fl-trace \.9s/);
  assert.match(css, /\.dc-fl-trace\.dc-fl-vite \{ animation-duration: \.35s/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{\n  \.dc-fl-trace \{ animation: none; stroke-dashoffset: 0; \}\n  \.dc-fl-bout \{ animation: none; opacity: 1; \}/);
});

test("N1 : « 1 » sous les carrés pleins, le nombre colorié sous le carré", () => {
  const aides = lire("../outils/calcul_mental/defi_calcul_aides.js");
  assert.match(aides, /carreSvg\(2, 2, 200, 10, 0\)\}<\/svg><b class="dc-carre-nombre" aria-hidden="true">1<\/b>/);
  assert.match(aides, /<b class="dc-carre-nombre" aria-hidden="true">\$\{ecrit\(\)\}<\/b>/);
  // La règle d'écriture, rejouée ici : dixièmes puis centièmes.
  const ecrit = (dixiemes, centiemes) => {
    const n = dixiemes * 10 + centiemes;
    if (!n) return "";
    if (n >= 100) return "1";
    return `0,${String(n).padStart(2, "0").replace(/0$/, "")}`;
  };
  assert.match(aides, /const n = etat\.dixiemes \* 10 \+ etat\.centiemes;\n      if \(!n\) return "";\n      if \(n >= 100\) return "1";\n      return `0,\$\{String\(n\)\.padStart\(2, "0"\)\.replace\(\/0\$\/, ""\)\}`;/);
  assert.deepEqual([ecrit(0, 0), ecrit(1, 0), ecrit(7, 0), ecrit(5, 0), ecrit(5, 5), ecrit(0, 3), ecrit(7, 3)], ["", "0,1", "0,7", "0,5", "0,55", "0,03", "0,73"]);
  const css = lire("../outils/calcul_mental/defi_calcul.css");
  assert.match(css, /\.dc-carre-scene \.dc-carre-nombre \{/);
  assert.match(css, /\.dc-carre-scene:not\(\.dc-carre-op-scene\) > \.dc-carre-grand \{ width: min\(230px, calc\(33dvh - 2rem\)/);
});

test("la livraison : cache, copie prof, VERSION", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(page, /defi_calcul\.css\?v=20261230-2/);
  assert.equal(lire("../_serveur/public/prof/defi_calcul_core.js"), lire("../outils/calcul_mental/defi_calcul_core.js"));
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes)$/m);
});
