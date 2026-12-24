// Lot « sans répétition » (24/12/2026) : « Je tente » prend d'abord ce que
// l'élève n'a pas eu dans ses deux dernières séries de l'étoile. Une
// préférence : ni les sortes, ni la longueur, ni les faits par cœur ne
// changent, et rien n'est envoyé au serveur.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const PAGE = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");

// Un élève : `n` séries de suite, avec ou sans la mémoire des deux dernières.
const eleve = (cle, no, n, memoire = true) => {
  const series = [];
  for (let k = 0; k < n; k += 1) {
    const deja = memoire ? series.slice(-2).reverse().map(s => s.map(CORE.empreinteDeQuestion)) : [];
    series.push(CORE.genererTentative(cle, {graine: (no * 1000003 + k * 7368787 + 17) >>> 0, essai: k, base: no * 7919, deja}));
  }
  return series;
};
const part = (cle, memoire) => {
  let vues = 0;
  let toutes = 0;
  for (let no = 1; no <= 12; no += 1) {
    const s = eleve(cle, no, 3, memoire);
    [1, 2].forEach(k => {
      const avant = new Set(s[k - 1].map(CORE.empreinteDeQuestion));
      s[k].forEach(c => { toutes += 1; if (avant.has(CORE.empreinteDeQuestion(c))) vues += 1; });
    });
  }
  return 100 * vues / toutes;
};

test("« 8 et 10 » et « 10 et 8 » sont la même question, « 8 et 12 » non", () => {
  const e = (texte, reponse) => CORE.empreinteDeQuestion({texte, reponse});
  assert.equal(e("Le plus petit multiple commun de 8 et 10 : □", 40), e("Le plus petit multiple commun de 10 et 8 : □", 40));
  assert.equal(e("□/6 = 2/3", 4), e("2/3 = □/6", 4), "la même égalité, écrite à l'envers");
  assert.notEqual(e("□/6 = 2/3", 4), e("□/9 = 2/3", 6));
  assert.notEqual(e("Le plus petit multiple commun de 8 et 10 : □", 40), e("Le plus petit multiple commun de 8 et 12 : □", 24));
  assert.notEqual(e("8 − 3 = □", 5), e("3 + 8 = □", 11));
});

test("les étoiles qui se répétaient le plus : presque rien de la série d'avant", () => {
  [["M10-3", 2], ["A2-2", 12], ["M8-1", 8], ["F6-1", 25], ["M4-9", 5], ["X4-1", 5], ["M15-1", 10]].forEach(([cle, plafond]) => {
    const avant = part(cle, false);
    const apres = part(cle, true);
    assert.ok(avant >= 15, `${cle} sans mémoire : ${avant.toFixed(1)} %`);
    assert.ok(apres <= plafond, `${cle} avec mémoire : ${apres.toFixed(1)} %`);
  });
});

test("« Fractions égales : multiplier », douze questions : jamais une des deux dernières séries telle quelle", () => {
  for (let no = 1; no <= 25; no += 1) {
    const s = eleve("F6-1", no, 8).map(x => x.map(CORE.empreinteDeQuestion).sort().join());
    s.forEach((x, k) => assert.ok(!s.slice(Math.max(0, k - 2), k).includes(x), `élève ${no}, série ${k + 1}`));
  }
});

test("« × 25 seul », seize questions : elles reviennent, jamais la même série", () => {
  for (let no = 1; no <= 12; no += 1) {
    const s = eleve("M10-3", no, 8).map(x => x.map(CORE.empreinteDeQuestion));
    assert.equal(new Set([...s[0], ...s[1]]).size, 12, `élève ${no}`);
    assert.ok(s[2].some(e => s[0].includes(e) || s[1].includes(e)), `élève ${no}`);
    const series = s.map(x => x.slice().sort().join());
    assert.equal(new Set(series).size, 8, `élève ${no} : une série repasse telle quelle`);
  }
});

test("la longueur ne bouge pas, même avec six paires (« Revenir au départ »)", () => {
  ["P6-2", "M15-1", "T1-2", "M1-9", "A2-2", "G1-3"].forEach(cle => {
    for (let no = 1; no <= 12; no += 1) {
      const avec = eleve(cle, no, 5).map(s => s.length);
      const sans = eleve(cle, no, 5, false).map(s => s.length);
      assert.deepEqual(avec, sans, `${cle}, élève ${no}`);
    }
  });
});

