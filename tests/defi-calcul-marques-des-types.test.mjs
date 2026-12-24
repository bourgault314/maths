import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";

// Défi calcul, lot « les types de J'apprends » (23/12/2026), version 34 :
// `m`, les types de calculs réussis ou à revoir de chaque étoile.

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = chemin => readFileSync(join(racine, chemin), "utf8");
const P = createRequire(import.meta.url)(join(racine, "outils/calcul_mental/defi_calcul_mon_parcours.js"));

const AUJ = "2026-12-23";
const o = {aujourdhui: AUJ};
const marquer = (p, marques, module = "R3", niveau = 1) => P.appliquerMarques(p, {module, niveau, marques}, o).parcours;
const lues = (p, module = "R3", niveau = 1) => P.marquesDe(p, module, niveau);
const paquet = p => JSON.parse(JSON.stringify(p));

test("une marque par type : réussi, à revoir, jamais fait ; le reste ne bouge pas", () => {
  const p0 = P.creerParcours();
  assert.deepEqual(lues(p0), [null, null, null, null]);
  const p1 = marquer(p0, {1: "ok", 3: "revoir"});
  assert.deepEqual(p0.modules, {}, "le parcours reçu n'est pas touché");
  assert.deepEqual(lues(p1), ["ok", null, "revoir", null]);
  const {b, a, x, r, pe, ar, w, e, q, d, s, c} = p1.modules.R3;
  assert.deepEqual({b, a, x, r, pe, ar, w}, {b: [0], a: [0], x: [0], r: [0], pe: [0], ar: [0], w: [0]}, "ni boîte, ni essai, ni leçon");
  assert.deepEqual({e, q, d, s, c}, {e: [null], q: [null], d: [null], s: [null], c: {}}, "ni date, ni erreur");
  assert.deepEqual(p1.gestes, []);
  assert.deepEqual(lues(marquer(p1, {3: "ok", 1: "revoir"})), ["revoir", null, "ok", null]);
});

test("la même marque deux fois, une marque ou une étoile inconnues : rien ne change", () => {
  const p = marquer(P.creerParcours(), {2: "ok"});
  assert.equal(P.appliquerMarques(p, {module: "R3", niveau: 1, marques: {2: "ok"}}, o).change, false);
  for (const serie of [{module: "R3", niveau: 1, marques: {2: "bof", 5: "ok"}}, {module: "Z9", niveau: 1, marques: {1: "ok"}},
    {module: "R3", niveau: 99, marques: {1: "ok"}}, {module: "R3", niveau: 1}, undefined]) {
    assert.deepEqual(paquet(P.appliquerMarques(p, serie, o).parcours), paquet(p), JSON.stringify(serie));
  }
});

test("les marques reviennent après l'envoi, et une valeur abîmée vaut « jamais fait »", () => {
  const p = marquer(P.creerParcours(), {1: "ok", 4: "revoir"});
  assert.deepEqual(lues(P.normaliserParcours(paquet(p), o)), ["ok", null, null, "revoir"]);
  for (const faux of [-1, P.MARQUES.max + 1, "3", null, 1.5]) {
    const abime = paquet(p);
    abime.modules.R3.m = [faux];
    assert.deepEqual(lues(P.normaliserParcours(abime, o)), [null, null, null, null], String(faux));
  }
  const sans = paquet(p);
  sans.version = 33;
  delete sans.modules.R3.m;
  const relu = P.normaliserParcours(sans, o);
  assert.deepEqual([relu.version, lues(relu)], [36, [null, null, null, null]], "une copie de version 33 n'a pas de marque");
});

test("le compteur au bout : la marque reste juste et ne déborde pas sur le type d'à côté", () => {
  let p = P.creerParcours();
  for (let i = 0; i < 1200; i += 1) {
    const marque = i % 2 ? "revoir" : "ok";
    p = marquer(p, {4: marque});
    assert.deepEqual(lues(p), [null, null, null, marque]);
  }
  assert.ok(p.modules.R3.m[0] <= P.MARQUES.max);
});

