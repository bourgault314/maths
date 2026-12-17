// Correctif « √((−10)²) » de Défi calcul (16/12/2026, capture de Gwenaël sur
// iPhone, « Je tente » de « Multiplier des racines », X9-1) : le calcul rare
// « √((−a)²) = □ » s'affichait « √(−10)²) = », la barre de la racine
// au-dessus du « = », et SANS CASE (l'élève ne pouvait pas répondre).
// Cause : l'affichage (noeudsCalcul) ne reconnaissait pas une paire de
// parenthèses DANS celles de la racine ; le texte entier, découpé en rien,
// passait pour « √(…) » et perdait son dernier caractère (la case). Le
// tirage, lui, est juste. Après : « √(−10)² = □ », la barre au-dessus de
// « (−10)² » seulement, la case après le « = ».
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");

// Un document minimal : chaque nœud garde ses enfants et son texte.
const avecDocument = f => {
  const element = nom => {
    const e = {nom, enfants: [], className: "", textContent: "", innerHTML: "", attributs: {},
      append(...x) { this.enfants.push(...x); }, setAttribute(k, v) { this.attributs[k] = v; }};
    e.classList = {add(c) { e.className = `${e.className} ${c}`.trim(); }};
    return e;
  };
  const avant = globalThis.document;
  globalThis.document = {createElement: element, createTextNode: t => ({texte: t})};
  try { return f(); } finally { globalThis.document = avant; }
};
const lu = n => n.texte != null ? n.texte : n.case ? "□" : n.className === "sr-only" ? "" : n.className === "dc-rac-sig" ? "√" : n.className === "dc-rac-sous" ? `[${n.enfants.map(lu).join("")}]` : (n.enfants || []).map(lu).join("");
const dessine = texte => avecDocument(() => {
  const noeuds = AIDES.noeudsCalcul(texte, {caseReponse: () => ({case: true})});
  return noeuds.map(lu).join("");
});

test("√((−a)²) = □ : la barre couvre (−a)², la case reste après le « = »", () => {
  assert.equal(dessine("√((−10)²) = □"), "√[(−10)²] = □");
  assert.equal(dessine("√((−7)²) = □"), "√[(−7)²] = □");
});

test("les racines d'avant ne changent pas", () => {
  assert.equal(dessine("√81 = □"), "√[81] = □");
  assert.equal(dessine("√□ = 7"), "√[□] = 7");
  assert.equal(dessine("□ < √17 < □"), "□ < √[17] < □");
  assert.equal(dessine("√(5 × 20) = □"), "√[5 × 20] = □");
  assert.equal(dessine("√112 + √175 = □√□"), "√[112] + √[175] = □√[□]");
});

test("tous les calculs tirés avec une racine : un seul « = », jamais sous une barre, et la case dessinée", () => {
  let vus = 0;
  for (const cle of CORE.ORDRE) {
    const niveau = CORE.niveauDe(cle).niveau;
    const textes = new Set();
    for (let g = 1; g <= 20; g += 1) niveau.composer(CORE.mulberry32(g * 7919), 40, []).forEach(c => { if (/√/.test(c.texte)) textes.add(c.texte); });
    for (const texte of textes) {
      vus += 1;
      const rendu = dessine(texte);
      const sousBarres = [...rendu.matchAll(/\[([^\]]*)\]/g)].map(m => m[1]).join(" ");
      assert.doesNotMatch(sousBarres, /[=<>]/, `${cle} : ${texte} → ${rendu}`);
      assert.equal((rendu.match(/□/g) || []).length, (texte.match(/□/g) || []).length, `${cle} : ${texte} → ${rendu}`);
    }
  }
  assert.ok(vus > 100, `${vus} calculs avec une racine`);
});
