import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

// Défi conversions, lot « les étoiles du jour » (13/12/2026) : dans la fiche
// d'un élève, sous chaque jour, les étoiles de ce jour par leur nom ; dans
// « À reprendre en classe », les erreurs qui reviennent dans la classe
// (repris de Défi calcul). Aucune donnée nouvelle : le parcours v4 (gagnée,
// dernier geste, les 100 réponses fausses du lot F). Ici, les règles de la
// page (recopiées telles quelles de _serveur/public/prof/index.php) ; la
// page, au navigateur : tests/defi-conversions-lot-5-ecrans.cjs.

const page = readFileSync(new URL("../_serveur/public/prof/index.php", import.meta.url), "utf8");
const morceau = (debut, fin) => {
  const a = page.indexOf(debut);
  const b = page.indexOf(fin, a);
  assert.ok(a > 0 && b > a, `trouvé : ${debut}`);
  return page.slice(a, b);
};

const ETOILES = [
  {cle: "R1", nom: "Repères", long: "Mes premiers repères", ceinture: "jaune"},
  {cle: "C1", nom: "m et cm", long: "Les longueurs : m et cm", ceinture: "jaune"},
  {cle: "C2", nom: "kg et g", long: "Les masses : kg et g", ceinture: "jaune"},
  {cle: "D1", nom: "Heures", long: "Lire l’heure", ceinture: "orange"},
  {cle: "D2", nom: "Minutes", long: "Les minutes", ceinture: "orange"},
  {cle: "P1", nom: "Problèmes", long: "Petits problèmes", ceinture: "orange"}
];
const AUJ = "2026-12-13";
const jourPlus = (jour, n) => { const d = new Date(`${jour}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const duJour = morceau("  function etoilesDuJourConv(lu, jour) {", "  // Le tableau des séances, jour par jour");
const classe = morceau("  const JOURS_REPRENDRE_CONV = 14;", "  function dessinerReprendreConv(toutes) {");
const R = new Function("etoilesConv", "nomEtoileConv", "jourPlus", "aujourdhuiSuivi",
  `${duJour}\n${classe}\nreturn {etoilesDuJourConv, texteEtoilesDuJourConv, erreursClasseConv, JOURS_REPRENDRE_CONV};`)(
  () => ETOILES, e => e.long || e.nom, jourPlus, () => AUJ);

const lu = (etoiles, rates = []) => ({lisible: true, commence: true, parEtoile: new Map(Object.entries(etoiles)), rates});
const x = (gagneeLe = null, geste = null) => ({etat: gagneeLe ? "gagnee" : "essai", gagneeLe, geste});
const rate = (etoile, jour, plus = {}) => Object.assign({etoile, jour, texte: "1 m = … cm", donnee: "10", attendue: "100", jnsp: false, decalage: false}, plus);

test("les étoiles d'un jour : gagnée, erreurs, travaillée, dans l'ordre de la carte", () => {
  const l = lu({C1: x("2026-12-10", "2026-12-12"), R1: x("2026-12-10", "2026-12-10"), D1: x(null, "2026-12-10"), C2: x(null, "2026-12-11")},
    [rate("C1", "2026-12-10"), rate("C1", "2026-12-10"), rate("D2", "2026-12-10")]);
  const liste = R.etoilesDuJourConv(l, "2026-12-10");
  assert.deepEqual(liste.map(o => [o.etoile.cle, o.gagnee, o.erreurs, o.travaillee]),
    [["R1", true, 0, true], ["C1", true, 2, false], ["D1", false, 0, true], ["D2", false, 1, false]]);
  assert.equal(R.texteEtoilesDuJourConv(liste),
    "Mes premiers repères (gagnée) · Les longueurs : m et cm (gagnée, 2 erreurs) · Lire l’heure · Les minutes (1 erreur)");
});

test("cas limites d'un jour : rien ce jour-là, un parcours sans erreurs (v3), une étoile hors de la carte, pas de lecture", () => {
  const l = lu({C1: x("2026-12-10", "2026-12-10")});
  assert.deepEqual(R.etoilesDuJourConv(l, "2026-12-09"), []);
  assert.deepEqual(R.etoilesDuJourConv({parEtoile: new Map([["C1", x(null, "2026-12-09")]])}, "2026-12-09").map(o => o.etoile.cle), ["C1"], "sans `rates`");
  assert.deepEqual(R.etoilesDuJourConv(lu({}, [rate("ZZ9", "2026-12-09")]), "2026-12-09"), [], "un code inconnu n'est pas nommé");
  assert.deepEqual(R.etoilesDuJourConv(null, "2026-12-09"), []);
  assert.deepEqual(R.etoilesDuJourConv(l, null), []);
});

test("au-delà de 4 noms : « et N autres » (jamais « et 1 autre »)", () => {
  const tous = Object.fromEntries(ETOILES.map(e => [e.cle, x(null, "2026-12-12")]));
  const liste = R.etoilesDuJourConv(lu(tous), "2026-12-12");
  assert.equal(liste.length, 6);
  assert.match(R.texteEtoilesDuJourConv(liste), / · et 2 autres$/);
  assert.equal(R.texteEtoilesDuJourConv(liste.slice(0, 5)).split(" · ").length, 5, "5 noms : tous écrits");
});

test("la classe : une étoile compte à partir de 2 élèves, sur les 14 derniers jours, sans les jours à venir", () => {
  const eleves = [
    {lu: lu({}, [rate("C1", AUJ), rate("C1", jourPlus(AUJ, -1)), rate("D1", AUJ)])},
    {lu: lu({}, [rate("C1", jourPlus(AUJ, -13)), rate("D1", jourPlus(AUJ, -14)), rate("D2", jourPlus(AUJ, 1))])},
    {lu: lu({}, [rate("D2", AUJ)])}
  ];
  const r = R.erreursClasseConv(eleves, AUJ);
  assert.deepEqual(r.liste.map(o => [o.cle, o.eleves.length, o.n]), [["C1", 2, 3]], "D1 : le 2e est hors fenêtre ; D2 : le 2e est demain");
});

test("la classe : ordre, exemple, décalages, « Je ne sais pas », élèves sans rien", () => {
  const a = {lu: lu({}, [rate("C2", AUJ, {decalage: true, donnee: "40", texte: "4 kg = … g", attendue: "4 000"}), rate("C2", jourPlus(AUJ, -2), {decalage: true}),
    rate("C1", AUJ, {jnsp: true, donnee: ""})])};
  const b = {lu: lu({}, [rate("C2", jourPlus(AUJ, -1), {jnsp: true, donnee: ""}), rate("C1", jourPlus(AUJ, -3), {donnee: "1"})])};
  const c = {lu: lu({}, [rate("C2", jourPlus(AUJ, -5)), rate("C1", jourPlus(AUJ, -5), {decalage: true})])};
  const neuf = {lu: {lisible: true, commence: false, rates: [rate("C1", AUJ)]}};
  const casse = {lu: {lisible: true, commence: true, rates: "?"}};
  const r = R.erreursClasseConv([a, b, c, neuf, casse, {}], AUJ);
  assert.deepEqual(r.liste.map(o => [o.cle, o.eleves.length, o.n, o.decalages, o.jnsp]), [["C2", 3, 4, 2, 1], ["C1", 3, 3, 1, 1]], "le plus d'erreurs d'abord à élèves égaux");
  assert.equal(r.liste[0].exemple.donnee, "40", "l'exemple : la réponse écrite la plus récente");
  assert.equal(r.liste[1].exemple.donnee, "1", "jamais un « Je ne sais pas » en exemple");
  assert.deepEqual(r.decalage.eleves, [a], "le décalage de virgule : 2 fois ou plus chez un même élève");
  assert.equal(r.decalage.n, 2);
});

test("la page : les noms sous chaque jour, la carte de la classe, rien de nouveau demandé au serveur", () => {
  const fiche = morceau("  function contenuConversions(eleve) {", "  // ----- Défi conversions, lot F");
  assert.match(fiche, /tableJoursConv\(recents, lu\)/);
  assert.match(fiche, /tableJoursConv\(anciens, lu\)/);
  assert.match(fiche, /etoilesDuJourConv\(lu, jour\)/, "aussi dans la bulle des 14 cases");
  const carte = morceau("  function dessinerReprendreConv(toutes) {", "  // « ven. 05/12 »");
  assert.match(carte, /erreursClasseConv\(liste\)/);
  assert.match(carte, /lienProjeterConv\(o\.etoile\)/);
  [fiche, carte, duJour, classe].forEach(t => assert.doesNotMatch(t, /api\(|fetch\(|innerHTML|\.code\b/));
  // Des mots sans genre dans ce que lit le professeur.
  [carte, duJour, classe].forEach(t => assert.doesNotMatch(t, /trompés|\b(il|elle) a\b/));
});
