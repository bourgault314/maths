// Lot « le calcul écrit une seule fois » (23/12/2026, demande de Gwenaël :
// « le calcul est toujours écrit en 2 fois ») : quand l'élève tape dans
// l'encadré du bas, le dessin ne réécrit pas ce calcul ; son « ? » reste.
// Sans `calculEnBas` (la leçon, « J'écris », la correction d'un exemple), le
// dessin ne change pas.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const net = t => String(t).replace(/[\s()]/g, "").replace(/\?/g, "□");
const textes = svg => [...svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map(m => m[1].replace(/<[^>]+>/g, "").trim());
// Les 26 étoiles relevées le 23/12.
const ETOILES = ["D13-1", "D9-1", "D9-2", "L2-2", "L2-3", "L2-4", "L2-5", "L2-9", "M10-2", "M12-2", "M12-3", "M7-1", "M7-2", "M7-3",
  "P2-1", "P2-2", "P3-3", "P6-3", "P9-1", "T1-1", "T1-2", "T1-3", "W1-1", "W1-3", "X8-2", "X9-1"];
const tirage = cle => {
  const vus = new Map();
  for (let g = 1; g <= 12; g += 1) CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 20}).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
};
// Chaque écran d'une question : [le calcul de l'encadré, le dessin].
const ecrans = c => {
  const e = CORE.dessinAEtapesDe(c);
  if (e && e.tape) return [];
  if (e) return e.etapes.map((x, i) => [x.geste ? c.texte : x.texte, e.dessins[i]]);
  const aide = CORE.avecMiroirs(c, CORE.aideDe(c));
  return aide ? [[c.texte, aide]] : [];
};
const repetitions = (bas, liste) => {
  const calcul = net(bas);
  const gauche = calcul.endsWith("=□") ? calcul.slice(0, -1) : null;
  return liste.map(net).filter(t => t === calcul || (gauche && (t === gauche || t.startsWith(`${gauche}□`) || new RegExp("[=:]" + gauche.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "□?$").test(t))));
};

test("les 26 étoiles : le dessin ne réécrit pas le calcul de l'encadré du bas", () => {
  ETOILES.forEach(cle => {
    let avant = 0;
    tirage(cle).forEach(c => ecrans(c).forEach(([bas, dessin]) => {
      avant += repetitions(bas, textes(AIDES.dessinerImage(dessin))).length;
      const vus = textes(AIDES.dessinerImage(Object.assign({}, dessin, {calculEnBas: bas, calculEntier: c.texte})));
      assert.deepEqual(repetitions(bas, vus), [], `${cle} : ${bas} | ${vus.join(" | ")}`);
    }));
    assert.ok(avant > 0, `${cle} : le calcul était répété`);
  });
});

test("le « ? » du dessin reste quand le calcul s'en va", () => {
  const cherche = svg => /\?|□|data-vide|data-cherche/.test(svg);
  ["D13-1", "D9-1", "M7-1", "M12-2", "P2-1", "P2-2", "P3-3", "P6-3", "P9-1", "L2-2", "L2-3", "L2-5", "L2-9", "M10-2", "X8-2"].forEach(cle => tirage(cle).forEach(c => ecrans(c).forEach(([bas, dessin]) => {
    if (!cherche(AIDES.dessinerImage(dessin))) return;
    assert.ok(cherche(AIDES.dessinerImage(Object.assign({}, dessin, {calculEnBas: bas, calculEntier: c.texte}))), `${cle} : ${bas}`);
  })));
});

test("le dessin garde sa hauteur d'une étape à l'autre", () => {
  const hauteur = svg => /viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(svg)[1];
  ETOILES.forEach(cle => tirage(cle).forEach(c => {
    const e = CORE.dessinAEtapesDe(c);
    if (!e || e.tape || e.etapes.some(x => x.geste)) return;
    const brut = new Set(e.etapes.map((x, i) => hauteur(AIDES.dessinerImage(e.dessins[i]))));
    const net_ = new Set(e.etapes.map((x, i) => hauteur(AIDES.dessinerImage(Object.assign({}, e.dessins[i], {calculEnBas: x.texte, calculEntier: c.texte})))));
    assert.ok(net_.size <= brut.size, `${cle} : ${c.texte} — ${[...brut]} puis ${[...net_]}`);
  }));
});
