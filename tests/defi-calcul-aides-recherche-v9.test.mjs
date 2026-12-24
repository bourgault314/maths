// V9 des aides de la recherche (19/12/2026, choix de Gwenaël) : « ce que
// l'élève tape s'écrit aussi dans le schéma, partout » ; les cases au choix
// restent au choix, les cases guidées une par une restent comme elles sont,
// l'ordre des cases ne change pas. Au collège et au lycée, les aides « en
// lignes » posent une question à la fois. X9-1 : la formule √a × √b =
// √(a × b), puis le produit, puis la racine.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");

const net = t => String(t).replace(/[\s\u00a0\u202f]/g, " ");
function calculDe(cle, texte) {
  for (let graine = 1; graine <= 80; graine += 1) {
    const serie = CORE.genererSerie(cle, {graine, genre: "entraine", total: 25});
    const c = [...serie, ...(serie.reserve || [])].find(x => net(x.texte).replace(/[𝑎𝑦𝑛]/gu, "𝑥") === net(texte)); // (la lettre change d’un calcul à l’autre)
    if (c) return c;
  }
  return null;
}
const miroirs = svg => [...svg.matchAll(/<(?:text|tspan) class="dc-miroir" data-case="([^"]+)"([^>]*)>/g)].map(m => [m[1], (/data-suite="([^"]*)"/.exec(m[2]) || ["", ""])[1]]);
const dessin = (cle, texte) => {
  const c = calculDe(cle, texte);
  assert.ok(c, `${cle} ${texte} : tiré`);
  return {c, image: CORE.avecMiroirs(c, CORE.aideDe(c))};
};

test("plusieurs cases : chaque case a son « ? » dans le dessin, avec ce qui suit le nombre", () => {
  const {image} = dessin("L2-8", "(2𝑥 + 3)² = □𝑥² □𝑥 □");
  const m = miroirs(AIDES.dessinerImage(image));
  assert.deepEqual(m.map(x => x[0]).sort(), ["0", "1", "2"]);
  assert.deepEqual(m.find(x => x[0] === "0"), ["0", "𝑥²"]);
});

test("le calcul littéral : le tableau et la ligne recopient chaque case", () => {
  const {image} = dessin("L2-5", "−4(𝑥 − 3) = □𝑥 □");
  assert.deepEqual(image.miroirsLit, {c0: 0, c1: 1});
  const svg = AIDES.dessinerImage(image);
  assert.equal(miroirs(svg).length, 4);
  assert.match(svg, /data-case="0"[^>]*data-suite="𝑥"/);
  assert.doesNotMatch(svg, /aria-label="[^"]*<tspan/);
});

test("une fraction « □/□ » : le haut et le bas", () => {
  const {image} = dessin("F7-2", "36/60 = □/□");
  assert.deepEqual(image.miroirsDe.map(m => [m.case, m.valeur]), [[0, 3], [1, 5]]);
  assert.deepEqual(miroirs(AIDES.dessinerImage(image)).map(x => x[0]).sort(), ["0", "1"]);
  const barre = dessin("F8-1", "1/5 + 3/5 = □/□").image;
  assert.deepEqual(miroirs(AIDES.dessinerImage(barre)).map(x => x[0]).sort(), ["0", "1"]);
});

test("une case seule : le « ? » qui vaut la réponse, avec son signe", () => {
  const svg = AIDES.dessinerImage(dessin("X5-2", "10⁵ ÷ 10⁷ = 10^□").image);
  assert.equal(miroirs(svg).length, 1);
  const carre = AIDES.dessinerImage(dessin("X1-1", "□² = 9").image);
  assert.equal(miroirs(carre).length, 2, "les deux côtés du carré");
});

test("le tableau de numération : les chiffres tapés s'écrivent un à un", () => {
  const svg = AIDES.dessinerImage(dessin("D4-3", "4,3 + 0,8 = □").image);
  assert.equal((svg.match(/class="dc-tf-a-remplir" data-ordre="\d"/g) || []).length, 2);
});

test("les cases au choix restent au choix : rien n'est recopié", () => {
  const {image} = dessin("E1-5", "5𝑥² = 45 ; 𝑥 = □ ou 𝑥 = □");
  assert.equal(image.miroirsDe, undefined);
  assert.equal(miroirs(AIDES.dessinerImage(image)).length, 0);
});

test("F12-1 : depuis #1565 (simplifier avant de multiplier), les « ? » valent la réponse simplifiée et sont recopiés", () => {
  // (Avant #1565, le dessin finissait sur 2/12 : des « ? » qui ne valaient
  // pas les cases, rien n'était recopié. Les miroirs ne prennent toujours
  // qu'un « ? » qui vaut sa case.)
  const {image} = dessin("F12-1", "1/4 × 2/3 = □/□");
  assert.deepEqual(image.miroirsDe.map(m => m.valeur), [1, 6]);
  assert.deepEqual(miroirs(AIDES.dessinerImage(image)).map(x => x[0]).sort(), ["0", "1"]);
});

test("J'écris : la réponse d'une étape s'écrit là où le dessin d'après la montre (A1-4, « 2 + □ = 6 »)", () => {
  const etape = {texte: "2 + □ = 6", reponse: 4};
  const image = CORE.miroirsDEtape({outil: "t3-pile", blocs: [{ligne: [{t: "2 + "}, {t: "?", vu: "4", cache: 0}]}], masque: true}, {outil: "t3-pile", blocs: [{ligne: [{t: "2 + "}, {t: "4"}]}]}, etape);
  assert.deepEqual(miroirs(AIDES.dessinerImage(image)), [["seul", ""]]);
});

test("X9-1 : la formule, puis le produit, puis la racine — une question à la fois", () => {
  let vu = null;
  for (let graine = 1; graine <= 60 && !vu; graine += 1) {
    const serie = CORE.genererSerie("X9-1", {graine, genre: "entraine", total: 25});
    vu = [...serie, ...(serie.reserve || [])].find(c => CORE.dessinAEtapesDe(c) && /√2 × √8/.test(net(c.texte))) || null;
  }
  assert.ok(vu, "√2 × √8 tiré");
  const d = CORE.dessinAEtapesDe(vu);
  assert.deepEqual(d.etapes.map(e => net(e.texte)), ["2 × 8 = □", "√16 = □"]);
  assert.match(JSON.stringify(d.dessins[0]), /√𝑎 × √𝑏 = √\(𝑎 × 𝑏\)/);
});
