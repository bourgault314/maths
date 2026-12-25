// L'atelier Solèy des élèves, étape 1 (sans serveur) : le lien qui transporte un
// niveau (encodage, décodage, validation STRICTE d'une donnée externe) et le
// solveur de difficulté porté dans le navigateur — qui doit rendre les mêmes
// chiffres que l'étalon de tests/soley/solveur-etalon.mjs.
// La recette au navigateur est tests/soley/test_atelier_eleve.py.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createGameContext as contexteEtalon } from "./soley/solveur-etalon.mjs";

const racine = new URL("../", import.meta.url);
const lire = (c) => fs.readFileSync(new URL(c, racine), "utf8").replace(/\r\n/g, "\n");
const JS = "outils/club_maths/soley/js/";
const plat = (v) => JSON.parse(JSON.stringify(v));

function contexte() {
  const ctx = vm.createContext({
    localStorage: { getItem() { return null; }, setItem() {} },
    TextEncoder, TextDecoder, atob, btoa
  });
  for (const f of ["levels.js", "engine.js", "solveur.js", "partage-niveau.js"]) vm.runInContext(lire(JS + f), ctx);
  // Le simulateur que la page fournit à digne() : le vrai moteur, sur une place prise à la fin de LV.
  vm.runInContext(`var simuler = function(n, placements){
    var i = LV.length; LV.push(n); cur = i; state.placed = {};
    placements.forEach(function(p){ state.placed[p[1] + ',' + p[2]] = { def: n.tools[p[0]], ti: p[0] }; });
    var sim = simulate(); state.placed = {}; LV.pop(); return sim; };`, ctx);
  return ctx;
}
const ctx = contexte();
const P = (expr) => vm.runInContext(expr, ctx);

// Un niveau d'élève : soleil à gauche, un prisme ÷2, deux maisons d'un demi.
// Le corail en (4,2) barre le trajet direct.
const NIVEAU = {
  w: "lagon", name: "x", sub: "", hint: "", cols: 7, rows: 5,
  suns: [{ x: 0, y: 2, dir: 1 }],
  targets: [{ x: 3, y: 0, need: [1, 2] }, { x: 3, y: 4, need: [1, 2] }],
  rocks: [[4, 2]], fruits: [[1, 2]], gates: [], fixed: [],
  tools: [{ t: "s2", in: 1, outs: [0, 2] }, { t: "b", in: 1, out: 0 }],
  sol: [[0, 3, 2]]
};
const META = { titre: "La cascade endormie", auteur: "Léa", difficulte: 0, estimation: 1, dessin: 3 };

function encoder(n = NIVEAU, meta = META) {
  ctx.__n = n; ctx.__m = meta;
  return P("PartageNiveau.encoder(__n, __m)");
}
function decoderObjet(o) {
  ctx.__code = P(`PartageNiveau.versB64url(${JSON.stringify(JSON.stringify(o))})`);
  return plat(P("PartageNiveau.decoder(__code)"));
}
const objetValide = () => plat(P(`PartageNiveau.versObjet(${JSON.stringify(NIVEAU)}, ${JSON.stringify(META)})`));

// ------------------------------------------------------------ Filtres
test("prénom : un mot (ou deux reliés par un tiret), lettres latines, borné — sinon anonyme", () => {
  const F = (t) => P(`PartageNiveau.filtrerPrenom(${JSON.stringify(t)})`);
  const V = (t) => P(`PartageNiveau.prenomValide(${JSON.stringify(t)})`);
  assert.equal(F("Léa"), "Léa");
  assert.equal(F("  Jean-Noël  974 "), "Jean-Noël");
  assert.equal(F('<img src=x onerror="a()">'), "imgsrcxonerrora");
  assert.equal(F("abcdefghijklmnopqrstuvwxyz").length, 20);
  for (const ok of ["Léa", "Jean-Pierre", "Chloé", "Œdipe"]) assert.equal(V(ok), true, ok);
  // contre-avis Codex (B1, G1) : nom complet, tirets doublés, alphabets sosies, lettres invisibles
  for (const non of ["Léa Dupont", "Jean--Paul", "Jean-", "-Léa", "Léа", "\u3164", "\u115F", "Ｌéａ", "Léa2", "", "a".repeat(21)])
    assert.equal(V(non), false, JSON.stringify(non));
});

