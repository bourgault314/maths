// Anzan, « les marches du Flash » (28/11/2026) : 14 étapes glissées AVANT des
// étapes existantes (le Flash passe de 65 à 79 étapes). Des élèves ont des
// grades : le parcours garde le RANG de la plus haute étape réussie et le
// NUMÉRO d'étape de chaque séance — les deux ont bougé. Ce fichier prouve la
// conversion d'un parcours de VERSION 1 (RANGS_VERSION_1 de
// flash_anzan_parcours.js) : on n'enlève rien de ce qui est validé, on ne
// donne rien de plus, et un appareil resté sur l'ancien moteur ne fait ni
// perdre ni gagner une étape.
//
// tests/flash-anzan-parcours-version-1.json : le parcours de Rania tel que le
// VRAI moteur de la version 1 l'écrit (main fd0fcba du 28/11/2026, joué
// séance par séance par son noterSeance) — 21 étapes du Flash réussies (le
// 11e kyu gagné, la 1re étape du 10e kyu tentée), une en Colonne.
//
// La page (case de l'appareil, case d'un code, envoi au serveur) est jouée
// dans tests/flash-anzan-seance.test.mjs ; le serveur dans
// _serveur/tests/lancer.php (« anzan marches »).

import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/flash_anzan_core.js");
const PARCOURS = require("../outils/calcul_mental/flash_anzan_parcours.js");

const json = x => JSON.stringify(x);
const RANIA = JSON.parse(readFileSync(new URL("./flash-anzan-parcours-version-1.json", import.meta.url), "utf8"));
const R = PARCOURS.RANGS_VERSION_1;
// L'ancienne grille du Flash, relue à travers la table (flash-anzan-etapes.test.mjs prouve, par l'empreinte
// d'avant ce lot, que c'est exactement elle) : l'ancienne étape de rang r est la nouvelle de rang R[r - 1].
const ANCIENNES = R.map(rang => CORE.ETAPES_FLASH[rang - 1]);
// Le grade gagné et l'étape à tenter d'un ancien rang, d'après l'ancienne grille (la règle de gradeGagne).
const ancienGradeGagne = r => {
  if (!r) return 0;
  const e = ANCIENNES[r - 1];
  const suivante = ANCIENNES[r];
  return !suivante || suivante.grade !== e.grade ? e.grade : (e.grade > 1 ? e.grade - 1 : 0);
};
const v1 = plus => ({version: 1, epoque: 0, reglages: {}, seances: {}, ...plus});
// Une séance d'étape, comme le serveur la garde (douze scalaires).
const seance = (mode, numero, faits, score, id, ordre, jour = "2026-11-27") => {
  const e = PARCOURS.etape(numero) || {operations: "plus", chiffresMin: 1, chiffresMax: 1, nombres: 2};
  return [jour, mode, e.operations, e.chiffresMin, e.chiffresMax, e.nombres, numero, mode === "grade" ? 10 : 5, faits, score, id, ordre];
};
// La même séance écrite par l'ancien moteur : les réglages de l'ANCIENNE étape de ce numéro.
const seanceV1 = (mode, ancienNumero, faits, score, id, ordre, jour = "2026-11-27") => {
  const e = ancienNumero > 200 ? PARCOURS.etape(ancienNumero) : ANCIENNES[ancienNumero - 101];
  return [jour, mode, e.operations, e.chiffresMin, e.chiffresMax, e.nombres, ancienNumero, mode === "grade" ? 10 : 5, faits, score, id, ordre];
};

// ------------------------------------------------------------- la table

test("la table : 65 anciens rangs, chacun vers un nouveau, toujours en montant ; 14 rangs neufs, les marches ; le numéro suit le rang", () => {
  assert.equal(PARCOURS.VERSION, 3);
  assert.equal(R.length, 65);
  assert.equal(PARCOURS.NB_ETAPES_FLASH_VERSION_1, 65);
  assert.deepEqual([R[0], R[64]], [1, 79], "le 20e kyu reste la 1re étape, le 20e dan la dernière");
  R.forEach((rang, i) => { if (i) assert.ok(rang > R[i - 1], `rang ${i + 1} : la table ne fait que monter`); });
  assert.equal(PARCOURS.NB_ETAPES_FLASH - R.length, 14);
  assert.equal(PARCOURS.rangDepuisVersion1(0), 0);
  for (const faux of [-1, 66, 1.5, "3", null, undefined, NaN]) assert.equal(PARCOURS.rangDepuisVersion1(faux), 0, json(faux));
  for (let r = 1; r <= 65; r += 1) assert.equal(PARCOURS.numeroDepuisVersion1(100 + r), 100 + R[r - 1]);
  for (let n = 201; n <= 226; n += 1) assert.equal(PARCOURS.numeroDepuisVersion1(n), n, "la Colonne garde ses numéros");
  for (let n = 166; n <= 200; n += 1) assert.equal(PARCOURS.numeroDepuisVersion1(n), 0, `${n} n'existait pas en version 1 : rien (pas une étape neuve)`);
  for (const autre of [0, 1, 53, 100, 227, 9999, -5]) assert.equal(PARCOURS.numeroDepuisVersion1(autre), autre, "le reste est jugé par normaliserSeance");
  // La même table dans la copie de la page prof (octet pour octet).
  assert.equal(readFileSync(new URL("../_serveur/public/prof/flash_anzan_parcours.js", import.meta.url), "utf8"),
    readFileSync(new URL("../outils/calcul_mental/flash_anzan_parcours.js", import.meta.url), "utf8"));
});

// ------------------------------------------------------------- les rangs

