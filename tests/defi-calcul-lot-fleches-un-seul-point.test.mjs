// Lot « un seul ? dans les flèches » (10/12/2026, planches validées par
// Gwenaël le 10/12) :
//  1) les flèches des équations (E1-2 en 4e, E1-4 et E3-1 en 3e, E2-1, E2-2,
//     E2-3, E2-4 en seconde) n'ont plus qu'un « ? » à la fois, comme les
//     escaliers du lot « retouches » : le premier nombre cherché ; les
//     suivants sont des cases vides (bord gris) qui prennent leur « ? » à
//     leur tour. « Avec le dessin » se joue étape par étape (« −5𝑥 = 10 − 20
//     = □ », puis « 𝑥 = −10 ÷ (−5) = □ ») ; un nombre pas encore trouvé est
//     une case grise dans les lignes qui attendent, son signe compris ;
//  2) les inéquations de seconde : le nombre du milieu, puis le sens, puis le
//     nombre de 𝑥 ; J'écris (qui ne demande pas le sens) cherche le nombre du
//     milieu puis celui de 𝑥 ;
//  3) la seconde s'ouvre : 10 est le défaut, pour toutes les classes.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";
import {enX} from "./aide-defi-calcul-en-x.mjs";

const require = createRequire(import.meta.url);
const CORE = enX(require("../outils/calcul_mental/defi_calcul_core.js")); // (les tirages écrits en 𝑥)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const lire = chemin => readFileSync(new URL(chemin, import.meta.url), "utf8");
const graine = g => Math.imul(g, 2654435761) >>> 0;

const ETOILES = ["E1-2", "E1-4", "E3-1", "E2-1", "E2-2", "E2-3", "E2-4"];
const flechesDe = image => (image && image.outil === "t3-pile" ? (image.blocs.find(b => b.fleches) || {}).fleches : null);
const morceaux = f => f.lignes.flatMap(l => [...l.g, ...(l.s || []), ...l.d]).filter(m => Number.isInteger(m.cache));
function calculsDe(cle, tours = 30) {
  const vus = new Map();
  for (let g = 1; g <= tours; g += 1) {
    const serie = CORE.genererSerie(cle, {graine: graine(g), genre: "entraine", total: 25});
    [...serie, ...(serie.reserve || [])].forEach(c => vus.set(c.texte, c));
  }
  return [...vus.values()];
}
const plusieurs = c => new Set(morceaux(flechesDe(CORE.aideDe(c)) || {lignes: []}).map(m => m.cache)).size >= 2;
// Les « ? » qu'un dessin montre : un nombre cherché ni trouvé, ni connu, ni
// laissé pour plus tard (la règle de chaineEtat et t3Ensuite des aides).
const visibles = image => morceaux(flechesDe(image)).filter(m => image.masque && !image.fini && !(image.connus || []).includes(m.cache)
  && !(Number.isInteger(image.trouves) && image.trouves > m.cache) && !(m.ensuite && Number.isInteger(image.trouves) && m.cache > image.trouves)).map(m => m.cache);
const textes = svg => [...svg.matchAll(/<(?:text|tspan)[^>]*>([^<]*)</g)].map(m => m[1]);

test("toutes les flèches à plusieurs nombres cherchés se jouent étape par étape, un seul « ? » à la fois", () => {
  let vus = 0;
  // (−3𝑥 > 12 : rien avant le sens et le nombre, qui sont les deux cases —
  // voir le test des inéquations.)
  // (Une solution en fraction, « 𝑥 = □/□ » : ses étapes sont dans J'écris.)
  ETOILES.forEach(cle => calculsDe(cle).filter(plusieurs).filter(c => !/□\/□/.test(c.texte)).filter(c => !(cle === "E2-3" && c.px.b === 0)).forEach(c => {
    const f = flechesDe(CORE.aideDe(c));
    const caches = morceaux(f).map(m => m.cache);
    // Dans l'ordre de lecture : 0, 1, 2… ; tous sauf le premier, « ensuite ».
    assert.deepEqual([...new Set(caches)], [...new Set(caches)].map((_, k) => k), `${c.texte} : dans l'ordre`);
    morceaux(f).forEach(m => assert.equal(Boolean(m.ensuite), m.cache > 0, `${c.texte} : cache ${m.cache}`));
    const e = CORE.dessinAEtapesDe(c);
    assert.ok(e, `${c.texte} : à étapes`);
    assert.equal(e.dessins.length, e.etapes.length + 1);
    e.etapes.forEach((etape, k) => {
      const vu = [...new Set(visibles(e.dessins[k]))];
      assert.equal(vu.length, 1, `${c.texte}, étape ${k} : un seul « ? » (${vu})`);
    });
    assert.equal(visibles(e.dessins[e.etapes.length]).length, 0, `${c.texte} : à la fin, tout est trouvé`);
    // La dernière étape : la réponse du calcul (ou le calcul lui-même, à
    // plusieurs cases).
    const fin = e.etapes[e.etapes.length - 1];
    assert.deepEqual(fin.reponse, c.reponse, c.texte);
    // Le dessin : une case vide à bord gris par nombre laissé pour plus tard.
    const svg = AIDES.dessinerImage(e.dessins[0]);
    const vides = (svg.match(/stroke="#9fb6c6"/g) || []).length;
    assert.equal(vides, new Set(caches).size - 1, `${c.texte} : ${vides} cases vides`);
    // J'écris (3e, seconde) : un seul « ? » à sa première ligne aussi.
    const ecris = cle === "E1-2" ? null : CORE.ecrisDuCalcul(cle, c);
    if (ecris && flechesDe(ecris.dessins[0])) assert.equal(new Set(visibles(ecris.dessins[0])).size, 1, `${c.texte} : J'écris`);
    vus += 1;
  }));
  assert.ok(vus > 700, `${vus} calculs`);
});