// ------------------------------------------------- Encodage / décodage
test("un niveau encodé se décode à l'identique (format v1, base64url sans remplissage)", () => {
  const code = encoder();
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  const json = JSON.parse(P(`PartageNiveau.depuisB64url(${JSON.stringify(code)})`));
  assert.equal(json.v, 1);
  assert.deepEqual(json.b, ["s2102", "b10"]);
  const r = plat(P(`PartageNiveau.decoder(${JSON.stringify(code)})`));
  assert.equal(r.ok, true, r.raison);
  assert.equal(r.titre, "La cascade endormie");
  assert.equal(r.dessin, 3);
  assert.equal(r.auteur, "Léa");
  assert.equal(r.difficulte, 0);
  assert.equal(r.estimation, 1);
  for (const k of ["cols", "rows", "suns", "targets", "rocks", "fruits", "tools", "sol", "w"])
    assert.deepEqual(r.niveau[k], NIVEAU[k], k);
  assert.equal(P(`PartageNiveau.lireFragment("#n=${code}")`), code);
  assert.equal(P(`PartageNiveau.lireFragment("#autre")`), null);
});

test("fruits marqués d'une fraction : aller-retour par le lien, cueillis par leur seule valeur (23/12/2026)", () => {
  const o = objetValide();
  const fruit = o.f && o.f[0] ? [o.f[0][0], o.f[0][1]] : [1, 0];
  const r = plat(decoderObjet({ ...o, f: [[...fruit, 1, 4]] }));
  assert.equal(r.ok, true, r.raison);
  assert.deepEqual(r.niveau.fruits, [[...fruit, [1, 4]]]);
  const relu = plat(P(`PartageNiveau.versObjet(${JSON.stringify(r.niveau)}, {titre:"",auteur:"",difficulte:0,estimation:0}).f`));
  assert.deepEqual(relu, [[...fruit, 1, 4]]);
  for (const mauvais of [[1], [0, 1], [1, 0], [1, 25], [7, 2], ["1", 2], [1, 2, 3]])
    assert.equal(decoderObjet({ ...o, f: [[...fruit, ...mauvais]] }).ok, false, JSON.stringify(mauvais));
  /* le vrai moteur, avec un soleil de 1/2 : le fruit 1/2 est cueilli, pas le fruit 1/4 */
  const pris = plat(P(`Array.from(simuler({cols:5,rows:4,suns:[{x:0,y:0,dir:1,val:[1,2]}],targets:[],rocks:[],
    fruits:[[1,0,[1,2]],[2,0,[1,4]],[3,0]],gates:[],fixed:[],tools:[]}, []).fruits)`));
  assert.deepEqual(pris, ["1,0", "3,0"]);
});

test("palissade d'une maison : aller-retour par le lien, côté borné, le rayon n'entre que par l'ouverture", () => {
  const o = objetValide(), m = o.m[0].slice(0, 4);
  for (const porte of [0, 1, 2, 3]) {
    const r = plat(decoderObjet({ ...o, m: [[...m, porte], ...o.m.slice(1)] }));
    assert.equal(r.ok, true, r.raison);
    assert.equal(r.niveau.targets[0].porte, porte);
    assert.deepEqual(plat(P(`PartageNiveau.versObjet(${JSON.stringify(r.niveau)}, {titre:"",auteur:"",difficulte:0,estimation:0}).m[0]`)), [...m, porte]);
  }
  for (const mauvais of [4, -1, 1.5, "1", null])
    assert.equal(decoderObjet({ ...o, m: [[...m, mauvais]] }).ok, false, String(mauvais));
  const gagne = (porte) => P(`simuler({cols:5,rows:4,suns:[{x:0,y:0,dir:1}],targets:[{x:3,y:0,need:[1,1],porte:${porte}}],
    rocks:[],fruits:[],gates:[],fixed:[],tools:[]}, []).win`);
  assert.deepEqual([0, 1, 2, 3].map(gagne), [false, false, false, true]);
});