test("chaque ancien rang (0 … 65) : rien de validé n'est enlevé, rien n'est donné — le même grade gagné, le même grade en cours, les cartes gardées", () => {
  for (let r = 0; r <= 65; r += 1) {
    const p = PARCOURS.normaliser(v1(r ? {etapeFlash: r} : {}));
    const nouveau = r ? R[r - 1] : 0;
    assert.equal(p.version, 3);
    assert.equal(PARCOURS.etapeReussie(p, false), nouveau, `ancien rang ${r}`);
    // Les cartes : le plus haut grade gagné ne bouge pas.
    assert.equal(PARCOURS.gradeReussi(p), ancienGradeGagne(r), `ancien rang ${r} : le grade gagné`);
    // L'étape à tenter est dans le MÊME grade que l'ancienne étape à tenter : la suivante, ou une marche glissée avant elle.
    const aTenter = PARCOURS.etapeATenter(p, false);
    if (r === 65) assert.equal(aTenter, null, "tout était gagné : tout l'est encore");
    else assert.equal(aTenter.grade, ANCIENNES[r].grade, `ancien rang ${r} : le grade en cours`);
    // Toutes les étapes d'avant (marches comprises) sont réussies, aucune d'après.
    PARCOURS.etatGrades(p).forEach(g => g.etapes.forEach(e => assert.equal(e.reussie, PARCOURS.rangEtape(e.numero) <= nouveau)));
    // Une marche glissée AVANT une étape réussie compte comme réussie ; APRÈS la plus haute réussie, elle reste à faire.
    const images = new Set(R);
    CORE.ETAPES_FLASH.forEach((e, i) => {
      if (images.has(i + 1)) return;
      const apres = R.findIndex(rang => rang > i + 1) + 1; // l'ancienne étape qui la suit
      assert.equal(i + 1 <= nouveau, apres <= r, `${e.code} : réussie si et seulement si l'ancienne étape qui la suit l'était`);
    });
  }
  // La Colonne suit la table de la version 2 (tests/flash-anzan-version-3.test.mjs).
  for (let c = 0; c <= 26; c += 1) assert.equal(PARCOURS.etapeReussie(PARCOURS.normaliser(v1(c ? {etapeColonne: c} : {})), true), PARCOURS.rangColonneDepuisVersion2(c));
});

test("une version d'après n'est jamais convertie deux fois au Flash : ni deux fois, ni par erreur — seul l'entier 1 l'est (relecture Codex du 29/11/2026)", () => {
  const p = PARCOURS.normaliser(v1({etapeFlash: 21}));
  assert.equal(p.etapeFlash, 22);
  assert.equal(json(PARCOURS.normaliser(p)), json(p), "relue, rien ne bouge");
  assert.equal(json(PARCOURS.normaliser(JSON.parse(json(PARCOURS.pourServeur(p))))), json(p), "revenue du serveur, rien ne bouge");
  assert.equal(json(PARCOURS.fusionner(p, p)), json(p), "fusionnée avec elle-même, rien ne bouge");
  // Le moteur de la version 1 a toujours écrit « version: 1 » : c'est le seul cas converti. Une copie de la version 2 dont
  // la version est abîmée (« 2 » en texte, absente, 0, 1,5…) ne gagne pas d'étape.
  for (const version of [2, 3, "2", undefined, null, 0, 1.5, "1", "3", 999]) {
    const copie = {...p, version};
    if (version === undefined) delete copie.version;
    assert.equal(PARCOURS.normaliser(copie).etapeFlash, 22, `version ${json(version)} : lue sur la grille d'aujourd'hui, pas convertie`);
  }
  assert.equal(PARCOURS.normaliser({...v1({etapeFlash: 21}), version: 1}).etapeFlash, 22, "l'entier 1 : converti");
  assert.equal(PARCOURS.creer().version, 3);
});

// ------------------------------------------------------------- la case de Rania

test("le parcours de Rania écrit par le vrai moteur de la version 1 : ses grades, ses cartes, ses séances et son compte, tous gardés", () => {
  assert.equal(RANIA.version, 1);
  assert.deepEqual([RANIA.etapeFlash, RANIA.etapeColonne], [21, 1]);
  const p = PARCOURS.normaliser(RANIA);
  assert.deepEqual([p.version, p.etapeFlash, p.etapeColonne], [3, 22, 1]);
  assert.equal(PARCOURS.gradeReussi(p), 10, "11e kyu gagné, comme avant");
  assert.equal(PARCOURS.texteEnCours(p, false), "10e kyu · étape 1 sur 3", "elle en est là où elle en était");
  // Ses cartes : les dix premières.
  assert.deepEqual(PARCOURS.etatGrades(p).map(g => g.reussi).slice(0, 12), [...Array(10).fill(true), false, false]);
  // Chaque séance garde tout (jour, ordre, identifiant, faits, score) ; une séance d'étape change seulement de numéro.
  const avant = Object.values(RANIA.seances);
  const apres = Object.values(p.seances);
  assert.equal(apres.length, avant.length, "aucune séance perdue");
  avant.forEach((s, i) => {
    const t = apres[i];
    assert.deepEqual([t[0], t[1], t[7], t[8], t[9], t[10], t[11]], [s[0], s[1], s[7], s[8], s[9], s[10], s[11]], `séance ${s[10]}`);
    if (s[1] === "grade" || s[1] === "entrainement") {
      assert.equal(t[6], PARCOURS.numeroDepuisVersion1(s[6]), `séance ${s[10]} : le nouveau numéro de son étape`);
      // La même étape qu'avant : le même grade et le même format.
      const ancienne = s[6] > 200 ? PARCOURS.etape(s[6]) : ANCIENNES[s[6] - 101];
      const neuve = PARCOURS.etape(t[6]);
      assert.deepEqual([neuve.grade, neuve.nombres, neuve.chiffresMin, neuve.chiffresMax], [ancienne.grade, ancienne.nombres, ancienne.chiffresMin, ancienne.chiffresMax]);
    } else assert.deepEqual(t, s, "une séance libre ne bouge pas d'un octet");
  });
  // Le compte de Mon espace et de Ma classe : le même.
  const calculs = avant.reduce((n, s) => n + s[8], 0);
  assert.equal(PARCOURS.resume(p).calculs, calculs);
  assert.equal(PARCOURS.historique(p).filter(s => s.reussi).length, avant.filter(s => s[1] === "grade" && s[8] === 10 && s[9] >= (s[6] > 200 ? 8 : 7)).length,
    "les mêmes passages réussis");
  // Ma classe : les mots viennent du moteur.
  assert.equal(PARCOURS.resumeProf(p).texteGrade.replace(/ /g, " "),
    "🥋 Flash : 11e kyu réussi, 10e kyu · étape 1 sur 3 en cours — Colonne : 10e kyu · étape 2 sur 2 en cours");
});