test("deux appareils : chacun son type, les deux restent ; le plus avancé gagne ; l'ordre ne compte pas", () => {
  const base = marquer(P.creerParcours(), {1: "ok"});
  const a = marquer(base, {2: "ok"});
  const b = marquer(marquer(base, {3: "revoir"}), {1: "revoir"});
  const ab = P.fusionner(a, b, o), ba = P.fusionner(b, a, o);
  assert.deepEqual(lues(ab), ["revoir", "ok", "revoir", null]);
  assert.deepEqual(ab.modules.R3.m, ba.modules.R3.m);
  assert.deepEqual(lues(P.fusionner(ab, base, o)), lues(ab), "une vieille copie ne défait rien");
  assert.deepEqual(P.fusionner(ab, ab, o).modules.R3.m, ab.modules.R3.m);
  const c = marquer(base, {4: "ok", 2: "revoir"});
  assert.deepEqual(P.fusionner(P.fusionner(a, b, o), c, o).modules.R3.m, P.fusionner(a, P.fusionner(b, c, o), o).modules.R3.m);
});

test("étoile perdue : ses marques s'effacent, et une vieille copie ne les ramène pas", () => {
  const tenue = marquer(P.creerParcours(), {1: "ok", 2: "ok"});
  Object.assign(tenue.modules.R3, {b: [2], e: [AUJ], d: ["2026-12-01"], w: [P.W_RANGS * 10]});
  const perdue = P.normaliserParcours(tenue, o);
  assert.deepEqual(lues(perdue), ["ok", "ok", null, null], "tenue : gardées");
  Object.assign(perdue.modules.R3, {b: [0], e: [null], pe: [1], w: [P.W_RANGS * 20], m: [P.MARQUES.base ** 4]});
  assert.deepEqual(lues(P.fusionner(tenue, perdue, o)), [null, null, null, null]);
  assert.deepEqual(lues(P.fusionner(perdue, tenue, o)), [null, null, null, null]);
  assert.match(lire("outils/calcul_mental/defi_calcul_mon_parcours.js"), /function perdre\([\s\S]{0,700}ligne\.m\[index\] = nombreDe\(pertesDe\(ligne\.m\[index\]\) \+ 1, \[\]\);/);
});

test("le serveur connaît `m`, avec les bornes du moteur", () => {
  const applis = lire("_serveur/public/lib/applis.php");
  assert.match(applis, new RegExp(`'modules\\.\\*\\.m' => \\['liste', \\['entier', 0, ${P.MARQUES.max}\\]\\]`));
  assert.match(applis, new RegExp(`'m' => \\['entier', 0, ${P.MARQUES.max}\\],`));
});

test("J'apprends par types : la leçon est faite quand tous les types le sont ; un type arrêté compte un arrêt", () => {
  const C = createRequire(import.meta.url)(join(racine, "outils/calcul_mental/defi_calcul_core.js"));
  const carte = C.carte();
  const [module, niveau] = carte.ordre[0].split("-");
  const options = {aujourdhui: AUJ, carte};
  const serie = (types, reponses = [{juste: true, outil: "image"}, {juste: false, outil: "aucun"}]) => ({module, niveau: Number(niveau), genre: "apprends", types, reponses, causes: {}});
  const i = Number(niveau) - 1;
  const encore = P.appliquerSerie(P.creerParcours(), serie("encore"), options);
  assert.ok(!encore.refuse);
  assert.deepEqual(encore.evenements, []);
  assert.equal(encore.parcours.modules[module].a[i], 0);
  assert.deepEqual(encore.verdict, {justes: 1, total: 2, reussi: false, vu: false});
  const arret = P.appliquerSerie(encore.parcours, serie("arret"), options);
  assert.equal(arret.evenements[0].type, "arrete");
  assert.equal(arret.evenements[0].bloque, true);
  assert.equal(P.appliquerSerie(arret.parcours, serie("arret"), options).evenements[0].arrets, 2);
  const faits = P.appliquerSerie(arret.parcours, serie("faits"), options);
  assert.equal(faits.evenements[0].type, "vu");
  assert.equal(faits.parcours.modules[module].a[i], 1);
  assert.equal(faits.parcours.modules[module].b[i], 0, "l'étoile n'est pas gagnée");
});
