// Lot « l'élève choisit son aide » (planche N14, choix de Gwenaël du
// 19/12/2026) : dans les cas de J'apprends, « Aide suivante » fait le tour
// des aides sur le même calcul — le rappel écrit (pas au CP), le schéma,
// les autres schémas, l'outil, puis retour.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const RAPPELS = require("../outils/calcul_mental/defi_calcul_rappels.js");
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const page = lire("outils/calcul_mental/defi_calcul_modules.html");

// (Le CP, l'étage 1 de la carte : pas de phrase — choix du 19/12.)
const CP = new Set(CORE.LIGNES[1].flatMap(([, liste]) => liste));
const cles = () => CORE.MODULES.flatMap(m => m.niveaux.map(n => `${m.id}-${n.n}`));
const tirages = (cle, graines = 3) => {
  const vus = new Map();
  for (let graine = 1; graine <= graines; graine += 1) {
    try { CORE.genererSerie(cle, {graine, genre: "entraine", total: 20}).forEach(c => vus.set(c.texte, c)); } catch (_) { /* étoile sans tirage */ }
  }
  return [...vus.values()];
};

test("le rappel écrit : jamais au CP ; une phrase propre (pas de modèle, de NaN, d'undefined)", () => {
  let avec = 0;
  for (const cle of cles()) {
    for (const c of tirages(cle)) {
      const phrase = CORE.rappelDe(c);
      if (CP.has(cle)) assert.equal(phrase, null, `${cle} (CP) : pas de phrase`);
      if (phrase === null) continue;
      avec += 1;
      assert.doesNotMatch(phrase, /[{}]|NaN|undefined|Infinity|\d\.\d/, `${cle} ${c.texte} : ${phrase}`);
    }
  }
  assert.ok(avec > 3000, `des rappels (${avec})`);
});

test("les phrases avec des nombres reprennent les nombres du calcul (exemples)", () => {
  const un = (cle, texte) => {
    for (let graine = 1; graine <= 400; graine += 1) {
      const c = CORE.genererSerie(cle, {graine, genre: "entraine", total: 25}).find(x => x.texte === texte);
      if (c) return c;
    }
    return null;
  };
  const c = un("M11-3", "51 = □ × 24 + □");
  assert.ok(c);
  assert.equal(CORE.rappelDe(c), "Le plus de paquets de 24 possible ; le reste est plus petit que 24.");
  const a = tirages("A5-2").find(x => /\+ 19 = □$/.test(x.texte));
  assert.ok(a);
  assert.equal(CORE.rappelDe(a), "+ 19, c’est + 20, puis − 1.");
});

test("la copie pour la page n'évalue jamais de texte (pas de Function, ni eval)", () => {
  const src = lire("outils/calcul_mental/defi_calcul_rappels.js").replace(/\/\/[^\n]*/g, "");
  assert.doesNotMatch(src, /\bFunction\s*\(|\beval\s*\(/);
  assert.ok(Object.keys(RAPPELS.RAPPELS_METHODE).length >= 200);
  assert.match(page, /<script src="\.\/defi_calcul_rappels\.js\?v=[\d-]+"><\/script>/);
});

test("la page : le tour sur le même calcul, le bouton, pas de « Revoir la leçon » dans la bulle", () => {
  assert.match(page, /function tourDe\(serie, question\)/);
  assert.match(page, /tour\.unshift\(\{type: "rappel", phrase\}\)/);
  assert.match(page, /if \(CORE\.manipulationDe\(calcul\)\) tour\.push\(\{type: "manip"\}\)/);
  // « Aide suivante » : l'aide d'après, sur le même calcul, rien n'est compté.
  assert.match(page, /enCas\.aideSuivante && aideSuivanteDuTour\(state\.serie, enCas\)\) return;/);
  assert.match(page, /question\.tourIndex = \(\(question\.tourIndex \|\| 0\) \+ 1\) % tour\.length;/);
  // Gwenaël, 19/12 : plus de bulle de reprise, ni de lien dedans.
  assert.doesNotMatch(page, /dc-revoir-lecon/);
  assert.doesNotMatch(page, /"Tu as fait la leçon\. Essaie chaque cas\."/);
  // Planche N15 (choix A) : « Leçon » en haut à droite, toute la leçon.
  assert.match(page, /<button id="bouton-lecon" class="game-menu bouton-lecon"[^>]*hidden>/);
  assert.match(page, /lancerApprends\(serie\.module, serie\.niveau, state\.origine, \{lecon: true\}\)/);
  assert.match(page, /\(serie\.genre === "apprends" && question\.role\) \|\| serie\.genre === "entraine"/);
  const css = lire("outils/calcul_mental/defi_calcul.css");
  assert.match(css, /\.actions \.lien-ne-sais-pas\.aide-suivante \{/);
  assert.match(css, /\.question\.aide-rappel \.dc-aide \{ order: -1; \}/);
});

test("la copie de la page prof est identique", () => {
  assert.equal(lire("_serveur/public/prof/defi_calcul_core.js"), lire("outils/calcul_mental/defi_calcul_core.js"));
});