test("le rang se retrouve aussi dans les séances : une version 1 sans « etapeFlash » (le serveur l'avait retirée) donne le même rang que les passages réussis", () => {
  const sans = JSON.parse(json(RANIA));
  delete sans.etapeFlash;
  delete sans.etapeColonne;
  const p = PARCOURS.normaliser(sans);
  assert.deepEqual([p.etapeFlash, p.etapeColonne], [22, 1], "les passages réussis (convertis) redonnent le rang");
  // Un passage réussi de l'ancienne épreuve du 9e kyu (125) : c'est la DERNIÈRE étape du 9e kyu, la marche avant elle compte comme réussie.
  const q = PARCOURS.normaliser(v1({seances: {"1": seanceV1("grade", 125, 10, 8, 5, 1)}}));
  assert.equal(q.etapeFlash, 27);
  assert.equal(PARCOURS.gradeReussi(q), 12, "le 9e kyu est gagné, sa carte aussi");
  assert.equal(PARCOURS.etatGrades(q)[11].etapes.map(e => e.reussie).join(), "true,true");
});

// ------------------------------------------------------------- données abîmées

test("version 1 abîmée : un rang trop grand est ramené à la dernière étape (jamais à 0), un numéro qui n'existait pas saute, une séance mal faite saute, rien ne casse", () => {
  for (const faux of ["abc", -1, 0, 3.5, null, [], {}, true]) assert.equal(PARCOURS.normaliser(v1({etapeFlash: faux})).etapeFlash, undefined, json(faux));
  assert.equal(PARCOURS.normaliser(v1({etapeFlash: 66})).etapeFlash, 79, "au-delà des 65 d'avant : la dernière étape, comme la règle d'AGENTS.md");
  assert.equal(PARCOURS.normaliser(v1({etapeFlash: "21"})).etapeFlash, 22, "un entier écrit en texte se lit comme avant");
  const abime = v1({seances: {
    "1": seanceV1("grade", 121, 10, 8, 1, 1),
    "2": ["2026-11-27", "grade", "plus", 2, 2, 2, 170, 10, 10, 10, 2, 2],              // 170 n'existait pas en version 1
    "3": ["2026-11-27", "grade", "plus", 2, 2, 2, "121", 10, 10, 9, 3, 3],                         // le numéro en texte
    "4": ["0000-11-27", "grade", "plus", 2, 2, 2, 121, 10, 10, 9, 4, 4],                           // l'année 0000
    "5": ["2026-11-27", "grade", "plus", 2, 2, 3, 121, 10, 10, 9, 5, 5],                           // les réglages d'une autre étape
    "6": {jour: "2026-11-27", mode: "entrainement", operations: "plus", chiffresMin: 2, chiffresMax: 2, nombres: 2, temps: 121, calculs: 5, faits: 5, score: 4, id: 6, ordre: 6},
    "7": "n'importe quoi",
    "8": null}});
  const p = PARCOURS.normaliser(abime);
  assert.deepEqual(PARCOURS.historique(p).map(s => [s.id, s.etape]).reverse(), [[1, 122], [3, 122], [6, 122]]);
  assert.equal(p.etapeFlash, 22);
  for (const rien of [null, undefined, "", 42, [], "{"]) assert.equal(json(PARCOURS.normaliser(rien)), json(PARCOURS.creer()));
});

// ------------------------------------------------------------- la check-list de fusion, avec un appareil « ancien moteur »
//
// Un appareil resté sur l'ancien moteur (onglet jamais rechargé) ne peut plus rien envoyer au serveur ni rien en
// lire (lib/applis.php : version_min 2, version_sans_declaration 1) ; il écrit seulement sa case locale, sous
// l'ancienne clé, en version 1. Ce qu'il a fait arrive donc dans le nouveau moteur par une seule porte : sa case
// (ou une vieille copie) en version 1, fusionnée avec le parcours de la version 2. C'est cette fusion qu'on joue.

// Ce que la nouvelle page a du compte : la case de Rania convertie, puis l'étape 1 du 10e kyu réussie (123).
const neuf = (() => {
  let p = PARCOURS.normaliser(RANIA);
  p = PARCOURS.noterSeance(p, {id: 500001, mode: "grade", reglages: CORE.reglagesEtape(123, "bip", 10), faits: 10, score: 8}, "2026-11-29").parcours;
  return p;
})();
const ordreMax = p => Math.max(...Object.values(p.seances).map(s => s[11]));

