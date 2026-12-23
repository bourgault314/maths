// Lot « les noms des colonnes au téléphone » (23/12/2026, planches N1, N4 et
// N5 choisies par Gwenaël) : au téléphone, les tableaux de numération portent
// des lettres (C, D, U, d, c, m) à la place des mots, qui s'écrivaient sous
// 11 px ; « mille » et « millions » au-dessus à partir de 10 000. Tablette et
// ordinateur gardent les mots. Un dessin n'est jamais plus haut qu'avant : le
// pavé, dessous, garde ses touches.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");

function auTelephone(f) {
  globalThis.window = {matchMedia: () => ({matches: true})};
  try { return f(); } finally { delete globalThis.window; }
}
const textes = svg => [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map(m => m[1]);
const boite = svg => svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
const MOTS = /^(?:unités|dizaines|centaines|milliers|dixièmes|centièmes|millièmes|d\. de mille|c\. de mille|de mille|de millions)$/i;
const fleches = (depart, p, operation) => AIDES.dessinerImage({outil: "tableau-fleches", depart, arrivee: operation === "×" ? depart * p : depart / p, p, operation, inconnue: true});

test("le tableau à flèches : des mots sur ordinateur, des lettres au téléphone", () => {
  const ordi = textes(fleches(493.46, 10, "÷"));
  assert.ok(ordi.includes("Centaines") && ordi.includes("Millièmes"));
  assert.ok(!ordi.includes("C"));
  const tel = textes(auTelephone(() => fleches(493.46, 10, "÷")));
  assert.deepEqual(tel.filter(t => /^[A-Za-z]$/.test(t)), ["C", "D", "U", "d", "c", "m"]);
  assert.ok(!tel.some(t => MOTS.test(t)), "plus aucun mot au-dessus des colonnes");
});

test("les milliers : « M » seul, puis « mille » et « millions » au-dessus à partir de 10 000", () => {
  const petit = textes(auTelephone(() => fleches(27, 100, "×")));
  assert.deepEqual(petit.filter(t => /^[A-Za-zé]+$/.test(t)), ["M", "C", "D", "U"]);
  const grand = textes(auTelephone(() => fleches(250, 1000, "×")));
  assert.deepEqual(grand.filter(t => /^[A-Za-zé]+$/.test(t)), ["mille", "unités", "C", "D", "U", "C", "D", "U"]);
  const million = textes(auTelephone(() => fleches(1, 10000000, "×")));
  assert.deepEqual(million.filter(t => /^[A-Za-zé]+$/.test(t)), ["millions", "mille", "unités", "D", "U", "C", "D", "U", "C", "D", "U"]);
});

test("toutes les aides : au téléphone, même largeur, jamais plus haut, mêmes chiffres, même lecture", () => {
  const vues = {"dc-tableau": 0, "dc-numeration": 0, "dc-rang": 0};
  const CLASSES = {"tableau-fleches": "dc-tableau", numeration: "dc-numeration", "tableau-rang": "dc-rang"};
  for (const cle of CORE.carte().ordre) {
    for (const calcul of CORE.genererSerie(cle, {graine: 7, genre: "entraine", total: 25})) {
      const o = CORE.aideDe(calcul);
      const classe = o && CLASSES[o.outil];
      if (!classe) continue;
      vues[classe] += 1;
      const avant = AIDES.dessinerImage(o);
      const apres = auTelephone(() => AIDES.dessinerImage(o));
      const quoi = `${cle} ${calcul.texte}`;
      const [l0, h0] = boite(avant);
      const [l1, h1] = boite(apres);
      assert.equal(l1, l0, `${quoi} : la largeur`);
      assert.ok(h1 <= h0 + 0.01, `${quoi} : ${h1} ≤ ${h0}`);
      const chiffres = svg => textes(svg).filter(t => /\d/.test(t)).sort();
      assert.deepEqual(chiffres(apres), chiffres(avant), `${quoi} : les chiffres`);
      const lu = svg => svg.match(/aria-label="([^"]*)"/)[1];
      assert.equal(lu(apres), lu(avant), `${quoi} : le lecteur d'écran garde les mots`);
      // (À deux ou trois colonnes, « 74 dizaines » garde son mot.)
      if (classe !== "dc-rang") assert.ok(!textes(apres).some(t => MOTS.test(t) && t !== "unités"), `${quoi} : des lettres`);
    }
  }
  for (const [classe, n] of Object.entries(vues)) assert.ok(n > 10, `${classe} : ${n} dessins vus`);
});
