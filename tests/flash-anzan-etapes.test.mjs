// Anzan, barème révisé (22/11/2026) : les gestes du boulier, les étapes des
// grades et leurs tirages. Trois sortes de preuves, écrites SANS se servir
// des règles du moteur (PROFILS) pour dire ce qui est juste :
//  1. le modèle des gestes est celui du barème (preuves/soroban.py) : mêmes
//     gestes que le Python sur 600 calculs, mêmes comptes que resultats.txt,
//     et mêmes gestes qu'un boulier simulé boule par boule ;
//  2. chaque étape tient ce qu'elle annonce : des milliers de tirages, le
//     geste annoncé dans chaque calcul, aucun geste plus difficile — les
//     retenues sont recomptées par l'addition posée, pas par le moteur ;
//  3. le hasard reste du hasard : un tirage « libre » ne force rien, il
//     écarte seulement les séries extrêmes.

import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/flash_anzan_core.js");

const PASSAGES = 300; // 3 000 calculs par étape
const terme = (signe, valeur) => ({signe, valeur});
const plus = valeurs => valeurs.map(v => terme(v < 0 ? -1 : 1, Math.abs(v)));
const ecrire = c => c.termes.map((t, i) => `${t.signe < 0 ? "− " : (i ? "+ " : "")}${t.valeur}`).join(" ");
const codes = c => CORE.gestes(c.termes).parTerme.map(ev => ev.map(e => e[0]));
const aPlat = c => codes(c).flat();
const compte = (liste, ...lesquels) => liste.filter(x => lesquels.includes(x)).length;
const etapeDe = code => CORE.ETAPES.find(e => e.code === code);
const chiffre = (n, p) => Math.floor(n / 10 ** p) % 10;

// ---- Le boulier, boule par boule (une tige = une boule de 5, quatre de 1) ----
// Écrit à part du moteur : « direct » = les boules à pousser sont là.
function boulier(termes) {
  const tiges = Array.from({length: 16}, () => ({cinq: 0, uns: 0}));
  const valeur = t => 5 * t.cinq + t.uns;
  const poser = (t, v) => { t.cinq = v >= 5 ? 1 : 0; t.uns = v % 5; };
  const pousse = (t, d) => (d >= 5 ? t.cinq === 0 : true) && t.uns + (d % 5) <= 4; // d boules à monter
  const retire = (t, d) => (d >= 5 ? t.cinq === 1 : true) && t.uns >= d % 5; // d boules à descendre
  const parTerme = [];
  let total = 0;
  for (const {signe, valeur: v} of termes) {
    total += signe * v;
    if (total < 0) return null;
    const ev = [];
    const texte = String(v);
    [...texte].forEach((car, i) => {
      let d = Number(car);
      if (!d) return;
      let p = texte.length - 1 - i;
      let report = false;
      for (;;) {
        const t = tiges[p];
        const a = valeur(t);
        if (signe > 0) {
          if (a + d <= 9) { ev.push((report ? "r" : "") + (pousse(t, d) ? "D" : "P")); poser(t, a + d); break; }
          if (report) { ev.push("CASC"); poser(t, 0); }
          else { ev.push(retire(t, 10 - d) ? "R" : "RC"); poser(t, a + d - 10); }
        } else {
          if (a >= d) { ev.push(report ? (retire(t, d) ? "ed" : "ep") : (retire(t, d) ? "d" : "p")); poser(t, a - d); break; }
          if (report) { ev.push("casc"); poser(t, 9); }
          else { ev.push(pousse(t, 10 - d) ? "E" : "EC"); poser(t, a + 10 - d); }
        }
        p += 1; d = 1; report = true;
      }
    });
    parTerme.push(ev);
  }
  return {total, parTerme};
}

// ---- L'addition et la soustraction POSÉES (rien du boulier) ----
// Les retenues d'un calcul, comptées colonne par colonne : {retenues,
// emprunts, cascades, tiges des retenues, tiges des emprunts}.
function pose(termes) {
  let total = 0;
  const r = {retenues: 0, emprunts: 0, cascades: 0, cascadesMoins: 0, tigesRetenue: new Set(), tigesEmprunt: new Set()};
  for (const {signe, valeur} of termes) {
    let passe = 0;
    for (let p = 0; p < 14; p += 1) {
      const a = chiffre(total, p);
      const d = chiffre(valeur, p);
      if (signe > 0) {
        const somme = a + d + passe;
        if (somme >= 10) {
          r.retenues += 1;
          if (a + d >= 10) r.tigesRetenue.add(p); else r.cascades += 1;
        }
        passe = somme >= 10 ? 1 : 0;
      } else {
        const reste = a - d - passe;
        if (reste < 0) {
          r.emprunts += 1;
          if (a - d < 0) r.tigesEmprunt.add(p); else r.cascadesMoins += 1;
        }
        passe = reste < 0 ? 1 : 0;
      }
    }
    total += signe * valeur;
  }
  return r;
}
const tiges = ensemble => [...ensemble].sort().join("");

// ---------------------------------------------------------------- le modèle

test("les gestes sont ceux du modèle du barème : 600 calculs comparés à preuves/soroban.py", () => {
  const reference = JSON.parse(fs.readFileSync(new URL("./flash-anzan-gestes-reference.json", import.meta.url), "utf8"));
  assert.equal(reference.length, 600);
  let refuses = 0;
  reference.forEach(({t, g, s}) => {
    const obtenu = CORE.gestes(plus(t));
    if (g === null) { refuses += 1; assert.equal(obtenu, null, `${t.join(" ")} : le total passe sous zéro`); return; }
    assert.equal(obtenu.total, s);
    assert.deepEqual(obtenu.parTerme.map(ev => ev.map(([code, p]) => `${code}${p}`).join(" ")), g, t.join(" "));
  });
  assert.ok(refuses > 50 && refuses < 300, "la référence contient des calculs refusés et des calculs gardés");
});

test("les gestes sont ceux d'un boulier simulé boule par boule (20 000 calculs, + et −, 1 à 6 chiffres)", () => {
  const rng = CORE.mulberry32(20261122);
  let compares = 0;
  for (let k = 0; k < 20000; k += 1) {
    const largeur = 1 + Math.floor(rng() * 6);
    const combien = 2 + Math.floor(rng() * 9);
    const termes = Array.from({length: combien}, (_, i) => terme(i > 0 && rng() < 0.4 ? -1 : 1, CORE.nombreDeChiffres(rng, largeur)));
    const attendu = boulier(termes);
    const obtenu = CORE.gestes(termes);
    if (!attendu) { assert.equal(obtenu, null); continue; }
    compares += 1;
    assert.deepEqual(obtenu.parTerme.map(ev => ev.map(e => e[0])), attendu.parTerme, ecrire({termes}));
    // … et les retenues sont celles de l'opération posée.
    const a = CORE.analyser(termes);
    const p = pose(termes);
    assert.equal(a.retenues, p.retenues, ecrire({termes}));
    assert.equal(a.emprunts, p.emprunts, ecrire({termes}));
    assert.equal(a.n.CASC, p.cascades);
    assert.equal(a.n.casc, p.cascadesMoins);
    assert.equal(a.tigesRetenue, tiges(p.tigesRetenue));
    assert.equal(a.tigesEmprunt, tiges(p.tigesEmprunt));
  }
  assert.ok(compares > 8000);
});

test("quelques gestes du barème, un par un", () => {
  const g = (...valeurs) => codes({termes: plus(valeurs)}).map(ev => ev.join(" ")).join(" | ");
  assert.equal(g(2, 5), "D | D", "2 + 5 : direct");
  assert.equal(g(6, 3), "D | D", "6 + 3 : direct");
  assert.equal(g(4, 3), "D | P", "4 + 3 : complément à 5 (+5, −2)");
  assert.equal(g(8, 4), "D | R rD", "8 + 4 : retenue (+10, −6)");
  assert.equal(g(7, 6), "D | RC rD", "7 + 6 : retenue avec complément à 5 (+10, puis −4 = −5 + 1)");
  assert.equal(g(8, -2), "D | d", "8 − 2 : direct");
  assert.equal(g(7, -3), "D | p", "7 − 3 : complément à 5 (−5, +2)");
  assert.equal(g(13, -4), "D D | E ed", "13 − 4 : emprunt");
  assert.equal(g(13, -6), "D D | EC ed", "13 − 6 : emprunt avec complément à 5");
  assert.equal(g(67, 35), "D D | D R CASC rD", "67 + 35 : la retenue arrive sur une tige à 9");
  assert.equal(g(302, -108), "D D | d E casc ed", "302 − 108 : l'emprunt arrive sur une tige à 0");
  assert.equal(CORE.gestes(plus([3, -5])), null, "le total ne passe jamais sous zéro");
});

// Tous les calculs d'un format : `largeurs` (1 ou 2 chiffres), `signes` (les
// suites de signes à essayer). Sert à recompter resultats.txt.
function* tousLesCalculs(largeurs, signes) {
  const bornes = largeurs.map(l => [10 ** (l - 1), 10 ** l - 1]);
  const valeurs = largeurs.map((_, i) => bornes[i][0]);
  for (;;) {
    for (const s of signes) yield valeurs.map((v, i) => terme(s[i], v));
    let i = valeurs.length - 1;
    while (i >= 0 && valeurs[i] === bornes[i][1]) { valeurs[i] = bornes[i][0]; i -= 1; }
    if (i < 0) return;
    valeurs[i] += 1;
  }
}
const PLUS = k => [Array.from({length: k}, () => 1)];
const LIBRES3 = [[1, 1, -1], [1, -1, 1], [1, -1, -1]]; // au moins un nombre enlevé
function combien(largeurs, signes, garde) {
  let n = 0;
  for (const termes of tousLesCalculs(largeurs, signes)) {
    const a = CORE.analyser(termes);
    if (a && a.total >= 1 && garde(a)) n += 1;
  }
  return n;
}

