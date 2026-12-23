import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";

// Défi calcul, lot « le carnet de l'année » (17/12/2026 ; lot 2 du suivi sur
// l'année, proposition validée par Gwenaël le 15/12), version 30.
//
// Les séances ne gardent que les 60 dernières : chez un élève qui vient tous
// les jours, novembre sortait de la fiche du professeur en janvier. Le carnet
// garde, pour chacun des 300 derniers jours de travail, ses minutes et ses
// calculs du jour (faits, justes). Il se RECOPIE des séances à chaque
// relecture (le plus grand des deux, jour par jour) : rien ne compte deux
// fois, et un jour reste au carnet quand ses séances sortent des 60.
// Réunir deux carnets : jour par jour, le plus grand de chaque nombre, puis
// les 300 jours les plus récents (le même résultat dans tous les ordres).

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = chemin => readFileSync(join(racine, chemin), "utf8");
const exiger = createRequire(import.meta.url);
const P = exiger(join(racine, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = exiger(join(racine, "outils/calcul_mental/defi_calcul_core.js"));
const PROF = exiger(join(racine, "_serveur/public/prof/defi_calcul_mon_parcours.js"));
const PROF_CORE = exiger(join(racine, "_serveur/public/prof/defi_calcul_core.js"));

const AUJ = "2027-03-15";
const numero = jour => P.ecartJours("2026-01-01", jour) + 1;

// Une copie brute : `seances`, des [jour, minutes, calculs, justes] — une
// séance finie chacune (numéros 1, 2, … dans le jour).
function brut({version = P.VERSION, seances = [], jours = [], carnet, seance} = {}) {
  const journal = {};
  ["calculs", "justes", "nouveautes", "prouvees", "rouges", "minutes", "numero", "seuls", "seulsJustes", "tests", "testsRates"].forEach(c => { journal[c] = []; });
  const parJour = new Map();
  seances.forEach(([jour, minutes, calculs, justes], i) => {
    const rang = (parJour.get(jour) || 0) + 1;
    parJour.set(jour, rang);
    Object.assign(journal, {});
    journal.calculs.push(calculs); journal.justes.push(justes); journal.nouveautes.push(0); journal.prouvees.push(0); journal.rouges.push(0);
    journal.minutes.push(minutes); journal.numero.push(rang * 10000 + 100 + i); journal.seuls.push(0); journal.seulsJustes.push(0);
    journal.tests.push(0); journal.testsRates.push(0);
  });
  const b = {version, epoque: 0, modules: {}, seances: seances.map(s => s[0]), journal, jours};
  if (carnet) b.carnet = carnet;
  if (seance) b.seance = seance;
  return b;
}
const relu = b => P.normaliserParcours(b, {aujourdhui: AUJ});
const jourDe = (k, depart = "2026-09-01") => P.ajouterJours(depart, k);

test("la version 30 : `carnet`, sa clé de l'appareil, le noyau, le serveur", () => {
  assert.equal(P.VERSION, 33); // (lot « Décimaux : un peu de tout » : 31 ; 30 au carnet)
  assert.equal(P.VERSION_CARNET, 30);
  assert.equal(CORE.VERSION_CARTE, 33);
  assert.equal(P.CLE_STOCKAGE, "mathsgo-defi-calcul-progression-33");
  assert.equal(P.CLE_STOCKAGE_30, "mathsgo-defi-calcul-progression-30");
  assert.equal(P.CLE_STOCKAGE_29, "mathsgo-defi-calcul-progression-29");
  assert.deepEqual(P.SEUILS.carnet, {garder: 300, minutes: 999, calculs: 9999});
  assert.deepEqual(P.creerParcours().carnet, []);
  assert.equal(Object.keys(P.creerParcours()).slice(-2)[0], "carnet"); // (lot « Je fais le point » : `points` après)
  const applis = lire("_serveur/public/lib/applis.php");
  assert.match(applis, /'version_min' => 29,/);
  assert.match(applis, /'quarts', 'rates', 'gestes', 'carnet'(?:, 'points')?\],/); // (lot « Je fais le point » : `points` après)
  assert.match(applis, /'carnet' => \['places', \[\[1, 7811\], \[-1, 999\], \[0, 9999\], \[0, 9999\]\], 'cycle', 1200, 'entiere'\],/);
  assert.equal(lire("_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("outils/calcul_mental/defi_calcul_mon_parcours.js"), "la copie du serveur, octet pour octet");
  assert.equal(PROF.VERSION, 33);
  assert.equal(PROF_CORE.VERSION_CARTE, 33);
});

test("une copie de version 29 se relit sans rien perdre : son carnet sort tout rempli de ses séances et de ses jours", () => {
  const p = relu(brut({version: 29, seances: [["2026-11-02", 9, 12, 10], ["2026-11-02", 6, 5, 5], ["2026-11-03", -1, 7, 6]],
    jours: ["2026-11-02", "2026-11-03", "2026-11-05"]}));
  assert.equal(p.version, 33);
  assert.deepEqual(p.carnet, [numero("2026-11-02"), 15, 17, 15, numero("2026-11-03"), -1, 7, 6, numero("2026-11-05"), -1, 0, 0]);
  assert.deepEqual(P.carnetDe(p.carnet), [
    {jour: "2026-11-02", minutes: 15, calculs: 17, justes: 15},
    {jour: "2026-11-03", minutes: null, calculs: 7, justes: 6},
    {jour: "2026-11-05", minutes: null, calculs: 0, justes: 0}]);
  // Le carnet d'une copie de version 29 (qu'elle ne devrait pas avoir) n'est pas lu.
  assert.deepEqual(relu(brut({version: 29, carnet: [numero("2026-10-01"), 5, 5, 5]})).carnet, []);
});

test("relire ne change rien : le même parcours s'écrit toujours avec le même JSON", () => {
  const p = relu(brut({seances: [["2026-11-02", 9, 12, 10], ["2026-11-04", 3, 2, 1]], jours: ["2026-11-02", "2026-11-04"], carnet: [numero("2026-10-01"), 20, 30, 25]}));
  const json = JSON.stringify(p);
  assert.equal(JSON.stringify(relu(JSON.parse(json))), json);
  assert.equal(JSON.stringify(relu(relu(JSON.parse(json)))), json);
  const reference = JSON.parse(lire("_serveur/tests/parcours-reference-defi-calcul.json"));
  assert.equal(JSON.stringify(relu(reference)), JSON.stringify(relu(relu(reference))));
});

test("une séance qui sort des 60 : son jour reste au carnet, avec ses minutes et ses calculs", () => {
  // 70 jours de travail, une séance par jour ; la copie n'en garde que 60.
  const tous = Array.from({length: 70}, (_, k) => [jourDe(k), 10 + (k % 5), 6, 5]);
  let p = relu(brut({seances: tous.slice(0, 60)}));
  assert.equal(p.carnet.length / 4, 60);
  // Dix séances de plus : les dix premières sortent du journal.
  const b = JSON.parse(JSON.stringify(p));
  const suite = brut({seances: tous.slice(10, 70)});
  b.seances = suite.seances;
  b.journal = suite.journal;
  p = relu(b);
  assert.equal(p.seances.length, 60);
  assert.equal(p.seances[0], jourDe(10));
  const carnet = P.carnetDe(p.carnet);
  assert.equal(carnet.length, 70, "les 70 jours sont au carnet");
  assert.deepEqual(carnet[0], {jour: jourDe(0), minutes: 10, calculs: 6, justes: 5});
  assert.deepEqual(carnet[69], {jour: jourDe(69), minutes: 14, calculs: 6, justes: 5});
  // Et la fiche du professeur les lit (resumeProf).
  assert.equal(P.resumeProf(p, null, AUJ).carnet.length, 70);
});

test("le plus grand des deux, jour par jour : une séance qui se termine ne compte pas deux fois", () => {
  // La séance ouverte compte pour son jour dès qu'elle a fait quelque chose.
  const jour = "2027-03-15";
  const ouverte = {jour, etape: 1, n: 1, i: 4242, g: 1, p: [1, 10, 0, 0, 1], j: [8, 7, 0, 0, 420, 0, 0, 0, 0, 0], parts: [7, 8, 7, 0, 0, 420, 0, 0, 0, 0, 0]};
  let p = relu(brut({seance: ouverte, jours: [jour]}));
  assert.deepEqual(P.carnetDe(p.carnet), [{jour, minutes: 7, calculs: 8, justes: 7}]);
  // Elle finit (même jour, mêmes comptes, 10 minutes) : 10, pas 17.
  const b = JSON.parse(JSON.stringify(p));
  const finie = brut({seances: [[jour, 10, 12, 10]]});
  b.seances = finie.seances;
  b.journal = finie.journal;
  b.seance = {jour: null, etape: 0, n: 1, i: 0, g: 0, p: [0, 0, 0, 0, 0], j: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], parts: []};
  p = relu(b);
  assert.deepEqual(P.carnetDe(p.carnet), [{jour, minutes: 10, calculs: 12, justes: 10}]);
  // Le carnet ne redescend jamais (une copie qui en sait moins sur un jour).
  assert.deepEqual(P.carnetDe(relu(brut({seances: [[jour, 4, 2, 1]], carnet: p.carnet})).carnet), [{jour, minutes: 10, calculs: 12, justes: 10}]);
});

test("une rangée abîmée est écartée seule ; jamais plus de justes que de calculs ; jamais au-delà des bornes", () => {
  const j = numero("2026-10-01");
  assert.deepEqual(P.normaliserCarnet([j, 5, 6, 9]), [j, 5, 6, 6], "9 justes sur 6 calculs : 6");
  assert.deepEqual(P.normaliserCarnet([0, 0, 0, 0, j, 5, 6, 4, j + 1, 1000, 1, 1, j + 2, 3, 1.5, 1, j + 3, 3, 2, 1, 7]),
    [j, 5, 6, 4, j + 3, 3, 2, 1], "zéros, 1 000 minutes, un flottant, une rangée coupée");
  assert.deepEqual(P.normaliserCarnet("x"), []);
  assert.deepEqual(P.normaliserCarnet([7812, 1, 1, 1, 7811, 1, 1, 1]), [7811, 1, 1, 1]);
  // Les sommes d'un jour sont bornées (999 minutes, 9 999 calculs).
  const beaucoup = Array.from({length: 20}, () => ["2026-11-02", 90, 999, 999]);
  assert.deepEqual(P.carnetDe(relu(brut({seances: beaucoup})).carnet), [{jour: "2026-11-02", minutes: 999, calculs: 9999, justes: 9999}]);
});

test("les 300 jours les plus récents, dans l'ordre des jours", () => {
  const liste = [];
  for (let k = 320; k >= 1; k -= 1) liste.push(1000 + k, k % 50, k, 0);
  const n = P.normaliserCarnet(liste);
  assert.equal(n.length, 1200);
  assert.equal(n[0], 1021);
  assert.equal(n[1196], 1320);
  for (let k = 4; k < n.length; k += 4) assert.ok(n[k] > n[k - 4]);
});

test("réunir deux appareils : le plus grand de chaque nombre, le même carnet dans tous les ordres", () => {
  const j = k => numero(jourDe(k));
  const a = [j(0), 10, 6, 5, j(1), -1, 0, 0, j(3), 12, 6, 6];
  const b = [j(1), 8, 6, 4, j(2), 9, 6, 6, j(3), 11, 7, 2];
  const c = [j(0), 3, 9, 9, j(4), 5, 1, 1];
  const ab = P.fusionnerCarnets(a, b);
  assert.deepEqual(ab, [j(0), 10, 6, 5, j(1), 8, 6, 4, j(2), 9, 6, 6, j(3), 12, 7, 6]);
  assert.deepEqual(P.fusionnerCarnets(b, a), ab);
  const ordres = [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]];
  const attendu = JSON.stringify(P.fusionnerCarnets(P.fusionnerCarnets(a, b), c));
  ordres.forEach(([x, y, z]) => {
    assert.equal(JSON.stringify(P.fusionnerCarnets(P.fusionnerCarnets(x, y), z)), attendu);
    assert.equal(JSON.stringify(P.fusionnerCarnets(x, P.fusionnerCarnets(y, z))), attendu);
  });
  assert.deepEqual(P.fusionnerCarnets(ab, ab), ab, "réunir avec soi-même ne change rien");
  // À la borne : deux carnets de 300 jours décalés gardent les 300 plus récents, dans les deux sens.
  const plein = d => Array.from({length: 300}, (_, k) => [1000 + d + k, 1, 1, 1]).flat();
  const x = plein(0), y = plein(50);
  assert.deepEqual(P.fusionnerCarnets(x, y), P.fusionnerCarnets(y, x));
  assert.equal(P.fusionnerCarnets(x, y)[0], 1050);
});

test("deux appareils réunis par le moteur (fusionner) : chaque jour, chaque séance une fois", () => {
  const telephone = relu(brut({seances: [["2026-11-02", 10, 6, 5], ["2026-11-03", 12, 6, 6]], carnet: [numero("2026-09-10"), 15, 12, 11]}));
  const tablette = relu(brut({seances: [["2026-11-04", 9, 6, 4]], carnet: [numero("2026-09-11"), 8, 6, 6]}));
  const r1 = P.fusionner(telephone, tablette, {aujourdhui: AUJ});
  const r2 = P.fusionner(tablette, telephone, {aujourdhui: AUJ});
  assert.deepEqual(r1.carnet, r2.carnet);
  assert.deepEqual(P.carnetDe(r1.carnet).map(c => [c.jour, c.minutes]), [["2026-09-10", 15], ["2026-09-11", 8], ["2026-11-02", 10], ["2026-11-03", 12], ["2026-11-04", 9]]);
  // La même séance vue des deux côtés ne compte qu'une fois.
  const r3 = P.fusionner(telephone, telephone, {aujourdhui: AUJ});
  assert.deepEqual(r3.carnet, telephone.carnet);
});

test("la case de l'appareil : sauver réunit le carnet d'un autre onglet", () => {
  const memoire = new Map();
  const stockage = {getItem: k => (memoire.has(k) ? memoire.get(k) : null), setItem: (k, v) => memoire.set(k, String(v)), removeItem: k => memoire.delete(k), key: i => [...memoire.keys()][i] || null, get length() { return memoire.size; }};
  const autre = relu(brut({carnet: [numero("2026-09-10"), 15, 12, 11]}));
  assert.equal(P.sauver(stockage, autre), true);
  const ici = relu(brut({carnet: [numero("2026-09-11"), 8, 6, 6]}));
  assert.equal(P.sauver(stockage, ici), true);
  const range = JSON.parse([...memoire.values()].pop());
  assert.deepEqual(range.carnet, [numero("2026-09-10"), 15, 12, 11, numero("2026-09-11"), 8, 6, 6]);
});

test("« Recommencer à zéro » vide le carnet ; un parcours qui n'a qu'un carnet n'est pas vide", () => {
  const p = relu(brut({carnet: [numero("2026-09-10"), 15, 12, 11]}));
  assert.deepEqual(P.remettreAZero(p).carnet, []);
  assert.equal(P.estVide(p), false);
  assert.equal(P.estVide(P.creerParcours()), true);
});

test("la taille : le plus gros parcours tient sous le plafond du serveur (100 000 octets)", () => {
  const majorant = lire("_serveur/tests/parcours-majorant-defi-calcul.json").trim();
  assert.ok(majorant.length < 100000, `${majorant.length} octets`);
  assert.equal(JSON.parse(majorant).carnet.length, 1200);
  const pire = JSON.parse(lire("_serveur/tests/parcours-pire-defi-calcul.json"));
  assert.equal(pire.carnet.length, 1200);
  assert.equal(pire.version, 33);
});

// ----- La fiche du professeur lit le carnet (lireFicheCalcul).
const page = lire("_serveur/public/prof/index.php");
const BALISE = '<script nonce="<?= htmlspecialchars($nonce, ENT_QUOTES) ?>">';
const script = page.slice(page.indexOf(BALISE), page.indexOf("</script>", page.indexOf(BALISE)));
function blocDepuis(source, position) {
  const ouvre = source.indexOf("{", position);
  let profondeur = 0;
  for (let i = ouvre; i < source.length; i += 1) {
    if (source[i] === "{") profondeur += 1;
    else if (source[i] === "}") { profondeur -= 1; if (profondeur === 0) return source.slice(position, i + 1); }
  }
  throw new Error("bloc non fermé");
}
const fonction = nom => blocDepuis(script, new RegExp(`function ${nom}\\(`).exec(script).index);
function ligne(nom, lignes = 1) {
  const position = script.indexOf(`const ${nom} = `);
  assert.ok(position > 0, `la page doit définir ${nom}`);
  let fin = position;
  for (let k = 0; k < lignes; k += 1) fin = script.indexOf("\n", fin + 1);
  return script.slice(position, fin);
}
const fabrique = new Function("CALCUL_CORE", "CALCUL", `
  const calculDeLaClasse = undefined;
  let planGrilleCalcul = null, planGrilleEtage = 0;
  const grillesLues = new WeakMap();
  ${ligne("ETATS_GRILLE")}
  ${ligne("gagneeGrille")}
  ${ligne("ETOILE_VIDE")}
  ${ligne("etoilesDuPlan")}
  ${ligne("etoileDe")}
  ${ligne("FICHE_CALCUL", 2)}
  ${ligne("GAINS_GESTES")}
  ${ligne("ORDRE_GESTES_FICHE")}
  ${ligne("MOTS_GESTES_FICHE", 2)}
  ${ligne("foisFiche")}
  ${ligne("connuFiche")}
  ${fonction("jourPlus")}
  ${fonction("lundiDuJour")}
  ${fonction("planCalcul")}
  ${fonction("grilleDe")}
  ${fonction("bloqueCalcul")}
  ${fonction("semaineCalcul")}
  ${fonction("lireFicheCalcul")}
  ${fonction("bilanPeriodeCalcul")}
  return {lireFicheCalcul, bilanPeriodeCalcul};
`);
const fiche = fabrique(PROF_CORE, PROF);

test("la fiche du professeur : les jours de travail de toute l'année, même sortis des 60 séances", () => {
  // 70 jours de travail ; la copie garde 60 séances, le carnet les 70 jours.
  const tous = Array.from({length: 70}, (_, k) => [jourDe(k), 10, 6, 5]);
  let p = relu(brut({seances: tous.slice(0, 60)}));
  const b = JSON.parse(JSON.stringify(p));
  const suite = brut({seances: tous.slice(10, 70)});
  b.seances = suite.seances;
  b.journal = suite.journal;
  p = relu(b);
  const lu = P.resumeProf(p, null, AUJ);
  assert.equal(lu.journal.length, 60);
  const f = fiche.lireFicheCalcul(lu, AUJ);
  assert.equal(f.jours.length, 70, "les 70 jours");
  const premier = f.jours[f.jours.length - 1];
  assert.deepEqual([premier.jour, premier.minutes, premier.calculs, premier.justes], [jourDe(0), 10, 6, 5]);
  assert.equal(fiche.bilanPeriodeCalcul(f, "").minutes, 700, "toute l'année : 70 × 10 minutes");
  assert.equal(f.semaines[0].lundi, "2026-08-31", "la première semaine connue : celle du 1er septembre");
  // Sans carnet (une page d'avant), la même fiche n'aurait que 60 jours.
  assert.equal(fiche.lireFicheCalcul(Object.assign({}, lu, {carnet: []}), AUJ).jours.length, 60);
});

test("la fiche : pour un jour, le plus grand du carnet et des séances ; un jour à venir n'est pas lu", () => {
  const lu = {lisible: true, commence: true, modules: [], causes: [], rates: [], gestes: [],
    journal: [{jour: "2026-12-01", minutes: 10, calculs: 6, justes: 5}],
    carnet: [{jour: "2026-12-01", minutes: 14, calculs: 12, justes: 11}, {jour: "2026-12-02", minutes: null, calculs: 0, justes: 0},
      {jour: "2027-04-01", minutes: 5, calculs: 5, justes: 5}]};
  const f = fiche.lireFicheCalcul(lu, AUJ);
  assert.deepEqual(f.jours.map(j => [j.jour, j.minutes, j.calculs, j.justes]), [["2026-12-02", null, 0, 0], ["2026-12-01", 14, 12, 11]]);
});

// Vérification du 17/12/2026 (Codex), corrigée le 23/12 : les séances qui
// sortent des 60 À LA FUSION sont comptées avant de sortir.
test("une journée travaillée sur deux appareils, dont les séances sortent des 60 à la fusion : ses minutes sont réunies", () => {
  const J = "2026-09-01";
  const suite = Array.from({length: 59}, (_, k) => [jourDe(k + 1, J), 5, 3, 3]);
  const seul = relu(brut({seances: [[J, 6, 10, 9]], jours: [J]}));
  const autre = brut({seances: [[J, 4, 5, 5], ...suite], jours: [J]});
  autre.journal.numero[0] = 10000 + 777; // (une autre séance que celle du premier appareil)
  const loin = relu(autre);
  const duJour = p => P.carnetDe(p.carnet).find(d => d.jour === J);
  assert.deepEqual([duJour(seul).minutes, duJour(loin).minutes], [6, 4]);
  const attendu = {jour: J, minutes: 10, calculs: 15, justes: 14};
  const f = P.fusionner(seul, loin, {aujourdhui: AUJ});
  assert.equal(f.seances.length, 60);
  assert.deepEqual(duJour(f), attendu, "6 + 4 : 10 minutes (6 avant)");
  assert.deepEqual(P.fusionner(loin, seul, {aujourdhui: AUJ}).carnet, f.carnet, "dans l'autre sens aussi");
  // Refondre avec les mêmes copies ne compte rien deux fois.
  assert.deepEqual(P.fusionner(f, loin, {aujourdhui: AUJ}).carnet, f.carnet);
  assert.deepEqual(P.fusionner(f, seul, {aujourdhui: AUJ}).carnet, f.carnet);
  // La même séance des deux côtés reste une seule séance.
  const meme = P.fusionner(loin, relu(brut({seances: [...suite, [jourDe(60, J), 5, 3, 3]], jours: [J]})), {aujourdhui: AUJ});
  assert.equal(duJour(meme).minutes, 4);
});
