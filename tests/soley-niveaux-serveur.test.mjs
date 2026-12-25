// Étape 6 de Solèy (23/12/2026) : le serveur rejoue lui-même le niveau qu'un
// élève ou un visiteur lui envoie (_serveur/public/lib/soley_niveaux.php). Ses
// règles sont écrites en PHP une seconde fois : ce test les compare à celles du
// JEU, sur tous les niveaux du jeu et sur des plateaux tirés au hasard.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { spawnSync } from "node:child_process";

const racine = new URL("../", import.meta.url);
const lire = (c) => fs.readFileSync(new URL(c, racine), "utf8").replace(/\r\n/g, "\n");
const JS = "outils/club_maths/soley/js/";
const plat = (v) => JSON.parse(JSON.stringify(v));

const ctx = vm.createContext({ localStorage: { getItem() { return null; }, setItem() {} }, TextEncoder, TextDecoder, atob, btoa });
for (const f of ["levels.js", "engine.js", "solveur.js", "partage-niveau.js"]) vm.runInContext(lire(JS + f), ctx);
vm.runInContext(`var simuler = function(n, placements){
  var i = LV.length; LV.push(n); cur = i; state.placed = {};
  placements.forEach(function(p){ state.placed[p[1] + ',' + p[2]] = { def: n.tools[p[0]], ti: p[0] }; });
  var sim = simulate(); state.placed = {}; LV.pop(); return sim; };`, ctx);
const JEU = vm.runInContext(`({
  solutions: LV.map(function(l){ return simuler(l, l.sol).win; }),
  niveaux: LV.map(function(l){
    return PartageNiveau.versObjet(Object.assign({}, l, { gates: l.gates || [], sol: l.sol || [] }),
      { titre: 'Le lagon secret', auteur: '', difficulte: 0, estimation: 0 }); }),
  juger: function(o){ var v = PartageNiveau.valider(o);
    return v.ok ? { valide: true, gagne: simuler(v.niveau, v.niveau.sol).win, digne: PartageNiveau.digne(v.niveau, simuler).length === 0 } : { valide: false }; },
  PN: PartageNiveau })`, ctx);

// Ce que le serveur dit de chaque niveau : tout son jugement, ou la seule expression demandée.
function php(objets, expression) {
  const code = `require '_serveur/public/lib/soley_niveaux.php'; $r = [];
    function juger($o) { $p = soley_niveau_propre($o);
      return $p === null ? ['valide' => false] : ['valide' => true, 'gagne' => soley_gagne($p, $p['p']), 'digne' => soley_niveau_digne($p)]; }
    foreach (json_decode(stream_get_contents(STDIN), true) as $o) $r[] = ${expression || "juger($o)"};
    echo json_encode($r);`;
  const r = spawnSync("php", ["-r", code], { cwd: racine, input: JSON.stringify(objets), encoding: "utf8", maxBuffer: 1 << 26 });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  return JSON.parse(r.stdout);
}
const sansPhp = spawnSync("php", ["-v"]).status !== 0 && "PHP n'est pas installé";

// Un tirage qu'on peut rejouer : la même suite à chaque lancement.
let graine = 20261223;
const alea = (n) => { graine = (Math.imul(graine, 1103515245) + 12345) >>> 0; return (graine >>> 8) % n; };
const parmi = (l) => l[alea(l.length)];
const PIECES = [];
for (const t of ["b", "s2", "s3", "m", "x2", "x3"]) {
  const long = { b: 2, s2: 3, s3: 4, m: 3, x2: 2, x3: 2 }[t];
  for (let i = 0; i < 4 ** long; i++) {
    const c = t + i.toString(4).padStart(long, "0");
    if (JEU.PN.pieceDeCode(c)) PIECES.push(c);
  }
}
const FRACTIONS = [[1, 1], [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 6], [2, 4], [3, 2], [2, 1], [5, 6], [5, 8], [1, 16], [3, 10], [7, 24]];

function plateau() {
  const c = 5 + alea(6), r = 4 + alea(6), libres = [];
  for (let x = 0; x < c; x++) for (let y = 0; y < r; y++) libres.push([x, y]);
  const place = () => libres.splice(alea(libres.length), 1)[0];
  const o = { v: 1, t: "Le lagon secret", a: "", d: 0, e: 0, w: "lagon", c, r, s: [], m: [], b: [], p: [], k: [], g: [] };
  for (let i = 1 + alea(3); i--;) o.s.push([...place(), alea(4), ...(alea(3) ? [] : parmi(FRACTIONS))]);
  for (let i = 1 + alea(3); i--;) o.m.push([...place(), ...parmi(FRACTIONS), ...(alea(4) ? [] : [alea(4)])]);
  for (let i = alea(4); i--;) o.k.push(place());
  for (let i = alea(4); i--;) o.g.push([...place(), ...parmi(FRACTIONS), ...(alea(2) ? [] : [1])]);
  for (let i = 0, n = 1 + alea(alea(4) ? 8 : 14); i < n && libres.length; i++) { o.b.push(parmi(PIECES)); o.p.push([i, ...place()]); }
  if (!alea(3)) o.x = Array.from({ length: Math.min(libres.length, 1 + alea(2)) }, () => [parmi(PIECES), ...place()]);
  if (!alea(3)) o.u = parmi([o.m, o.m, o.g.length ? o.g : o.m]).slice(0, 1).map((t) => [t[0], t[1], 1 + alea(2)]);
  return o;
}
// Un plateau fait pour être gagné : on lit ce que les maisons reçoivent, et on le demande.
function gagnable(o) {
  ctx.__o = o;
  const recus = plat(vm.runInContext("(function(){ var v = PartageNiveau.valider(__o); return v.ok ? simuler(v.niveau, v.niveau.sol).tHits : []; })()", ctx));
  if (!recus.length) return o;   // écriture impossible (1/3 en décimal) : les deux doivent refuser
  recus.forEach((r, i) => { if (r.length && r[0][0] <= 48 && r[0][1] <= 24 && r[0][0] <= 3 * r[0][1]) o.m[i].splice(2, 2, ...r[0]); });
  const m = o.m.filter((_, i) => recus[i].length === 1);
  return m.length ? { ...o, m } : o;
}

