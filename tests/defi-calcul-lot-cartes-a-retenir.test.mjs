// Lot H « cartes À retenir en lignes » (14/12/2026, planches 24 et 25
// validées par Gwenaël, planches 27 à 30 pour les classes) — Défi calcul.
//
// De la 5e à la seconde, la carte « À retenir » était un paragraphe. Elle
// devient : une phrase courte (la règle), le dessin gardé, puis les exemples
// en lignes de calcul (defi_calcul_retenir.js). La 6e : seulement
// « Additionner, soustraire : dénominateurs différents », le mur des
// fractions, et « Comparer des décimaux » (planche 29). Les autres cartes du CP à la 6e ne changent pas.
//
// Sabotages attendus (chacun rend un test rouge) :
//  a) une étoile de la 5e à la seconde sans sa carte en lignes ;
//  b) une phrase de plus de 80 caractères, ou un exemple resté dans la phrase
//     d'une carte qui a des lignes ;
//  c) une clé qui n'est pas une étoile ;
//  d) une carte du CP à la 6e touchée (autre que F10-1 et N1-1) ;
//  e) la page qui ne charge plus le fichier, ou renderRetenir qui ne l'écrit
//     plus (phrase, lignes, dessin) ;
//  f) une équation à flèches dont le dessin ne se dessine pas, ou qui a deux
//     « ? » (règle : jamais plusieurs « ? » de valeurs différentes).

import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const AIDES = require("../outils/calcul_mental/defi_calcul_aides.js");
const RETENIR = require("../outils/calcul_mental/defi_calcul_retenir.js");
const html = await readFile(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");

const lignes = CORE.carte().lignes;
const etage = new Map(lignes.flatMap(l => l.cles.map(cle => [cle, l.etage])));
const DE_LA_5E = [...etage].filter(([, e]) => e >= 7).map(([cle]) => cle);

test("chaque étoile de la 5e à la seconde a sa carte en lignes (a)", () => {
  assert.ok(DE_LA_5E.length >= 100, `${DE_LA_5E.length} étoiles de la 5e à la seconde`);
  const sans = DE_LA_5E.filter(cle => !RETENIR.carte(cle));
  assert.deepEqual(sans, []);
});

test("une phrase courte, la règle seule ; les exemples en lignes (b)", () => {
  // (Seule exception validée : « Comparer des décimaux », deux phrases
  // courtes, planche 29 du fil des aides.)
  Object.entries(RETENIR.CARTES).filter(([cle]) => cle !== "N1-1").forEach(([cle, carte]) => {
    assert.ok(carte.phrase.length <= 80, `${cle} : phrase de ${carte.phrase.length} caractères`);
    assert.ok(Array.isArray(carte.lignes), `${cle} : des lignes`);
    // Pas deux phrases : un seul point, à la fin (« 1,5 » n'en est pas un).
    assert.ok(!/\.\s+\S/.test(carte.phrase.replace(/\d\.\d/g, "")), `${cle} : une seule phrase`);
    carte.lignes.forEach(l => assert.ok(typeof l === "string" ? l.trim() : l.petit && l.petit.trim(), `${cle} : ligne vide`));
  });
});

test("les clés sont des étoiles de la 5e à la seconde, et F10-1 (c, d)", () => {
  Object.keys(RETENIR.CARTES).forEach(cle => {
    assert.ok(CORE.niveauDe(cle), `${cle} doit être une étoile`);
    assert.ok(etage.get(cle) >= 7 || ["F10-1", "N1-1"].includes(cle) || /^(?:O[1-9]|H1)-/.test(cle) || CORE.carte().neuves.includes(cle) /* (lot « les étoiles qui manquent » : leurs cartes) */, `${cle} : du CP à la 6e, seules F10-1, N1-1 et les étoiles « Mots et problèmes » changent`);
  });
  assert.equal(RETENIR.carte("A1-1"), null);
});

test("la page charge le fichier et renderRetenir l'écrit (e)", () => {
  assert.match(html, /<script src="\.\/defi_calcul_retenir\.js\?v=[^"]+"><\/script>/);
  assert.ok(html.indexOf("defi_calcul_retenir.js") > html.indexOf("defi_calcul_aides.js"), "après les aides");
  assert.match(html, /<div id="retenir-lignes" class="dc-retenir-lignes" hidden><\/div>/);
  const debut = html.indexOf("      function dessinerRetenir(");
  const corps = html.slice(debut, html.indexOf("\n      }\n", debut));
  assert.match(corps, /RETENIR\.carte\(`\$\{serie\.module\}-\$\{serie\.niveau\}`\)/);
  assert.match(corps, /ecrireTexte\(zone\.phrase, lisible\(enLignes\.phrase\)\)/);
  assert.match(corps, /enLignes\.image && !coeur/);
  assert.match(corps, /zone\.lignes\.append\(el\)/);
  // (Lot « fiches à imprimer » : la carte se dessine dans les cases qu'on lui donne ; à l'écran, celles de « À retenir ».)
  assert.match(html, /dessinerRetenir\(serie, \{cadre: \$\("result-retenir"\), phrase: \$\("retenir-phrase"\), image: \$\("retenir-image"\), lignes: \$\("retenir-lignes"\), autre: \$\("retenir-autre"\)\}, carte\)/);
  // « Ma carte à apprendre » (par cœur) n'est pas touchée.
  assert.match(corps, /const enLignes = !surCarte && RETENIR/);
});

test("les dessins neufs se dessinent ; un seul nombre cherché par équation (f)", () => {
  Object.entries(RETENIR.CARTES).filter(([, c]) => c.image).forEach(([cle, c]) => {
    const svg = c.image.svg || AIDES.dessinerImage(c.image);
    assert.match(svg, /^<svg[\s\S]*<\/svg>$/, `${cle} : un dessin`);
    assert.match(svg, /aria-label="[^"]+"/, `${cle} : décrit`);
    assert.ok(!/>\?</.test(svg), `${cle} : aucun « ? » sur une carte à retenir`);
  });
  ["E1-1", "E1-2", "E1-3", "E1-4"].forEach(cle => assert.equal(RETENIR.carte(cle).image.outil, "t3-pile", `${cle} : les flèches`));
  assert.match(RETENIR.carte("F10-1").image.svg, /douzièmes/);
});
