// Lot « les cas du brevet » (30/12/2026, choix de Gwenaël : « les 8 et les
// autres cas utiles ») : des cas vus dans les sujets du brevet 2026, dans
// des étoiles qui existent déjà. Aucune étoile neuve, tout de tête.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const TYPES = require("../outils/calcul_mental/defi_calcul_types.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const RAPPELS = require("../outils/calcul_mental/defi_calcul_rappels.js");
const {verifier} = require("./defi-calcul-verif-exact.cjs");

const LONGUEURS = {"L2-3": 8, "L2-9": 8, "P3-1": 9, "P3-2": 7, "P4-2": 8, "P4-3": 8, "E1-4": 9, "E1-5": 8, "L2-8": 8, "L5-1": 9, "L1-4": 7, "C2-4": 7, "X6-1": 8};
// (Une lettre au hasard : on compare avec 𝑥.)
const net = t => String(t).replace(/\s/g, "").replace(/[𝑎𝑛𝑦]/gu, "𝑥");
const N = 120;
const memo = {};
const tentatives = cle => memo[cle] || (memo[cle] = Array.from({length: N}, (_, i) => CORE.genererTentative(cle, {graine: (i + 1) * 7919, essai: i % 4, base: i + 1})));
const tous = cle => tentatives(cle).flat();
const avec = (cle, re) => tous(cle).filter(c => re.test(net(c.texte)));
const attendus = c => c.attendus || [c.reponse];

test("les séries « Je tente » gardent toujours la même longueur", () => {
  for (const [cle, n] of Object.entries(LONGUEURS)) tentatives(cle).forEach(s => assert.equal(s.length, n, `${cle} : ${s.map(c => c.texte).join(" | ")}`));
});

test("chaque « Je tente » contient le cas nouveau", () => {
  const dans = {
    "L2-3": [/=□\(□𝑥[+−]□\)$/, /𝑥[+−]1\)$|=(\d+)\(□?𝑥[+−]□\)$/], "L2-9": [/=□𝑥\(□𝑥[+−]□\)$/], "E1-5": [/=\d+;nombredesolutions:□$|=−\d+;nombredesolutions:□$/],
    "L5-1": [/^(?:Lamoitié|Letriple|Lenombrequi)/], "L1-4": [/^(?:Pour𝑥=\d+:|f\(𝑥\)=)−\d+𝑥\+\d+(?:=□|;imagede\d+:□)$/], "C2-4": [/^(?:\d+[+−]\d+×\(.*\)|\d+×\(.*\)[+−]\d+)=□$/],
    "P4-2": [/augmentéde10%/], "P4-3": [/diminuéde(?:5|10)%/]
  };
  for (const [cle, res] of Object.entries(dans)) for (const re of res) tentatives(cle).forEach(s => assert.ok(s.some(c => re.test(net(c.texte))), `${cle} ${re} : ${s.map(c => c.texte).join(" | ")}`));
});

test("factoriser : le plus grand facteur, seul attendu ; une factorisation incomplète est dite vraie", () => {
  for (const [cle, forme] of [["L2-3", "f-seul"], ["L2-9", "fa-seul"]]) {
    const cs = tous(cle).filter(c => c.forme === forme);
    assert.ok(new Set(cs.map(c => net(c.texte))).size > 12, `${cle} : trop peu de calculs`);
    cs.forEach(c => {
      const [k, a, b] = c.attendus, m = net(c.texte).match(/^(\d+)𝑥²?([+−])(\d+)𝑥?=/u);
      assert.deepEqual([k * a, k * b], [Number(m[1]), Number(m[3])], c.texte);
      const pgcd = (x, y) => (y ? pgcd(y, x % y) : x);
      assert.equal(pgcd(a, b), 1, c.texte);
      assert.ok(CORE.consigneDe(c), c.texte);
      assert.match(CORE.vraiMais(c, `1/${k * a}/${k * b}`), k > 1 ? /c’est vrai\. Mais/ : /^$/, c.texte);
    });
  }
});

test("pourcentages : 10 % décimal, 1 %, sur 100 — justes et de tête", () => {
  const v = c => c.reponse;
  assert.ok(avec("P4-2", /augmentéde10%/).some(c => !Number.isInteger(v(c))));
  assert.ok(avec("P4-3", /diminuéde10%/).some(c => !Number.isInteger(v(c))));
  tous("P3-1").filter(c => c.forme === "co-un").forEach(c => {
    const [p, n] = net(c.texte).match(/^(\d+)%de(\d+)/).slice(1).map(Number);
    assert.ok(Math.abs(p * n / 100 - v(c)) < 1e-9 && [0, 50].includes(n % 100) && Number.isInteger(2 * v(c)), c.texte);
  });
  tous("P3-2").filter(c => c.forme === "ch-cent").forEach(c => {
    const [a, n] = net(c.texte).match(/^(\d+)=□%de(\d+)/).slice(1).map(Number);
    assert.ok(Math.abs(a / n * 100 - v(c)) < 1e-9 && Number.isInteger(v(c)), c.texte);
  });
});