test("ancien moteur, deux appareils hors ligne le même jour : l'onglet resté ouvert réussit la même étape (ancien 122), la page neuve aussi (123) — une seule étape en plus, dans les deux sens", () => {
  assert.equal(neuf.etapeFlash, 23);
  const vieux = JSON.parse(json(RANIA));
  const o = ordreMax(vieux) + 1;
  vieux.seances[String(Object.keys(vieux.seances).length + 1)] = seanceV1("grade", 122, 10, 9, 600001, o, "2026-11-29");
  vieux.etapeFlash = 22;
  const ab = PARCOURS.fusionner(neuf, vieux);
  const ba = PARCOURS.fusionner(vieux, neuf);
  assert.equal(json(ab), json(ba), "le même résultat dans les deux sens");
  assert.equal(ab.etapeFlash, 23, "l'ancien 122 est le nouveau 123 : la même étape, pas une de plus");
  assert.equal(PARCOURS.historique(ab).length, Object.keys(RANIA.seances).length + 2, "les deux passages, chacun une fois");
  assert.ok(PARCOURS.historique(ab).every(s => s.etape === undefined || PARCOURS.etape(s.etape)), "toutes les séances d'étape se lisent");
  // L'onglet resté ouvert n'a rien réussi de plus : il ne fait rien gagner.
  const rien = JSON.parse(json(RANIA));
  rien.seances["99"] = seanceV1("entrainement", 122, 5, 5, 600002, ordreMax(rien) + 1, "2026-11-29");
  assert.equal(PARCOURS.fusionner(neuf, rien).etapeFlash, 23);
  assert.equal(PARCOURS.fusionner(PARCOURS.normaliser(RANIA), rien).etapeFlash, 22, "un entraînement ne réussit rien");
});

test("ancien moteur, une vieille copie qui revient après 15 jours : rien ne se perd, rien ne se gagne, rien n'est compté deux fois", () => {
  // La copie du 12/11 : les 10 premières séances, etapeFlash plus bas.
  const vieille = v1({reglages: RANIA.reglages, seances: {}});
  Object.keys(RANIA.seances).slice(0, 10).forEach((k, i) => { vieille.seances[String(i + 1)] = RANIA.seances[k]; });
  vieille.etapeFlash = 6;
  const f = PARCOURS.fusionner(neuf, vieille);
  assert.equal(json(f), json(PARCOURS.fusionner(vieille, neuf)));
  assert.equal(json(f.seances), json(neuf.seances), "toutes ses séances y étaient déjà");
  assert.equal(f.etapeFlash, 23);
  // Et la case de Rania entière, revenue en version 1 : la même chose que ce que la page avait.
  assert.equal(json(PARCOURS.fusionner(neuf, RANIA)), json(neuf));
  assert.equal(json(PARCOURS.fusionner(RANIA, neuf)), json(neuf));
});

test("ancien moteur, la borne : une version 1 de 500 séances où les passages sont sortis garde son rang converti ; ses passages convertis comptent AVANT la borne", () => {
  const plein = v1({etapeFlash: 25, seances: {"1": seanceV1("grade", 126, 10, 9, 1, 1, "2026-11-19")}});
  for (let i = 2; i <= 502; i += 1) plein.seances[String(i)] = ["2026-11-20", "flash", "plus", 2, 3, 10, 8, 10, 1, 1, 10 + i, i];
  const p = PARCOURS.normaliser(plein);
  assert.equal(Object.keys(p.seances).length, PARCOURS.SEANCES_MAX);
  assert.equal(PARCOURS.historique(p).some(s => s.mode === "grade"), false, "le passage est sorti des 500");
  assert.equal(p.etapeFlash, 29, "le passage réussi de l'ancien 126 (le 8e kyu, son épreuve) a compté : le nouveau rang 29");
  assert.equal(PARCOURS.gradeReussi(p), 13);
  // La même borne atteinte des deux côtés, à des jours différents, dans les deux sens.
  const autre = PARCOURS.normaliser(v1({etapeFlash: 21}));
  assert.equal(json(PARCOURS.fusionner(p, autre)), json(PARCOURS.fusionner(autre, p)));
  assert.equal(PARCOURS.fusionner(p, autre).etapeFlash, 29);
});

test("ancien moteur, une réouverture ne renvoie rien : convertie une fois, la ligne renvoyée au serveur est la même à chaque ouverture", () => {
  const premiere = PARCOURS.pourServeur(PARCOURS.fusionner(PARCOURS.creer(), RANIA));
  assert.notEqual(json(premiere), json(RANIA), "la première ouverture apporte la conversion : elle part une fois");
  const serveur = JSON.parse(json(premiere));
  for (let k = 0; k < 3; k += 1) {
    const rouverte = PARCOURS.fusionner(PARCOURS.normaliser(serveur), serveur);
    assert.equal(json(PARCOURS.pourServeur(rouverte)), json(serveur), "rien de neuf à envoyer");
  }
  // L'ancienne case encore sur l'appareil, relue à chaque ouverture : la même chose, rien à renvoyer.
  assert.equal(json(PARCOURS.pourServeur(PARCOURS.fusionner(serveur, RANIA))), json(serveur));
});

