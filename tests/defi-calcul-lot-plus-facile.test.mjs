// Lot « Plus facile et tablette » (17/12/2026, comparaison avec l'appli de
// GPT). Après un « Je tente » raté, « Plus facile » propose l'étoile qui
// PRÉPARE vraiment celle-ci, juste en dessous (table DESSOUS du noyau,
// choisie à la main) — ou rien. Avant : la première étoile d'une ligne
// voisine par le nom ou par un module partagé (« Soustraire un relatif » →
// « Comparer des décimaux », les fractions de 4e → « Passer sous zéro »).
// Et : sur une tablette tenue debout (768 × 1 024), le jeu prend la hauteur
// de l'écran, Valider n'est plus coupé en bas.

import assert from "node:assert/strict";
import {createRequire} from "node:module";
import fs from "node:fs";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();
const J = "2026-06-01";
const de = cle => { const [module, niveau] = cle.split("-"); return {module, niveau: Number(niveau)}; };
const o = {aujourdhui: J, carte: CARTE, seance: false, source: 7, palier: 11};
const justes = () => Array.from({length: 12}, () => ({juste: true, ms: 1500}));
const rates = () => [{juste: false, ms: 1500}, {juste: false, ms: 1500}];
const etageDe = new Map();
const avantDans = new Map();
CARTE.lignes.forEach(l => l.cles.forEach((c, i) => { etageDe.set(c, l.etage); avantDans.set(c, l.cles.slice(0, i)); }));
const gagner = (p, c) => { const r = P.appliquerTentative(p, Object.assign(de(c), {reponses: justes()}), o); return r.refuse ? p : r.parcours; };
function gagnerAvec(p, c, vu = new Set()) {
  if (vu.has(c)) return p;
  vu.add(c);
  for (const a of avantDans.get(c) || []) p = gagnerAvec(p, a, vu);
  const d = CARTE.dabord[c];
  for (const a of Array.isArray(d) ? d : d ? [d] : []) p = gagnerAvec(p, a, vu);
  return gagner(p, c);
}
// L'élève : la moitié de chaque ligne en dessous gagnée (ou rien), ce qu'il
// faut avant l'étoile, puis l'étoile ratée.
function rater(cle, moitie) {
  let p = P.creerParcours();
  if (moitie) for (const l of CARTE.lignes) if (l.etage < etageDe.get(cle)) for (const c of l.cles.slice(0, Math.ceil(l.cles.length / 2))) p = gagnerAvec(p, c);
  const vu = new Set([cle]);
  for (const c of avantDans.get(cle)) p = gagnerAvec(p, c, vu);
  const d = CARTE.dabord[cle];
  for (const c of Array.isArray(d) ? d : d ? [d] : []) p = gagnerAvec(p, c, vu);
  const r = P.appliquerTentative(p, Object.assign(de(cle), {reponses: rates()}), o);
  assert.equal(r.refuse, undefined, `${cle} : « Je tente » joué`);
  return r;
}
const cle = x => (x ? `${x.module}-${x.niveau}` : null);

test("la table DESSOUS : chaque lien descend d'au moins un étage et nomme une étoile de la carte", () => {
  const liens = CARTE.dessous;
  assert.ok(Object.keys(liens).length >= 200, "presque toutes les étoiles du CE1 à la 1re");
  for (const [etoile, liste] of Object.entries(liens)) {
    assert.ok(etageDe.has(etoile), `${etoile} est sur la carte`);
    assert.ok(Array.isArray(liste) && liste.length, `${etoile} : une liste`);
    for (const lien of liste) {
      assert.ok(etageDe.has(lien), `${etoile} → ${lien} : sur la carte`);
      assert.ok(etageDe.get(lien) < etageDe.get(etoile), `${etoile} → ${lien} : un étage plus bas`);
    }
  }
  assert.deepEqual(CORE.DESSOUS["E1-5"], ["X3-1"]);
});

test("les défauts vus le 17/12 ne reviennent pas : relatifs de 5e, fractions de 4e, équations de 3e", () => {
  for (const moitie of [false, true]) {
    for (const k of ["R1-1", "R2-1", "R3-1", "R2-2", "R4-1", "R4-2"]) assert.notEqual(cle(rater(k, moitie).plusFacile), "N1-1", `${k} → « Comparer des décimaux »`);
    for (const k of ["F7-1", "F12-1", "F12-2", "F13-1", "F13-2", "F13-3", "F15-1", "F15-2", "N1-4"]) {
      const f = cle(rater(k, moitie).plusFacile);
      assert.ok(!f || !f.startsWith("R"), `${k} → ${f} (un relatif)`);
    }
    for (const k of ["E1-4", "E3-1", "E1-6", "E1-5", "L2-7", "L4-1", "C5-2", "L2-8"]) assert.notEqual(cle(rater(k, moitie).plusFacile), "L1-3", `${k} → « Remplacer la lettre : un négatif »`);
  }
});