test("sens d'une passe : aller-retour par le lien, valeur absurde refusée, anciens liens redressés (23/12/2026)", () => {
  // le miroir de NIVEAU : le demi-rayon qui monte vers (3,0) croise une passe en (3,1)
  const passe = (sens) => ({ ...NIVEAU, gates: [{ x: 3, y: 1, max: [1, 2], ...(sens ? { sens } : {}) }, { x: 2, y: 2, max: [1, 1] }] });
  const lire = (n) => {
    ctx.__code = encoder(n);
    const r = P("PartageNiveau.decoder(__code)"); assert.equal(r.ok, true);
    ctx.__r = r.niveau; return r.niveau;
  };
  assert.deepEqual(plat(lire(passe("v")).gates), [{ x: 3, y: 1, max: [1, 2], sens: "v" }, { x: 2, y: 2, max: [1, 1] }]);
  assert.equal(P("simuler(__r, __r.sol).win"), true);
  // ancien lien : pas de sens, la solution traversait les roches
  assert.deepEqual(plat(lire(passe()).gates[0]), { x: 3, y: 1, max: [1, 2] });
  assert.equal(P("simuler(__r, __r.sol).win"), false);
  P("PartageNiveau.redresserPasses(__r, simuler)");
  assert.deepEqual(plat(ctx.__r.gates).map((g) => g.sens || "h"), ["v", "h"], "seule la passe croisée tourne");
  assert.equal(P("simuler(__r, __r.sol).win"), true);
  // un niveau qui gagne déjà, ou qui ne peut pas gagner, ne bouge pas
  const petit = passe(); petit.gates[0].max = [1, 4];
  lire(petit); P("PartageNiveau.redresserPasses(__r, simuler)");
  assert.deepEqual(plat(ctx.__r.gates).map((g) => g.sens || "h"), ["h", "h"]);
  for (const g of [[3, 1, 1, 2, 0], [3, 1, 1, 2, 2], [3, 1, 1, 2, "v"], [3, 1, 1, 2, 1, 1]])
    assert.equal(decoderObjet({ ...objetValide(), g: [g] }).ok, false, JSON.stringify(g));
});

test("toutes les formes de pièces font l'aller-retour, les pièces absurdes sont refusées", () => {
  for (const d of [{ t: "b", in: 0, out: 3 }, { t: "s2", in: 2, outs: [1, 2] }, { t: "s3", in: 1, outs: [0, 1, 2] },
    { t: "m", ins: [0, 2], out: 1 }, { t: "x2", in: 1, out: 1 }, { t: "x3", in: 0, out: 1 }]) {
    const code = P(`PartageNiveau.codePiece(${JSON.stringify(d)})`);
    assert.deepEqual(plat(P(`PartageNiveau.pieceDeCode(${JSON.stringify(code)})`)), d, code);
  }
  for (const faux of ["b11", "b13", "s2133", "s2111", "s3012", "m001", "m022", "x213", "q10", "b1", "b100", "b14", 12, null])
    assert.equal(P(`PartageNiveau.pieceDeCode(${JSON.stringify(faux)})`), null, String(faux));
  // Toutes les pièces des 91 niveaux du jeu passent le contrôle (aucune règle trop sévère).
  assert.equal(P("LV.every(function(l){ return l.tools.every(function(d){ return PartageNiveau.pieceDeCode(PartageNiveau.codePiece(d)); }); })"), true);
});

test("la liste des décors du format suit les mondes du jeu", () => {
  assert.deepEqual(plat(P("PartageNiveau.MONDES")), plat(P("WORLDS.map(function(w){ return w.id; })")));
});

// --------------------------------------------- Validation stricte
test("liens abîmés : vide, caractères interdits, base64 cassé, pas du JSON, UTF-8 invalide, trop long", () => {
  for (const code of ["", "!!!", "abc$", "%3Cscript%3E", "A".repeat(3001)])
    assert.equal(plat(P(`PartageNiveau.decoder(${JSON.stringify(code)})`)).ok, false, code.slice(0, 20));
  assert.equal(P(`PartageNiveau.decoder(PartageNiveau.versB64url("pas du json"))`).ok, false);
  assert.equal(P(`PartageNiveau.decoder("_w")`).ok, false, "octet 0xFF seul : UTF-8 invalide");
  const code = encoder();
  assert.equal(P(`PartageNiveau.decoder(${JSON.stringify(code.slice(0, -7))})`).ok, false, "lien coupé au copier");
  for (const o of [null, [], 42, "niveau"]) assert.equal(decoderObjet(o).ok, false);
});