test("ancien moteur, des identifiants qui descendent quand le temps monte : l'ordre seul range, la conversion ne change aucun ordre", () => {
  const p = v1({seances: {
    "1": seanceV1("grade", 101, 10, 8, 9000, 1, "2026-11-23"),
    "2": seanceV1("grade", 102, 10, 8, 5000, 2, "2026-11-23"),
    "3": seanceV1("grade", 113, 10, 8, 3000, 3, "2026-11-24"),
    "4": seanceV1("grade", 114, 10, 8, 100, 4, "2026-11-25")}});
  const q = PARCOURS.normaliser(p);
  assert.deepEqual(PARCOURS.historique(q).map(s => [s.id, s.etape]), [[100, 115], [3000, 114], [5000, 102], [9000, 101]]);
  assert.deepEqual(Object.values(q.seances).map(s => s[11]), [1, 2, 3, 4]);
  assert.equal(q.etapeFlash, 15, "le dernier passage (ancien 114 → 115) : la 2e étape du 14e kyu, la marche (113) d'avant comptée");
  const autre = PARCOURS.normaliser(v1({seances: {"1": seanceV1("grade", 101, 10, 10, 7000, 1)}}));
  assert.equal(json(PARCOURS.fusionner(q, autre)), json(PARCOURS.fusionner(autre, q)));
});

test("ancien moteur, l'époque : une restauration par le professeur (époque plus haute) gagne en bloc contre une vieille case de version 1, comme avant", () => {
  const restaure = {...PARCOURS.creer(), epoque: 3};
  assert.equal(PARCOURS.fusionner(restaure, RANIA).etapeFlash, undefined);
  assert.equal(PARCOURS.fusionner(RANIA, restaure).etapeFlash, undefined);
  // Une version 1 restaurée (« Revenir à… » une version d'avant ce lot) : convertie à la lecture, son époque gagne.
  const v1Restauree = {...JSON.parse(json(RANIA)), epoque: 4};
  const f = PARCOURS.fusionner(neuf, v1Restauree);
  assert.deepEqual([f.epoque, f.etapeFlash], [4, 22], "la version restaurée, convertie");
});

// ------------------------------------------------------------- les cases de l'appareil

const memoire = () => {
  const m = new Map();
  return {m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k),
    get length() { return m.size; }, key: i => [...m.keys()][i]};
};

test("la case de l'appareil : l'ancienne clé est lue sans être touchée ; à chaque écriture la fusion va dans la nouvelle, l'ancienne reste telle quelle (relecture Codex du 29/11/2026)", () => {
  const st = memoire();
  st.setItem("mathsgo-anzan-parcours", json(RANIA));
  const lu = PARCOURS.charger(st, "");
  assert.equal(lu.etapeFlash, 22);
  assert.equal(st.getItem("mathsgo-anzan-parcours"), json(RANIA), "lire n'écrit rien (l'élève venu de son espace lit sans déplacer)");
  assert.equal(st.getItem("mathsgo-anzan-parcours_v3"), null);
  // Un onglet resté sur l'ancien moteur écrit encore l'ancienne case entre la lecture et l'écriture : rien ne se perd.
  const ancienne = JSON.parse(json(RANIA));
  ancienne.seances["99"] = seanceV1("grade", 122, 10, 9, 700001, ordreMax(ancienne) + 1, "2026-11-29");
  st.setItem("mathsgo-anzan-parcours", json(ancienne));
  const range = PARCOURS.sauver(st, lu, "");
  assert.deepEqual([range.version, range.etapeFlash], [3, 23], "sauver rend ce qu'il a rangé : la fusion, le passage d'avant converti");
  assert.equal(json(JSON.parse(st.getItem("mathsgo-anzan-parcours_v3"))), json(range));
  assert.ok(Object.values(range.seances).some(s => s[10] === 700001 && s[6] === 123));
  assert.equal(st.getItem("mathsgo-anzan-parcours"), json(ancienne), "l'ancienne case reste : on ne la retire pas (pas de verrou entre deux onglets)");
  // L'écriture de l'onglet d'avant tombe JUSTE APRÈS l'écriture neuve (la fenêtre que Codex a ouverte) : elle n'est pas
  // perdue, la lecture suivante la reprend.
  const encore = JSON.parse(json(ancienne));
  encore.seances["100"] = seanceV1("grade", 123, 10, 9, 700002, ordreMax(encore) + 1, "2026-11-29");
  st.setItem("mathsgo-anzan-parcours", json(encore));
  const relu = PARCOURS.charger(st, "");
  assert.equal(relu.etapeFlash, 24, "l'ancien 123 (le nouveau 124) est là");
  // Relue à chaque fois, l'ancienne case ne compte rien deux fois.
  assert.equal(json(PARCOURS.charger(st, "")), json(relu));
  assert.equal(json(PARCOURS.sauver(st, relu, "")), json(relu));
  assert.equal(PARCOURS.sauver(null, relu, ""), null, "sans stockage : rien de rangé");
});

test("la case de l'appareil : une époque abîmée dans l'ancienne case (1 000 001) ne vide pas la case saine ; une époque plus basse (avant une restauration) perd en bloc", () => {
  const st = memoire();
  const saine = {...PARCOURS.normaliser(RANIA), epoque: 1};
  st.setItem("mathsgo-anzan-parcours_v3", json(saine));
  st.setItem("mathsgo-anzan-parcours", json({version: 1, epoque: 1000001, reglages: {}, seances: {}}));
  const lu = PARCOURS.charger(st, "");
  assert.deepEqual([lu.epoque, lu.etapeFlash, Object.keys(lu.seances).length], [1, 22, Object.keys(RANIA.seances).length], "rien de la case saine ne part");
  assert.equal(PARCOURS.sauver(st, lu, "").etapeFlash, 22);
  // L'ancienne case d'avant une restauration (époque 0 < 1) : elle perd en bloc, comme entre deux appareils.
  const avant = JSON.parse(json(RANIA));
  avant.seances["99"] = seanceV1("grade", 122, 10, 9, 700003, ordreMax(avant) + 1);
  st.setItem("mathsgo-anzan-parcours", json(avant));
  assert.equal(PARCOURS.charger(st, "").etapeFlash, 22);
});