test("les textes des étapes : le côté 𝑥, le nombre de la ligne d'avant, l'opération de la flèche", () => {
  const trouve = (cle, texte) => calculsDe(cle, 200).find(c => c.texte.replace(/\s/g, " ") === texte);
  const lus = (cle, texte) => CORE.dessinAEtapesDe(trouve(cle, texte)).etapes.map(e => [e.texte.replace(/\s/g, " "), e.reponse]);
  assert.deepEqual(lus("E1-4", "20 − 5𝑥 = 10 ; 𝑥 = □"), [["−5𝑥 = 10 − 20 = □", -10], ["𝑥 = −10 ÷ (−5) = □", 2]]);
  assert.deepEqual(lus("E1-4", "5𝑥 + 7 = 10𝑥 − 8 ; 𝑥 = □"), [["7 + 8 = □", 15], ["𝑥 = 15 ÷ 5 = □", 3]]); // (lot « les cas du brevet » : la liste tirée a changé, même sorte de calcul)
  assert.deepEqual(lus("E3-1", "−3(𝑥 + 7) = −36 ; 𝑥 = □"), [["𝑥 + 7 = −36 ÷ (−3) = □", 12], ["𝑥 = 12 − 7 = □", 5]]);
  assert.deepEqual(lus("E1-2", "3𝑥 + 13 = 25 ; 𝑥 = □"), [["3𝑥 = 25 − 13 = □", 12], ["𝑥 = 12 ÷ 3 = □", 4]]);
  // Le nombre trouvé avant reste une case grise dans la ligne qui attend :
  // « 𝑥 = −10 ÷ (−5) » cache son 3e morceau jusqu'à l'étape 0 faite.
  const e = CORE.dessinAEtapesDe(trouve("E1-4", "20 − 5𝑥 = 10 ; 𝑥 = □"));
  assert.deepEqual(e.etapes[1].caches, [[2, null, 0]]);
  assert.deepEqual(CORE.cachesEcris(e.etapes, "20 − 5𝑥 = 10"), [[], [[2, null, 0]]]);
  // La réponse donnée (deux fautes) : sans vert, `premier`.
  assert.deepEqual(e.premier[1].connus, [0]);
});

test("les inéquations : le nombre du milieu, puis le sens, puis le nombre ; jamais « 6𝑥 = … »", () => {
  const cas = calculsDe("E2-3", 60);
  const deux = cas.filter(c => c.px.b !== 0);
  const seul = cas.filter(c => c.px.b === 0);
  assert.ok(deux.length > 100 && seul.length > 5, `${deux.length}, ${seul.length}`);
  deux.forEach(c => {
    const e = CORE.dessinAEtapesDe(c);
    assert.equal(e.etapes.length, 2, c.texte);
    assert.doesNotMatch(e.etapes[0].texte, /𝑥/, `${c.texte} : ${e.etapes[0].texte}`);
    assert.equal(e.etapes[0].reponse, c.px.reste);
    assert.equal(e.etapes[1].texte, c.texte);
    // À l'étape du calcul, le « ? » est sur le sens (la première case).
    const f = flechesDe(e.dessins[1]);
    const sens = f.lignes[f.lignes.length - 1].s[0];
    assert.deepEqual(visibles(e.dessins[1]), [sens.cache]);
    assert.deepEqual(c.px.casesCache, [1, 2]);
    // J'écris : le nombre du milieu, puis celui de 𝑥 (le sens s'écrit avec lui).
    const ecris = CORE.ecrisDuCalcul("E2-3", c);
    assert.equal(ecris.etapes.length, 2);
    assert.deepEqual(ecris.dessins.slice(0, 2).map(d => d.trouves), [0, 2]);
    assert.deepEqual(visibles(ecris.dessins[0]), [0]);
    assert.deepEqual(visibles(ecris.dessins[1]), [2]);
  });
  seul.forEach(c => {
    // −3𝑥 > 12 : le sens a son « ? » tout de suite, le nombre attend.
    assert.deepEqual(visibles(CORE.aideDe(c)), [0], c.texte);
    assert.deepEqual(c.px.casesCache, [0, 1]);
    assert.deepEqual(c.px.ecrisCaches, [1]);
    assert.deepEqual(visibles(CORE.ecrisDuCalcul("E2-3", c).dessins[0]), [1]);
  });
});

