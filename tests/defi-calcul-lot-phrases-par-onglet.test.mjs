// Une phrase de méthode par onglet (validées par Gwenaël le 24/12/2026) :
// elle parle du dessin affiché, avec les nombres du calcul posé.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import test from "node:test";

const require = createRequire(import.meta.url);
const dossier = "../outils/calcul_mental/";
const CORE = require(`${dossier}defi_calcul_core.js`);
const RAPPELS = require(`${dossier}defi_calcul_rappels.js`);
const TYPES = require(`${dossier}defi_calcul_types.js`);
const page = readFileSync(new URL(`${dossier}defi_calcul_modules.html`, import.meta.url), "utf8");

// Les onglets d'un calcul, avec leur image, comme dans la page.
const onglets = (cle, calcul) => [
  ...CORE.manipulationsDe(calcul).map(m => [TYPES.nomDeLAide(cle, m.outil, {manip: true, image: m.nom ? m : null}), null]),
  ...((CORE.dessinAEtapesDe(calcul) || {dessins: []}).dessins.slice(0, 1).concat(CORE.aideDe(calcul) ? [CORE.imageDe(calcul)] : [])).concat(CORE.autresFaconsDe(calcul).map(f => CORE.imageDeFacon(calcul, f)))
    .filter(Boolean).map(image => [TYPES.nomDeLAide(cle, image.outil, {image}), image])
];

test("les phrases validées, avec les nombres de chaque calcul", () => {
  for (const [cle, calcul, onglet, attendue] of [
    ["A1-3", "14 − □ = 6", "Perles", "J’ai 14 perles. J’enlève des perles jusqu’à 6."],
    ["A1-3", "13 = □ + 4", "Droite", "De 4 à 10, puis de 10 à 13."],
    ["A2-1", "56 + □ = 60", "En ligne", "6 unités : combien pour faire 10 ?"],
    ["A2-6", "566 + □ = 570", "Jetons", "Touche la boîte pour la remplir. Combien de jetons as-tu posés ?"],
    ["C3-2", "173 + 5 = 170 + □", "Barres", "De 173 à 170, combien de moins ? L’autre part a cela de plus."],
    ["C3-2", "886 + 8 = 889 + □", "Barres", "De 886 à 889, combien de plus ? L’autre part a cela de moins."],
    ["D14-3", "19,1 − 6,6 = □", "Carrés", "Je soustrais rang par rang."],
    ["F9-2", "5/4 + 5/2 = □/4", "Barre", "1 demi, c’est 2 quarts. Et 5 demis ?"],
    ["P7-1", "8 h → 240 L ; 2 h → □ L", "Droites", "2 h, c’est 8 h partagées en combien ? Les litres suivent."],
    ["R6-1", "2 − 8 = □", "Jetons", "Je n’ai que 2 jetons + : j’ajoute des paires pour en enlever 8."],
    ["R6-1", "−9 − (−7) = □", "Jetons", "J’ai 9 jetons − : j’en enlève 7."],
    ["L1-4", "Pour 𝑦 = −6 : 𝑦² + 𝑦 = □", "Étapes", "Avec 𝑦 = −6, 𝑦², c’est (−6) × (−6)."],
    ["X6-1", "7,4 × 10⁵ = □", "Étapes", "Exposant 5 : les chiffres montent de 5 rangs."],
    ["X6-1", "0,00048 = □ × 10^□", "Étapes", "Un seul chiffre avant la virgule, puis ÷ 10 combien de fois ?"]
  ]) assert.equal(RAPPELS.phraseOnglet(cle, calcul, onglet), attendue, `${cle} ${calcul}`);
  // (Un onglet sans phrase à lui garde celle d'avant.)
  assert.equal(RAPPELS.phraseOnglet("A1-3", "6 + □ = 13", "Perles"), null);
  assert.equal(RAPPELS.phraseOnglet("Z9-9", "6 + 7 = □", "Perles"), null);
});

test("sur tous les calculs tirés : une phrase propre, dont chaque onglet existe", () => {
  let dites = 0;
  for (const cle of Object.keys(RAPPELS.PAR_ONGLET)) {
    const vues = new Set();
    for (let graine = 1; graine <= 6; graine += 1) for (const calcul of CORE.casDApprendre(cle, {graine}).flatMap(c => c.calculs)) {
      for (const [nom, image] of onglets(cle, calcul)) {
        const phrase = RAPPELS.phraseOnglet(cle, calcul.texte, nom, image, CORE.rappelDe(calcul));
        if (!phrase) continue;
        dites += 1;
        vues.add(nom);
        assert.match(phrase, /^[^a-zà-ÿ].*[.?]$/u, `${cle} ${calcul.texte} : ${phrase}`);
        assert.doesNotMatch(phrase, /undefined|NaN|null|Infinity|en haut et en bas|\d\.\d/, `${cle} ${calcul.texte} : ${phrase}`);
        assert.ok(phrase.length <= 90, `${cle} ${calcul.texte} : ${phrase}`);
      }
    }
    assert.ok(vues.size, `${cle} : aucune phrase d'onglet ne se lit`);
  }
  assert.ok(dites > 10000, `${dites} phrases seulement`);
});

test("les flèches suivent le sens du dessin", () => {
  for (const cle of ["F6-2", "F6-3", "F6-4"]) for (const calcul of CORE.casDApprendre(cle, {graine: 3}).flatMap(c => c.calculs)) for (const [nom, image] of onglets(cle, calcul)) {
    if (nom !== "Flèches") continue;
    const [, de, a, signe] = RAPPELS.phraseOnglet(cle, calcul.texte, nom, image).match(/(\d+)(?: parts deviennent | à )(\d+).*c’est ([×÷])/);
    assert.equal(signe === "×" ? de * image.k : de / image.k, Number(a), `${calcul.texte}`);
  }
});

test("la page lit d'abord la phrase de l'onglet ; au CP, seulement après une erreur", () => {
  assert.match(page, /RAPPELS\.phraseOnglet\(cle, calcul\.texte, aide\.nom, imageDeLAide\(calcul, aide\), habituelle\)/);
  assert.match(page, /\(erreur \|\| !CORE\.carte\(\)\.lignes\.some\(l => l\.etage === 1/);
});
