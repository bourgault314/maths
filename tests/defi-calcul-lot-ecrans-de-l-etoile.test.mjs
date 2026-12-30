// Lot « les écrans de l'étoile » (30/12/2026, planches validées par Gwenaël) :
//  1. la page de l'étoile montre un calcul de chaque type, ses deux grands
//     boutons l'un sous l'autre, « Je m'entraîne » et « À retenir » dessous ;
//  2. « On fait ensemble » : un trait par étape, Revenir et Suivant côte à côte ;
//  3. la correction : la réponse de l'élève en rose, la bonne en vert.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const lire = chemin => readFileSync(new URL(`../outils/calcul_mental/${chemin}`, import.meta.url), "utf8");
const PAGE = lire("defi_calcul_modules.html");
const CSS = lire("defi_calcul.css");
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");

test("la page de l'étoile : un calcul par type, un seul pour les problèmes", () => {
  assert.match(PAGE, /if \(types\.length < 2 \|\| CORE\.estProblemes\(cle\)\) return \[\];/);
  assert.match(PAGE, /if \(plusieurs\.length > 1\) corps\.push\(boiteDesExemples\(plusieurs\)\);/);
  assert.match(CSS, /\.ck-grands \{/);
  assert.match(CSS, /\.ck-petits/);
});

test("« On fait ensemble » : les traits d'étapes, Revenir et Suivant côte à côte", () => {
  assert.equal((PAGE.match(/function poserMarches\(/g) || []).length, 1);
  assert.ok((PAGE.match(/poserMarches\(/g) || []).length >= 2, "posés quand il y a plusieurs étapes");
  assert.match(CSS, /\.jap-marches/);
  assert.match(CSS, /\.jap-bas\.cote-a-cote/);
});

// La vraie fonction de la page, sur de petits nœuds de texte.
test("la correction : deux bulles, et le lecteur d'écran lit la même phrase", () => {
  const source = PAGE.slice(PAGE.indexOf("      function separerLesReponses(bulle) {"));
  const code = source.slice(0, source.indexOf("\n      }\n") + 9);
  class Texte { constructor(d) { this.nodeType = 3; this.data = d; } get textContent() { return this.data; }
    splitText(i) { const s = new Texte(this.data.slice(i)); this.data = this.data.slice(0, i); const p = this.parent.childNodes; p.splice(p.indexOf(this) + 1, 0, s); s.parent = this.parent; return s; } }
  class Boite { constructor() { this.nodeType = 1; this.childNodes = []; this.classes = new Set(); this.classList = {add: c => this.classes.add(c)}; }
    append(...n) { n.forEach(e => { e.parent = this; this.childNodes.push(e); }); }
    replaceChildren(...n) { this.childNodes = []; this.append(...n); }
    get lastChild() { return this.childNodes.at(-1); }
    get textContent() { return this.childNodes.map(e => e.textContent).join(""); }
    set textContent(t) { this.childNodes = []; this.append(new Texte(t)); } }
  const separer = new Function("document", `${code}; return separerLesReponses;`)({createElement: () => new Boite()});
  const simple = new Boite(); simple.append(new Texte("Ta réponse : 3. Bonne réponse : 4."));
  separer(simple);
  assert.deepEqual(simple.childNodes.map(e => e.className), ["ta-reponse", "bonne-reponse"]);
  assert.equal(simple.childNodes[0].childNodes[0].data, "Ta réponse : 3");
  assert.equal(simple.childNodes[1].childNodes[0].data, "Bonne réponse : 4");
  assert.equal(simple.textContent.trim(), "Ta réponse : 3. Bonne réponse : 4.");
  const fraction = new Boite(), f1 = new Boite(), f2 = new Boite(); f1.textContent = "1/7"; f2.textContent = "2/7";
  fraction.append(new Texte("Ta réponse : "), f1, new Texte(". Bonne réponse : "), f2, new Texte("."));
  separer(fraction);
  assert.equal(fraction.childNodes.length, 2);
  assert.equal(fraction.textContent.trim(), "Ta réponse : 1/7. Bonne réponse : 2/7.");
  const autre = new Boite(); autre.append(new Texte("Bravo !"));
  separer(autre);
  assert.equal(autre.classes.size, 0);
});

test("les problèmes gardent leur correction d'avant", () => {
  assert.ok(typeof CORE.problemeLu === "function");
  assert.match(PAGE, /if \(!passe && !CORE\.problemeLu\(question\.calcul\.texte\)\) separerLesReponses\(feedback\);/);
});
