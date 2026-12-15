// Tests automatiques du moteur de recherche (prototype d'audit). Lancer : node --test tests/
import test from "node:test"; import assert from "node:assert/strict";
import { createRequire } from "node:module";
const R = createRequire(import.meta.url)("../assets/js/catalogue-recherche.js");

const fiches = [
  { title: "Défi tables", path: "outils/calcul_mental/defi_tables.html", description: "Apprendre une table, s’entraîner, la valider.", keywords: ["tables de multiplication"], notions: ["Calcul mental"], domains: ["Nombres et calculs"] },
  { title: "Moulin de Pythagore", path: "outils/plateaux_manipulation/moulin_pythagore.html", description: "Déplacer les pièces de puzzles.", keywords: ["théorème"], notions: ["Pythagore"], domains: ["Espace et géométrie"] },
  { title: "Boulier Montessori", path: "b.html", description: "Un boulier pour le primaire.", keywords: [], notions: ["Numération"], domains: ["Nombres et calculs"] },
  { title: "Aire et périmètre", path: "a.html", description: "Comparer aire et périmètre.", keywords: [], notions: ["Aires et périmètres"], domains: ["Grandeurs"] },
  { title: "Nombres relatifs — sommes", path: "r.html", description: "Additionner des relatifs.", keywords: [], notions: ["Nombres relatifs"], domains: [] }
];
const premier = (q) => R.chercher(fiches, q)[0]?.fiche.title;

test("pluriel et singulier se valent", () => { assert.equal(premier("table"), "Défi tables"); assert.equal(premier("tables"), "Défi tables"); });
test("une faute de frappe est tolérée sur un mot long", () => assert.equal(premier("pytagore"), "Moulin de Pythagore"));
test("accents et majuscules ignorés", () => assert.equal(premier("PYTHAGORÉ"), "Moulin de Pythagore"));
test("mots outils et nombres ignorés : « table de 7 »", () => assert.equal(premier("table de 7"), "Défi tables"));
test("synonyme d'élève : négatifs → relatifs", () => assert.equal(premier("nombres négatifs"), "Nombres relatifs — sommes"));
test("début de mot seulement : « aire » ne trouve pas « primaire »", () => {
  const titres = R.chercher(fiches, "aire").map((r) => r.fiche.title);
  assert.deepEqual(titres, ["Aire et périmètre"]);
});
test("le titre pèse plus que la description", () => {
  const r = R.chercher(fiches, "boulier");
  assert.equal(r[0].fiche.title, "Boulier Montessori");
});
test("zéro pertinent : rien d'inventé pour une notion absente", () => assert.equal(R.chercher(fiches, "minecraft").length, 0));
test("distance bornée", () => { assert.equal(R.distance("fration", "fraction", 1), 1); assert.ok(R.distance("abc", "xyz", 1) > 1); });
test("déterministe : même requête, même ordre", () => assert.deepEqual(R.chercher(fiches, "nombres"), R.chercher(fiches, "nombres")));

// Ajouts de la synthèse (intentions reprises de la proposition ChatGPT).
const avecIntentions = [...fiches,
  { title: "Automatismes Cycle 4 – DNB", path: "auto/index.html", description: "Séries et diaporamas.", keywords: ["automatismes"], notions: [], domains: [] },
  { title: "Les livrets SPLAT!", path: "outils/livrets_splat.html", description: "Livrets à plier.", keywords: ["splat"], notions: [], domains: [] },
  { title: "Évaluations nationales 6e – 3e", path: "outils/evaluations_nationales/", description: "Se tester.", keywords: ["6e", "5e", "4e", "3e"], notions: [], domains: [] }];
const r1 = (q) => R.chercher(avecIntentions, q)[0];
test("« brevet » mène aux automatismes sans que le mot soit dans la fiche", () => assert.equal(r1("brevet").fiche.path, "auto/index.html"));
test("« table de 7 » : Défi tables en tête, avec l'indice du premier écran", () => {
  const r = r1("table de 7"); assert.equal(r.fiche.title, "Défi tables"); assert.match(r.indice, /table de 7/);
});
test("« 4ème », « quatrième » et « 4e » se valent et ouvrent le portail sur la classe", () => {
  for (const q of ["4ème", "quatrième", "4e"]) assert.equal(r1(q).lien, "outils/evaluations_nationales/?niveau=4e");
});
test("un niveau n'exclut pas : « pythagore 3e » garde le Moulin", () => assert.equal(r1("pythagore 3e").fiche.title, "Moulin de Pythagore"));
test("« histoires de splat » ouvre l'onglet des histoires", () => assert.equal(r1("histoires de splat").lien, "outils/livrets_splat.html#histoires"));
test("« eval nat » trouve le portail", () => assert.equal(r1("eval nat").fiche.path, "outils/evaluations_nationales/"));
test("une intention ne supprime pas les autres résultats", () => assert.ok(R.chercher(avecIntentions, "table de 7").length >= 1));
test("« table de 7 » ne ramène pas les outils qui parlent de « tableau »", () => {
  const avecTableau = [...fiches, { title: "Glisse-entiers", path: "g.html", description: "Faire glisser les chiffres dans le tableau de numération.", keywords: [], notions: ["Numération"], domains: [] }];
  const titres = R.chercher(avecTableau, "table de 7").map((r) => r.fiche.title);
  assert.ok(titres.includes("Défi tables"));
  assert.ok(!titres.includes("Glisse-entiers"));
});