test("champs inattendus, manquants, mauvaise version : refusés", () => {
  const ok = objetValide();
  assert.equal(decoderObjet(ok).ok, true);
  assert.equal(decoderObjet({ ...ok, x: 1 }).ok, false, "clé inconnue");
  assert.equal(decoderObjet({ ...ok, __proto__: null, html: "<b>" }).ok, false);
  for (const k of ["v", "t", "a", "d", "e", "w", "c", "r", "s", "m", "b", "p"]) {
    const o = { ...ok }; delete o[k];
    assert.equal(decoderObjet(o).ok, false, `sans ${k}`);
  }
  assert.equal(decoderObjet({ ...ok, v: 2 }).ok, false);
  assert.equal(decoderObjet({ ...ok, v: "1" }).ok, false);
});

test("trop ou pas assez d'objets : le refus dit lesquels (revue Codex 18/12)", () => {
  const ok = objetValide();
  const raison = (modif) => decoderObjet({ ...ok, ...modif }).raison || "";
  assert.match(raison({ s: [[0, 0, 1], [0, 1, 1], [0, 2, 1], [0, 3, 1]] }), /soleils.*de 1 à 3/);
  assert.match(raison({ m: [] }), /maisons.*de 1 à 6/);
  assert.match(raison({ f: Array.from({ length: 7 }, (_, i) => [i % 5, 3]) }), /fruits.*au plus 6/);
  assert.match(raison({ b: [] }), /pièces/);
});

test("titre choisi dans deux listes, prénom ou anonyme, dessin 0-11 (décision du 18/12)", () => {
  const ok = objetValide();
  const lu = (modif) => decoderObjet({ ...ok, ...modif });
  assert.equal(lu({ t: "Le volcan farceur" }).ok, true);
  assert.equal(lu({ t: "La ravine secrète" }).ok, true, "adjectif accordé au féminin");
  assert.equal(lu({ t: "La ravine secret" }).ok, false, "mauvais accord");
  assert.equal(lu({ t: "Le grand saut" }).ok, false, "titre hors des listes");
  assert.equal(lu({ t: "Gros mot" }).ok, false);
  assert.equal(lu({ a: "" }).ok, true, "anonyme");
  assert.equal(lu({ a: "Léa2" }).ok, false, "pas de chiffre dans un prénom");
  assert.equal(lu({ a: "Léa Dupont" }).ok, false, "pas de nom complet (B1)");
  assert.equal(lu({ a: "\u3164" }).ok, false, "pas d'auteur invisible (G1)");
  assert.equal(lu({ i: 11 }).ok, true);
  assert.equal(lu({ i: 12 }).ok, false);
  assert.equal(P("PartageNiveau.NOMS_TITRE.length * PartageNiveau.ADJ_TITRE.length * PartageNiveau.NB_DESSINS"), 4800);
  for (let n = 0; n < 20; n++) for (let a = 0; a < 20; a++) {
    const t = P(`PartageNiveau.titreDe(${n}, ${a})`);
    assert.ok(t.length <= 30 && P(`PartageNiveau.titreValide(${JSON.stringify(t)})`) === true, t);
  }
});

test("ancien niveau gardé sur l'appareil (titre ou pseudo libres) : plateau gardé, texte oublié ; lien reçu refusé", () => {
  const vieux = { ...objetValide(), t: "Le grand saut", a: "Léa974" };
  ctx.__vieux = P(`PartageNiveau.versB64url(${JSON.stringify(JSON.stringify(vieux))})`);
  assert.equal(plat(P("PartageNiveau.decoder(__vieux)")).ok, false, "lien reçu : refus entier");
  const m = plat(P("PartageNiveau.decoder(__vieux, true)"));
  assert.equal(m.ok, true);
  assert.equal(m.titre, ""); assert.equal(m.auteur, ""); assert.equal(m.ancien, true);
  assert.ok(m.niveau.targets.length > 0, "le plateau est gardé");
  const neuf = plat(P("PartageNiveau.decoder(__code_neuf = PartageNiveau.encoder(" + JSON.stringify(NIVEAU) + ", " + JSON.stringify(META) + "), true)"));
  assert.equal(neuf.ancien, false);
});

