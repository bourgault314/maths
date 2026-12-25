// Lot « calculs trop durs de tête » (24/12/2026) : les nombres de sept étoiles
// sont resserrés, aucune sorte n'est enlevée. Les erreurs gardées sur un
// calcul qui ne se tire plus restent lisibles.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const net = t => t.replace(/[\s\u00a0\u202f]/g, "");
const TIRES = new Map();
// Tout ce que l'élève peut recevoir : Je tente, J'apprends, les séries, les retours.
const tirage = cle => {
  if (TIRES.has(cle)) return TIRES.get(cle);
  const vus = new Map();
  const voir = c => vus.set(net(c.texte), c);
  for (let g = 1; g <= 200; g += 1) CORE.genererTentative(cle, {graine: g}).forEach(voir);
  for (let g = 1; g <= 10; g += 1) {
    CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 40, ordonne: false}).forEach(voir);
    CORE.casDApprendre(cle, {graine: g}).flatMap(c => c.calculs).forEach(voir);
    CORE.sortesDe(cle).forEach(({n}) => voir(CORE.calculDeRetour(cle, {jour: "2026-12-24", empreinte: g, compteur: g, sorte: n})));
  }
  const {montre, ecris} = CORE.niveauDe(cle).niveau.apprends.calculs;
  [montre, ecris].forEach(voir);
  TIRES.set(cle, vus);
  return vus;
};
const deForme = (cle, forme) => [...tirage(cle).values()].filter(c => c.forme === forme);
const varie = (cle, forme, moins) => {
  const n = deForme(cle, forme).length;
  assert.ok(n >= moins, `${cle} ${forme} : ${n} calculs différents`);
};

test("N2-3 : un quotient estimé tombe dans les tables, ou c'est la moitié de 300, 500, 700, 900", () => {
  deForme("N2-3", "es-quot").forEach(c => {
    const [, a, k] = net(c.texte).match(/:(\d+)÷(\d)≈/).map(Number);
    const centaines = Math.round(a / 100);
    const table = centaines % k === 0 ? centaines / k <= 9 : 10 * centaines % k === 0 && 10 * centaines / k <= 9;
    assert.ok(table || k === 2 && centaines <= 9, c.texte);
    assert.equal(c.reponse, centaines * 100 / k, c.texte);
  });
  varie("N2-3", "es-quot", 90);
  // Les produits restent au CM1 : 52 × 37 est l'exemple du programme.
  varie("N2-3", "es-prod", 90);
});

test("P4-4 : pour 15, 30, 40, 60 et 75 %, un départ simple", () => {
  deForme("P4-4", "te-autre").forEach(c => {
    const d = Number(net(c.texte).match(/^De(\d+)à/)[1]);
    assert.equal(d % 10, 0, c.texte);
    if ([15, 30, 40, 60, 75].includes(c.reponse)) assert.ok(d <= 200 ? d !== 170 && d !== 190 : d % 100 === 0, c.texte);
  });
  varie("P4-4", "te-autre", 90);
  varie("P4-4", "te-hausse", 80);
  varie("P4-4", "te-baisse", 80);
});

test("G1-3 : une longueur de 15, 17 ou 20 au plus par Je tente, et elles viennent toujours", () => {
  const vues = new Set();
  for (let g = 1; g <= 300; g += 1) {
    const longueurs = CORE.genererTentative("G1-3", {graine: g}).filter(c => ["ds-triplet", "ds-norme"].includes(c.forme)).map(c => c.reponse);
    assert.equal(longueurs.length, 4, `graine ${g}`);
    assert.equal(new Set(longueurs).size, 4, `graine ${g} : ${longueurs}`);
    assert.ok(longueurs.filter(n => [15, 17, 20].includes(n)).length <= 1, `graine ${g} : ${longueurs}`);
    longueurs.forEach(n => vues.add(n));
  }
  assert.deepEqual([...vues].sort((a, b) => a - b), [5, 10, 13, 15, 17, 20, 50, 100]);
  varie("G1-3", "ds-triplet", 90);
  varie("G1-3", "ds-norme", 40);
});

test("H1-6 : « Trouver l'heure » ne change pas, des minutes quelconques pour reculer de plus d'une heure", () => {
  const loin = deForme("H1-6", "du-recule").map(c => net(c.texte).match(/^\d+h(\d*)−\d+h(\d*)/)).filter(Boolean);
  assert.ok(loin.some(m => Number(m[1]) % 5 && Number(m[2]) % 5));
});