test("par cœur et problèmes : rien ne change ; sans mémoire ou avec une mémoire abîmée, le hasard d'avant", () => {
  const texte = (cle, plus) => CORE.genererTentative(cle, Object.assign({graine: 77, essai: 1, base: 5}, plus)).map(c => c.texte);
  ["A1-4", "O3-1"].forEach(cle => {
    const deja = [CORE.genererTentative(cle, {graine: 77, essai: 1, base: 5}).map(CORE.empreinteDeQuestion)];
    assert.deepEqual(texte(cle, {deja}), texte(cle, {}), cle);
  });
  [undefined, null, [], "x", {}, [null, 3], [["zzz", null, 4], []]].forEach(deja => assert.deepEqual(texte("M10-3", {deja}), texte("M10-3", {}), JSON.stringify(deja)));
});

test("un calcul du jour : les nombres changent, jamais la sorte ni le cas ; le lendemain d'un raté aussi", () => {
  const E = CORE.empreinteDeQuestion;
  let revus = 0;
  let sans = 0;
  let tous = 0;
  ["M10-3", "M15-1", "A2-1", "M7-1", "P4-4", "F6-1", "D5-1", "R4-1"].forEach(cle => {
    for (let no = 1; no <= 8; no += 1) {
      const quand = {jour: "2027-01-12", empreinte: no * 7919, compteur: no};
      const avant = CORE.calculDeRetour(cle, quand);
      const apres = CORE.calculDeRetour(cle, {...quand, deja: [[E(avant)]]});
      assert.equal(CORE.numeroDeRetour(apres), CORE.numeroDeRetour(avant), cle);
      assert.equal(apres.forme, avant.forme, cle);
      tous += 1;
      if (E(apres) === E(avant)) revus += 1;
      const sorte = CORE.numeroDeRetour(avant);
      const rate = CORE.calculDeRetour(cle, {...quand, sorte});
      const repris = CORE.calculDeRetour(cle, {...quand, sorte, deja: [[E(rate)]]});
      assert.equal(CORE.numeroDeRetour(repris), CORE.numeroDeRetour(rate), cle);
      if (E(repris) === E(rate)) sans += 1;
    }
  });
  assert.ok(revus <= 2 && sans <= 2, `${revus} et ${sans} revus sur ${tous}`);
});

test("le premier retour après « Je tente » : trois sortes, d'autres nombres ; les mêmes pour la même mémoire", () => {
  const E = CORE.empreinteDeQuestion;
  ["M10-3", "P4-4", "M7-1", "M15-1"].forEach(cle => {
    for (let no = 1; no <= 6; no += 1) {
      const veille = CORE.genererTentative(cle, {graine: no * 911}).map(E);
      const poses = CORE.premierRetour(cle, no * 31, {nombre: 3, deja: [veille]});
      assert.equal(poses.length, CORE.premierRetour(cle, no * 31, {nombre: 3}).length, cle);
      assert.deepEqual(CORE.premierRetour(cle, no * 31, {nombre: 3, deja: [veille]}).map(c => c.texte), poses.map(c => c.texte), cle);
      if (cle !== "M15-1") assert.ok(poses.filter(c => veille.includes(E(c))).length <= 0, `${cle}, élève ${no}`);
    }
  });
});

test("un retour par cœur ne change pas : un fait doit pouvoir revenir", () => {
  const quand = {jour: "2027-01-12", empreinte: 5, compteur: 2};
  const avant = CORE.calculDeRetour("A1-4", quand);
  assert.equal(CORE.calculDeRetour("A1-4", {...quand, deja: [[CORE.empreinteDeQuestion(avant)]]}).texte, avant.texte);
});

// Les fonctions de la page, sur un appareil simulé.
const page = () => {
  const debut = PAGE.indexOf("const CLE_VUES");
  const code = PAGE.slice(debut, PAGE.indexOf("// Lot V2c « retours et J'apprends » (01/12/2026, règle 22)", debut));
  const appareil = {contenu: null, plein: false, code: "ALICE", jour: "2027-01-12", ecritures: 0};
  const contexte = vm.createContext({CORE, MODE_PROF: false, jourCourant: () => appareil.jour, cleDe: (m, n) => `${m}-${n}`, codeDuStockage: () => appareil.code,
    lireAppareil: () => { try { const lu = JSON.parse(appareil.contenu || "null"); return lu && typeof lu === "object" && !Array.isArray(lu) ? lu : {}; } catch (_) { return {}; } },
    ecrireAppareil: (_, v) => { if (!appareil.plein) { appareil.contenu = JSON.stringify(v); appareil.ecritures += 1; } }});
  vm.runInContext(`${code}\nObject.assign(this, {questionsVues, noterQuestionVue, vuesAvant});`, contexte);
  const jouer = (cle, graine, combien = 99) => {
    const [module, niveau] = cle.split("-");
    const deja = contexte.questionsVues(cle);
    const calculs = CORE.genererTentative(cle, {graine, essai: 0, base: 1, deja});
    const serie = {genre: "tente", module, niveau: Number(niveau), deja, reponses: []};
    calculs.slice(0, combien).forEach(calcul => { serie.reponses.push({calcul}); contexte.noterQuestionVue(serie, calcul); });
    return calculs.map(CORE.empreinteDeQuestion);
  };
  return {appareil, contexte, jouer, vues: cle => JSON.parse(JSON.stringify(contexte.questionsVues(cle)))};
};

