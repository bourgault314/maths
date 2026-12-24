// Lot « corrections de la relecture » de Défi calcul (23/12/2026) : les
// défauts trouvés dans des étoiles déjà en ligne — des aides fausses, des
// aides qui donnaient la réponse (Gwenaël : « ça il faut enlever »), des
// longueurs fausses, des phrases pas claires.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const fiche = id => CORE.MODULES.find(m => m.id === id);
const lus = svg => (svg.match(/>[^<>]+</g) || []).map(t => t.slice(1, -1).replace(/[\u00a0\u202f]/g, " ").trim());
const tirer = cle => {
  const niveau = CORE.niveauDe(cle).niveau;
  const vus = new Map();
  for (let g = 1; g <= 12; g += 1) niveau.composer(CORE.mulberry32(g), 30, []).forEach(c => vus.set(c.texte, c));
  return [...vus.values()];
};
const aide = c => fiche(c.module).aide(c);

test("X4-1, X4-2 : la ligne du bas, la réponse, attend l'élève", () => {
  let n = 0;
  ["X4-1", "X4-2"].forEach(cle => tirer(cle).forEach(c => {
    const o = aide(c);
    if (o.outil !== "tableau-fleches" || o.cherche !== "bas") return;
    n += 1;
    assert.equal(o.inconnue, true, c.texte);
    assert.ok(lus(AIDES.dessinerImage(o)).includes("?"), c.texte);
  }));
  assert.ok(n > 10, `${n} calculs vus`);
  // (« J'écris » : seule la dernière ligne, la réponse, remplit le bas.)
  ["X4-1", "X4-2"].forEach(cle => {
    const l = CORE.niveauDe(cle).niveau.apprends.ecris.dessins.slice(0, -1);
    l.forEach((o, i) => { assert.equal(o.inconnue, true, cle); assert.equal(o.remplir, i === l.length - 1 ? "bas" : "", cle); });
  });
});

test("F13-1 : l'inverse d'un entier, la part cherchée n'est pas écrite", () => {
  const entiers = tirer("F13-1").filter(c => /l’inverse de \d+ =/.test(c.texte) && (aide(c).unite || {}).n > 1);
  assert.ok(entiers.length, "au moins un entier");
  entiers.forEach(c => {
    const o = aide(c);
    assert.equal(o.unite.part, 1, c.texte);
    const t = lus(AIDES.dessinerImage(o));
    assert.ok(t.includes(`${o.unite.n} parts égales font 1`), `${c.texte} : ${t}`);
    assert.ok(!t.some(x => x.includes(`1/${o.unite.n}`)), c.texte);
    assert.equal(t.filter(x => x === String(o.unite.n)).length <= 2, true, `${c.texte} : jamais dans les parts`);
  });
});

test("R6-1 : sur la droite, le dernier saut ne dit pas la réponse", () => {
  const vues = tirer("R6-1").flatMap(c => CORE.autresFaconsDe(c).map(f => [c, f])).filter(([, f]) => f && f.outil === "droite-relatifs");
  assert.ok(vues.length > 5);
  vues.forEach(([c, f]) => assert.equal(f.dernierSaut, "cache", c.texte));
});

test("E2-1 : une solution en fraction, le numérateur reste à trouver", () => {
  const l = tirer("E2-1").filter(c => /□\/□/.test(c.texte));
  assert.ok(l.length);
  l.forEach(c => {
    // (Lot « les phrases de méthode » : le nombre d'abord, en « ? » ; la division,
    // « 7 ÷ 6 », qui est la réponse, garde sa petite case vide.)
    const svg = AIDES.dessinerImage(aide(c));
    const t = lus(svg);
    assert.ok(t.includes("?"), `${c.texte} : ${t}`);
    assert.ok(!t.some(x => /\d\)? ÷ \d/.test(x)), `${c.texte} : la division n'est pas écrite (${t})`);
    if (c.px.b !== 0 && c.px.d !== 0) assert.match(svg, /stroke="#9fb6c6"/, `${c.texte} : la case de la division`);
  });
});

test("M9-1, M9-2 : la bande retirée est à la bonne longueur", () => {
  ["M9-1", "M9-2"].forEach(cle => tirer(cle).forEach(c => {
    const o = aide(c);
    if (o.outil !== "rectangle" || !o.retire) return;
    const svg = AIDES.dessinerImage(o);
    const bande = Number((svg.match(/width="([\d.]+)"[^>]*fill="#9fb0bf"/) || [])[1]);
    assert.ok(Math.abs(bande - 360 * o.enleve / o.rond) < 0.2, `${c.texte} : ${bande}`);
  }));
});

test("M12-3 : une barre qui n'est pas à l'échelle le dit", () => {
  const dessin = morceaux => lus(AIDES.dessinerImage({outil: "partage", n: morceaux[0] + morceaux[1], d: 3, morceaux, masque: true}));
  assert.ok(dessin([210, 3]).includes("Barre coupée : 210 est bien plus long que 3."));
  assert.ok(!dessin([60, 30]).some(t => /coupée/.test(t)));
});

test("X3-2 : chaque carré à sa vraie place", () => {
  const svg = AIDES.dessinerImage({outil: "droite-carres", n: 30, k: 5, masque: true, trouves: 0});
  const x = Object.fromEntries([...svg.matchAll(/<text x="([\d.]+)"[^>]*>(\d+)</g)].map(m => [m[2], Number(m[1])]));
  assert.ok(x[36] && x[49] && x[25] && x[16], JSON.stringify(x));
  assert.ok(Math.abs((x[49] - x[36]) / (x[25] - x[16]) - 13 / 9) < 0.03, JSON.stringify(x));
});

test("F15-1 : chaque ligne de l'exemple garde tout le calcul", () => {
  const c = CORE.niveauDe("F15-1").niveau.apprends.calculs.montre;
  const o = fiche("F15").image(c);
  assert.ok(o.lignes.length >= 3);
  o.lignes.slice(0, -1).forEach((l, i) => assert.match(JSON.stringify(l), /"1".*"−"|1 −/, `ligne ${i}`));
});

test("les phrases fausses ou pas claires ne sont plus dans l'appli", () => {
  const tout = ["core", "aides", "rappels", "retenir"].map(f => readFileSync(new URL(`../outils/calcul_mental/defi_calcul_${f}.js`, import.meta.url), "utf8")).join("\n");
  ["les dixièmes ne bougent pas", "pas de 𝑥 négatif à diviser", "change le signe de tout ce qui suit", "le nombre seul n’est pas f(a)"].forEach(p =>
    assert.ok(!tout.toLowerCase().includes(p.toLowerCase()), p));
  ["une racine r donne (𝑥 − r)", "(0 ne compte pas)", "J’ajoute les unités, puis les dixièmes"].forEach(p => assert.ok(tout.includes(p), p));
});