test("types et bornes : textes, difficultés, plateau, coordonnées, fractions", () => {
  const ok = objetValide();
  const refuse = (modif, msg) => assert.equal(decoderObjet({ ...ok, ...modif }).ok, false, msg);
  refuse({ t: "<img src=x>" }, "titre non filtré");
  refuse({ a: "Léa Dupont-Martin de la Réunion" }, "pseudo trop long");
  refuse({ a: "Le grand saut" }, "texte libre dans l'auteur (B1)");
  refuse({ a: 12 }, "pseudo nombre");
  refuse({ d: 4 }); refuse({ e: -1 }); refuse({ d: 1.5 }); refuse({ d: "2" });
  refuse({ w: "atlantide" });
  refuse({ c: 4 }); refuse({ c: 11 }); refuse({ r: 10 }); refuse({ c: 7.5 });
  refuse({ s: [[7, 2, 1]] }, "soleil hors du plateau");
  refuse({ s: [[0, 2, 4]] }, "direction 4");
  refuse({ s: [[0, 2, 1, 0, 1]] }, "soleil de valeur 0");
  refuse({ s: [[0, 2, 1], [0, 3, 1], [0, 4, 1], [0, 0, 1]] }, "quatre soleils");
  refuse({ s: [] }, "aucun soleil");
  refuse({ m: [[3, 0, 1, 0]] }, "dénominateur nul");
  refuse({ m: [[3, 0, 1, 25]] }, "dénominateur 25");
  refuse({ m: [[3, 0, 7, 2]] }, "plus de 3");
  refuse({ m: [[3, 0, "1", 2]] }, "numérateur texte");
  refuse({ m: [[3, 0, 1, 2, 9]] }, "maison à cinq nombres");
  refuse({ k: [[0, 2]] }, "roche sur le soleil");
  refuse({ k: [[4, 2], [4, 2]] }, "deux roches sur la même case");
  refuse({ f: Array.from({ length: 7 }, (_, i) => [i, 1]) }, "sept fruits");
  refuse({ g: [[2, 2, 1, 2, 0]] });
  refuse({ b: Array.from({ length: 15 }, () => "b10") }, "quinze pièces");
  refuse({ x: [["b11", 5, 0]] }, "pièce scellée absurde");
  refuse({ x: [["b10", 4, 2]] }, "pièce scellée sur une roche");
  refuse({ x: [["b10", 5]] }, "pièce scellée sans place");
  refuse({ u: [[3, 0, 3]] }, "écriture inconnue");
  refuse({ u: [[5, 0, 1]] }, "écriture sans maison");
  refuse({ u: [[3, 0, 1], [3, 0, 2]] }, "deux écritures");
  refuse({ u: [[3, 0, "<b>"]] }, "écriture texte");
  refuse({ m: [[3, 0, 1, 3], ...ok.m.slice(1)], u: [[3, 0, 1]] }, "1/3 n'a pas d'écriture décimale exacte");
  refuse({ b: ["b10<script>"] });
  refuse({ p: [[0, 3, 2], [0, 5, 2]] }, "la même pièce posée deux fois");
  refuse({ p: [[5, 3, 2]] }, "pièce hors de la boîte");
  refuse({ p: [[0, 4, 2]] }, "pièce posée sur une roche");
  refuse({ p: [] }, "sans solution");
});

test("format élargi : écritures calculées, pièce scellée, anciens niveaux reconnus (23/12/2026)", () => {
  const ok = objetValide();
  const o = { ...ok, c: 10, r: 9, m: [[3, 0, 1, 2], [3, 4, 5, 8], [9, 8, 2, 4]], g: [[6, 6, 1, 5]], x: [["s2102", 8, 1]],
    u: [[3, 0, 2], [3, 4, 1], [6, 6, 1]] };
  const r = plat(decoderObjet(o));
  assert.equal(r.ok, true, r.raison);
  assert.deepEqual(r.niveau.targets.map((t) => t.disp), ["50 %", "0,625", undefined]);
  assert.equal(r.niveau.gates[0].disp, "0,2");
  assert.deepEqual(r.niveau.fixed, [[{ t: "s2", in: 1, outs: [0, 2] }, 8, 1]]);
  const relu = plat(P(`PartageNiveau.versObjet(${JSON.stringify(r.niveau)}, ${JSON.stringify(META)})`));
  for (const cle of ["m", "g", "x", "u"]) assert.deepEqual(relu[cle], o[cle], cle);
  const ancien = (n) => P(`PartageNiveau.ancienFormat(${JSON.stringify(n)})`);
  assert.equal(ancien(ok), true);
  for (const n of [{ ...ok, c: 10 }, { ...ok, r: 9 }, { ...ok, x: o.x }, { ...ok, u: o.u }, { ...ok, b: Array(9).fill("b10") }, { ...ok, m: [[3, 0, 1, 16]] },
    { ...ok, s: [[0, 0, 1], [0, 1, 1], [0, 2, 1]] }]) assert.equal(ancien(n), false, JSON.stringify(n));
});

