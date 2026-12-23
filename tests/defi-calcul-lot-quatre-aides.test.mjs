// Lot 9 « les quatre aides » (23/12/2026 ; planches Q5b, C1f, Q6 et Q6b
// validées par Gwenaël le 19/12, écrans validés le 23/12) :
//  - E1-3 : toucher les taches de SPLAT! à enlever des deux côtés, puis
//    finir dans les flèches ;
//  - M10-3 : entourer 4 sachets de 25, puis compter les groupes de 100 ;
//  - F11-4 : une seule barre, la part d'abord, le tout ensuite ;
//  - F1-2 : les parts posées, la droite des fractions et celle des décimaux.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {enX} from "./aide-defi-calcul-en-x.mjs";

const require = createRequire(import.meta.url);
const CORE = enX(require("../outils/calcul_mental/defi_calcul_core.js")); // (les tirages écrits en 𝑥)
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const espaces = t => String(t).replace(/[\u00a0\u202f]/g, " ");
const tirage = (cle, graines = 40) => {
  const vus = new Map();
  for (let g = 1; g <= graines; g += 1) {
    const s = CORE.genererSerie(cle, {graine: g, genre: "entraine", total: 25});
    [...s, ...(s.reserve || [])].forEach(c => vus.set(c.cle, c));
  }
  return [...vus.values()];
};
const calculDe = (cle, texte) => {
  const c = tirage(cle, 200).find(x => espaces(x.texte) === texte);
  assert.ok(c, `${cle} : ${texte} introuvable`);
  return c;
};
const svg = image => espaces(AIDES.dessinerImage(image));
const textes = s => [...s.matchAll(/>([^<]*)</g)].map(m => m[1]).filter(t => t.trim());
const compte = (s, r) => (s.match(r) || []).length;
// (Règle de Gwenaël, 23/12 : la case cherchée garde son « ? », qui se
// remplit pendant la frappe — un « ? » par case cherchée, au plus, et
// jamais de « □ » dans le dessin.)
const sansPoint = (s, ou) => assert.ok(!textes(s).some(t => t.includes("□")) && textes(s).filter(t => t.includes("?")).length <= Math.max(1, (s.match(/data-cherche/g) || []).length), `${ou} : un « ? » par case, pas plus`);

test("E1-3 : les taches à toucher de chaque côté, puis les flèches", () => {
  const calculs = tirage("E1-3");
  assert.ok(calculs.length > 20);
  calculs.forEach(c => {
    const e = CORE.dessinAEtapesDe(c);
    assert.ok(e && e.tape && e.gestes, c.texte);
    const {b} = c.b2;
    assert.equal(e.etapes.length, 2);
    assert.equal(e.etapes[0].reponse, null);
    assert.equal(e.etapes[0].geste.total, 2 * b, `${c.texte} : ${b} taches de chaque côté`);
    assert.equal(e.etapes[1].reponse, c.reponse);
    const avant = svg(Object.assign({}, e.dessins[0], {touches: []}));
    assert.ok(compte(avant, /data-geste="/g) >= 2 * b, `${c.texte} : assez de taches à toucher`);
    const apres = svg(e.dessins[1]);
    assert.equal(compte(apres, /data-geste="/g), 0, `${c.texte} : plus rien à toucher`);
    // La réponse n'est pas écrite avant d'être tapée.
    assert.ok(!e.etapes.some(x => espaces(x.question).includes("?")));
  });
  const c = calculDe("E1-3", "5𝑥 = 3𝑥 + 4 ; 𝑥 = □");
  assert.deepEqual(CORE.dessinAEtapesDe(c).etapes.map(x => espaces(x.question)), ["Touche 3 taches de chaque côté.", "J’enlève 3𝑥 de chaque côté."]);
});

test("M10-3 : 4 sachets de 25 à entourer, puis les groupes de 100", () => {
  let sachets = 0;
  tirage("M10-3").forEach(c => {
    const e = CORE.dessinAEtapesDe(c);
    if (!e || e.dessins[0].outil !== "sachets") return;
    sachets += 1;
    const q = c.reponse / 100;
    assert.equal(e.etapes[0].geste.total, 4);
    assert.equal(e.etapes[1].reponse, c.reponse);
    assert.equal(espaces(e.etapes[1].question), `${q} groupes de 100.`);
    const geste = svg(e.dessins[0]);
    assert.ok(compte(geste, /data-geste="/g) >= 4, c.texte);
    const fin = svg(e.dessins[1]);
    sansPoint(geste + fin, c.texte);
    assert.equal(compte(fin, /data-cherche/g), 1);
    assert.ok(!textes(fin).includes(espaces(CORE.formaterNombre(c.reponse))), `${c.texte} : la réponse n'est pas écrite`);
    // L'aide d'avant n'est pas perdue : « Aide suivante », et la correction.
    assert.deepEqual(CORE.autresFaconsDe(c).map(a => a.outil), ["facteurs"], c.texte);
    assert.equal(e.corrige.outil, "facteurs");
  });
  assert.ok(sachets > 10, `${sachets} calculs avec les sachets`);
});

test("F11-4 : une seule barre, la part puis le tout ; ce qui est tapé s'y écrit", () => {
  const formes = new Set();
  tirage("F11-4").filter(c => c.px && c.px.uneBarre).forEach(c => {
    formes.add(c.forme);
    const {n, d, v, part} = c.px;
    const e = CORE.dessinAEtapesDe(c);
    assert.ok(e && e.enBas, c.texte);
    assert.deepEqual(e.etapes.map(x => x.reponse), n > 1 ? [part, c.reponse] : [c.reponse], c.texte);
    if (n > 1) assert.equal(espaces(e.etapes[0].texte), `${espaces(CORE.formaterNombre(v))} ÷ ${n} = □`);
    assert.equal(e.dessins[0].blocs.length, 1, `${c.texte} : une seule barre`);
    e.etapes.forEach((x, k) => {
      const s = svg(e.dessins[k]);
      sansPoint(s, c.texte);
      assert.ok(compte(s, /dc-miroir/g) >= 1, `${c.texte} : la case recopie`);
    });
    assert.ok(textes(svg(e.revele)).join(" ").includes(`le tout = ${espaces(CORE.formaterNombre(c.reponse))}`), c.texte);
    assert.equal(c.reponse, part * d);
  });
  assert.deepEqual([...formes].sort(), ["rt-fraction", "rt-grande", "rt-pourcent", "rt-unite"]);
});

test("F1-2 : les demis et les quarts sur deux droites ; un quart, un bloc du carré", () => {
  let droites = 0;
  let quarts = 0;
  tirage("F1-2").forEach(c => {
    const aide = CORE.aideDe(c);
    if (aide.deux) {
      droites += 1;
      const s = svg(aide);
      sansPoint(s, c.texte);
      assert.ok(textes(s).includes("fractions") && textes(s).includes("décimaux"), c.texte);
      assert.equal(compte(s, /class="dc-pose"/g), aide.pris, `${c.texte} : une part posée à la fois`);
      return;
    }
    if (!aide.quarts) return;
    quarts += 1;
    assert.ok([1, 2, 3].includes(aide.quarts) && c.f1.d === 4);
    // Rien d'écrit dans le carré (choix de Gwenaël).
    assert.deepEqual(textes(svg(aide)), [], c.texte);
  });
  assert.ok(droites > 10 && quarts > 0, `${droites} sur les droites, ${quarts} en quarts`);
});
