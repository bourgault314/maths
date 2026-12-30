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
// Les 26 étoiles relevées le 23/12, puis les treize du petit lot suivant.
const ETOILES = ["D13-1", "D9-1", "D9-2", "L2-2", "L2-3", "L2-4", "L2-5", "L2-9", "M10-2", "M12-2", "M12-3", "M7-1", "M7-2", "M7-3",
  "P2-1", "P2-2", "P3-3", "P6-3", "P9-1", "T1-1", "T1-2", "T1-3", "W1-1", "W1-3", "X8-2", "X9-1",
  "M10-1", "N1-1", "N1-2", "N1-3", "P3-1", "P4-2", "P4-3", "C5-2", "L2-8", "S1-4", "Q1-4", "W1-2", "M14-1"];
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

test("les 39 étoiles : le dessin ne réécrit pas le calcul de l'encadré du bas", () => {
  ETOILES.forEach(cle => {
    let avant = 0;
    tirage(cle).forEach(c => ecrans(c).forEach(([bas, dessin]) => {
      avant += repetitions(bas, textes(AIDES.dessinerImage(dessin))).length;
      const vus = textes(AIDES.dessinerImage(Object.assign({}, dessin, {calculEnBas: bas, calculEntier: c.texte})));
      assert.deepEqual(repetitions(bas, vus), [], `${cle} : ${bas} | ${vus.join(" | ")}`);
    }));
    // (M10-1, « 26 × 5 = □ × 10 » : le dessin n'en répétait que « 26 × 5 = » ;
    // N1-3, L2-8, Q1-4 : fractions et égalités en plusieurs morceaux.)
    if (!["M10-1", "N1-3", "L2-8", "Q1-4"].includes(cle)) assert.ok(avant > 0, `${cle} : le calcul était répété`);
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

test("les pourcentages en une barre : une seule accolade, collée à la barre, comme dans les autres dessins", () => {
  ["P3-1", "P4-2", "P4-3"].forEach(cle => tirage(cle).forEach(c => ecrans(c).forEach(([bas, dessin]) => {
    [dessin, Object.assign({}, dessin, {calculEnBas: bas, calculEntier: c.texte})].forEach(d => {
      const svg = AIDES.dessinerImage(d);
      const accolades = [...svg.matchAll(/<path d="M[\d.]+ ([\d.]+) Q[^"]*" fill="none" stroke="#143451" stroke-width="2.5"/g)];
      assert.ok(!/<path d="[^"]* Q[^"]*" fill="none" stroke="#c86a12"/.test(svg), "le trait des autres dessins, pas l'orange");
      assert.ok(accolades.length <= 1, `${cle} : ${c.texte}, ${bas} : ${accolades.length} accolades`);
      // (Lot « les cas du brevet » : « 12 % de 50 » passe par 1 % ; son étiquette « 1 % = … » est
      // sous la barre, l'accolade des 12 cases vient dessous, comme pour 3 % depuis toujours.)
      if (!dessin.avecUn) accolades.forEach(a => assert.ok(Number(a[1]) < 100, `${c.texte} : l'accolade touche la barre`));
    });
  })));
});

test("comparer deux fractions, regrouper : la ligne du calcul s'en va aussi", () => {
  const compter = (cle, garder) => tirage(cle).filter(garder).forEach(c => ecrans(c).forEach(([bas, dessin]) => {
    const n = d => textes(AIDES.dessinerImage(d)).length;
    assert.ok(n(Object.assign({}, dessin, {calculEnBas: bas, calculEntier: c.texte})) < n(dessin), `${cle} : ${c.texte}`);
  }));
  // (Dénominateurs différents : « 4/10 ? 7/10 » n'est pas le calcul « 2/5 □ 7/10 », la ligne reste.)
  const deux = c => c.texte.match(/\d+\/\d+/g) || [];
  compter("N1-3", c => deux(c).length === 2 && deux(c)[0].split("/")[1] === deux(c)[1].split("/")[1]);
  compter("M10-1", c => /= □ × 10$/.test(c.texte.replace(/\s/g, " ")));
});

test("les accolades des barres de pourcentages sont celles des autres dessins ; aucune ne se croise", () => {
  // (La pointe ronde : « M Q L Q Q L Q ».)
  const traits = svg => [...svg.matchAll(/<path d="(M[\d.]+ [\d.]+ Q[^"]*)" fill="none" stroke="([^"]+)"/g)].filter(m => (m[1].match(/L/g) || []).length === 2);
  ["P2-2", "P3-1", "P3-2", "P4-1", "P4-2", "P4-3", "M14-1"].forEach(cle => {
    let vues = 0;
    tirage(cle).forEach(c => ecrans(c).forEach(([, dessin]) => traits(AIDES.dessinerImage(dessin)).forEach(([, d, couleur]) => {
      vues += 1;
      assert.equal(d.replace(/[^A-Z]/g, ""), "MQLQQLQ", `${cle} : ${c.texte}`);
      if (cle !== "M14-1") assert.equal(couleur, "#143451", c.texte);
      const x = [...d.matchAll(/([\d.]+) [\d.]+/g)].map(m => Number(m[1]));
      assert.ok(x.every((v, i) => !i || v >= x[i - 1] - 0.11), `${cle} : ${c.texte}, le trait revient en arrière`);
    })));
    assert.ok(vues > 0, `${cle} : une accolade`);
  });
});

test("M14-1 : le nombre de facteurs s'écrit sous l'accolade, à part du mot « facteurs »", () => {
  const c = tirage("M14-1").find(x => /\^□ × \d+\^□/.test(x.texte));
  const aide = CORE.avecMiroirs(c, CORE.aideDe(c));
  const bas = AIDES.dessinerImage(Object.assign({}, aide, {calculEnBas: c.texte, calculEntier: c.texte}));
  // Deux « ? », un par exposant cherché, chacun relié à sa case.
  assert.deepEqual([...bas.matchAll(/class="dc-miroir" data-case="(\d)"/g)].map(m => m[1]), ["0", "1"], c.texte);
  assert.equal((bas.match(/data-un="\u00a0facteur\u00a0\d+" data-plusieurs="\u00a0facteurs\u00a0\d+"/g) || []).length, 2);
  // La leçon et la correction gardent la ligne du calcul.
  assert.ok(textes(AIDES.dessinerImage(aide)).some(t => /^\d+ = /.test(t.replace(/\u00a0/g, " "))));
});
