// Le haut de l'écran, la carte et « J'arrête » (24/12/2026). Les gestes sont
// joués par tests/defi-conversions-ecrans.cjs ; ici, ce qui se lit.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const lire = f => fs.readFileSync(new URL(`../outils/conversions/${f}`, import.meta.url), "utf8");
const html = lire("defi_conversions.html");
const css = lire("defi_conversions.css");

test("l'étoile garde sa couleur, sa case se remplit : les teintes de Défi calcul", () => {
  assert.match(css, /\.ce-case\.gagnee, \.ce-casier \{ background: #fff; border-color: #e6e2d6; \}/);
  assert.match(css, /\.ce-case\.semaine, \.ce-casier\.semaine \{ background: #ffedb0; border-color: #ffedb0; \}/);
  assert.match(css, /\.ce-case\.mois, \.ce-casier\.mois \{ background: #ffdf85; border-color: #b87f00; \}/);
  assert.match(html, /const niveauDeBoite = boite => \(boite >= 7 \? "mois" : boite >= 5 \? "semaine" : ""\);/);
});

test("« J'arrête » dans les trois séries : Je tente, Je m'entraîne, les conversions du jour", () => {
  assert.equal((html.match(/^ +boutonJArrete\(arreter/gm) || []).length, 3);
  assert.equal((html.match(/if \(arrete\) return;/g) || []).length, 3);
});

test("l'écran de chargement s'enlève toujours : la page prête, ou « load » si un script a manqué", () => {
  assert.match(html, /addEventListener\("load", function \(\) \{ racine\.classList\.remove\("js-attente"\); \}\)/);
  assert.match(html, /ouvrirAppli\(\);\s+document\.documentElement\.classList\.remove\("js-attente"\);/);
  assert.match(html, /accueil\(\);\s+document\.body\.classList\.remove\("accueil-en-attente"\);/);
});

test("le voile couvre toute la page ; plus de compte à droite des lignes", () => {
  assert.match(css, /\.voile \{ position: fixed; inset: 0;/);
  assert.doesNotMatch(css + html, /ce-ligne h3 small/);
});

test("reprendre où il en était : sur l'appareil, lié à la séance, sans le code de l'élève", () => {
  const bloc = html.slice(html.indexOf("const CLE_REPRISE"), html.indexOf("const CLE_PAQUET"));
  assert.match(bloc, /P\.listes\(etat\.parcours\)\.some\(l => l\[P\.I\.id\] === x\.seance/);
  assert.doesNotMatch(bloc, /suivi-code|cleEleve/);
});