test("P7-2 : avec un nombre à virgule, partir de 2, 4 ou 5, ou un prix simple pour 1", () => {
  deForme("P7-2", "pu-decimal").forEach(c => {
    const [x, y] = net(c.texte).match(/^(\d+)m→([\d,]+)kg/).slice(1).map(t => Number(t.replace(",", ".")));
    assert.ok([2, 4, 5].includes(x) || [0.5, 1.5, 2.5].includes(y / x), c.texte);
  });
  varie("P7-2", "pu-decimal", 86);
  varie("P7-2", "pu-coef", 60);
});

test("P3-2 : la règle de « 5 %, 15 %, 40 %… d’un nombre », 65 % jusqu'à 100, 35 et 45 % jusqu'à 200, ou des centaines", () => {
  [...tirage("P3-2").values()].forEach(c => {
    const N = Number(net(c.texte).match(/(\d+)$/)[1]);
    if ([35, 45, 65].includes(c.reponse)) assert.ok(N !== 1500 && N !== 2400, c.texte);
    if (N % 100 === 0) return;
    if (c.reponse === 65) assert.ok(N <= 100, c.texte);
    if (c.reponse === 35 || c.reponse === 45) assert.ok(N <= 200, c.texte);
  });
  varie("P3-2", "ch-case", 90);
});

test("P9-1 : 25 et 75 %, des départs jusqu'à 100", () => {
  deForme("P9-1", "ev-taux").forEach(c => {
    if (c.reponse % 50) assert.ok(Number(net(c.texte).match(/^De(\d+)à/)[1]) <= 100, c.texte);
  });
  varie("P9-1", "ev-taux", 90);
});

test("M15-1 : les six paires avec 10 viennent chacune une fois sur trois", () => {
  const fois = new Map();
  for (let g = 1; g <= 300; g += 1) CORE.genererTentative("M15-1", {graine: g}).filter(c => c.forme === "mc-dix").forEach(c => {
    const autre = c.px.a === 10 ? c.px.b : c.px.a;
    fois.set(autre, (fois.get(autre) || 0) + 1);
  });
  assert.deepEqual([...fois.keys()].sort((a, b) => a - b), [3, 6, 8, 12, 15, 25]);
  fois.forEach((n, autre) => assert.ok(n >= 85 && n <= 115, `10 et ${autre} : ${n} fois sur 300`));
});

const ANCIENNES = {
  "N2-3": ["À la centaine\u00a0: 1\u202f795 ÷ 5 ≈ □", "340", "360"],
  "P4-4": ["De 390 à 624, c’est une hausse de □ %.", "40", "60"],
  "G1-3": ["u⃗(−8 ; 15) ; ‖u⃗‖ = □", "23", "17"],
  "P7-2": ["8 m → 11,2 kg ; 7 m → □ kg", "10,2", "9,8"],
  "P3-2": ["117 = □ % de 180", "60", "65"],
  "P9-1": ["De 128 à 224, c’est une hausse de □ %.", "96", "75"],
  "M15-1": ["Le plus petit multiple commun de 8 et 10 : □", "80", "40"]
};
test("une erreur gardée sur un ancien calcul se relit telle quelle, J'apprends et le retour marchent avec elle", () => {
  Object.entries(ANCIENNES).forEach(([cle, [texte, ecrit, attendue]]) => {
    const {module, niveau} = CORE.niveauDe(cle);
    const parcours = P.noterRate(P.creerParcours(), {module: module.id, niveau: niveau.n, activite: P.ACTIVITES.tente, texte, ecrit, attendue}, {aujourdhui: "2026-12-20", minute: 600});
    const relu = P.normaliserParcours(JSON.parse(JSON.stringify(parcours)), {aujourdhui: "2026-12-24"});
    const [rate] = P.ratesDe(relu.rates);
    assert.deepEqual([net(rate.texte), rate.donnee, rate.attendue], [net(texte), ecrit, attendue], cle);
    const cas = CORE.casDApprendre(cle, {graine: 3, rates: [rate.texte]});
    assert.equal(cas.length, CORE.casDApprendre(cle, {graine: 3}).length, cle);
    CORE.sortesDe(cle).forEach(({n}) => assert.ok(CORE.calculDeRetour(cle, {jour: "2026-12-25", empreinte: 2, compteur: 3, sorte: n}).texte, cle));
  });
});

test("« Le plus petit multiple commun » : huit calculs, « avec 10 » dans les deux ordres, même aux tirages qui en manquaient", () => {
  [1072, 1797, 2161, 2807, 3448, 4012, 5263, 5563, 5947].forEach(graine => {
    const serie = CORE.genererTentative("M15-1", {graine});
    assert.equal(serie.length, 8, `#${graine}`);
    const dix = serie.filter(c => c.forme === "mc-dix");
    assert.deepEqual(dix.map(c => c.px.a < c.px.b).sort(), [false, true], `#${graine} : ${dix.map(c => c.texte).join(" ; ")}`);
  });
});