test("la case de l'appareil : c'est la CLÉ qui dit la version — la nouvelle case n'est jamais convertie, l'ancienne toujours", () => {
  const st = memoire();
  st.setItem("mathsgo-anzan-parcours_v3", json({...PARCOURS.pourServeur(PARCOURS.normaliser(RANIA)), version: 1}));
  assert.equal(PARCOURS.charger(st, "").etapeFlash, 22, "une version 1 écrite dans la nouvelle case (impossible, ou abîmée) n'est pas convertie une 2e fois");
  const st2 = memoire();
  st2.setItem("mathsgo-anzan-parcours", json({...RANIA, version: 2}));
  assert.equal(PARCOURS.charger(st2, "").etapeFlash, 22, "l'ancienne case est de la version 1 quoi qu'elle dise");
  // La clé de la version 2 n'est pas une « mémoire » pour l'ancien flash_anzan_suivi.js (son motif, gardé tel quel) :
  // une page d'avant restée en cache ne peut pas la prendre pour une mémoire orpheline et l'effacer.
  const suivi = readFileSync(new URL("../outils/calcul_mental/flash_anzan_suivi.js", import.meta.url), "utf8");
  assert.ok(suivi.includes('new RegExp("^" + (P.PREFIXE_MEMOIRE || "mathsgo-anzan-") + "[a-z0-9-]+:([0-9a-f]{" + P.LONGUEUR_EMPREINTE + "})$")') && PARCOURS.PREFIXE_MEMOIRE === undefined,
    "le motif des mémoires est resté celui de l'ancien moteur");
  const motif = new RegExp("^mathsgo-anzan-[a-z0-9-]+:([0-9a-f]{" + PARCOURS.LONGUEUR_EMPREINTE + "})$");
  const empreinte = "0".repeat(PARCOURS.LONGUEUR_EMPREINTE);
  assert.equal(motif.test(`mathsgo-anzan-parcours_v3:${empreinte}`), false);
  assert.equal(motif.test(`mathsgo-anzan-parcours:${empreinte}`), true, "(l'ancienne clé, elle, l'était)");
  assert.equal(motif.test(`mathsgo-anzan-parcours-v2:${empreinte}`), true, "(la clé du premier lot l'aurait été)");
});

test("« Effacer mon historique » : une case vide d'une époque plus haute ; un onglet resté sur l'ancien moteur qui réécrit ensuite toute son ancienne case ne fait rien revenir", () => {
  const st = memoire();
  st.setItem("mathsgo-anzan-parcours", json(RANIA));
  st.setItem("mathsgo-anzan-parcours_v3", json(PARCOURS.sauver(memoire(), PARCOURS.normaliser(RANIA), "")));
  assert.equal(PARCOURS.effacer(st, ""), true);
  assert.equal(st.getItem("mathsgo-anzan-parcours"), null, "l'ancienne case est retirée");
  assert.deepEqual(JSON.parse(st.getItem("mathsgo-anzan-parcours_v3")), {version: 3, epoque: 1, reglages: {}, seances: {}});
  assert.equal(PARCOURS.estVide(PARCOURS.charger(st, "")), true);
  // L'onglet d'avant, au 9e calcul d'une étape, écrit son 10e calcul : toute son ancienne case revient sous l'ancienne clé.
  const relance = JSON.parse(json(RANIA));
  relance.seances["99"] = seanceV1("grade", 122, 10, 9, 700004, ordreMax(relance) + 1, "2026-11-29");
  st.setItem("mathsgo-anzan-parcours", json(relance));
  const apres = PARCOURS.charger(st, "");
  assert.equal(PARCOURS.estVide(apres), true, "rien ne revient : l'ancienne case a une époque plus basse");
  assert.equal(apres.etapeFlash, undefined);
  // Une case à code est retirée (son époque est celle du serveur), les deux clés.
  const sc = memoire();
  sc.setItem("mathsgo-anzan-sel", "0123456789abcdef0123456789abcdef");
  sc.setItem(PARCOURS.cleStockage("ABCDEF", sc), json(PARCOURS.creer()));
  sc.setItem(PARCOURS.cleStockage("ABCDEF", sc, PARCOURS.CLE_STOCKAGE_VERSION_1), json(RANIA));
  PARCOURS.effacer(sc, "ABCDEF");
  assert.deepEqual([...sc.m.keys()], ["mathsgo-anzan-sel"]);
});

test("la case d'un code : la même chose sous l'empreinte du code ; lire n'écrit pas même le sel ; une écriture ratée (appareil plein) ne perd rien ; la purge des 90 jours prend les deux", () => {
  const vierge = memoire();
  assert.equal(json(PARCOURS.charger(vierge, "ABCDEF")), json(PARCOURS.creer()));
  assert.equal(vierge.m.size, 0, "un appareil vierge le reste : charger ne crée pas le sel (relecture Codex)");
  const st = memoire();
  const vieille = PARCOURS.cleStockage("ABCDEF", st, PARCOURS.CLE_STOCKAGE_VERSION_1);
  const neuve = PARCOURS.cleStockage("ABCDEF", st);
  assert.match(vieille, /^mathsgo-anzan-parcours:[0-9a-f]+$/);
  assert.match(neuve, /^mathsgo-anzan-parcours_v3:[0-9a-f]+$/);
  assert.equal(vieille.split(":")[1], neuve.split(":")[1], "la même empreinte");
  st.setItem(vieille, json(RANIA));
  assert.equal(PARCOURS.charger(st, "ABCDEF").etapeFlash, 22);
  assert.equal(PARCOURS.charger(st, "ZZZZZZ").etapeFlash, undefined, "un autre code ne lit pas cette case");
  // Appareil plein : setItem lève une erreur.
  const plein = {getItem: st.getItem, removeItem: st.removeItem, setItem: () => { throw new Error("QuotaExceededError"); }};
  assert.equal(PARCOURS.sauver(plein, PARCOURS.charger(st, "ABCDEF"), "ABCDEF"), null);
  assert.equal(st.getItem(vieille), json(RANIA), "l'ancienne case reste : rien ne se perd");
  // La purge : la case d'un code que personne n'a ouverte depuis 90 jours part, ancienne clé comprise.
  PARCOURS.sauverSync(st, "ABCDEF", {revision: 3, dirty: false, maj: 1000});
  st.setItem(neuve, json(PARCOURS.creer()));
  assert.equal(PARCOURS.purger(st, {maintenant: 1000 + PARCOURS.DUREE_CONSERVATION_MS + 1}), 1);
  assert.equal(st.getItem(vieille), null);
  assert.equal(st.getItem(neuve), null);
});

