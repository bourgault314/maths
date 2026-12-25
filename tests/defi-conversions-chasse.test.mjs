// « Mes premiers repères » (25/12/2026) : la chasse aux mesures dans la cour en
// 3D et les cartes de tête, pour cette étoile seulement. La 3D ne se charge
// qu'à l'ouverture de la chasse, depuis mathsgo.re, et un appareil qui ne la
// tient pas revient à la liste, avec la leçon et les cartes.
import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readFileSync, statSync} from "node:fs";
const dossier = new URL("../outils/conversions/", import.meta.url);
const page = readFileSync(new URL("defi_conversions.html", dossier), "utf8");
const chasse = readFileSync(new URL("defi_conversions_chasse.js", dossier), "utf8");

test("la 3D ne se charge qu'à l'ouverture de la chasse", () => {
  assert.doesNotMatch(page, /<script[^>]+src="[^"?]*(three|chasse)/, "aucune balise script pour la 3D");
  const fichiers = JSON.parse(page.match(/const FICHIERS_CHASSE = (\[[^\]]+\]);/)[1]);
  assert.equal(fichiers.length, 2);
  for (const f of fichiers) {
    assert.match(f, /^\.\.?\//, `${f} : servi par le site`);
    assert.ok(existsSync(new URL(f.split("?")[0], dossier)), f);
  }
});

test("la chasse est assez légère et ne va rien chercher ailleurs", () => {
  assert.ok(statSync(new URL("defi_conversions_chasse.js", dossier)).size < 300 * 1024);
  assert.doesNotMatch(chasse, /\bfetch\(|XMLHttpRequest|importScripts|\bimport\(/);
  assert.match(chasse, /MATHSGO_CHASSE/);
  assert.match(chasse, /Permission is hereby granted/, "la licence MIT du modèle de la main");
});

test("les images des cartes sont là, une par repère", () => {
  for (const id of ["l1", "l10", "l13", "l14", "l15", "m4", "m6", "m7", "c2", "c3", "c8"]) {
    const f = new URL(`conversions-reperes/cour-${id}.jpg`, dossier);
    assert.ok(existsSync(f), id);
    assert.ok(statSync(f).size < 60 * 1024, `${id} : image légère`);
  }
});

test("un appareil sans 3D, ou trop lent, garde la leçon et les cartes", () => {
  assert.match(page, /function chassePossible\(\)/);
  assert.match(page, /function chasseImpossible\(\)/);
  assert.match(page, /if \(chassePossible\(\)\) \{/);
  assert.match(page, /trop lourde pour cet appareil\. Apprends avec la leçon et les cartes\./);
});