test("l'étoile proposée : celle de la table quand elle se joue ; rien quand elle est déjà tenue", () => {
  // 𝑥² = a, un élève qui a la moitié du dessous : « Racines des carrés parfaits ».
  const r = rater("E1-5", true);
  assert.equal(cle(r.plusFacile), "X3-1");
  assert.deepEqual(r.plusFacile, P.plusFacile(r.parcours, CARTE, "E1", 5, {aujourdhui: J, palier: 11}));
  // La même, « Racines des carrés parfaits » gagnée : plus rien à proposer.
  const g = P.appliquerTentative(r.parcours, Object.assign(de("X3-1"), {reponses: justes()}), o);
  assert.equal(g.reussi, true, JSON.stringify([g.refuse, g.total, g.justes]));
  const p = g.parcours;
  assert.equal(P.plusFacile(p, CARTE, "E1", 5, {aujourdhui: J, palier: 11}), null);
  // Comparer des fractions : « Additionner, soustraire : dénominateurs différents ».
  // (Lot « les étoiles qui manquent » : « Comparer à 1, à 1/2 » d’abord ; déjà tenue
  // et « Additionner… » fermée : rien, « J’apprends » suffit.)
  assert.deepEqual(CORE.DESSOUS["N1-3"], ["N1-8", "F10-1"]);
  assert.equal(cle(rater("N1-3", true).plusFacile), null);
  // Rien ne prépare les relatifs en dessous : pas de bouton, « J'apprends » suffit.
  assert.equal(rater("R3-1", false).plusFacile, null);
});

test("fermée, l'étoile de la table laisse place à la même chose plus simple, jamais à une autre étoile de sa ligne", () => {
  // Élève neuf : « Racines des carrés parfaits » est fermée (« Puissances de 10 et racines »
  // commence par les puissances de 10) → ce qui la prépare : « Carrés : de 7 à 12 », fermée
  // → « Carrés : de 0 à 6 », juste avant elle dans sa ligne, du même module.
  assert.equal(cle(rater("E1-5", false).plusFacile), "X1-1");
  // Mesure sur toutes les étoiles, deux élèves : l'étoile proposée est toujours plus bas
  // et reliée à la table (elle-même, la même chose juste avant, ou ce qui la prépare).
  for (const moitie of [false, true]) {
    for (const l of CARTE.lignes) {
      if (l.etage < 2) continue;
      for (const k of l.cles) {
        const f = cle(rater(k, moitie).plusFacile);
        if (!f) continue;
        assert.ok(etageDe.get(f) < l.etage, `${k} → ${f} : plus bas`);
        const liees = new Set();
        for (const c of CARTE.dessous[k] || []) {
          liees.add(c);
          const av = avantDans.get(c);
          if (av.length && av[av.length - 1].split("-")[0] === c.split("-")[0]) liees.add(av[av.length - 1]);
          for (const s of CARTE.dessous[c] || []) {
            liees.add(s);
            const av2 = avantDans.get(s);
            if (av2.length && av2[av2.length - 1].split("-")[0] === s.split("-")[0]) liees.add(av2[av2.length - 1]);
          }
        }
        assert.ok(liees.has(f), `${k} → ${f} : relié à la table`);
      }
    }
  }
});

test("tablette debout : les règles « moins de 900 px de haut » valent aussi pour un écran debout (CSS et mesure de l'échelle)", () => {
  const css = fs.readFileSync(new URL("../outils/calcul_mental/defi_calcul.css", import.meta.url), "utf8");
  const page = fs.readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
  assert.equal((css.match(/@media \(min-width: 621px\) and \(max-height: 900px\) \{/g) || []).length, 0, "plus de bloc « max-height: 900px » seul");
  assert.equal((css.match(/@media \(min-width: 621px\) and \(max-height: 900px\), \(min-width: 621px\) and \(orientation: portrait\) \{/g) || []).length, 6, "les cinq blocs d'origine, et celui des petits problèmes");
  assert.match(css, /@media \(min-width: 621px\) and \(min-height: 901px\) and \(orientation: landscape\) \{\n  body:not\(\.fullscreen-active\)\.challenge-playing \.question\.aide-perles/);
  assert.ok(page.includes('window.matchMedia("(min-width: 621px) and (max-height: 900px), (min-width: 621px) and (orientation: portrait)").matches'));
  // Un dessin haut (a𝑥 × b𝑥) : le cadre rapetisse comme sur ordinateur (×0,8 puis ×0,7).
  assert.ok(page.includes(': tablette ? {min: ECHELLE.min, max: 1, longue: 1} : bornesEchelle(window.innerWidth, pleinEcran);'));
});