// ------------------------------------------------------------- une page d'avant qui reçoit un fichier d'aujourd'hui

test("cache mixte : une page d'avant les dan de la Colonne (?v= plus ancien que 20261226) qui reçoit un fichier d'aujourd'hui le voit refuser de se charger ; la page du jour, la page prof et Node le chargent", async () => {
  const vm = await import("node:vm");
  const fichiers = ["flash_anzan_core.js", "flash_anzan_parcours.js", "flash_anzan_suivi.js"];
  const charger = (fichier, src) => {
    const texte = readFileSync(new URL(`../outils/calcul_mental/${fichier}`, import.meta.url), "utf8");
    const ctx = {document: src === null ? undefined : {currentScript: {src}}, console};
    ctx.globalThis = ctx;
    vm.createContext(ctx);
    vm.runInContext(texte, ctx);
    return ctx;
  };
  for (const fichier of fichiers) {
    for (const ancienne of ["20261123-1", "20261122-1", "20261111-2", "20261129-1", "20261225-9"]) {
      assert.throws(() => charger(fichier, `https://mathsgo.re/outils/calcul_mental/${fichier}?v=${ancienne}`), /page d'avant les dan/,
        `${fichier} appelé par une page d'avant (?v=${ancienne})`);
    }
    for (const bonne of [`?v=20261226-1`, `?v=20270101-3`, `?v=0a1b2c3d4e`, `?v=2026112312`, ""]) {
      assert.doesNotThrow(() => charger(fichier, `https://suivi.mathsgo.re/prof/${fichier}${bonne}`), `${fichier}${bonne}`);
    }
    assert.doesNotThrow(() => charger(fichier, null), `${fichier} sans document`);
  }
  // La page du jour appelle les trois fichiers par une adresse du jour.
  const page = readFileSync(new URL("../outils/calcul_mental/flash_anzan.html", import.meta.url), "utf8");
  for (const fichier of fichiers) {
    const v = new RegExp(`${fichier.replace(".", "\\.")}\\?v=(\\d{8})-\\d+`).exec(page);
    assert.ok(v && v[1] >= "20261226", `${fichier} : la page l'appelle par une adresse d'après les dan`);
  }
});

// ------------------------------------------------------------- la page sous un code (le client), avec le serveur

// Un client sous le code ABCDEF, un appareil (`st`) et un faux serveur. `aJour` : le serveur répond « version_min »
// (lib/applis.php après le FTP) ; sinon c'est un serveur d'avant le FTP.
function client(st, {distant = null, aJour = true} = {}) {
  const onglet = new Map([["mathsgo-suivi-code", "ABCDEF"]]);
  const session = {getItem: k => (onglet.has(k) ? onglet.get(k) : null), setItem: (k, v) => onglet.set(k, String(v)), removeItem: k => onglet.delete(k)};
  const serveur = {distant, revision: distant ? 5 : 0, lectures: [], envois: []};
  const reponse = d => Promise.resolve({status: 200, json: () => Promise.resolve(d), headers: {get: () => null}});
  const fetch = (url, options) => {
    const corps = JSON.parse(options.body);
    if (/eleve\.php$/.test(url)) return reponse({ok: true, prenom: "Rania", classe: "405"});
    if (corps.lire) {
      serveur.lectures.push(corps);
      const annonce = aJour ? {version_min: 3} : {};
      return reponse(serveur.distant ? {ok: true, existe: true, parcours: serveur.distant, revision: serveur.revision, ...annonce} : {ok: true, existe: false, revision: 0, ...annonce});
    }
    serveur.envois.push(corps);
    serveur.distant = corps.parcours;
    serveur.revision += 1;
    return reponse({ok: true, revision: serveur.revision});
  };
  const c = PARCOURS.creerClient({stockage: () => st, stockageSession: () => session, fetch, horloge: {now: () => new Date("2026-11-29T10:00:00").getTime()}});
  return {c, serveur};
}
const attendre = ms => new Promise(resolve => setTimeout(resolve, ms));
const entrainement = (c, numero) => c.noterUneSeance({id: PARCOURS.idLibre(c.parcours, 0), mode: "entrainement", reglages: CORE.reglagesEtape(numero, "bip", 5), faits: 5, score: 4});

