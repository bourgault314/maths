// Anzan, « les dan de la Colonne » (26/12/2026) : 40 étapes de plus en Colonne
// (26 → 66). Les dan viennent à la suite ; quatre étapes s'ajoutent à la FIN
// de quatre kyu (6e, 5e, 3e, 2e) et décalent les suivantes. Ce fichier prouve
// la conversion d'un parcours de VERSION 2 : aucun grade gagné ne se perd,
// aucun autre n'est donné, et une page d'avant ne fait rien perdre.
//
// L'ancienne grille est récrite ici à la main : combien d'étapes chaque kyu
// avait, du 10e au 1er.

import assert from "node:assert/strict";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/flash_anzan_core.js");
const PARCOURS = require("../outils/calcul_mental/flash_anzan_parcours.js");
const json = x => JSON.stringify(x);

const ANCIENS_KYU = [2, 2, 2, 3, 2, 2, 3, 5, 2, 3]; // 26 étapes
const ANCIENNES = ANCIENS_KYU.flatMap((combien, i) => Array.from({length: combien}, (_, k) => ({grade: 41 + i, rang: k + 1, sur: combien})));
const v2 = plus => ({version: 2, epoque: 0, reglages: {}, seances: {}, ...plus});
const v3 = plus => ({version: 3, epoque: 0, reglages: {}, seances: {}, ...plus});
// Une séance écrite par la version 2 : les réglages de l'ANCIENNE étape, sous son ancien numéro.
const seanceV2 = (mode, ancien, faits, score, id, ordre, jour = "2026-12-20") => {
  const e = PARCOURS.etape(200 + PARCOURS.NUMEROS_VERSION_2[ancien - 201]);
  return [jour, mode, e.operations, e.chiffresMin, e.chiffresMax, e.nombres, ancien, mode === "grade" ? 10 : 5, faits, score, id, ordre];
};
const memoire = () => {
  const m = new Map();
  return {m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k),
    get length() { return m.size; }, key: i => [...m.keys()][i]};
};

test("la table : les 26 anciennes étapes gardent leur kyu ; les quatre étapes glissées finissent le 6e, le 5e, le 3e et le 2e kyu", () => {
  const N = PARCOURS.NUMEROS_VERSION_2;
  assert.equal(ANCIENNES.length, 26);
  assert.equal(N.length, 26);
  N.forEach((rang, i) => {
    if (i) assert.ok(rang > N[i - 1]);
    const e = CORE.ETAPES_COLONNE[rang - 1];
    assert.deepEqual([e.grade, e.rang], [ANCIENNES[i].grade, ANCIENNES[i].rang], `ancienne étape ${201 + i}`);
    assert.equal(PARCOURS.numeroDepuisVersion2(201 + i), 200 + rang);
  });
  const neuves = CORE.ETAPES_COLONNE.filter(e => e.grade <= 50 && !N.includes(e.numero - 200));
  assert.deepEqual(neuves.map(e => [e.numero, CORE.nomGrade(e.grade), e.rang === e.sur]), [[212, "6e kyu", true], [215, "5e kyu", true], [224, "3e kyu", true], [227, "2e kyu", true]]);
  for (let n = 101; n <= 179; n += 1) assert.equal(PARCOURS.numeroDepuisVersion2(n), n, "le Flash ne bouge pas");
  for (let n = 227; n <= 266; n += 1) assert.equal(PARCOURS.numeroDepuisVersion2(n), 0, "n'existait pas en version 2");
  for (const faux of [0, -1, 27, 1.5, "3", null, undefined, NaN]) assert.equal(PARCOURS.rangColonneDepuisVersion2(faux), 0);
});

