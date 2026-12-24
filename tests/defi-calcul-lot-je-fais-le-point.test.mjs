import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {createRequire} from "node:module";

// Défi calcul, lot « Je fais le point » (19/12/2026 ; planche P-2 validée par
// Gwenaël le 19/12), version 32.
//
// L'élève (avec ou sans code) se lance lui-même un point : 10, 20 ou 30
// calculs sans aide, tirés dans toutes ses étoiles gagnées ou dans ses
// étoiles d'une ceinture. Rien ne se gagne ni ne se perd. Le point est rangé
// avec la progression (`points`, six nombres par point, les 20 derniers) :
// l'élève y relit ses derniers scores, le professeur une ligne sur la fiche
// de chaque élève (ses trois derniers points). Les écrans sont joués au
// navigateur par tests/defi-calcul-lot-je-fais-le-point.cjs.

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = chemin => readFileSync(join(racine, chemin), "utf8");
const exiger = createRequire(import.meta.url);
const P = exiger(join(racine, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = exiger(join(racine, "outils/calcul_mental/defi_calcul_core.js"));

const AUJ = "2027-01-08";
const numero = jour => P.ecartJours("2026-01-01", jour) + 1;

test("version 32 : `points` arrive, la clé de stockage change, l'ancienne est relue", () => {
  // (Lot « les mots du programme » : version 33, clé -33 ; `points` reste
  // arrivé en version 32.)
  assert.equal(P.VERSION, 36);
  assert.equal(P.VERSION_POINTS, 32);
  assert.equal(CORE.VERSION_CARTE, 36);
  assert.match(P.CLE_STOCKAGE, /-36$/);
  assert.match(lire("outils/calcul_mental/defi_calcul_mon_parcours.js"), /const CLES_ANCIENNES = Object\.freeze\(\[CLE_STOCKAGE_35, CLE_STOCKAGE_34, CLE_STOCKAGE_33, CLE_STOCKAGE_32, CLE_STOCKAGE_31, CLE_STOCKAGE_30,/);
  assert.equal(P.CLE_STOCKAGE_31, "mathsgo-defi-calcul-progression-31");
  assert.deepEqual(P.creerParcours().points, []);
  // Une progression de version 31 n'a pas de points : elle arrive vide.
  const v31 = P.creerParcours();
  v31.version = 31;
  v31.points = [1, 1, numero(AUJ), 0, 5, 10];
  assert.deepEqual(P.normaliserParcours(v31).points, []);
  // Les deux copies du professeur sont celles de l'élève, octet pour octet.
  assert.equal(lire("_serveur/public/prof/defi_calcul_mon_parcours.js"), lire("outils/calcul_mental/defi_calcul_mon_parcours.js"));
  assert.equal(lire("_serveur/public/prof/defi_calcul_core.js"), lire("outils/calcul_mental/defi_calcul_core.js"));
});

test("noterPoint : six nombres, l'ordre monte, rien d'autre ne bouge", () => {
  const p0 = P.creerParcours();
  const p1 = P.noterPoint(p0, {sur: 0, justes: 17, calculs: 20}, {aujourdhui: AUJ, alea: 0.5});
  assert.deepEqual(p0.points, [], "le parcours reçu n'est pas touché");
  assert.equal(p1.points.length, 6);
  const [id, ordre, jour, sur, justes, calculs] = p1.points;
  assert.ok(id >= 1 && id <= 999999);
  assert.deepEqual([ordre, jour, sur, justes, calculs], [1, numero(AUJ), 0, 17, 20]);
  const p2 = P.noterPoint(p1, {sur: 6, justes: 8, calculs: 10}, {aujourdhui: AUJ, alea: 0.5});
  assert.equal(p2.points.length, 12);
  assert.equal(p2.points[7], 2, "le second point prend l'ordre suivant");
  assert.notEqual(p2.points[6], id, "le même tirage donne un autre identifiant");
  assert.deepEqual(P.pointsFaits(p2.points), [
    {jour: AUJ, sur: 0, justes: 17, calculs: 20},
    {jour: AUJ, sur: 6, justes: 8, calculs: 10},
  ]);
  const {points, ...reste1} = p1;
  const {points: _p, ...reste0} = p0;
  assert.deepEqual(reste1, reste0, "aucune étoile, aucun compteur ne change");
  // Un point illisible ne note rien.
  for (const faux of [{sur: 12, justes: 1, calculs: 10}, {sur: 0, justes: 11, calculs: 10}, {sur: 0, justes: 0, calculs: 0}, {sur: 0, justes: 1, calculs: 31}, {sur: -1, justes: 1, calculs: 10}]) {
    assert.equal(P.noterPoint(p1, faux, {aujourdhui: AUJ, alea: 0.1}), p1, JSON.stringify(faux));
  }
});

test("les 20 derniers seulement, dans l'ordre du temps ; à la borne, pas de resserrement", () => {
  let p = P.creerParcours();
  for (let k = 0; k < 25; k++) p = P.noterPoint(p, {sur: 0, justes: k % 11, calculs: 10}, {aujourdhui: AUJ, alea: k / 25});
  assert.equal(p.points.length, 20 * 6);
  assert.deepEqual(P.pointsFaits(p.points).map(x => x.justes), [5, 6, 7, 8, 9, 10, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0, 1, 2]);
  const j = numero(AUJ);
  const haut = [7, 999999, j, 0, 3, 10, 8, 999998, j, 0, 4, 10];
  assert.deepEqual(P.normaliserPoints(haut), [8, 999998, j, 0, 4, 10, 7, 999999, j, 0, 3, 10], "pas de resserrement");
  assert.equal(P.debutPoint({...P.creerParcours(), points: haut}, {aujourdhui: AUJ}), null, "à la borne : plus de point");
});

test("relecture Codex 1 : une vieille copie ne fait jamais revenir un point chassé", () => {
  const j = numero(AUJ);
  // 21 points, ordres près de la borne : le plus ancien (ordre 999979) est chassé.
  const tous = [];
  for (let k = 0; k < 21; k++) tous.push(100 + k, 999979 + k, j, 0, k % 10, 10);
  const garde = P.normaliserPoints(tous);
  assert.equal(garde.length, 120);
  assert.ok(!garde.includes(100));
  const vieille = tous.slice(0, 6 * 5);
  for (const fus of [P.fusionnerPoints(garde, vieille), P.fusionnerPoints(vieille, garde)]) assert.deepEqual(fus, garde);
  // Et un point noté ensuite à la borne : rien de chassé ne revient non plus.
  const encore = P.noterPoint({...P.creerParcours(), points: garde}, {sur: 0, justes: 1, calculs: 10}, {aujourdhui: AUJ, alea: 0.999});
  assert.deepEqual(P.fusionnerPoints(encore.points, vieille), P.fusionnerPoints(vieille, encore.points));
  assert.ok(!P.fusionnerPoints(encore.points, vieille).includes(100));
});

test("3e relecture Codex : à la borne des entiers, plus de point noté (rien d'évincé à tort)", () => {
  const j = numero(AUJ);
  const pleins = [];
  for (let k = 0; k < 20; k++) pleins.push(999980 + k, 999999, j, 0, 5, 10);
  const p0 = {...P.creerParcours(), points: pleins};
  assert.equal(P.debutPoint(p0, {aujourdhui: AUJ, alea: 0.5}), null);
  assert.equal(P.noterPoint(p0, {sur: 0, justes: 9, calculs: 10}, {aujourdhui: AUJ, alea: 0.5}), p0);
  // Juste sous la borne : deux appareils notent chacun un point à 999 999, tous deux gardés.
  const sous = {...P.creerParcours(), points: [5, 999998, j, 0, 3, 10]};
  const a = P.noterPoint(sous, {sur: 0, justes: 7, calculs: 10}, {aujourdhui: AUJ, alea: 0.1});
  const b = P.noterPoint(sous, {sur: 0, justes: 9, calculs: 10}, {aujourdhui: AUJ, alea: 0.9});
  const ab = P.fusionnerPoints(a.points, b.points);
  assert.deepEqual(ab, P.fusionnerPoints(b.points, a.points));
  assert.deepEqual(P.pointsFaits(ab).map(x => x.justes), [3, 7, 9]);
});

test("relecture Codex 2 : identifiant, ordre et jour tirés au lancement", () => {
  const j = numero(AUJ);
  const p0 = {...P.creerParcours(), points: [5, 1, j, 0, 3, 10]};
  const debut = P.debutPoint(p0, {aujourdhui: AUJ, alea: 0.5});
  assert.deepEqual(debut, {id: 500000, ordre: 2, jour: j});
  // Pendant le jeu : minuit passe, et un point d'un autre appareil arrive (ordre 2).
  const pendant = {...p0, points: P.fusionnerPoints(p0.points, [9, 2, j + 1, 0, 8, 10])};
  const fin = P.noterPoint(pendant, {sur: 0, justes: 7, calculs: 20, debut}, {aujourdhui: P.ajouterJours(AUJ, 1)});
  const lus = P.pointsFaits(fin.points);
  assert.deepEqual(lus.map(x => [x.justes, x.calculs, x.jour]), [[3, 10, AUJ], [8, 10, P.ajouterJours(AUJ, 1)], [7, 20, AUJ]]);
  assert.equal(P.debutPoint(p0, {aujourdhui: "n'importe quoi"}), null);
});

test("relecture Codex 3 : seulement 10, 20 ou 30 calculs", () => {
  const j = numero(AUJ);
  assert.deepEqual(P.normaliserPoints([1, 1, j, 0, 5, 11, 2, 2, j, 0, 5, 20]), [2, 2, j, 0, 5, 20]);
  const p = P.creerParcours();
  assert.equal(P.noterPoint(p, {sur: 0, justes: 5, calculs: 11}, {aujourdhui: AUJ}), p);
});

test("une rangée abîmée est écartée seule ; la fusion est la même dans les deux sens", () => {
  const j = numero(AUJ);
  const abime = [1, 1, j, 0, 5, 10, 2, 2, j, 12, 5, 10, 3, 3, j, 0, 11, 10, 4, 4, 0, 0, 1, 10, 5, 5, j, 0, "1", 10, 6, 6, j, 6, 30, 30, 7];
  assert.deepEqual(P.normaliserPoints(abime), [1, 1, j, 0, 5, 10, 6, 6, j, 6, 30, 30]);
  assert.deepEqual(P.normaliserPoints({}), []);
  // Deux appareils : le même point vu à des moments différents, et un point de chaque côté.
  const a = [10, 1, j, 0, 3, 10, 11, 2, j, 0, 7, 20];
  const b = [10, 1, j, 0, 4, 10, 12, 2, j, 5, 9, 10];
  const ab = P.fusionnerPoints(a, b);
  assert.deepEqual(ab, P.fusionnerPoints(b, a));
  assert.deepEqual(ab, [10, 1, j, 0, 4, 10, 11, 2, j, 0, 7, 20, 12, 2, j, 5, 9, 10]);
  const pa = {...P.creerParcours(), points: a};
  const pb = {...P.creerParcours(), points: b};
  assert.deepEqual(P.fusionner(pa, pb).points, ab);
  assert.deepEqual(P.fusionner(pb, pa).points, ab);
});

test("le professeur lit les points ; le serveur les déclare à leur place", () => {
  const p = P.noterPoint(P.creerParcours(), {sur: 3, justes: 9, calculs: 10}, {aujourdhui: AUJ, alea: 0.2});
  assert.deepEqual(P.resumeProf(p).points, [{jour: AUJ, sur: 3, justes: 9, calculs: 10}]);
  assert.deepEqual(P.resumeProf(P.creerParcours()).points, []);
  const applis = lire("_serveur/public/lib/applis.php");
  assert.match(applis, /'points' => \['places', \[\[1,\s*999999\],\s*\[1,\s*999999\],\s*\[1,\s*7811\],\s*\[0,\s*11\],\s*\[0,\s*30\],\s*\[1,\s*30\]\], 'cycle', 120, 'entiere'\]/);
  assert.match(applis, /'version_min' => 29/, "le serveur accepte toujours les pages de version 29 à 31");
});

test("la page : un encadré, trois écrans, rien en mode professeur ni pendant l'évaluation officielle", () => {
  const page = lire("outils/calcul_mental/defi_calcul_modules.html");
  const i = page.indexOf("const pointPossible = () =>");
  assert.ok(i > 0);
  const possible = page.slice(i, page.indexOf(";\n", i));
  for (const garde of ["!MODE_PROF", "!essaiActif", "!pageAncienne", "\"officielle\""]) assert.ok(possible.includes(garde), garde);
  assert.match(possible, /etoilesMin/);
  for (const texte of ["📝 Je fais le point", "series-point", "Sans aide. À la fin : ton score et tes erreurs. Tes étoiles restent à toi.", "Point terminé"]) {
    assert.ok(page.includes(texte), texte);
  }
  assert.match(page, /PARCOURS\.noterPoint\(/);
});

test("la fiche du professeur : une ligne, ses trois derniers points", () => {
  const prof = lire("_serveur/public/prof/index.php");
  assert.match(prof, /function lignePointsCalcul\(lu\)/);
  const f = prof.slice(prof.indexOf("function lignePointsCalcul(lu)"), prof.indexOf("\n  }\n", prof.indexOf("function lignePointsCalcul(lu)")));
  assert.match(f, /slice\(-3\)/);
  assert.ok(f.includes("pas encore lancé"));
  assert.match(prof, /lignePointsCalcul\(lu\)/);
});