test("le serveur connaît les mêmes titres, les mêmes mondes et les mêmes pièces que le jeu", { skip: sansPhp }, () => {
  const r = spawnSync("php", ["-r", `require '_serveur/public/lib/soley_niveaux.php';
    $b = []; foreach (json_decode(stream_get_contents(STDIN)) as $c) if (soley_piece($c) !== null) $b[] = $c;
    echo json_encode([SOLEY_NIVEAU_NOMS, SOLEY_NIVEAU_ADJECTIFS, SOLEY_NIVEAU_MONDES, count($b)]);`],
  { cwd: racine, input: JSON.stringify([...PIECES, "b11", "b", "x213", "s21022", "m000", "b10\n"]), encoding: "utf8" });
  const [noms, adjectifs, mondes, pieces] = JSON.parse(r.stdout);
  assert.deepEqual(noms, plat(JEU.PN.NOMS_TITRE).map(([n, g]) => [n, g === "f" ? 1 : 0]));
  assert.deepEqual(adjectifs, plat(JEU.PN.ADJ_TITRE));
  assert.deepEqual(mondes, [...plat(JEU.PN.MONDES), ...plat(JEU.PN.UNIVERS_LIEN)]);
  assert.equal(pieces, PIECES.length);
});

test("sur tous les niveaux du jeu, le serveur trouve la solution gagnante, comme le jeu", { skip: sansPhp }, () => {
  const objets = plat(JEU.niveaux), jeu = plat(JEU.solutions);
  assert.ok(objets.length > 60 && jeu.every(Boolean), `${objets.length} niveaux`);
  assert.deepEqual(php(objets, "soley_gagne($o, $o['p'])"), jeu);
  assert.ok(php(objets, "soley_gagne($o, [])").every((g) => g === false), "aucun n'est gagné plateau vide");
});

test("sur des milliers de plateaux au hasard, le serveur et le jeu disent la même chose", { skip: sansPhp }, () => {
  const objets = Array.from({ length: 6000 }, () => gagnable(plateau()));
  const jeu = objets.map((o) => plat(JEU.juger(o)));
  const serveur = php(objets);
  let gagnes = 0;
  objets.forEach((o, i) => {
    // null : une boucle fait grandir les fractions sans fin ; le serveur n'en veut pas.
    if (serveur[i].gagne === null) { assert.equal(serveur[i].digne, false); return; }
    assert.deepEqual(serveur[i], jeu[i], JSON.stringify(o));
    if (jeu[i].gagne) gagnes++;
  });
  assert.ok(gagnes > 300, `${gagnes} plateaux gagnés dans le tirage`);
  assert.ok(serveur.filter((s) => s.gagne === null).length < 300);
});

test("un envoi trafiqué est refusé par le serveur comme par le jeu", { skip: sansPhp }, () => {
  const bon = { v: 1, t: "La cascade endormie", a: "Léa", d: 0, e: 1, w: "lagon", c: 7, r: 5, s: [[0, 2, 1]],
    m: [[3, 0, 1, 2], [3, 4, 1, 2]], b: ["s2102", "b10"], p: [[0, 3, 2]], i: 3, k: [[4, 2]], f: [[1, 2]] };
  const faux = [
    { ...bon, t: "Mon niveau <b>" }, { ...bon, z: 1 }, { ...bon, v: 2 }, { ...bon, c: 50 }, { ...bon, c: "7" }, { ...bon, d: 9 },
    { ...bon, s: [] }, { ...bon, s: [[0, 2, 4]] }, { ...bon, s: { 1: [0, 2, 1] } }, { ...bon, m: [[3, 0, 1, 0]] }, { ...bon, m: [[3, 0, 49, 24]] },
    { ...bon, k: [[3, 0]] }, { ...bon, k: [[-1, 0]] }, { ...bon, f: [[1, 2, 1]] }, { ...bon, b: ["zz"] }, { ...bon, b: Array(15).fill("b10") },
    { ...bon, p: [[0, 3, 2], [0, 5, 2]] }, { ...bon, p: [[2, 3, 2]] }, { ...bon, p: [[0, 4, 2]] }, { ...bon, i: 12 }, { ...bon, g: [[6, 4, 1, 2, 0]] },
    { ...bon, w: "ailleurs" }, { ...bon, c: 11 }, { ...bon, x: [["b10", 4, 2]] }, { ...bon, x: [["b11", 5, 0]] }, { ...bon, u: [[3, 0, 3]] }, { ...bon, u: [[5, 0, 1]] },
    { ...bon, u: [[3, 0, 1], [3, 0, 2]] }, { ...bon, u: [["3", 0, 1]] }, { ...bon, m: [[3, 0, 1, 3], [3, 4, 1, 2]], u: [[3, 0, 1]] }, [], null, "texte", 3
  ];
  assert.deepEqual(php([bon]), [{ valide: true, gagne: true, digne: true }]);
  faux.forEach((o) => assert.equal(JEU.juger(o).valide, false, JSON.stringify(o)));
  assert.ok(php(faux).every((r) => !r.valide), JSON.stringify(php(faux)));
});