test("le modèle redonne les comptes du barème (preuves/resultats.txt), calcul par calcul", () => {
  const P = CORE.PROFILS;
  const U = k => Array.from({length: k}, () => 1);
  // Le Flash
  assert.equal(combien(U(2), PLUS(2), P.direct2.ok), 26, "F01 : 2 nombres, gestes directs");
  assert.equal(combien(U(3), PLUS(3), P.direct3.ok), 34, "F02 : 3 nombres, gestes directs");
  assert.equal(CORE.DIX.complements.length, 10, "F03 : il existe exactement dix compléments à 5");
  assert.equal(combien(U(3), PLUS(3), a => P.complement2e.ok(a) || P.complement3e.ok(a)), 50, "F04 : un complément à 5, le reste direct");
  assert.equal(combien(U(2), PLUS(2), P.retenue2.ok), 35, "F05 : une retenue");
  assert.equal(combien(U(3), PLUS(3), a => P.retenue2e.ok(a) || P.retenue3e.ok(a)), 355, "F06 : une retenue, le reste direct");
  assert.equal(CORE.DIX.retenues.length, 10, "F07 : il existe exactement dix retenues avec complément à 5");
  assert.equal(combien(U(3), PLUS(3), P.uneRetenue3.ok), 415, "F08 : une retenue, autres gestes directs ou compléments à 5");
  assert.equal(combien(U(3), PLUS(3), P.uneRetenueComplement3.ok), 110, "F08 : une retenue avec complément à 5");
  assert.equal(combien(U(4), PLUS(4), P.uneRetenue4.ok), 2910, "F09 : 4 nombres, exactement une retenue");
  assert.equal(combien(U(5), PLUS(5), P.deuxRetenues5.ok), 35487, "F10 : 5 nombres, exactement deux retenues");
  assert.equal(combien([2, 1], PLUS(2), P.deuxUnSans.ok), 405, "F17 : 2 chiffres + 1 chiffre sans retenue");
  assert.equal(combien([2, 1], PLUS(2), P.deuxUnAvec.ok), 360, "F18 : une retenue vers les dizaines");
  assert.equal(combien([2, 2], PLUS(2), P.aucune22.ok), 1980, "2 × 2 chiffres : sans retenue");
  assert.equal(combien([2, 2], PLUS(2), P.unites22.ok), 1260, "2 × 2 chiffres : retenue des unités");
  assert.equal(combien([2, 2], PLUS(2), P.centaine22.ok), 2466, "2 × 2 chiffres : passage à la centaine (2 475 au barème, moins les 9 qui font 100 pile)");
  assert.equal(combien([2, 2], PLUS(2), P.double22.ok), 2025, "2 × 2 chiffres : double retenue");
  assert.equal(combien([2, 2], PLUS(2), P.cascade22.ok), 360, "2 × 2 chiffres : cascade");
  assert.equal(1980 + 1260 + 2475 + 2025 + 360, 90 * 90, "les cinq profils se partagent TOUS les couples de nombres de 2 chiffres");
  // La Colonne
  assert.equal(combien(U(3), LIBRES3, P.cDirect.ok), 363, "C01 : gestes directs, au moins un −");
  assert.equal(combien(U(3), LIBRES3, P.cComplementPlus.ok), 50, "C02 : un complément à 5 en +");
  assert.equal(combien(U(3), LIBRES3, P.cComplementMoins.ok), 100, "C02 : un complément à 5 en −");
  assert.equal(combien(U(3), [[1, 1, -1]], P.cRetenuePuisEmprunt.ok), 195, "C05 : une retenue puis un emprunt");
  assert.equal(combien(U(3), LIBRES3, a => a.n.EC === 1), 60, "C06 : un emprunt avec complément à 5 (le compte du barème, retenue combinée ou non)");
  assert.equal(combien(U(3), LIBRES3, P.cEmpruntComplement.ok), 30, "C06 : … dont 30 sans retenue combinée dans le même calcul (les « 5 autres » du barème)");
  assert.equal(combien(U(3), [[1, 1, 1], ...LIBRES3], P.cRetenueComplement.ok), 200, "C06 : une retenue avec complément à 5, sans emprunt combiné");
  assert.equal(combien(U(3), PLUS(3), P.cRetenueComplement.ok), 110, "C06 : … dont 110 additions seules (1 + 7 + 6)");
  assert.equal(combien([2, 2], [[1, -1]], P.cEmprunt22.ok), 1620, "C11 : 2 chiffres − 2 chiffres, un emprunt");
});

test("les dix compléments à 5 et les dix retenues avec complément à 5 sont ceux du barème", () => {
  const ecrits = liste => liste.map(([x, y]) => `${x} + ${y}`).sort().join(", ");
  assert.equal(ecrits(CORE.DIX.complements), ["4 + 1", "4 + 2", "4 + 3", "4 + 4", "3 + 2", "3 + 3", "3 + 4", "2 + 3", "2 + 4", "1 + 4"].sort().join(", "));
  assert.equal(ecrits(CORE.DIX.retenues), ["5 + 6", "5 + 7", "5 + 8", "5 + 9", "6 + 6", "6 + 7", "6 + 8", "7 + 6", "7 + 7", "8 + 6"].sort().join(", "));
});

// ---------------------------------------------------------------- la grille

// La grille japonaise du test de Flash Anzan, du 10e kyu (grade 11) au 20e
// dan (grade 40) : [chiffres, nombres, temps de la série en dixièmes de
// seconde] — recopiée de kentei.soroban-soft.com/about_test.cgi (la même
// que flash-anzan.jp/school, codée au lot « grades » du 07/11/2026).
const JAPON = [
  [2, 2, 40], [2, 3, 60], [2, 4, 70], [2, 5, 80], [2, 6, 90], [2, 7, 100], [2, 8, 110], [2, 10, 120], [2, 12, 120], [2, 15, 130],
  [2, 15, 100], [3, 4, 40], [3, 6, 50], [3, 8, 60], [3, 10, 70], [3, 12, 80], [3, 15, 80], [3, 15, 60], [3, 15, 45], [3, 15, 30],
  [3, 15, 28], [3, 15, 26], [3, 15, 24], [3, 15, 22], [3, 15, 20], [3, 15, 19], [3, 15, 18], [3, 15, 17], [3, 15, 16], [3, 15, 15]
];