test("serveur d'avant le FTP (site publié trop tôt) : la page lit, voit qu'il ne protège pas la version 2, et n'envoie RIEN — tout reste sur l'appareil", async () => {
  const st = memoire();
  const {c, serveur} = client(st, {distant: RANIA, aJour: false});
  await c.demarrer();
  await attendre(20);
  entrainement(c, 123);
  await attendre(900);
  assert.equal(serveur.envois.length, 0, "rien n'est parti");
  assert.equal(serveur.distant, RANIA, "la ligne du serveur n'a pas bougé");
  assert.equal(c.sync.dirty, true, "le travail attend, marqué à envoyer");
  assert.equal(PARCOURS.historique(PARCOURS.charger(st, "ABCDEF")).length, 1, "et il est rangé sur l'appareil");
  // Le même client, un serveur à jour : la lecture du démarrage dit sa version, et l'envoi part.
  const st2 = memoire();
  const b = client(st2, {distant: RANIA});
  await b.c.demarrer();
  await attendre(20);
  assert.deepEqual(b.serveur.lectures.map(l => l.version), [3]);
  entrainement(b.c, 123);
  await attendre(900);
  assert.equal(b.serveur.envois.length, 1);
  assert.equal(b.serveur.envois[0].parcours.version, 3);
});

test("hors ligne au démarrage puis le réseau revient : l'envoi relit d'abord le serveur (il doit être à jour), puis part", async () => {
  let enPanne = true;
  const st2 = memoire();
  const onglet = new Map([["mathsgo-suivi-code", "ABCDEF"]]);
  const session = {getItem: k => (onglet.has(k) ? onglet.get(k) : null), setItem: (k, v) => onglet.set(k, String(v)), removeItem: k => onglet.delete(k)};
  const lectures = [];
  const envois = [];
  const reponse = (status, d) => Promise.resolve({status, json: () => Promise.resolve(d), headers: {get: () => null}});
  const fetch = (url, options) => {
    const corps = JSON.parse(options.body);
    if (/eleve\.php$/.test(url)) return reponse(200, {ok: true, prenom: "Rania", classe: "405"});
    if (enPanne) return Promise.resolve({status: 0, json: () => Promise.reject(new Error("réseau")), headers: {get: () => null}});
    if (corps.lire) { lectures.push(corps); return reponse(200, {ok: true, existe: true, parcours: RANIA, revision: 5, version_min: 3}); }
    envois.push(corps);
    return reponse(200, {ok: true, revision: 6});
  };
  const h = PARCOURS.creerClient({stockage: () => st2, stockageSession: () => session, fetch, horloge: {now: () => new Date("2026-11-29T10:00:00").getTime()}});
  await h.demarrer();
  await attendre(20);
  entrainement(h, 123);
  await attendre(900);
  assert.equal(envois.length, 0, "en panne : rien");
  // Le réseau revient : la relance (2 s) relit d'abord.
  enPanne = false;
  await attendre(2500);
  assert.ok(lectures.length >= 1, "le serveur a été relu avant d'envoyer");
  assert.equal(envois.length, 1, "puis l'envoi est parti");
  assert.deepEqual([envois[0].parcours.version, envois[0].parcours.etapeFlash], [3, 22], "la case de Rania convertie, avec l'entraînement");
  assert.equal(PARCOURS.historique(envois[0].parcours).length, Object.keys(RANIA.seances).length + 1);
});

test("sous un code, la fusion rangée n'est pas oubliée : l'onglet d'avant réussit l'ancien 122 après l'ouverture, la page le reprend, l'envoie, et ne le réécrit jamais par-dessus", async () => {
  const st = memoire();
  st.setItem("mathsgo-anzan-sel", "0123456789abcdef0123456789abcdef");
  const ancienneCle = PARCOURS.cleStockage("ABCDEF", st, PARCOURS.CLE_STOCKAGE_VERSION_1);
  st.setItem(ancienneCle, json(RANIA));
  const {c, serveur} = client(st, {distant: RANIA});
  await c.demarrer();
  await attendre(20);
  assert.equal(c.parcours.etapeFlash, 22);
  assert.equal(serveur.envois.length, 0, "la réouverture n'apporte rien au serveur : rien n'est renvoyé");
  // L'onglet resté sur l'ancien moteur réussit l'ancienne étape 122 (la nouvelle 123) : il l'écrit dans l'ancienne case.
  const vieux = JSON.parse(json(RANIA));
  vieux.seances["99"] = seanceV1("grade", 122, 10, 9, 800001, ordreMax(vieux) + 1, "2026-11-29");
  vieux.etapeFlash = 22;
  st.setItem(ancienneCle, json(vieux));
  entrainement(c, 124);
  assert.equal(c.parcours.etapeFlash, 23, "la page a repris ce que sauver a rangé");
  await attendre(900);
  assert.equal(serveur.envois.length, 1);
  assert.equal(serveur.envois[0].parcours.etapeFlash, 23, "et l'envoie");
  entrainement(c, 124);
  assert.equal(JSON.parse(st.getItem(PARCOURS.cleStockage("ABCDEF", st))).etapeFlash, 23, "le 2e entraînement ne réécrit pas le rang 22");
  await attendre(900);
  assert.equal(serveur.distant.etapeFlash, 23);
});

test("réouverture : un « à envoyer » levé par l'onglet d'avant (son envoi refusé) ne fait pas renvoyer une copie identique au serveur", async () => {
  const st = memoire();
  st.setItem("mathsgo-anzan-sel", "0123456789abcdef0123456789abcdef");
  const distant = PARCOURS.pourServeur(PARCOURS.normaliser(RANIA));
  st.setItem(PARCOURS.cleStockage("ABCDEF", st), json(distant));
  // L'état d'envoi, partagé avec l'ancien moteur : « dirty » levé par son envoi refusé.
  PARCOURS.sauverSync(st, "ABCDEF", {revision: 5, dirty: true, maj: new Date("2026-11-29T09:00:00").getTime()});
  const {c, serveur} = client(st, {distant});
  await c.demarrer();
  await attendre(900);
  assert.equal(serveur.envois.length, 0, "rien de neuf : rien ne part");
  assert.equal(c.sync.dirty, false);
});