test("un très gros niveau ne tient pas dans un lien, et c'est dit", () => {
  const ok = objetValide();
  const t = { ...ok, k: Array.from({ length: 30000 }, () => [1, 1]) };
  assert.equal(decoderObjet(t).ok, false);
});

// ------------------------------------------- Niveau digne d'être partagé
test("digne() refuse le niveau gagné plateau vide, celui sans fraction, et la solution perdante", () => {
  const essai = (n) => { ctx.__n = n; return plat(P("PartageNiveau.digne(__n, simuler)")); };
  assert.deepEqual(essai(NIVEAU), []);
  const vide = { ...NIVEAU, targets: [{ x: 5, y: 2, need: [1, 1] }], rocks: [], tools: [{ t: "b", in: 1, out: 0 }], sol: [[0, 3, 2]] };
  const pb = essai(vide);
  assert.equal(pb.length, 2, pb.join(" | "));
  assert.match(pb.join(" "), /aucune pièce/);
  assert.match(pb.join(" "), /fraction/);
  assert.match(essai({ ...NIVEAU, sol: [[1, 3, 2]] }).join(" "), /ne gagne pas/);
});

// ------------------------------------------------------------ Solveur
const etalon = contexteEtalon();
const NIVEAUX_ETALON = ["Premier rayon", "Les quatre quarts", "Zigzag dans le corail", "Trois quarts"];

test("le solveur du navigateur rend les chiffres exacts de l'étalon, et un classement cohérent", () => {
  const crans = [];
  for (const nom of NIVEAUX_ETALON) {
    const i = vm.runInContext(`LV.findIndex(function(l){ return l.name === ${JSON.stringify(nom)}; })`, etalon);
    assert.ok(i >= 0, nom);
    const e = vm.runInContext(`SOLVEUR.espaceEclaire(${i}, 150000, true)`, etalon);
    const m = plat(P(`SOLVEUR_ELEVE.mesurer(JSON.parse(JSON.stringify(LV[${i}])), { budget: 150000 })`));
    for (const k of ["E", "G", "Gtout", "prof", "profTout", "R", "Rtout", "debord"]) assert.equal(m[k], e[k], `${nom} : ${k}`);
    assert.ok(m.G > 0, `${nom} : une victoire trouvée`);
    assert.deepEqual(plat(P(`SOLVEUR_ELEVE.classer(${JSON.stringify(e)})`)), m.difficulte);
    crans.push(m.difficulte.cran);
  }
  // Premier rayon < Les quatre quarts ≤ … : l'ordre des R se retrouve dans les crans.
  assert.deepEqual(crans, [0, 0, 1, 2]);
  // La place prise à la fin de LV est rendue.
  assert.equal(P("LV.length"), vm.runInContext("LV.length", etalon));
});

test("le solveur classe le niveau d'élève, et ses crans suivent l'échelle de l'audit", () => {
  const m = plat(P(`SOLVEUR_ELEVE.mesurer(${JSON.stringify(NIVEAU)}, { budget: 20000 })`));
  assert.ok(m.G > 0 && m.prof === 1);
  assert.equal(m.difficulte.mot, "Facile");
  assert.match(m.conseils.join(" "), /une seule pièce/);
  const c = (R, debord = false) => plat(P(`SOLVEUR_ELEVE.classer(${JSON.stringify({ R, debord })})`));
  assert.equal(c(99.9).mot, "Facile");
  assert.equal(c(100).mot, "Moyen");
  assert.equal(c(1000).mot, "Dur");
  assert.equal(c(10000).mot, "Redoutable");
  assert.equal(c(null).mot, "Redoutable", "aucune victoire trouvée dans le budget : au moins redoutable");
  assert.equal(c(500, true).plancher, true);
  /* le cran suit Rth, la grandeur du verrou, pas le rang tiré au sort (Codex 19/12) */
  assert.equal(plat(P(`SOLVEUR_ELEVE.classer({ R: 97, Rth: 101 })`)).mot, "Moyen");
});