test("équations : la solution vérifie l'équation ; les cas du brevet peuvent tomber", () => {
  const num = s => Number(s.replace("−", "-").replace(",", "."));
  const cote = (s, x) => { let t = 0; s.replace(/^(?![+−])/, "+").replace(/([+−])(\d*(?:,\d+)?)(𝑥)?/gu, (_, o, n, l) => { t += (o === "−" ? -1 : 1) * (n ? num(n) : 1) * (l ? x : 1); }); return t; };
  tous("E1-4").filter(c => /^[^;(]*;𝑥=□$/u.test(net(c.texte)) && !/f\(/.test(c.texte)).forEach(c => {
    const [g, d] = net(c.texte).split(";")[0].split("=");
    assert.ok(Math.abs(cote(g, c.reponse) - cote(d, c.reponse)) < 1e-9, `${c.texte} ${c.reponse}`);
  });
  const vus = new Set();
  for (let g = 1; g < 700; g += 1) CORE.genererSerie("E1-4", {graine: g * 77, genre: "entraine", total: 30}).forEach(c => vus.add(net(c.texte).split(";")[0]));
  ["2𝑥+3=8", "8𝑥−10=0", "2,5𝑥−10=0", "6𝑥+9=8𝑥−2"].forEach(t => assert.ok(vus.has(t), t));
});

test("𝑥² = a : deux, une ou aucune solution ; 36 − 𝑥² ; les mots", () => {
  avec("E1-5", /solutions:/).forEach(c => {
    const a = Number(net(c.texte).match(/²=(−?\d+)/)[1].replace("−", "-"));
    assert.equal(c.reponse, a > 0 ? 2 : a === 0 ? 1 : 0, c.texte);
  });
  const inv = avec("L2-8", /^\d+−𝑥²=/u);
  assert.ok(inv.length > 5);
  inv.forEach(c => assert.equal(attendus(c)[0] ** 2, Number(net(c.texte).match(/^\d+/)[0]), c.texte));
  const fin = {moitié: "/2", triple: "3", suit: "+ 1", précède: "− 1"};
  const mots = tous("L5-1").filter(c => /moitié|triple|suit|précède/.test(c.texte));
  Object.keys(fin).forEach(m => assert.ok(mots.some(c => c.texte.includes(m)), m));
  mots.forEach(c => {
    const phrase = RAPPELS.phraseCP ? CORE.rappelDe(c) : "";
    assert.doesNotMatch(String(phrase), /Je compte combien/, c.texte);
  });
});

test("le vérificateur indépendant trouve les mêmes réponses", () => {
  let n = 0;
  for (const cle of ["L1-4", "C2-4", "X6-1", "L2-3", "L2-9", "L2-8"]) tous(cle).forEach(c => {
    const r = verifier(c); n += 1;
    assert.ok(r.ok, `${cle} ${c.texte} ${JSON.stringify(c.reponse)} ${r.detail}`);
  });
  assert.ok(n > 1000);
});

test("quatre types au plus, chacun avec un exemple ; chaque calcul est d'un type", () => {
  for (const cle of Object.keys(LONGUEURS)) {
    const types = TYPES.typesDe(cle);
    assert.ok(types.length <= 4, cle);
    types.forEach(t => assert.ok(!t.axes || t.axes.length, `${cle} ${t.nom}`));
  }
});

test("Ma classe : un nouveau calcul raté garde son texte, et la carte choisie se relit", () => {
  const cles = [["E1-5", "eq-combien"], ["L5-1", "lx-mots"], ["L2-3", "f-seul"], ["L2-9", "fa-seul"], ["P3-1", "co-un"], ["P3-2", "ch-cent"], ["E1-4", "er-virgule"], ["L1-4", "lp-moins"], ["C2-4", "par-trois"]];
  for (const [cle, forme] of cles) {
    const cs = tous(cle).filter(c => c.forme === forme);
    assert.ok(cs.length > 20, `${cle} ${forme}`);
    cs.forEach(c => {
      const attendue = String(CORE.reponseEcrite(c)), code = c.forme === "lx-mots" ? String(c.reponse) : attendue;
      const {rates} = P.noterRate(P.creerParcours(), {module: c.module, niveau: c.niveau, texte: c.texte, ecrit: "3", attendue: code, activite: P.ACTIVITES.tente}, {aujourdhui: "2026-12-30", minute: 5});
      const [lu] = P.ratesDe(rates);
      assert.ok(lu, `${cle} : ${c.texte}`);
      assert.equal(net(lu.texte), net(c.texte), cle);
      if (c.forme !== "lx-mots") return;
      const lettre = c.texte.match(/[𝑥𝑎𝑦𝑛]/u)[0];
      const voulu = /moitié/.test(c.texte) ? `${lettre}/2` : /suit/.test(c.texte) ? `${lettre} + 1` : /précède/.test(c.texte) ? `${lettre} − 1` : /triple/.test(c.texte) ? `3${lettre}` : null;
      if (voulu) assert.equal(lu.attendue.replace(/\u00a0/g, " "), voulu, c.texte);
    });
  }
});
