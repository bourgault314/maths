// Solèy compte comme du travail (24/12/2026, oui de Gwenaël après l'audit du
// suivi) : un jour avec au moins un niveau réussi, même déjà réussi avant, est
// un jour de travail dans « Ma semaine » (Mon espace), « Cette semaine » et la
// fiche (Ma classe). Le vrai moteur du serveur, prof/soley-parcours.js.

import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const P = createRequire(import.meta.url)("../_serveur/public/prof/soley-parcours.js");
const JEUDI = "2026-12-24"; // le lundi de sa semaine est le 21
const jours = p => P.resumeSuivi(p, {aujourdhui: JEUDI}).jours;

test("un niveau réussi fait un jour de travail ; un niveau seulement ouvert, non", () => {
  let p = P.creer();
  p = P.noterOuverture(p, "lg01", "2026-12-21");
  assert.deepEqual(jours(p), []);
  assert.equal(P.resumeSuivi(p, {aujourdhui: JEUDI}).dernier, null);
  p = P.noterVictoire(p, "lg01", {fruits: 0, pieces: 3}, "2026-12-22");
  p = P.noterVictoire(p, "lg02", {fruits: 0, pieces: 3}, "2026-12-22");
  assert.deepEqual(jours(p), [{jour: "2026-12-22", lignes: [{victoires: 2, nouveaux: 2}]}]);
  // Le même niveau regagné un autre jour : un jour de travail aussi.
  p = P.noterVictoire(p, "lg01", {fruits: 0, pieces: 3}, "2026-12-23");
  assert.deepEqual(jours(p)[1], {jour: "2026-12-23", lignes: [{victoires: 1, nouveaux: 0}]});
});

test("la même forme que les autres moteurs ; ni jour futur, ni jour d'avant les 4 semaines", () => {
  let p = P.creer();
  ["2026-11-29", "2026-11-30", "2027-01-05"].forEach((jour, i) => { p = P.noterVictoire(p, `lg0${i + 1}`, {fruits: 0, pieces: 3}, jour); });
  const r = P.resumeSuivi(P.pourServeur(p), {aujourdhui: JEUDI});
  assert.deepEqual(r, {appli: "soley", aujourdhui: JEUDI, debut: "2026-11-30", connuDepuis: null, dernier: "2026-11-30",
    jours: [{jour: "2026-11-30", lignes: [{victoires: 1, nouveaux: 1}]}], aider: [], feliciter: []});
  assert.deepEqual(P.resumeSuivi(null, {aujourdhui: JEUDI}).jours, [], "jamais joué");
});

test("le journal plein (60 jours joués) dit d'où il part", () => {
  let p = P.creer();
  for (let i = 0; i < 61; i += 1) {
    const d = new Date("2026-10-01T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + i);
    p = P.noterVictoire(p, "lg01", {fruits: 0, pieces: 3}, d.toISOString().slice(0, 10));
  }
  assert.equal(P.resumeSuivi(p, {aujourdhui: JEUDI}).connuDepuis, "2026-10-02");
});