test("79 étapes en Flash pour 40 grades (65 avant les marches du 28/11/2026), 66 en Colonne pour 10 kyu et 10 dan, numérotées hors de l'ancienne grille", () => {
  assert.equal(CORE.NB_ETAPES_FLASH, 79);
  assert.equal(CORE.NB_ETAPES_COLONNE, 66);
  assert.equal(CORE.NB_GRADES, 40);
  assert.equal(CORE.NB_GRADES_COLONNE, 20);
  assert.deepEqual(CORE.ETAPES_FLASH.map(e => e.numero), Array.from({length: 79}, (_, i) => 101 + i));
  assert.deepEqual(CORE.ETAPES_COLONNE.map(e => e.numero), Array.from({length: 66}, (_, i) => 201 + i));
  assert.ok(CORE.ETAPES.every(e => e.numero > 53), "aucun numéro d'étape n'est un numéro de l'ancienne grille (1 … 53)");
  // Les étapes par grade, dans l'ordre du barème.
  const parGrade = liste => { const n = {}; liste.forEach(e => { n[e.grade] = (n[e.grade] || 0) + 1; }); return n; };
  const flash = parGrade(CORE.ETAPES_FLASH);
  assert.deepEqual(Array.from({length: 40}, (_, i) => flash[i + 1]),
    [2, 2, 2, 2, 2, 2, 3, 2, 3, 2, 3, 2, 2, 2, 2, 2, 2, 3, 2, 2, 2, 5, 2, 2, 2, 2, 3, 2, 2, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
  const colonne = parGrade(CORE.ETAPES_COLONNE);
  assert.deepEqual(Array.from({length: 20}, (_, i) => colonne[41 + i]), [2, 2, 2, 3, 3, 3, 3, 6, 3, 3, 4, 5, 5, 4, 3, 4, 5, 2, 2, 2]);
  CORE.ETAPES.forEach((e, i, toutes) => {
    assert.equal(CORE.etape(e.numero), e);
    assert.equal(CORE.numeroEtape(CORE.rangEtape(e.numero), e.colonne), e.numero);
    const avant = toutes[i - 1];
    if (avant && avant.colonne === e.colonne) assert.ok(e.grade === avant.grade || e.grade === avant.grade + 1, `${e.code} : les grades se suivent`);
    assert.equal(e.rang, CORE.etapesDuGrade(e.grade).indexOf(e) + 1);
    assert.equal(e.sur, CORE.etapesDuGrade(e.grade).length);
    if (e.feuille) assert.equal(e.seuil, [10, 12, 14, 16, 18, 20, 22, 24, 26, 29][e.grade - 51], "la feuille des dan : le score japonais (10 points la colonne)");
    else assert.equal(e.seuil, e.colonne ? 8 : 7, "7 sur 10 en Flash, 8 sur 10 en Colonne");
    assert.equal(e.calculs, e.feuille ? 30 : 10);
    assert.equal(e.plan.reduce((n, [, k]) => n + k, e.dix ? 10 : 0), e.calculs, `${e.code} : tous ses calculs`);
    if (!e.dix) e.plan.forEach(([profil]) => assert.equal(profil.l.length, e.nombres, `${e.code} : tous ses calculs ont le même nombre de nombres`));
  });
  [0, 1, 53, 100, 180, 200, 267, 1.5, "101", null].forEach(n => assert.equal(CORE.etape(n), null, `pas d'étape ${n}`));
  assert.equal(CORE.nomGrade(1), "20e kyu");
  assert.equal(CORE.nomGrade(20), "1er kyu");
  assert.equal(CORE.nomGrade(21), "1er dan");
  assert.equal(CORE.nomGrade(40), "20e dan");
  assert.equal(CORE.nomGrade(41), "10e kyu");
  assert.equal(CORE.nomGrade(50), "1er kyu");
  assert.equal(CORE.nomJaponais(41), "十級");
  assert.equal(CORE.nomJaponais(50), "一級");
  assert.deepEqual([51, 52, 60, 61].map(CORE.nomGrade), ["1er dan", "2e dan", "10e dan", ""]);
  assert.deepEqual([51, 52, 60].map(CORE.nomJaponais), ["初段", "二段", "十段"]);
});

test("du 10e kyu au 20e dan, la dernière étape de chaque grade du Flash est l'épreuve japonaise, au même format et au même temps", () => {
  JAPON.forEach(([chiffres, nombres, dixiemes], i) => {
    const n = 11 + i;
    const etapes = CORE.etapesDuGrade(n);
    const derniere = etapes[etapes.length - 1];
    assert.deepEqual([derniere.chiffresMin, derniere.chiffresMax, derniere.nombres, derniere.dixiemes], [chiffres, chiffres, nombres, dixiemes], CORE.nomGrade(n));
    assert.ok(derniere.japonais, `${CORE.nomGrade(n)} : marquée « épreuve japonaise »`);
    etapes.slice(0, -1).forEach(e => assert.ok(!e.japonais, `${e.code} : une marche vers l'épreuve`));
  });
  CORE.ETAPES_FLASH.filter(e => e.grade <= 10).forEach(e => assert.ok(!e.japonais, `${e.code} : sous le 10e kyu, la grille est la nôtre`));
  // Le Flash : des additions seules, comme en compétition.
  CORE.ETAPES_FLASH.forEach(e => assert.equal(e.operations, "plus", e.code));
  // Deux étapes qui se suivent au même format : seul le temps baisse.
  CORE.ETAPES_FLASH.forEach((e, i, toutes) => {
    const avant = toutes[i - 1];
    if (avant && avant.plan === e.plan && !e.dix) assert.ok(e.dixiemes < avant.dixiemes, `${e.code} : même tirage, moins de temps`);
  });
  // Le sommet : 15 nombres de 3 chiffres en 1,5 s.
  const sommet = CORE.ETAPES_FLASH[78];
  assert.deepEqual([sommet.grade, sommet.nombres, sommet.chiffresMax, sommet.dixiemes], [40, 15, 3, 15]);
});

test("en Colonne, cinq chronos chez les kyu, chacun sur un tirage déjà réussi en temps libre ; tous les dan au chrono ; jamais de temps par calcul", () => {
  const kyu = CORE.ETAPES_COLONNE.filter(e => e.grade <= 50);
  const chronos = kyu.filter(e => e.chrono);
  assert.deepEqual(chronos.map(e => [e.code, CORE.nomGrade(e.grade), e.chrono]),
    [["C09", "7e kyu", 180], ["C18", "4e kyu", 180], ["C24", "3e kyu", 240], ["C27", "2e kyu", 240], ["C30", "1er kyu", 240]]);
  chronos.forEach(e => {
    const avant = CORE.etape(e.numero - 1);
    assert.equal(avant.plan, e.plan, `${e.code} reprend le tirage de ${avant.code}`);
    assert.equal(avant.chrono, 0, `${avant.code} est en temps libre`);
    assert.equal(avant.grade, e.grade);
    assert.equal(e.rang, e.sur, "le chrono finit son kyu");
  });
  const dan = CORE.ETAPES_COLONNE.filter(e => e.grade > 50);
  assert.equal(dan.length, 36);
  assert.ok(dan.every(e => e.chrono >= 120 && e.chrono <= 240));
});

test("les dan de la Colonne : au bout de chacun, la feuille japonaise (30 colonnes en 4 min) à son score ; avant elle, des marches jamais plus rapides que ce qu'elle demande", () => {
  const JUSTES = [10, 12, 14, 16, 18, 20, 22, 24, 26, 29];
  // Les chiffres à poser pour n colonnes justes de la feuille, prises dans l'ordre.
  const chiffresFeuille = n => 40 * Math.min(n, 10) + 60 * Math.max(0, Math.min(n - 10, 10)) + 80 * Math.max(0, n - 20);
  let avant = 0;
  JUSTES.forEach((justes, i) => {
    const etapes = CORE.etapesDuGrade(51 + i);
    const feuille = etapes[etapes.length - 1];
    assert.deepEqual([feuille.feuille, feuille.japonais, feuille.calculs, feuille.chrono, feuille.seuil], [true, true, 30, 240, justes]);
    const vitesse = chiffresFeuille(justes) / 240;
    assert.ok(vitesse > avant, "chaque dan va plus vite");
    avant = vitesse;
    etapes.slice(0, -1).forEach(e => {
      assert.equal(e.feuille, false);
      const v = 10 * e.largeurs.reduce((x, l) => x + l, 0) / e.chrono;
      assert.ok(v <= vitesse * 1.08, `${e.code} : ${v.toFixed(2)} chiffres par seconde, la feuille en demande ${vitesse.toFixed(2)}`);
    });
  });
  // À largeur égale, le temps ne fait que baisser d'un dan à l'autre.
  const temps = {};
  CORE.ETAPES_COLONNE.filter(e => e.grade > 50 && !e.feuille).forEach(e => {
    const cle = e.largeurs.join("");
    if (temps[cle]) assert.ok(e.chrono < temps[cle], e.code);
    temps[cle] = e.chrono;
  });
  // Le verdict : le score suffit, même sans finir les 30 colonnes ; sinon « presque » à deux du seuil, une fois finies.
  assert.equal(CORE.verdictGrade(11, 10, 51, 234), "reussi");
  assert.equal(CORE.verdictGrade(11, 9, 51, 234), "arrete");
  assert.equal(CORE.verdictGrade(30, 27, 60, 266), "presque");
  assert.equal(CORE.verdictGrade(30, 26, 60, 266), "pasencore");
  // L'ordre japonais : dix colonnes à 4 chiffres, dix à 6, dix à 8 ; quatre à soustractions dans chaque dizaine.
  const rng = CORE.mulberry32(99);
  for (let k = 0; k < 50; k += 1) {
    const passage = CORE.tirerEtape(266, rng, 0);
    assert.equal(passage.length, 30);
    passage.forEach((c, i) => assert.ok(c.termes.length === 10 && c.termes.every(t => String(t.valeur).length === [4, 6, 8][Math.floor(i / 10)])));
    [0, 10, 20].forEach(d => assert.equal(passage.slice(d, d + 10).filter(c => c.termes.some(t => t.signe < 0)).length, 4));
    assert.ok(passage.every(c => String(c.total).length <= 9), "la réponse tient dans la case");
  }
});

test("« Nombres très rapides » : dès plus de trois nombres par seconde, au Flash seulement — les grades du 9e dan (son épreuve) au 20e, et le Flash libre à 0,3 s ou moins", () => {
  const rapides = CORE.ETAPES.filter(e => CORE.tropRapide(CORE.reglagesEtape(e.numero, "bip"))).map(e => e.numero);
  assert.deepEqual(rapides, Array.from({length: 14}, (_, i) => 166 + i));
  assert.equal(CORE.nomGrade(CORE.etape(166).grade), "9e dan");
  assert.deepEqual(CORE.TEMPS.filter(temps => CORE.tropRapide({temps})), [1, 2, 3]);
  assert.equal(CORE.tropRapide(CORE.normaliser("colonne", {})), false);
  assert.equal(CORE.tropRapide(null), false);
});

test("les réglages de la Colonne : jamais de temps par calcul", () => {
  CORE.ETAPES_COLONNE.forEach(e => {
    const r = CORE.reglagesEtape(e.numero, "bip");
    assert.equal(r.limite, 0, `${e.code} : pas de temps par calcul`);
    assert.equal(r.chrono, e.chrono);
    assert.equal(r.colonne, true);
    assert.equal(r.tempsMs, undefined);
  });
  assert.equal(CORE.texteChrono(180), "3 min");
  assert.equal(CORE.texteChrono(240), "4 min");
  assert.equal(CORE.texteChrono(160), "2 min 40 s");
  assert.equal(CORE.texteReste(180000), "3:00");
  assert.equal(CORE.texteReste(111001), "1:52");
  assert.equal(CORE.texteReste(6999), "0:07");
  assert.equal(CORE.texteReste(-5), "0:00");
});

test("les réglages d'une étape : son numéro, son grade, 10 calculs pour un passage, 5 pour s'entraîner", () => {
  const r = CORE.reglagesEtape(119, "aucun");
  assert.deepEqual(r, {operations: "plus", chiffresMin: 1, chiffresMax: 2, nombres: 2, calculs: 10, grade: 9, etape: 119, tempsMs: 2000, son: "aucun"});
  assert.equal(CORE.reglagesEtape(119, "trompette").son, "bip");
  assert.equal(CORE.reglagesEtape(119, "bip", 5).calculs, 5);
  assert.equal(CORE.reglagesEtape(119, "bip", 20).calculs, 10, "ni 20 ni autre chose : 10");
  assert.deepEqual(CORE.ENTRAINEMENT_CALCULS, [5]);
  assert.equal(CORE.reglagesEtape(145, "bip").tempsMs, 11500 / 15, "11,5 s pour 15 nombres");
  assert.equal(CORE.reglagesEtape(158, "bip").tempsMs, 8500 / 12, "la marche du 6e dan : 8,5 s pour 12 nombres");
  assert.equal(CORE.reglagesEtape(999, "bip"), null);
  assert.equal(CORE.reglagesEtape(12, "bip"), null, "un numéro de l'ancienne grille n'est plus une étape");
  CORE.ETAPES.forEach(e => {
    assert.equal(CORE.tirerSeance(CORE.reglagesEtape(e.numero, "bip"), CORE.mulberry32(1)).length, e.calculs, e.code);
    assert.equal(CORE.tirerSeance(CORE.reglagesEtape(e.numero, "bip", 5), CORE.mulberry32(1)).length, 5, e.code);
  });
  // Le verdict : le seuil du mode, « presque » à deux réponses du seuil.
  assert.equal(CORE.verdictGrade(10, 7, 9), "reussi");
  assert.equal(CORE.verdictGrade(10, 6, 9), "presque");
  assert.equal(CORE.verdictGrade(10, 4, 9), "pasencore");
  assert.equal(CORE.verdictGrade(9, 9, 9), "arrete");
  assert.equal(CORE.verdictGrade(10, 7, 44), "presque", "en Colonne, il en faut 8");
  assert.equal(CORE.verdictGrade(10, 8, 44), "reussi");
  assert.equal(CORE.verdictGrade(10, 5, 44), "pasencore");
});

// ------------------------------------------------- ce que chaque étape garantit

// Pour chaque étape : `chaque` vérifie UN calcul (les gestes lus sur le
// boulier simulé, les retenues comptées par l'opération posée), `passage`
// (facultatif) les dix calculs ensemble. Écrit d'après le barème, pas
// d'après PROFILS.
const gestesDe = c => boulier(c.termes).parTerme;
const tousGestes = c => gestesDe(c).flat();
const parmi = (c, ...permis) => tousGestes(c).every(g => permis.includes(g));
const nb = (c, ...lesquels) => compte(tousGestes(c), ...lesquels);
const classe22 = c => {
  const p = pose(c.termes);
  if (p.cascades) return "cascade";
  return {"": "aucune", 0: "unites", 1: "centaine", "01": "double"}[tiges(p.tigesRetenue)];
};
const classe33 = c => {
  const p = pose(c.termes);
  if (p.cascades) return "cascade";
  const t = tiges(p.tigesRetenue);
  return t.length === 2 ? "double" : {"": "aucune", 0: "dizaines", 1: "centaines", 2: "millier"}[t];
};
const repartition = (calculs, classer) => {
  const n = {};
  calculs.forEach(c => { const k = classer(c); n[k] = (n[k] || 0) + 1; });
  return n;
};
const moins = c => c.termes.filter(t => t.signe < 0).length;
// Ce que chaque nombre AJOUTÉ fait, par l'addition posée (nombres de 2 chiffres) : une retenue des unités, un
// passage à la centaine, les deux, ou une retenue des unités qui traverse un 9 (cascade). Rien : le nombre n'y est pas.
const parNombre22 = c => {
  let s = 0;
  return c.termes.map(t => {
    const u = s % 10 + t.valeur % 10 >= 10;
    const dz = Math.floor(s / 10) % 10 + Math.floor(t.valeur / 10) % 10;
    s += t.valeur;
    return u && dz === 9 ? "cascade" : u && dz >= 10 ? "double" : u ? "unites" : dz >= 10 ? "centaine" : "";
  }).filter(Boolean);
};
const placesMoins = c => c.termes.map((t, i) => (t.signe < 0 ? i + 1 : 0)).filter(Boolean);
const fourchette = (mini, maxi) => ({chaque: c => { const r = pose(c.termes).retenues; return r >= mini && r <= maxi; }});
const GARANTIES = {
  F01: {chaque: c => parmi(c, "D") && c.total <= 9},
  F02: {chaque: c => parmi(c, "D") && c.total <= 9},
  F03: {chaque: c => nb(c, "P") === 1 && parmi(c, "D", "P")},
  F04: {chaque: c => nb(c, "P") === 1 && parmi(c, "D", "P") && c.total <= 9,
    passage: cs => repartition(cs, c => gestesDe(c).findIndex(ev => ev.includes("P")) + 1), attendu: {2: 5, 3: 5}},
  F05: {chaque: c => nb(c, "R") === 1 && parmi(c, "D", "R", "rD")},
  F06: {chaque: c => nb(c, "R") === 1 && parmi(c, "D", "R", "rD"),
    passage: cs => repartition(cs, c => gestesDe(c).findIndex(ev => ev.includes("R")) + 1), attendu: {2: 5, 3: 5}},
  F07: {chaque: c => nb(c, "RC") === 1 && parmi(c, "D", "RC", "rD")},
  F08: {chaque: c => nb(c, "R", "RC") === 1 && parmi(c, "D", "P", "R", "RC", "rD", "rP"),
    passage: cs => repartition(cs, c => (nb(c, "RC") ? "avec complément" : "sans")), attendu: {"avec complément": 5, sans: 5}},
  F09: {chaque: c => pose(c.termes).retenues === 1},
  F10: {chaque: c => pose(c.termes).retenues === 2},
  F11: fourchette(2, 3), F12: fourchette(2, 4),
  // Les marches du Flash (28/11/2026) : F13, la marche du 14e kyu (8 nombres d'un chiffre en 16 s).
  F13: fourchette(3, 4),
  F14: fourchette(4, 5), F15: fourchette(4, 5), F16: fourchette(4, 5), F17: fourchette(4, 5),
  F18: {chaque: c => pose(c.termes).retenues === 0},
  F19: {chaque: c => pose(c.termes).retenues === 1 && c.total < 100},
  F20: {chaque: c => { const r = pose(c.termes).retenues; return r >= 1 && r <= 2 && c.total < 100; }},
  F21: {chaque: c => classe22(c) === "aucune"},
  F22: {chaque: c => classe22(c) === "unites" && c.total < 100},
  F23: {chaque: c => classe22(c) === "centaine" && c.total > 100},
  F24: {chaque: c => classe22(c) === "double"},
  F25: {chaque: c => Boolean(classe22(c)), passage: cs => repartition(cs, classe22), attendu: {aucune: 2, unites: 2, centaine: 2, double: 2, cascade: 2}},
  // Du 9e au 3e kyu, chaque épreuve japonaise a sa marche avant elle (le même tirage, plus de temps) ; le 3e kyu en a deux.
  F26: fourchette(1, 3), F27: fourchette(1, 3), F28: fourchette(2, 4), F29: fourchette(2, 4), F30: fourchette(3, 5), F31: fourchette(3, 5),
  F32: fourchette(4, 6), F33: fourchette(4, 6), F34: fourchette(5, 7), F35: fourchette(5, 7), F36: fourchette(5, 9), F37: fourchette(5, 9),
  F38: fourchette(6, 10), F39: fourchette(7, 11), F40: fourchette(7, 11),
  F41: fourchette(9, 13), F42: fourchette(9, 13),
  F43: fourchette(12, 16), F44: fourchette(12, 16), F45: fourchette(12, 16), F46: fourchette(12, 16),
  F47: {chaque: c => classe33(c) === "aucune"},
  F48: {chaque: c => Boolean(classe33(c)) && classe33(c) !== "aucune", passage: cs => repartition(cs, classe33),
    attendu: {dizaines: 2, centaines: 2, millier: 2, double: 2, cascade: 2}},
  // F50 : la marche de la fin du 2e dan ; F52 … F58 : celles du 3e au 6e dan.
  F49: fourchette(2, 4), F50: fourchette(3, 6), F51: fourchette(3, 6),
  F52: fourchette(6, 9), F53: fourchette(6, 9), F54: fourchette(9, 12), F55: fourchette(9, 12),
  F56: fourchette(11, 16), F57: fourchette(11, 16), F58: fourchette(14, 19), F59: fourchette(14, 19),
  C01: {chaque: c => parmi(c, "D", "d") && moins(c) >= 1},
  C02: {chaque: c => nb(c, "P", "p") === 1 && parmi(c, "D", "d", "P", "p") && moins(c) >= 1,
    passage: cs => repartition(cs, c => (nb(c, "P") ? "en +" : "en −")), attendu: {"en +": 5, "en −": 5}},
  C03: {chaque: c => moins(c) === 2 && nb(c, "P", "p") >= 1 && parmi(c, "D", "d", "P", "p")},
  C04: {chaque: c => moins(c) === 0 && nb(c, "R") === 1 && pose(c.termes).retenues === 1 && parmi(c, "D", "P", "R", "rD", "rP")},
  C05: {chaque: c => placesMoins(c).join() === "3" && nb(c, "R") === 1 && nb(c, "E") === 1 && pose(c.termes).retenues === 1 && pose(c.termes).emprunts === 1
    && gestesDe(c)[1].includes("R") && gestesDe(c)[2].includes("E")},
  // Deux groupes qui ne se recouvrent pas (relecture Codex) : une retenue combinée sans emprunt combiné, ou l'inverse.
  C06: {chaque: c => { const rc = nb(c, "RC"); const ec = nb(c, "EC"); return (ec === 1 && rc === 0 && moins(c) >= 1) || (rc === 1 && ec === 0 && pose(c.termes).retenues === 1); },
    passage: cs => repartition(cs, c => (nb(c, "EC") ? "emprunt" : "retenue")), attendu: {emprunt: 5, retenue: 5}},
  C07: {chaque: c => moins(c) === 2 && pose(c.termes).retenues >= 1 && pose(c.termes).emprunts >= 1},
  C08: {chaque: c => moins(c) === 3 && pose(c.termes).retenues >= 1 && pose(c.termes).emprunts >= 1},
  C09: {chaque: c => moins(c) === 3 && pose(c.termes).retenues >= 1 && pose(c.termes).emprunts >= 1},
  C10: {chaque: c => pose(c.termes).retenues === 0 && pose(c.termes).emprunts === 0 && c.total < 100,
    passage: cs => repartition(cs, c => (moins(c) ? "−" : "+")), attendu: {"+": 5, "−": 5}},
  C11: {chaque: c => (moins(c) ? pose(c.termes).emprunts === 1 : classe22(c) === "unites" && c.total < 100),
    passage: cs => repartition(cs, c => (moins(c) ? "−" : "+")), attendu: {"+": 5, "−": 5}},
  // Le geste est celui d'UN nombre, le 2e ou le 3e ; l'autre entre sans retenue (relecture Codex).
  C13: {chaque: c => moins(c) === 0 && c.total > 100 && parNombre22(c).length === 1,
    passage: cs => repartition(cs, c => parNombre22(c)[0]),
    attendu: {centaine: 4, double: 3, cascade: 3}},
  C14: {chaque: c => moins(c) === 1 && placesMoins(c)[0] >= 2 && pose(c.termes).emprunts >= 1 && pose(c.termes).cascadesMoins === 0,
    passage: cs => repartition(cs, c => (pose(c.termes).tigesEmprunt.has(1) ? "sur la centaine" : "sur la dizaine")),
    attendu: {"sur la centaine": 4, "sur la dizaine": 6}},
  C16: {chaque: c => moins(c) === 0},
  // L'emprunt en cascade attend son étape (C20) : aucun avant (relecture Codex).
  C17: {chaque: c => moins(c) === 2 && pose(c.termes).cascadesMoins === 0},
  C18: {chaque: c => moins(c) === 2 && pose(c.termes).cascadesMoins === 0},
  C19: {chaque: c => { const p = pose(c.termes); const n = moins(c) ? p.emprunts : p.retenues; return n >= 1 && n <= 2 && !p.cascades && !p.cascadesMoins; },
    passage: cs => repartition(cs, c => (moins(c) ? "−" : "+")), attendu: {"+": 5, "−": 5}},
  C20: {chaque: () => true,
    passage: cs => repartition(cs, c => { const p = pose(c.termes); return p.cascadesMoins ? "cascade −" : (p.cascades ? "cascade +" : "sans cascade"); }),
    attendu: {"cascade −": 4, "cascade +": 3, "sans cascade": 3}},
  C21: {chaque: c => moins(c) === 1 && [2, 3].includes(placesMoins(c)[0])},
  C22: {chaque: c => moins(c) === 0},
  C23: {chaque: c => moins(c) === 2},
  C25: {chaque: c => moins(c) === 0},
  C26: {chaque: c => moins(c) === 3},
  C28: {chaque: c => moins(c) === 0},
  C29: {chaque: c => [0, 4].includes(moins(c)) && placesMoins(c).every(p => p >= 3 && p <= 9),
    passage: cs => repartition(cs, c => (moins(c) ? "4 enlevés" : "additions")), attendu: {additions: 6, "4 enlevés": 4}},
  C30: {chaque: c => [0, 4].includes(moins(c)) && placesMoins(c).every(p => p >= 3 && p <= 9),
    passage: cs => repartition(cs, c => (moins(c) ? "4 enlevés" : "additions")), attendu: {additions: 6, "4 enlevés": 4}}
};
// Du 7e au 20e dan : le même tirage pendant 20 étapes.
GARANTIES.C12 = {chaque: c => moins(c) === 0 && c.total < 100 && c.termes.filter(t => t.valeur > 9).length === 1};
GARANTIES.C15 = {chaque: c => moins(c) === 0 && c.termes.filter(t => t.valeur > 9).length === 3};
GARANTIES.C24 = GARANTIES.C23;
GARANTIES.C27 = GARANTIES.C26;
// Les dan (26/12/2026) : 6 colonnes d'additions et 4 avec 4 nombres enlevés ; à la feuille, 18 et 12.
for (let k = 31; k <= 66; k += 1) {
  const e = CORE.ETAPES_COLONNE[k - 1];
  GARANTIES[`C${k}`] = {...GARANTIES.C30, attendu: e.feuille ? {additions: 18, "4 enlevés": 12} : GARANTIES.C30.attendu};
}
for (let k = 60; k <= 79; k += 1) GARANTIES[`F${k}`] = fourchette(18, 24);

test("chaque étape a sa garantie écrite ici, et aucune garantie n'est en trop", () => {
  assert.deepEqual(Object.keys(GARANTIES).sort(), CORE.ETAPES.map(e => e.code).sort());
});

CORE.ETAPES.forEach(e => {
  test(`${e.code} (${CORE.nomGrade(e.grade)}${e.colonne ? " en Colonne" : ""}, étape ${e.rang}/${e.sur}) — ${PASSAGES} passages : le geste annoncé, rien de plus difficile`, () => {
    const garantie = GARANTIES[e.code];
    const rng = CORE.mulberry32(1000 + e.numero);
    const vus = new Set();
    for (let k = 0; k < PASSAGES; k += 1) {
      const calculs = CORE.tirerEtape(e.numero, rng, 10);
      assert.equal(calculs.length, e.calculs);
      calculs.forEach(c => {
        const texte = ecrire(c);
        vus.add(texte);
        // La forme : le nombre de nombres, leurs largeurs, le premier ajouté,
        // le total juste, jamais sous zéro, jamais deux fois le même de suite.
        assert.equal(c.termes.length, e.nombres, texte);
        c.termes.forEach((t, i) => {
          assert.ok(Number.isInteger(t.valeur) && t.valeur >= 1, texte);
          assert.ok(t.signe === 1 || t.signe === -1, texte);
          const largeur = String(t.valeur).length;
          assert.ok(largeur >= e.chiffresMin && largeur <= e.chiffresMax, `${texte} : ${e.chiffresMin} à ${e.chiffresMax} chiffres`);
          if (e.largeurs.length === e.nombres && !e.feuille && !e.plan.some(([profil]) => profil.desordre)) assert.equal(largeur, e.largeurs[i], `${texte} : la largeur du ${i + 1}e nombre`);
          if (i > 0 && !e.dix) assert.notEqual(t.valeur, c.termes[i - 1].valeur, `${texte} : deux fois le même nombre de suite`);
        });
        assert.equal(c.termes[0].signe, 1, `${texte} : le premier nombre est ajouté`);
        let total = 0;
        c.termes.forEach(t => { total += t.signe * t.valeur; assert.ok(total >= 0, `${texte} : le total passe sous zéro`); });
        assert.equal(c.total, total, texte);
        assert.ok(total >= 1, `${texte} : le résultat vaut au moins 1`);
        if (!e.colonne) assert.ok(c.termes.every(t => t.signe === 1), `${texte} : le Flash n'a que des additions`);
        if (e.operations === "plus") assert.ok(c.termes.every(t => t.signe === 1), texte);
        assert.ok(garantie.chaque(c), `${texte} : ne tient pas ce que ${e.code} annonce (gestes ${gestesDe(c).map(ev => ev.join(" ")).join(" | ")})`);
      });
      if (garantie.passage) assert.deepEqual(garantie.passage(calculs), garantie.attendu, `${e.code} : le plan des dix calculs`);
    }
    // Pas une liste écrite à la main : les calculs se renouvellent.
    if (!e.dix) assert.ok(vus.size >= 20, `${e.code} : ${vus.size} calculs différents seulement en ${PASSAGES} passages`);
  });
});

test("les deux étapes « les dix » posent les dix calculs, chacun une fois, dans le désordre ; à 5, cinq calculs différents", () => {
  [["F03", CORE.DIX.complements], ["F07", CORE.DIX.retenues]].forEach(([code, dix]) => {
    const e = etapeDe(code);
    const attendus = dix.map(([x, y]) => `${x} + ${y}`).sort();
    const rng = CORE.mulberry32(77);
    const ordres = new Set();
    for (let k = 0; k < 200; k += 1) {
      const calculs = CORE.tirerEtape(e.numero, rng, 10).map(ecrire);
      assert.deepEqual(calculs.slice().sort(), attendus, `${code} : les dix, une fois chacun`);
      ordres.add(calculs.join());
      const cinq = CORE.tirerEtape(e.numero, rng, 5).map(ecrire);
      assert.equal(new Set(cinq).size, 5);
      cinq.forEach(c => assert.ok(attendus.includes(c)));
    }
    assert.ok(ordres.size > 150, `${code} : l'ordre change d'un passage à l'autre`);
  });
});

test("« M'entraîner » en 5 calculs = la moitié du plan, dans le désordre", () => {
  const rng = CORE.mulberry32(5);
  const moities = (code, classer, permises) => {
    const e = etapeDe(code);
    const vues = new Set();
    for (let k = 0; k < 300; k += 1) {
      const calculs = CORE.tirerEtape(e.numero, rng, 5);
      assert.equal(calculs.length, 5);
      calculs.forEach(c => assert.ok(GARANTIES[code].chaque(c), `${code} : ${ecrire(c)}`));
      const r = JSON.stringify(Object.entries(repartition(calculs, classer)).sort());
      vues.add(r);
      assert.ok(permises.map(p => JSON.stringify(Object.entries(p).sort())).includes(r), `${code} : ${r}`);
    }
    return vues.size;
  };
  assert.equal(moities("F25", classe22, [{aucune: 1, unites: 1, centaine: 1, double: 1, cascade: 1}]), 1, "2 de chaque → 1 de chaque");
  assert.equal(moities("F48", classe33, [{dizaines: 1, centaines: 1, millier: 1, double: 1, cascade: 1}]), 1);
  assert.equal(moities("F04", c => gestesDe(c).findIndex(ev => ev.includes("P")) + 1, [{2: 3, 3: 2}, {2: 2, 3: 3}]), 2, "5 + 5 → 3 + 2 ou 2 + 3, les deux se voient");
  assert.equal(moities("C29", c => (moins(c) ? "s" : "a"), [{a: 3, s: 2}]), 1, "6 + 4 → 3 + 2");
  assert.equal(moities("C13", c => parNombre22(c)[0],
    [{centaine: 2, double: 2, cascade: 1}, {centaine: 2, double: 1, cascade: 2}]), 2, "4 + 3 + 3 → 2 + 2 + 1 ou 2 + 1 + 2");
  // Les étapes à un seul profil : 5 calculs du même tirage.
  CORE.ETAPES.forEach(e => {
    const calculs = CORE.tirerEtape(e.numero, rng, 5);
    calculs.forEach(c => assert.ok(GARANTIES[e.code].chaque(c), `${e.code} : ${ecrire(c)}`));
  });
});

// ----------------------------------------------------------------- le hasard

// Les règles d'affichage du tirage, récrites ici sans le moteur : jamais deux fois le même nombre de suite, jamais
// « 9 + 8 − 9 » à trois nombres, jamais un nombre ajouté puis retranché quand les nombres ont un chiffre, et un
// boulier jamais vide en cours de calcul (chaque sous-total vaut au moins 1).
// Un même nombre ajouté à un endroit et retranché à un autre (« 9 + 8 + 7 − 9 − 8 » se lit « 7 »).
function seSimplifie(c) {
  return c.termes.some(x => x.signe < 0 && c.termes.some(y => y.signe > 0 && y.valeur === x.valeur));
}
function affichable(c) {
  const t = c.termes;
  if (t.some((x, i) => i > 0 && x.valeur === t[i - 1].valeur)) return false;
  if (t.length === 3 && t[2].valeur === t[0].valeur && t[2].signe !== t[0].signe) return false;
  if (t.every(x => x.valeur <= 9) && seSimplifie(c)) return false; // nombres d'un chiffre : rien d'ajouté puis retranché
  let s = 0;
  return t.every(x => { s += x.signe * x.valeur; return s >= 1; });
}

// Un calcul « naturel » d'un profil : des nombres tirés au hasard, rien de
// retiré — ce que le moteur tire AVANT de regarder si le calcul convient.
function naturel(profil, rng) {
  let signes;
  if (profil.signes) signes = profil.signes[Math.floor(rng() * profil.signes.length)];
  else if (profil.moins === "libre" || profil.moins === "possible") signes = profil.l.map((_, i) => (i > 0 && rng() < 0.5 ? -1 : 1));
  else if (profil.moins) {
    const [debut, fin] = profil.places || [1, profil.l.length - 1];
    const places = profil.l.map((_, i) => i).filter(i => i >= debut && i <= fin).sort(() => rng() - 0.5).slice(0, profil.moins);
    signes = profil.l.map((_, i) => (places.includes(i) ? -1 : 1));
  } else signes = profil.l.map(() => 1);
  return profil.l.map((l, i) => terme(signes[i], CORE.nombreDeChiffres(rng, l)));
}

test("chaque profil se trouve vite : au moins un tirage naturel sur deux cents convient, règles d'affichage comprises (la borne du moteur n'est jamais approchée)", () => {
  const rng = CORE.mulberry32(99);
  Object.entries(CORE.PROFILS).forEach(([nom, profil]) => {
    let bons = 0;
    const essais = 20000;
    for (let k = 0; k < essais; k += 1) {
      const termes = naturel(profil, rng);
      if (termes.some((t, i) => i > 0 && t.valeur === termes[i - 1].valeur)) continue;
      if (profil.moins === "libre" && termes.every(t => t.signe > 0)) continue;
      if (!affichable({termes})) continue; // les règles d'affichage du tirage, récrites ici
      const a = CORE.analyser(termes);
      if (a && a.total >= 1 && (!profil.ok || profil.ok(a))) bons += 1;
    }
    // Le plus rare : l'emprunt avec complément à 5 sans retenue combinée (C06), 0,9 % — 100 000 essais permis.
    assert.ok(bons / essais >= 0.005, `${nom} : ${(100 * bons / essais).toFixed(2)} % des tirages conviennent`);
  });
});

test("un tirage libre ne force rien : sa fourchette garde 8 à 9 séries naturelles sur 10, et les nombres restent tirés au hasard", () => {
  const rng = CORE.mulberry32(2026);
  const vues = new Set();
  CORE.ETAPES_FLASH.filter(e => e.hasard).forEach(e => {
    const profil = e.plan[0][0];
    if (vues.has(profil)) return;
    vues.add(profil);
    // 1. La fourchette : la partie centrale du hasard (preuves/bandes.py).
    let gardees = 0;
    const essais = 6000;
    for (let k = 0; k < essais; k += 1) {
      const termes = naturel(profil, rng);
      if (termes.some((t, i) => i > 0 && t.valeur === termes[i - 1].valeur)) { gardees += 1; continue; } // retirée pour une autre raison
      if (profil.ok(CORE.analyser(termes))) gardees += 1;
    }
    const part = gardees / essais;
    assert.ok(part >= 0.78 && part <= 0.995, `${e.code} : ${(100 * part).toFixed(0)} % des séries naturelles sont gardées`);
    // 2. Les chiffres sortis du moteur : tous les chiffres des unités, à peu
    // près aussi souvent les uns que les autres (un tirage dirigé en
    // favoriserait certains).
    const unites = new Array(10).fill(0);
    let nombres = 0;
    for (let k = 0; k < 400; k += 1) {
      CORE.tirerEtape(e.numero, rng, 10).forEach(c => c.termes.forEach(t => { unites[t.valeur % 10] += 1; nombres += 1; }));
    }
    const premiers = e.chiffresMax === 1 ? unites.slice(1) : unites;
    if (e.chiffresMax === 1) assert.equal(unites[0], 0);
    const attendu = nombres / premiers.length;
    premiers.forEach((n, chiffre) => assert.ok(Math.abs(n - attendu) / attendu < 0.12,
      `${e.code} : le chiffre ${chiffre + (e.chiffresMax === 1 ? 1 : 0)} sort ${n} fois pour ${attendu.toFixed(0)} attendues`));
  });
  assert.equal(vues.size, 21, "vingt et un formats de tirage libre en Flash (u8 et d9 : les marches du 28/11/2026)");
});

test("les séances libres (hors grades) tirent comme avant : mêmes calculs à graine donnée", () => {
  const r = {operations: "plusmoins", chiffresMin: 2, chiffresMax: 3, nombres: 6, calculs: 3};
  const calculs = CORE.tirerSeance(r, CORE.mulberry32(12345));
  assert.equal(calculs.length, 3);
  calculs.forEach(c => {
    assert.equal(c.termes.length, 6);
    let total = 0;
    c.termes.forEach(t => { total += t.signe * t.valeur; assert.ok(total >= 0); });
    assert.equal(total, c.total);
  });
  assert.deepEqual(CORE.tirerSeance(r, CORE.mulberry32(12345)), calculs, "même graine, mêmes calculs");
});

// ------------------------------------------------------------------ les mots

const calculEcrit = texte => {
  const morceaux = texte.replace(/ /g, " ").split(" ");
  const termes = [terme(1, Number(morceaux[0]))];
  for (let i = 1; i < morceaux.length; i += 2) termes.push(terme(morceaux[i] === "−" ? -1 : 1, Number(morceaux[i + 1])));
  return {termes, total: termes.reduce((s, t) => s + t.signe * t.valeur, 0)};
};

test("l'exemple écrit sur la fiche d'une étape est un calcul que cette étape peut poser", () => {
  let exemples = 0;
  CORE.ETAPES.forEach(e => {
    if (!e.exemple) return;
    exemples += 1;
    const c = calculEcrit(e.exemple);
    assert.equal(c.termes.length, e.nombres, `${e.code} : ${e.exemple}`);
    assert.ok(affichable(c), `${e.code} : l'exemple ${e.exemple} ne peut pas sortir (un nombre répété de suite, ou une règle d'affichage)`);
    assert.ok(GARANTIES[e.code].chaque(c), `${e.code} : l'exemple ${e.exemple} ne tient pas ce que l'étape annonce (${gestesDe(c).map(ev => ev.join(" ")).join(" | ")})`);
    // … et il a bien le profil d'un calcul du plan.
    if (e.dix) assert.ok(CORE.DIX[e.dix].some(([x, y]) => `${x} + ${y}` === e.exemple));
    else assert.ok(e.plan.some(([profil]) => (profil.choix || [profil]).some(p => p.ok(CORE.analyser(c.termes)))), `${e.code} : ${e.exemple}`);
    assert.ok(c.termes.length <= 3, `${e.code} : un exemple reste court (il s'écrit en gras sur la fiche)`);
  });
  assert.equal(exemples, 29, "les étapes dirigées à 2 ou 3 nombres ont leur exemple");
});

test("la fiche d'une étape : quatre lignes, toujours ; la liste : une ligne par grade", () => {
  CORE.ETAPES.forEach(e => {
    const regles = CORE.reglesEtape(e.numero);
    assert.equal(regles.length, 4, `${e.code} : la fiche garde la même hauteur d'une étape à l'autre`);
    regles.forEach(([fort, phrase]) => { assert.ok(fort && phrase, e.code); });
    assert.equal(regles[0][0], String(e.feuille ? 30 : e.nombres));
    assert.equal(regles[3][0], `${e.seuil}/${e.calculs}`);
    assert.ok(CORE.texteEtape(e.numero), e.code);
    assert.equal(CORE.texteRangEtape(e.numero), e.sur > 1 ? `Étape ${e.rang} sur ${e.sur}` : "");
  });
  assert.deepEqual(CORE.reglesEtape(119), [
    ["2", "nombres à additionner : 2 chiffres + 1 chiffre"],
    ["27 + 6", "par exemple : une retenue vers les dizaines"],
    ["4 s".replace(" ", " "), "pour voir les nombres d’un calcul"],
    ["7/10", "bonnes réponses sur 10 calculs pour réussir l’étape"]
  ].map(l => l));
  assert.deepEqual(CORE.reglesEtape(209)[2], ["3 min", "pour les 10 calculs"]);
  assert.deepEqual(CORE.reglesEtape(208)[2], ["Libre", "pas de chrono à cette étape"]);
  assert.deepEqual(CORE.reglesEtape(179)[1], ["100 à 999", "des nombres tirés au hasard"]);
  assert.equal(CORE.texteEtape(119), "une retenue vers les dizaines, comme 27 + 6");
  assert.equal(CORE.texteEtape(115), "10 nombres en 15 s");
  assert.equal(CORE.texteEtape(113).replace(/\u00a0/g, " "), "8 nombres en 16 s", "la marche du 14e kyu");
  assert.equal(CORE.texteEtape(209), "des retenues en + et en − · 10 calculs en 3 min");
  for (let n = 1; n <= 60; n += 1) assert.ok(CORE.texteGrade(n), `le ${CORE.nomGrade(n)} a sa ligne`);
  assert.equal(CORE.texteGrade(61), "");
  assert.equal(CORE.texteGrade(7).replace(/\u00a0/g, " "), "8 puis 10 nombres d’un chiffre · en 16 s, 20 s, puis 15 s");
  assert.equal(CORE.texteGrade(12).replace(/\u00a0/g, " "), "3 nombres de 2 chiffres · en 7 s, puis en 6 s");
  assert.equal(CORE.texteGrade(18).replace(/\u00a0/g, " "), "9 puis 10 nombres de 2 chiffres · en 13 s, 14 s, puis 12 s");
  assert.equal(CORE.texteGrade(26).replace(/\u00a0/g, " "), "12 nombres de 3 chiffres · en 8,5 s, puis en 8 s");
  assert.equal(CORE.texteGrade(31).replace(/\u00a0/g, " "), "15 nombres de 3 chiffres · 2,8 s en tout");
  assert.equal(CORE.texteGrade(27), "15 nombres de 3 chiffres · en 10 s, 9 s, puis 8 s");
  assert.equal(CORE.resume("grade", CORE.reglagesEtape(119, "bip")), "🥋 12e kyu · étape 2 · une retenue vers les dizaines, comme 27 + 6");
  assert.equal(CORE.resume("entrainement", CORE.reglagesEtape(209, "bip", 5)).replace(/\u00a0/g, " "), "🎯 7e kyu · Colonne · étape 3 · des retenues en + et en −", "l'entraînement n'a pas de chrono : il ne le dit pas");
  assert.equal(CORE.resume("grade", CORE.reglagesEtape(209, "bip")).replace(/\u00a0/g, " "), "🥋 7e kyu · Colonne · étape 3 · des retenues en + et en − · 10 calculs en 3 min");
  assert.equal(CORE.resume("grade", CORE.reglagesEtape(127, "bip")).replace(/\u00a0/g, " "), "🥋 9e kyu · étape 2 · 3 nombres en 6 s");
  assert.equal(CORE.resume("grade", CORE.reglagesEtape(126, "bip")).replace(/\u00a0/g, " "), "🥋 9e kyu · étape 1 · 3 nombres en 7 s", "la marche du 9e kyu");
  assert.equal(CORE.resume("grade", CORE.reglagesEtape(170, "bip")).replace(/\u00a0/g, " "), "🥋 11e dan · 15 nombres en 2,8 s", "un grade à une seule étape ne dit pas « étape 1 »");
});

test("un nombre et son unité ne se séparent jamais en fin de ligne (règle du 13/11/2026)", () => {
  const textes = [];
  CORE.ETAPES.forEach(e => { textes.push(CORE.texteEtape(e.numero), ...CORE.reglesEtape(e.numero).flat(), CORE.resume("grade", CORE.reglagesEtape(e.numero, "bip"))); });
  for (let n = 1; n <= 60; n += 1) textes.push(CORE.texteGrade(n));
  textes.forEach(t => assert.ok(!/\d (s|min)(?![a-zà-ÿ])/.test(t), `« ${t} » : espace sécable entre un nombre et son unité`));
});

// Relecture des tirages avant livraison (22/11/2026) : aux premières étapes,
// il n'existe que 23 à 32 calculs possibles — neuf passages sur dix reposaient
// un calcul déjà fait, parfois deux fois de suite. Un passage ne pose plus
// jamais deux fois le même calcul.
test("un passage ne pose jamais deux fois le même calcul — 300 passages et 300 entraînements par étape ; aux petites étapes, les calculs possibles sont comptés", () => {
  const cle = c => c.termes.map(t => (t.signe < 0 ? "-" : "+") + t.valeur).join("");
  const rng = CORE.mulberry32(31415);
  for (const e of CORE.ETAPES) {
    for (const calculs of [10, 5]) {
      for (let k = 0; k < PASSAGES; k += 1) {
        const passage = CORE.tirerEtape(e.numero, rng, calculs);
        assert.equal(passage.length, calculs === 5 ? 5 : e.calculs);
        assert.equal(new Set(passage.map(cle)).size, passage.length, `${e.code}, ${calculs} calculs : ${passage.map(ecrire).join(" | ")}`);
      }
    }
  }
  // Tous les calculs possibles d'un profil de nombres d'un chiffre, comptés
  // un par un : toujours au moins deux fois ce que le passage lui demande
  // (le tirage ne tourne pas en rond pour en trouver un neuf).
  const possibles = profil => {
    let combien = 0;
    const suite = termes => {
      if (termes.length === profil.l.length) {
        const a = CORE.analyser(termes);
        if (a && a.total >= 1 && (!profil.ok || profil.ok(a))) combien += 1;
        return;
      }
      for (let v = 1; v <= 9; v += 1) if (!termes.length || termes[termes.length - 1].valeur !== v) suite(termes.concat([terme(1, v)]));
    };
    suite([]);
    return combien;
  };
  const comptes = {};
  for (const e of CORE.ETAPES_FLASH) {
    for (const [profil, combien] of e.plan) {
      if (profil.l.length > 3 || profil.l.some(l => l !== 1)) continue;
      const n = possibles(profil);
      comptes[`${e.code}×${combien}`] = n;
      assert.ok(n >= 2 * combien, `${e.code} : ${n} calculs possibles pour ${combien} tirages`);
    }
  }
  assert.deepEqual([comptes["F01×10"], comptes["F02×10"], comptes["F05×10"]], [24, 23, 32], "20e kyu : 24 puis 23 calculs possibles ; 18e kyu, étape 1 : 32");
});

test("trois nombres : jamais « 9 + 8 − 9 », où le dernier nombre efface le premier (la réponse se lirait sans calculer)", () => {
  const rng = CORE.mulberry32(27182);
  let vus = 0;
  for (const e of CORE.ETAPES_COLONNE) {
    if (e.nombres !== 3) continue;
    for (let k = 0; k < PASSAGES; k += 1) {
      for (const c of CORE.tirerEtape(e.numero, rng, 10)) {
        vus += 1;
        const [x, , z] = c.termes;
        assert.ok(!(z.valeur === x.valeur && z.signe !== x.signe), `${e.code} : ${ecrire(c)}`);
      }
    }
  }
  assert.ok(vus >= 6 * PASSAGES * 10, "C01, C02, C04, C05, C06, C13, C14, C21 : les étapes à trois nombres");
});

// ------------------------------------------------- relecture Codex (22/11/2026)

test("Colonne : le boulier n'est jamais vide en cours de calcul — chaque sous-total vaut au moins 1 (300 passages et 300 entraînements par étape)", () => {
  const rng = CORE.mulberry32(16180);
  for (const e of CORE.ETAPES_COLONNE) {
    for (const calculs of [10, 5]) {
      for (let k = 0; k < PASSAGES; k += 1) {
        for (const c of CORE.tirerEtape(e.numero, rng, calculs)) assert.ok(affichable(c), `${e.code} : ${ecrire(c)}`);
      }
    }
  }
});

// Les garanties disent ce qui SORT ; ce test dit ce qui ne doit pas avoir DISPARU. Pour chaque étape de la Colonne,
// on cherche — sans le moteur — toutes les suites de signes qu'un calcul tenant la garantie peut avoir (des nombres
// tirés au hasard, pour chaque suite possible du format) ; le moteur doit les poser toutes. Ôter « + − + » du
// tirage du 3e kyu, par exemple, ne passait aucun test avant celui-ci.
test("Colonne : chaque étape pose TOUTES les suites de signes que sa garantie permet (aucune famille de calculs n'a disparu)", () => {
  const rng = CORE.mulberry32(14142);
  const suite = c => c.termes.map(t => (t.signe < 0 ? "−" : "+")).join("");
  const candidates = e => {
    const n = e.nombres;
    if (n === 10) { // la feuille japonaise : des additions, ou 4 nombres enlevés du 3e au 9e
      const liste = ["+".repeat(10)];
      const choisir = (debut, pris) => {
        if (pris.length === 4) { liste.push(Array.from({length: 10}, (_, i) => (pris.includes(i) ? "−" : "+")).join("")); return; }
        for (let i = debut; i <= 8; i += 1) choisir(i + 1, pris.concat([i]));
      };
      choisir(2, []);
      return liste;
    }
    return Array.from({length: 2 ** (n - 1)}, (_, m) => "+" + Array.from({length: n - 1}, (_, i) => ((m >> i) & 1 ? "−" : "+")).join(""));
  };
  let etapesAPlusieursSuites = 0;
  for (const e of CORE.ETAPES_COLONNE) {
    const garantie = GARANTIES[e.code].chaque;
    const poids = {};
    let total = 0;
    for (const signes of candidates(e)) {
      let bons = 0;
      for (let k = 0; k < 300; k += 1) {
        const c = {termes: (e.plan.some(([profil]) => profil.desordre) ? e.largeurs.slice().sort(() => rng() - 0.5) : e.largeurs).map((l, i) => terme(signes[i] === "−" ? -1 : 1, CORE.nombreDeChiffres(rng, l)))};
        if (!affichable(c)) continue;
        c.total = c.termes.reduce((x, t) => x + t.signe * t.valeur, 0);
        if (garantie(c)) bons += 1;
      }
      poids[signes] = bons;
      total += bons;
    }
    // Une suite compte dès qu'elle pèse 3 % des calculs possibles (en dessous, 3 000 tirages peuvent la manquer).
    const attendues = Object.keys(poids).filter(s => poids[s] >= 0.03 * total).sort();
    assert.ok(attendues.length >= 1, `${e.code} : au moins une suite de signes`);
    if (attendues.length > 1) etapesAPlusieursSuites += 1;
    const vues = new Set();
    for (let k = 0; k < PASSAGES; k += 1) CORE.tirerEtape(e.numero, rng, 10).forEach(c => vues.add(suite(c)));
    const manquantes = attendues.filter(s => !vues.has(s));
    assert.deepEqual(manquantes, [], `${e.code} : ces suites de signes devraient sortir et ne sortent jamais`);
  }
  assert.ok(etapesAPlusieursSuites >= 15, "la plupart des étapes de la Colonne ont plusieurs suites de signes");
});

test("un hasard truqué ne bloque jamais le tirage : il s'arrête, par une erreur ou par un passage complet", () => {
  // Toujours le même nombre : aucun calcul n'est possible, le tirage s'arrête par une erreur (il ne tourne pas sans fin).
  for (const numero of [101, 125, 201, 216, 228]) assert.throws(() => CORE.tirerEtape(numero, () => 0, 10), /tirage impossible/, `étape ${numero}`);
  // Deux nombres en alternance : un seul calcul possible au 20e kyu. Le passage sort quand même (le même calcul
  // dix fois) plutôt que de bloquer l'élève — avec un vrai hasard, ce filet n'est jamais atteint (test des doublons).
  let bascule = 0;
  const alterne = () => ((bascule++ % 2) ? 0.2 : 0);
  const passage = CORE.tirerEtape(101, alterne, 10);
  assert.equal(passage.length, 10);
  assert.ok(passage.every(c => GARANTIES.F01.chaque(c)));
});

// ---------------------------------------------------------------------------
// Correctif du 23/11/2026 (seconde relecture, sur la version en ligne) :
// les annulations en Colonne, « toujours 9 », la reprise d'un Flash interrompu.
// ---------------------------------------------------------------------------
const cleDe = c => c.termes.map(t => (t.signe < 0 ? "-" : "+") + t.valeur).join("");
const leMemeTotalAuPlus = passage => Math.max(...Object.values(passage.reduce((n, c) => { n[c.total] = (n[c.total] || 0) + 1; return n; }, {})));

test("nombres d'un chiffre : jamais un nombre ajouté puis retranché dans le même calcul (« 9 + 8 + 7 − 9 − 8 + 4 − 1 » se lisait « 7 + 4 − 1 ») — et rien d'imposé dès deux chiffres", () => {
  const rng = CORE.mulberry32(2311);
  const unChiffre = CORE.ETAPES_COLONNE.filter(e => e.chiffresMax === 1);
  assert.deepEqual(unChiffre.map(e => e.code), ["C01", "C02", "C03", "C04", "C05", "C06", "C07", "C08", "C09"]);
  for (const e of unChiffre) {
    const vus = new Set();
    for (const calculs of [10, 5]) {
      for (let k = 0; k < PASSAGES; k += 1) {
        CORE.tirerEtape(e.numero, rng, calculs).forEach(c => {
          vus.add(cleDe(c));
          assert.equal(seSimplifie(c), false, `${e.code} : ${ecrire(c)}`);
        });
      }
    }
    // Les quatre étapes où le hasard en donnait (4 à 7 calculs sur 10) gardent des milliers de calculs différents.
    if (e.nombres >= 5) assert.ok(vus.size >= 1500, `${e.code} : ${vus.size} calculs différents`);
  }
  // Le Flash n'a que des additions : la règle n'y retire rien (les comptes des calculs possibles sont inchangés, test des doublons).
  // À deux chiffres et plus, le hasard reste entier : les rares annulations (≈ 4 % à cinq nombres de 2 chiffres) sortent encore.
  let annulations = 0;
  for (let k = 0; k < PASSAGES; k += 1) annulations += CORE.tirerEtape(etapeDe("C17").numero, rng, 10).filter(seSimplifie).length;
  assert.ok(annulations >= 30 && annulations <= 300, `C17 : ${annulations} calculs sur 3 000 où un nombre s'annule (le hasard, pas une règle)`);
});

test("répondre toujours pareil ne réussit jamais : au plus 6 fois le même résultat dans un passage du Flash, 7 en Colonne (3 et 4 à l'entraînement) — 300 passages par étape", () => {
  const rng = CORE.mulberry32(979);
  for (const e of CORE.ETAPES) {
    for (let k = 0; k < PASSAGES; k += 1) {
      const passage = CORE.tirerEtape(e.numero, rng, 10);
      assert.ok(leMemeTotalAuPlus(passage) <= e.seuil - 1, `${e.code} : ${passage.map(c => c.total).join(" ")}`);
      const cinq = CORE.tirerEtape(e.numero, rng, 5);
      assert.ok(leMemeTotalAuPlus(cinq) <= (e.colonne ? 4 : 3), `${e.code}, entraînement : ${cinq.map(c => c.total).join(" ")}`);
    }
  }
  // 20e kyu, étape 2 : 14 des 23 calculs possibles valent 9. Le 9 reste le résultat le plus fréquent (il n'est pas
  // chassé), mais « 9 » dix fois ne suffit plus jamais — avant la règle, un passage sur trois.
  const possibles = new Map();
  let neufs = 0;
  let pleins = 0;
  for (let k = 0; k < 2000; k += 1) {
    const passage = CORE.tirerEtape(102, rng, 10);
    passage.forEach(c => possibles.set(cleDe(c), c.total));
    const n = passage.filter(c => c.total === 9).length;
    neufs += n;
    if (n === 6) pleins += 1;
    assert.ok(n <= 6);
  }
  assert.equal(possibles.size, 23, "les 23 calculs possibles sortent toujours tous");
  assert.equal([...possibles.values()].filter(t => t === 9).length, 14);
  assert.ok(neufs / 2000 >= 5 && pleins >= 400, `en moyenne ${neufs / 2000} calculs sur 10 valent 9 ; ${pleins} passages sur 2 000 en ont 6`);
});

test("reprise d'un Flash interrompu, à une étape : un AUTRE calcul du même genre — la garantie de l'étape tient, aucun calcul du passage n'est reposé, le plan des dix et le plafond tiennent (chaque étape, chaque place)", () => {
  const rng = CORE.mulberry32(4711);
  for (const e of CORE.ETAPES.filter(x => !x.dix && !x.feuille)) { // (la feuille des dan ne se rejoue jamais : la Colonne n'a pas de reprise)
    const garantie = GARANTIES[e.code];
    const reglages = CORE.reglagesEtape(e.numero, "bip", 10);
    for (let k = 0; k < 12; k += 1) {
      const passage = CORE.tirerSeance(reglages, rng);
      const avant = passage.slice();
      for (let index = 0; index < 10; index += 1) {
        const suite = CORE.remplacerCalcul(reglages, passage, index, rng);
        assert.deepEqual(passage, avant, "la suite reçue n'est pas touchée");
        assert.equal(suite.length, 10);
        suite.forEach((c, i) => { if (i !== index) assert.equal(c, passage[i], `${e.code} : les autres calculs sont les mêmes`); });
        const neuf = suite[index];
        const texte = `${e.code}, place ${index + 1} : ${ecrire(passage[index])} → ${ecrire(neuf)}`;
        assert.ok(!passage.some(c => cleDe(c) === cleDe(neuf)), `${texte} : déjà dans le passage`);
        assert.equal(neuf.termes.length, e.nombres, texte);
        assert.equal(neuf.total, neuf.termes.reduce((s, t) => s + t.signe * t.valeur, 0), texte);
        assert.ok(affichable(neuf), texte);
        assert.ok(garantie.chaque(neuf), `${texte} : ne tient pas ce que ${e.code} annonce`);
        if (garantie.passage) assert.deepEqual(garantie.passage(suite), garantie.attendu, `${texte} : le plan des dix calculs`);
        assert.ok(leMemeTotalAuPlus(suite) <= e.seuil - 1, `${texte} : ${suite.map(c => c.total).join(" ")}`);
        // Interrompu une seconde fois : le remplaçant se remplace lui aussi, toujours dans la garantie.
        const encore = CORE.remplacerCalcul(reglages, suite, index, rng)[index];
        assert.ok(garantie.chaque(encore) && cleDe(encore) !== cleDe(neuf) && !passage.some(c => cleDe(c) === cleDe(encore)), `${texte} → ${ecrire(encore)}`);
      }
    }
    // « M'entraîner » en 5 calculs : pareil.
    const cinq = CORE.reglagesEtape(e.numero, "bip", 5);
    const court = CORE.tirerSeance(cinq, rng);
    const suite = CORE.remplacerCalcul(cinq, court, 2, rng);
    assert.equal(suite.length, 5);
    assert.ok(garantie.chaque(suite[2]) && !court.some(c => cleDe(c) === cleDe(suite[2])), `${e.code}, entraînement : ${ecrire(suite[2])}`);
  }
});

test("reprise au 20e kyu, étape 2 : plus jamais « 1 + 9 + 6 » — trois nombres d'un chiffre posés par gestes directs, total jusqu'à 9 (2 000 reprises)", () => {
  const rng = CORE.mulberry32(196);
  const reglages = CORE.reglagesEtape(102, "bip", 10);
  for (let k = 0; k < 200; k += 1) {
    const passage = CORE.tirerSeance(reglages, rng);
    for (let index = 0; index < 10; index += 1) {
      const neuf = CORE.remplacerCalcul(reglages, passage, index, rng)[index];
      assert.ok(neuf.total <= 9 && pose(neuf.termes).retenues === 0, ecrire(neuf));
      assert.ok(parmi(neuf, "D"), `${ecrire(neuf)} : des gestes directs seulement`);
    }
  }
});

test("reprise aux deux étapes « les dix » : à 10 calculs, le calcul interrompu change de place avec un calcul pas encore montré (au dernier, il est rejoué) ; à 5, un des dix pas encore posés", () => {
  const rng = CORE.mulberry32(1010);
  for (const e of CORE.ETAPES.filter(x => x.dix)) {
    const dix = CORE.DIX[e.dix].map(([x, y]) => `+${x}+${y}`).sort();
    const reglages = CORE.reglagesEtape(e.numero, "bip", 10);
    for (let k = 0; k < 40; k += 1) {
      const passage = CORE.tirerSeance(reglages, rng);
      for (let index = 0; index < 10; index += 1) {
        const suite = CORE.remplacerCalcul(reglages, passage, index, rng);
        assert.deepEqual(suite.map(cleDe).sort(), dix, `${e.code} : toujours les dix calculs, chacun une fois`);
        assert.deepEqual(suite.slice(0, index), passage.slice(0, index), "les calculs déjà faits ne bougent pas");
        if (index < 9) {
          assert.notEqual(suite[index], passage[index], `${e.code}, place ${index + 1} : un autre calcul`);
          assert.ok(passage.indexOf(suite[index]) > index, "il vient de la suite, pas des calculs déjà faits");
        } else assert.equal(suite[9], passage[9], "le dernier ne peut qu'être rejoué");
      }
    }
    const cinq = CORE.reglagesEtape(e.numero, "bip", 5);
    for (let k = 0; k < 40; k += 1) {
      const court = CORE.tirerSeance(cinq, rng);
      const suite = CORE.remplacerCalcul(cinq, court, 1, rng);
      assert.ok(dix.includes(cleDe(suite[1])) && !court.some(c => cleDe(c) === cleDe(suite[1])), `${e.code}, entraînement : ${ecrire(suite[1])}`);
      assert.equal(new Set(suite.map(cleDe)).size, 5);
    }
  }
});

test("reprise : la séance libre tire comme avant (un tirage libre, à graine donnée) ; un calcul venu d'ailleurs ou un hasard truqué ne bloquent rien — le même calcul est rejoué", () => {
  const libre = CORE.normaliser("flash", {operations: "plusmoins", chiffresMin: 2, chiffresMax: 3, nombres: 4, temps: 5, calculs: 5, son: "bip"});
  const a = CORE.mulberry32(5);
  const b = CORE.mulberry32(5);
  const seance = CORE.tirerSeance(libre, a);
  CORE.tirerSeance(libre, b);
  const suite = CORE.remplacerCalcul(libre, seance, 3, a);
  assert.deepEqual(suite[3], CORE.tirerCalcul(libre, b), "le même tirage libre qu'avant le correctif");
  suite.forEach((c, i) => { if (i !== 3) assert.equal(c, seance[i]); });
  // Un calcul qui ne vient pas du tirage de l'étape (aucun profil connu) : rejoué tel quel.
  const reglages = CORE.reglagesEtape(102, "bip", 10);
  const passage = CORE.tirerSeance(reglages, a);
  const intrus = {termes: plus([1, 2, 5]), total: 8};
  const avecIntrus = passage.slice();
  avecIntrus[4] = intrus;
  assert.equal(CORE.remplacerCalcul(reglages, avecIntrus, 4, a)[4], intrus);
  // Un hasard truqué (toujours le même nombre) : aucun autre calcul possible, pas d'erreur, pas de boucle.
  for (const numero of [101, 102, 125, 140, 165]) {
    const r = CORE.reglagesEtape(numero, "bip", 10);
    const p = CORE.tirerSeance(r, a);
    assert.equal(CORE.remplacerCalcul(r, p, 0, () => 0)[0], p[0], `étape ${numero}`);
    assert.equal(CORE.remplacerCalcul(r, p, 0, () => 0.999999)[0], p[0], `étape ${numero}`);
  }
  // Une place qui n'existe pas : rien ne change.
  assert.deepEqual(CORE.remplacerCalcul(reglages, passage, 12, a), passage);
});

// Des élèves ont des grades (23/11/2026). Le parcours garde le RANG de la plus haute étape réussie : glisser une
// étape au milieu, en retirer une ou changer son seuil décalerait ce qu'ils ont gagné. Cette empreinte porte sur
// les 105 étapes en ligne du 28/11 au 26/12/2026 (101 à 179, 201 à 226), puis sur les 145 d'aujourd'hui ; des étapes ajoutées
// APRÈS ne changeraient pas la première. La changer = écrire d'abord la conversion des rangs
// enregistrés (comme RANGS_VERSION_1 de flash_anzan_parcours.js), et la tester.
// La Colonne de la version 2 (26 étapes), relue à travers la table du parcours : mêmes étapes, anciens numéros.
function colonneAvantV3() {
  const PARCOURS = require("../outils/calcul_mental/flash_anzan_parcours.js");
  const anciennes = PARCOURS.NUMEROS_VERSION_2.map(rang => CORE.ETAPES_COLONNE[rang - 1]);
  return anciennes.map((e, i) => {
    const duGrade = anciennes.filter(x => x.grade === e.grade);
    return {...e, numero: 201 + i, code: `C${String(i + 1).padStart(2, "0")}`, rang: duGrade.indexOf(e) + 1, sur: duGrade.length};
  });
}
const ligneEmpreinte = e => [e.numero, e.code, e.grade, e.rang, e.sur, e.seuil, e.chrono, e.nombres, e.chiffresMin, e.chiffresMax, e.dixiemes].join(" ");
test("les 105 étapes d'avant les dan de la Colonne, relues par NUMEROS_VERSION_2, redonnent leur empreinte : rien de ce qu'un élève a validé n'a bougé sans conversion", async () => {
  const {createHash} = await import("node:crypto");
  assert.equal(CORE.ETAPES_FLASH.length, 79);
  const lignes = CORE.ETAPES_FLASH.map(ligneEmpreinte).concat(colonneAvantV3().map(ligneEmpreinte));
  assert.equal(lignes.length, 105);
  assert.equal(createHash("sha256").update(lignes.join("\n")).digest("hex"), "0329a6d9dad442c619de61bdd94d72182d1ac8e76a8b8e496d0897249c57353e");
});
// La grille du 26/12/2026 : la changer, c'est d'abord écrire et tester la conversion des rangs (une version 4).
test("les 145 étapes en ligne gardent leur numéro, leur grade, leur rang et leur seuil", async () => {
  const {createHash} = await import("node:crypto");
  assert.equal(CORE.ETAPES.length, 145);
  assert.equal(createHash("sha256").update(CORE.ETAPES.map(e => ligneEmpreinte(e) + " " + e.calculs).join("\n")).digest("hex"), "41aa1e50cae4306d6772ff67eca5d916fc8640422e9512289f26a75d8158117a");
});

// Les marches du Flash (28/11/2026) : la grille d'AVANT, relue à travers la table de conversion du parcours, redonne
// l'empreinte d'avant ce lot (celle des 91 étapes, 3fc084b3…). Chaque ancienne étape a donc, à son nouveau rang,
// exactement la même étape (grade, seuil, nombres, chiffres, temps), dans le même ordre : convertir un rang ne
// change jamais ce qui a été réussi.
test("la grille d'avant les marches, relue par RANGS_VERSION_1, redonne l'empreinte d'avant : chaque ancienne étape est à son nouveau rang, la même", async () => {
  const {createHash} = await import("node:crypto");
  const PARCOURS = require("../outils/calcul_mental/flash_anzan_parcours.js");
  const anciennes = PARCOURS.RANGS_VERSION_1.map(rang => CORE.ETAPES_FLASH[rang - 1]);
  assert.equal(anciennes.length, 65);
  const parGrade = {};
  anciennes.forEach(e => { parGrade[e.grade] = (parGrade[e.grade] || 0) + 1; });
  const rangs = {};
  const lignes = anciennes.map((e, i) => {
    rangs[e.grade] = (rangs[e.grade] || 0) + 1;
    return ligneEmpreinte({...e, numero: 101 + i, code: `F${String(i + 1).padStart(2, "0")}`, rang: rangs[e.grade], sur: parGrade[e.grade]});
  }).concat(colonneAvantV3().map(ligneEmpreinte));
  assert.equal(createHash("sha256").update(lignes.join("\n")).digest("hex"), "3fc084b3e8226d1afeb0839b661e5928c06a029bbbc79b23e5e3c4346b673cf6");
  // Et l'épreuve japonaise d'un grade reste sa dernière étape : la marche est toujours AVANT.
  anciennes.forEach((e, i) => { if (e.japonais) assert.equal(e.rang, e.sur, `${e.code} : l'épreuve reste la dernière étape`); });
});

// Les 14 marches, telles que Gwenaël les a choisies (28/11/2026) : [grade, nombres, chiffres, temps de la série en
// dixièmes, rang dans le grade]. Chacune donne le nombre de nombres de l'épreuve qui la suit, avec plus de temps.
const MARCHES = [
  [7, 8, 1, 160, 1], [12, 3, 2, 70, 1], [13, 4, 2, 80, 1], [14, 5, 2, 90, 1], [15, 6, 2, 100, 1], [16, 7, 2, 110, 1],
  [17, 8, 2, 120, 1], [18, 9, 2, 130, 1], [18, 10, 2, 140, 2], [22, 4, 3, 50, 4], [23, 6, 3, 60, 1], [24, 8, 3, 70, 1],
  [25, 10, 3, 80, 1], [26, 12, 3, 85, 1]
];
test("les 14 marches du 28/11/2026 : là où l'épreuve japonaise sautait, une étape avant elle — jamais une épreuve, jamais en dernier", () => {
  const PARCOURS = require("../outils/calcul_mental/flash_anzan_parcours.js");
  const images = new Set(PARCOURS.RANGS_VERSION_1);
  const ajoutees = CORE.ETAPES_FLASH.filter((e, i) => !images.has(i + 1));
  assert.deepEqual(ajoutees.map(e => [e.grade, e.nombres, e.chiffresMax, e.dixiemes, e.rang]), MARCHES);
  ajoutees.forEach(e => {
    assert.ok(!e.japonais, `${e.code} : une marche n'est pas une épreuve`);
    assert.ok(e.rang < e.sur, `${e.code} : l'épreuve reste la dernière étape du grade`);
    assert.equal(e.chiffresMin, e.chiffresMax);
    assert.ok(e.hasard, `${e.code} : des nombres tirés au hasard, comme l'épreuve`);
    const epreuve = CORE.etapesDuGrade(e.grade).slice(-1)[0];
    assert.ok(epreuve.japonais || e.grade === 7, `${e.code} : avant l'épreuve japonaise`);
    assert.ok(e.dixiemes > epreuve.dixiemes || e.nombres < epreuve.nombres, `${e.code} : plus facile que l'épreuve`);
  });
  // Le 2e et le 1er kyu, le 1er dan et le 7e dan et au-delà ne bougent pas.
  [19, 20, 21].concat(Array.from({length: 14}, (_, i) => 27 + i)).forEach(n => {
    assert.ok(CORE.etapesDuGrade(n).every(e => images.has(CORE.rangEtape(e.numero))), `${CORE.nomGrade(n)} : inchangé`);
  });
});