test("chaque ancien rang de la Colonne (0 … 26), depuis la version 1 ou 2 : les mêmes kyu gagnés, ni plus ni moins ; l'étape en cours reste la même", () => {
  for (const version of [1, 2]) {
    for (let r = 0; r <= 26; r += 1) {
      const p = PARCOURS.normaliser({...v2(r ? {etapeColonne: r} : {}), version});
      assert.equal(p.version, 3);
      const fini = r && ANCIENNES[r - 1].rang === ANCIENNES[r - 1].sur;
      const gagnes = r ? ANCIENNES[r - 1].grade - 40 - (fini ? 0 : 1) : 0;
      assert.equal(PARCOURS.gradeColonneReussi(p), gagnes, `version ${version}, ancien rang ${r} : les kyu gagnés`);
      const aTenter = PARCOURS.etapeATenter(p, true);
      if (r === 26) assert.deepEqual([aTenter.grade, aTenter.rang], [51, 1], "tout était gagné : le 1er dan s'ouvre");
      else assert.deepEqual([aTenter.grade, aTenter.rang], [ANCIENNES[r].grade, ANCIENNES[r].rang], `ancien rang ${r} : l'étape à tenter`);
      // Relu, renvoyé du serveur, fusionné avec lui-même : converti une seule fois.
      assert.equal(json(PARCOURS.normaliser(p)), json(p));
      assert.equal(json(PARCOURS.normaliser(JSON.parse(json(PARCOURS.pourServeur(p))))), json(p));
      assert.equal(json(PARCOURS.fusionner(p, {...v2(r ? {etapeColonne: r} : {}), version})), json(p));
    }
  }
  for (let r = 1; r <= 79; r += 1) assert.equal(PARCOURS.normaliser(v2({etapeFlash: r})).etapeFlash, r, "le Flash d'une version 2 ne bouge pas");
});

test("les séances de version 2 gardent leur étape sous son nouveau numéro ; un passage réussi redonne le rang ; un numéro inconnu saute", () => {
  for (let ancien = 201; ancien <= 226; ancien += 1) {
    const p = PARCOURS.normaliser(v2({seances: {"1": seanceV2("grade", ancien, 10, 8, 7, 1), "2": seanceV2("entrainement", ancien, 5, 5, 8, 2)}}));
    const nouveau = PARCOURS.numeroDepuisVersion2(ancien);
    assert.deepEqual(Object.values(p.seances).map(s => s[6]), [nouveau, nouveau], `${ancien}`);
    assert.equal(p.etapeColonne, nouveau - 200, "le rang de l'étape réussie, rien de plus");
  }
  const p = PARCOURS.normaliser(v2({seances: {"1": ["2026-12-20", "grade", "plusmoins", 3, 3, 10, 231, 10, 10, 10, 1, 1]}}));
  assert.deepEqual([p.seances, p.etapeColonne], [{}, undefined]);
});

test("le 6e kyu gagné en version 2, son rang perdu (seules les séances restent) : la fin du kyu reste à faire, le reste est gardé — et avec le rang, il est gagné", () => {
  const seances = {"1": seanceV2("grade", 211, 10, 9, 1, 1)};
  assert.equal(PARCOURS.gradeColonneReussi(PARCOURS.normaliser(v2({etapeColonne: 11, seances}))), 5);
});

test("deux appareils : l'un resté en version 2, l'autre en version 3 — la fusion rend la même chose dans les deux sens et garde le plus haut", () => {
  const vieux = v2({etapeColonne: 13, etapeFlash: 5, seances: {"1": seanceV2("grade", 213, 10, 8, 11, 1)}}); // le 5e kyu gagné
  const neuf = v3({etapeColonne: 8, seances: {"1": ["2026-12-26", "grade", "plusmoins", 1, 1, 7, 208, 10, 10, 9, 12, 1]}});
  const ab = PARCOURS.fusionner(neuf, vieux);
  assert.equal(json(ab), json(PARCOURS.fusionner(vieux, neuf)));
  assert.deepEqual([ab.version, ab.etapeColonne, ab.etapeFlash, PARCOURS.gradeColonneReussi(ab)], [3, 15, 5, 6]);
  assert.equal(PARCOURS.historique(ab).length, 2);
  // Un dan gagné ne redescend pas au contact d'une vieille copie (le vieux défaut : un rang ramené à 26).
  assert.equal(PARCOURS.fusionner(v3({etapeColonne: 40}), v2({etapeColonne: 26})).etapeColonne, 40);
});