test("budget et délai bornent la recherche", () => {
  const i = P(`LV.findIndex(function(l){ return l.name === "La part perdue"; })`);
  const m = plat(P(`SOLVEUR_ELEVE.mesurer(JSON.parse(JSON.stringify(LV[${i}])), { budget: 3000 })`));
  assert.equal(m.debord, true);
  assert.ok(m.E <= 3000);
  const t = plat(P(`SOLVEUR_ELEVE.mesurer(JSON.parse(JSON.stringify(LV[${i}])), { budget: 1e9, delai: 1 })`));
  assert.equal(t.temps, true);
});

// --------------------------------------------------- Les univers inventés (24/12/2026)
const contexteDessin = () => {
  const c = vm.createContext({ localStorage: { getItem() { return null; }, setItem() {} }, document: { documentElement: { classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } } }, addEventListener() {}, getElementById() { return null; }, querySelector() { return null; } }, window: {} });
  for (const f of ["levels.js", "engine.js", "univers.js", "render.js"]) vm.runInContext(lire(JS + f), c);
  return (e) => vm.runInContext(e, c);
};
test("univers inventés : huit, les mêmes dans le lien et dans le dessin, jamais un monde du jeu", () => {
  const D = contexteDessin();
  const dessines = plat(D("Object.keys(UNIVERS)")).sort();
  assert.equal(dessines.length, 8);
  assert.deepEqual(plat(P("PartageNiveau.UNIVERS_LIEN")).sort(), dessines);
  assert.equal(plat(D("WORLDS.map(w => w.id)")).some((w) => dessines.includes(w)), false);
  for (const w of dessines) {
    const v = plat(P(`PartageNiveau.decoder(${JSON.stringify(encoder({ ...NIVEAU, w }))})`));
    assert.equal(v.ok, true, w);
    assert.equal(v.niveau.w, w);
  }
  assert.equal(decoderObjet({ ...objetValide(), w: "ailleurs" }).ok, false);
});
test("univers inventés : dessins sains à toutes les tailles, sans identifiant ni dégradé, avec un budget d'animation", () => {
  const D = contexteDessin();
  const sain = (s, ou) => {
    assert.doesNotMatch(s, /NaN|undefined|Infinity|\[object/, ou);
    assert.doesNotMatch(s, /\sid=|url\(|<image|Gradient/, ou);
  };
  for (const w of plat(D("Object.keys(UNIVERS)"))) {
    for (const [c, r] of [[5, 4], [7, 6], [10, 4], [5, 9], [10, 9]]) {
      const f = D(`UNIVERS.${w}.fond(${c * 100}, ${r * 100}, true)`);
      sain(f, w + " fond");
      const animes = (f.match(/class="anim a-/g) || []).length;
      assert.ok(animes >= 2 && animes <= 8, `${w} : ${animes} morceaux animés dans le fond`);
      assert.ok(f.length < 90000, `${w} ${c}×${r} : fond de ${f.length} caractères`);
    }
    const objets = [];
    for (let i = 0; i < 6; i++) { objets.push(D(`UNIVERS.${w}.obstacle(2, 3, ${i}, {anim:true})`)); sain(objets[i], w + " obstacle " + i); }
    assert.equal(new Set(objets.map((o) => o.replace(/animation[^;"]*/g, ""))).size, 6, w + " : six obstacles différents");
    for (const lit of [true, false]) for (const o of [true, false]) sain(D(`UNIVERS.${w}.maison(${lit}, ${o})`), w + " maison");
    sain(D(`UNIVERS.${w}.socle + UNIVERS.${w}.fruit(true) + UNIVERS.${w}.fruit(false) + UNIVERS.${w}.rayons(26) + UNIVERS.${w}.parure(32)`), w);
  }
});

// ----------------------------------------------------------- La page
const page = lire("outils/club_maths/soley-atelier-eleve.html");
test("la page est cachée (noindex), hors plan du site et catalogue, sans pied, sans mention, sans compteur", () => {
  assert.match(page, /<meta name="robots" content="noindex/);
  assert.doesNotMatch(lire("sitemap.xml"), /soley-atelier-eleve/);
  assert.doesNotMatch(lire("assets/js/catalogue-refonte-data.js"), /soley-atelier-eleve/);
  assert.doesNotMatch(page, /site-footer|mention-confidentialite|compteur\.js|Sans cookie/);
});

test("le rideau de la sauvegarde est posé AVANT les modules du jeu : lecture permise, écriture impossible", () => {
  const rideau = page.indexOf("Storage.prototype.setItem");
  const premier = page.indexOf('<script src="soley/js/levels.js">');
  assert.ok(rideau > 0 && premier > rideau);
  const ordre = [...page.matchAll(/<script src="soley\/js\/([\w-]+)\.js"><\/script>/g)].map((m) => m[1]);
  assert.deepEqual(ordre, ["levels", "engine", "univers", "render", "ui", "partage-niveau", "niveaux-eleves", "solveur", "qr", "garde-focus", "atelier-eleve"]);
  // Le rideau joué pour de vrai sur un faux Storage
  const bloc = page.slice(page.indexOf("<script>") + 8, page.indexOf("</script>"));
  const memoire = new Map([["soley-save-v5", "{\"done\":{}}"]]);
  function Storage() {}
  Storage.prototype.getItem = function (k) { return memoire.has(k) ? memoire.get(k) : null; };
  Storage.prototype.setItem = function (k, v) { memoire.set(k, String(v)); };
  Storage.prototype.removeItem = function (k) { memoire.delete(k); };
  const c = vm.createContext({ Storage, window: {} });
  vm.runInContext(bloc, c);
  const s = new Storage();
  assert.equal(s.getItem("soley-save-v5"), "{\"done\":{}}");
  assert.throws(() => s.setItem("soley-save-v5", "x"));
  s.removeItem("soley-save-v5");
  assert.equal(memoire.get("soley-save-v5"), "{\"done\":{}}");
  s.setItem("soley-mes-niveaux", "{}");
  assert.equal(memoire.get("soley-mes-niveaux"), "{}");
  // Étape 2 du suivi (18/12/2026) : les clés du suivi de l'élève, fermées en écriture aussi.
  for (const cle of ["mathsgo-soley-parcours:0123456789abcdef", "mathsgo-soley-sync:0123456789abcdef", "mathsgo-soley-sel",
    "mathsgo-soley-reglages", "mathsgo-suivi-code", "mathsgo-suivi-identite", "mathsgo-suivi-dernier-geste"]) {
    memoire.set(cle, "avant");
    assert.throws(() => s.setItem(cle, "x"), cle);
    s.removeItem(cle);
    assert.equal(memoire.get(cle), "avant", cle);
    assert.equal(s.getItem(cle), "avant", `${cle} : la lecture passe`);
  }
  // Le dernier geste avance, jamais ne rajeunit après dix minutes, ni ne recule, ni ne part dans le futur.
  const geste = "mathsgo-suivi-dernier-geste", t = Date.now();
  memoire.set(geste, String(t - 60000));
  s.setItem(geste, String(t));
  assert.equal(memoire.get(geste), String(t));
  for (const [avant, apres] of [[t - 600000, t], [t, t - 5], [t - 5, t + 600000], ["", t]]) {
    memoire.set(geste, String(avant));
    assert.throws(() => s.setItem(geste, String(apres)));
  }
  memoire.delete(geste);
  assert.throws(() => s.setItem(geste, String(t)), "jamais créé ici");
});

test("en construisant, le plateau montre le paysage du monde et soude ses murs, comme en jeu", () => {
  const js = lire(JS + "atelier-eleve.js");
  const dessin = js.slice(js.indexOf("function dessinPlateau("), js.indexOf("function coller("));
  assert.match(dessin, /let s = fondSVG\(D\.w, W, H, false\)\.replace\(\/lueurvolcan\/g, 'lueurvolcan-el'\);/);
  assert.match(dessin, /const voisins = \{ roc: new Set/);
  assert.doesNotMatch(dessin, /#16223f/);
});