test("la page garde les deux dernières séries, seulement les questions répondues", () => {
  const p = page();
  const a = p.jouer("M10-3", 1);
  assert.deepEqual(p.vues("M10-3"), [a]);
  const b = p.jouer("M10-3", 2);
  assert.deepEqual(p.vues("M10-3"), [b, a]);
  assert.equal(new Set([...a, ...b]).size, 12);
  const c = p.jouer("M10-3", 3, 2);
  assert.deepEqual(p.vues("M10-3"), [c.slice(0, 2), b]);
});

test("les calculs du jour sont gardés avec leur jour : ceux de la journée ne changent pas la journée", () => {
  const p = page();
  const calcul = CORE.calculDeRetour("M10-3", {jour: "2027-01-12", empreinte: 4, compteur: 1});
  const e = CORE.empreinteDeQuestion(calcul);
  const tente = p.jouer("M10-3", 1);
  p.contexte.noterQuestionVue({genre: "jour", reponses: []}, calcul);
  const avant = jour => JSON.parse(JSON.stringify(p.contexte.vuesAvant("M10-3", jour)));
  assert.deepEqual(avant("2027-01-12"), [[], tente]);
  assert.deepEqual(avant("2027-01-13"), [[e], tente]);
  for (let i = 0; i < 12; i += 1) p.contexte.noterQuestionVue({genre: "jour", reponses: []}, calcul);
  assert.equal(avant("2027-01-13")[0].length, 8);
  assert.deepEqual(p.vues("M10-3"), [tente]);
});

test("deux élèves sur le même appareil ne se mélangent pas ; appareil plein ou mémoire abîmée : la série se joue", () => {
  const p = page();
  const a = p.jouer("M10-3", 1);
  p.appareil.code = "BILAL";
  assert.deepEqual(p.vues("M10-3"), []);
  assert.deepEqual(p.jouer("M10-3", 1), a);
  p.jouer("M10-3", 2);
  p.appareil.code = "ALICE";
  assert.deepEqual(p.vues("M10-3"), [a]);
  p.appareil.plein = true;
  assert.equal(p.jouer("M10-3", 5).length, 6);
  p.appareil.plein = false;
  ["{", "3", "[1]", '{"ALICE":4}', '{"ALICE":[1]}', '{"ALICE":{"M10-3":"x"}}', '{"ALICE":{"M10-3":[1,null]}}', '{"ALICE":{"M10-3":{"t":[1,null,["a",2]],"r":[4,["x"],[1,2]]}}}'].forEach(abime => {
    p.appareil.contenu = abime;
    assert.equal(p.jouer("M10-3", 6).length, 6, abime);
    assert.equal(p.vues("M10-3")[0].length, 6, abime);
  });
});

test("la mémoire reste petite : trente étoiles par élève, quarante élèves", () => {
  const p = page();
  const cles = CORE.ORDRE.filter(cle => { const t = CORE.niveauDe(cle); return t.module.construit && t.niveau.type !== "F" && !CORE.estProblemes(cle); }).slice(0, 34);
  cles.forEach((cle, i) => p.jouer(cle, i + 1));
  const alice = JSON.parse(p.appareil.contenu).ALICE;
  assert.deepEqual(Object.keys(alice), cles.slice(4));
  assert.ok(p.appareil.contenu.length < 5000, `${p.appareil.contenu.length} caractères`);
  for (let i = 0; i < 45; i += 1) { p.appareil.code = `ELEVE${i}`; p.jouer("M10-3", i, 1); }
  assert.equal(Object.keys(JSON.parse(p.appareil.contenu)).length, 40);
});

test("par cœur, problèmes, professeur : rien n'est écrit", () => {
  const p = page();
  p.jouer("A1-4", 1);
  p.jouer("O3-1", 1);
  p.contexte.MODE_PROF = true;
  p.jouer("M10-3", 1);
  assert.equal(p.appareil.ecritures, 0);
});