test("la case de l'appareil : celles des versions 1 et 2 sont relues et fusionnées, jamais réécrites ; « Effacer » retire les trois", () => {
  const st = memoire();
  const un = {version: 1, epoque: 0, reglages: {}, seances: {}, etapeFlash: 3};
  const deux = v2({etapeColonne: 11});
  st.setItem(PARCOURS.CLE_STOCKAGE_VERSION_1, json(un));
  st.setItem(PARCOURS.CLE_STOCKAGE_VERSION_2, json(deux));
  const lu = PARCOURS.charger(st, "");
  assert.deepEqual([lu.version, lu.etapeFlash, lu.etapeColonne], [3, 3, 12]);
  const range = PARCOURS.sauver(st, lu, "");
  assert.equal(st.getItem(PARCOURS.CLE_STOCKAGE), json(range));
  assert.equal(st.getItem(PARCOURS.CLE_STOCKAGE_VERSION_2), json(deux));
  assert.equal(st.getItem(PARCOURS.CLE_STOCKAGE_VERSION_1), json(un));
  // Un onglet d'avant écrit encore dans sa case : repris à la lecture suivante.
  st.setItem(PARCOURS.CLE_STOCKAGE_VERSION_2, json(v2({etapeColonne: 13})));
  assert.equal(PARCOURS.charger(st, "").etapeColonne, 15);
  assert.equal(PARCOURS.effacer(st, ""), true);
  assert.deepEqual([...st.m.keys()], [PARCOURS.CLE_STOCKAGE]);
  // L'onglet d'avant réécrit toute sa case : rien ne revient (son époque est plus basse).
  st.setItem(PARCOURS.CLE_STOCKAGE_VERSION_2, json(v2({etapeColonne: 26})));
  assert.equal(PARCOURS.estVide(PARCOURS.charger(st, "")), true);
  // La purge des 90 jours prend les trois cases d'un code.
  const sc = memoire();
  for (const base of [undefined, PARCOURS.CLE_STOCKAGE_VERSION_2, PARCOURS.CLE_STOCKAGE_VERSION_1]) sc.setItem(PARCOURS.cleStockage("ABCDEF", sc, base), json(v2({etapeColonne: 2})));
  assert.equal(PARCOURS.charger(sc, "ABCDEF").etapeColonne, 2);
  PARCOURS.sauverSync(sc, "ABCDEF", {revision: 1, dirty: false, maj: 1000});
  PARCOURS.purger(sc, {maintenant: 1001 + PARCOURS.DUREE_CONSERVATION_MS});
  assert.deepEqual([...sc.m.keys()].filter(k => k.includes("parcours")), []);
});

test("la feuille japonaise des dan : 30 colonnes, gagnée au score même arrêtée avant la fin ; un juste de moins ne la gagne pas", () => {
  CORE.ETAPES_COLONNE.filter(e => e.feuille).forEach(e => {
    const passage = (faits, score) => PARCOURS.normaliser(v3({seances: {"1": ["2026-12-26", "grade", "plusmoins", 4, 8, 10, e.numero, 30, faits, score, 1, 1]}}));
    const gagne = passage(e.seuil, e.seuil);
    assert.equal(gagne.etapeColonne, e.numero - 200, e.code);
    assert.equal(PARCOURS.gradeColonneReussi(gagne), e.grade - 40);
    assert.equal(PARCOURS.historique(gagne)[0].reussi, true);
    const manque = passage(30, e.seuil - 1);
    assert.equal(manque.etapeColonne, undefined);
    assert.equal(PARCOURS.historique(manque)[0].reussi, false);
    // Une feuille en 10 calculs n'existe pas : jetée.
    assert.deepEqual(PARCOURS.normaliser(v3({seances: {"1": ["2026-12-26", "grade", "plusmoins", 4, 8, 10, e.numero, 10, 10, 10, 1, 1]}})).seances, {});
  });
});