test("la page : un nombre caché dans une ligne qui attend perd aussi son signe", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  assert.match(page, /return morceau\.replace\(\/−\?\\d\+/);
});

test("la seconde s'ouvre, partout (lot « ouvrir la première » : 11 est le défaut)", () => {
  assert.equal(P.SEUILS.seance.paliers, 11);
  assert.deepEqual(P.reglagesParDefaut(), {minutes: 10, palier: 11});
  assert.equal(P.reglagesDeSeance({}).palier, 11);
  const prof = lire("../_serveur/public/prof/index.php");
  assert.match(prof, /\[10, "Ceinture noire, 1er dan · seconde", "Ceinture noire, 1er dan · seconde"\],/); // (lot « la première » : la première, cachée, après)
  assert.doesNotMatch(prof, /seconde \(en préparation\)/);
  const applis = lire("../_serveur/public/lib/applis.php");
  assert.match(applis, /'etage' => \['choix' => \[11, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10\]\]/);
  assert.match(applis, /'valeurs' => \[1 => 3, 2 => 4, 3 => 5, 4 => 11\]/);
  // Le moteur de la page du professeur : la copie octet pour octet.
  ["core", "mon_parcours"].forEach(f => assert.equal(lire(`../_serveur/public/prof/defi_calcul_${f}.js`), lire(`../outils/calcul_mental/defi_calcul_${f}.js`)));
});

test("le cache de la page", () => {
  const page = lire("../outils/calcul_mental/defi_calcul_modules.html");
  ["core", "mon_parcours", "aides"].forEach(f => assert.match(page, new RegExp(`defi_calcul_${f}\\.js\\?v=20261230-1`)));
  assert.match(page, /defi_calcul\.css\?v=20261230-1/);
  assert.match(lire("../_serveur/public/VERSION"), /^lot soley-[a-z0-9-]+$|^lot anzan-[a-z0-9-]+$|^lot mon-boulier-[a-z0-9-]+$|^lot defi-conversions-[a-z0-9-]+$|^lot defi-calcul-lot-(?:toutes-les-ceintures|cas-du-brevet|clarte-des-aides|relecture-large|bas-de-l-ecran|aides-dans-l-ordre|etapes-animees|noms-des-etoiles|cinq-corrections|incoherences-applis|sans-repetition|ceinture-de-depart|menus-espace-prof|petits-problemes|corrections-relecture|aides-concretes|reunion-apres-japprends|aides-concretes-suite|etoiles-manquantes|mots-et-operations|types-de-japprends|faisable-de-tete|aides-du-programme|imprimer-ma-classe|derniers-defauts-ecran|series-gardees|petit-lot-aides|aides-ensemble|petites-reparations|ouvrir-la-premiere|onglet-series|mots-du-programme|hasard-des-tirages|choisir-son-aide-et-v9|lent-carres-cases|je-fais-le-point|series-et-evaluations|correction-sur-le-clavier|fraction-simplifiee|t1-cp-aides|petits-defauts-ecran|outil-de-classe|accolade-et-schema|outil-unique|soustraction-en-ligne|calculs-lourds|evaluation-tableau|aides-recherche|calcul-en-ligne|aide-suivante|evaluation-ecrans|correctifs-codex|securite-serveur|evaluation-relecture|evaluation-serveur|lecon-reprend|fleche-et-dixiemes|seance-pas-trop-tot|evaluation-apercu|decimaux-un-peu-de-tout|gestes-et-questions|continuer-reste-la|plus-facile-tablette|japprends-toutes|carnet-de-l-annee|japprends-4e|mots-des-programmes|premiere-c|proportionnalite-cm1-cm2|premiere-b|premiere|seconde-complete|fleches-un-seul-point|taper-dans-le-dessin|bande-et-fractions|dessin-qui-se-construit|c-est-vrai-mais|fractions-une-case|ouverture-rapide|journal-des-etoiles|A-distributivite|dernieres-aides|pourcentages-une-barre|etoile-qui-a-tenu|autrement-par-eleve|fiche-eleve|classe-semaines|aides-validees|ce-qui-resiste|etoiles-cliquables|racines-de-tete|ecris-bloques)$|^lot defi-conversions-ma-classe-lot-a$/m);
});
