// Lot « journal des étoiles » de Défi calcul — le test du « relecteur
// hostile » (14/12/2026, après la 2e relecture de Codex) : au lieu de cas
// choisis un par un, une VRAIE histoire, jouée sur trois appareils, au
// plafond de ce que le lot garde (plus de 100 calculs ratés, un journal des
// étoiles plein), puis réunie de toutes les façons possibles.
// LOT RÉDUIT (14/12, choix de Gwenaël) : les séances et les minutes restent
// celles du moteur en ligne — 60 gardées, leur compte, leur réunion : ce lot
// n'y touche pas, et ce test ne les regarde pas (`sansLesSeances`). Ce qui
// doit tenir, quel que soit l'ordre, pour TOUT LE RESTE (les étoiles, les
// calculs ratés, le journal des étoiles, les jours, les ceintures) :
//  - la réunion ne dépend ni du sens (a + b = b + a), ni de l'ordre ni du
//    regroupement de trois copies ; réunir une copie déjà reçue ne change
//    rien ; écrire puis relire ne change rien ;
//  - le journal ne dépasse jamais 2 000 nombres, ne garde rien d'un jour
//    parti, et garde chaque geste des jours qu'il garde ;
//  - les 100 calculs ratés gardés sont les 100 plus récents.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const CORE = require("../outils/calcul_mental/defi_calcul_core.js");
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const CARTE = CORE.carte();

// Un hasard qui se rejoue (le même à chaque lancement).
function hasard(graine) {
  let x = graine >>> 0;
  return () => {
    x = (x + 0x6D2B79F5) >>> 0;
    let t = x;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rate = Array.from({length: 12}, () => ({juste: false, ms: 2000}));
// Les étoiles qu'un élève neuf peut tenter (chaque « Je tente » raté y est un geste).
const ETOILES = P.CODES.flatMap(m => [[m, 1], [m, 2]]).filter(([module, niveau]) => {
  const [g] = P.gestesDe(P.appliquerTentative(P.creerParcours(), {module, niveau, reponses: rate}, {aujourdhui: "2026-03-02", carte: CARTE}).parcours.gestes);
  return g && g.module === module && g.niveau === niveau;
});

// Une séance finie, avec ses calculs du jour (comme tests/defi-calcul-lot-K1-donnees.test.mjs).
function seance(p, jour, alea) {
  p = P.ouvrirSeance(p, CARTE, {aujourdhui: jour, alea});
  P.tirerCalculsDuJour(p, CARTE, {aujourdhui: jour, maximum: 999}).forEach(c => {
    let r = P.appliquerRetour(p, {module: c.module, niveau: c.niveau, juste: true, ms: 1500, type: "P"}, {aujourdhui: jour});
    if (r.mouvement.secondAVenir) r = P.appliquerRetour(r.parcours, {module: c.module, niveau: c.niveau, juste: true, ms: 1500, type: "P"}, {aujourdhui: jour});
    p = r.parcours;
  });
  p = P.noterTemps(p, 120);
  p = P.terminerCalculsDuJour(p, {aujourdhui: jour, carte: CARTE}).parcours;
  return P.seanceOuverte(p, jour) ? P.fermerSeance(p, CARTE, {aujourdhui: jour, force: true}).parcours : p;
}

// Le relevé de ce qui s'est VRAIMENT passé sur un appareil, tenu à part du
// moteur : ses séances, ses jours de travail, ses gestes, ses calculs ratés.
const releve = () => ({seances: [], jours: new Set(), gestes: new Map(), rates: []});

// Une journée sur un appareil : une séance (parfois aucune, parfois deux),
// quelques « Je tente » ratés (le journal se remplit), trois calculs ratés
// notés à la même minute.
function journee(p, jour, alea, appareil, r) {
  const sorte = alea();
  const seances = sorte < .12 ? 0 : sorte < .24 ? 2 : 1;
  for (let k = 0; k < seances; k += 1) {
    p = seance(p, jour, alea());
    r.seances.push(jour);
  }
  const combien = 5 + Math.floor(alea() * 5);
  for (let k = 0; k < combien; k += 1) {
    const [module, niveau] = ETOILES[Math.floor(alea() * ETOILES.length)];
    p = P.appliquerTentative(p, {module, niveau, reponses: rate}, {aujourdhui: jour, carte: CARTE}).parcours;
    const cle = `${jour} ${module}-${niveau} tenteRate`;
    r.gestes.set(cle, (r.gestes.get(cle) || 0) + 1);
  }
  for (let k = 0; k < 3; k += 1) {
    const a = 1 + Math.floor(alea() * 90);
    const b = 1 + Math.floor(alea() * 9);
    p = P.noterRate(p, {module: "A2", niveau: 3, texte: `${a} + ${b}`, ecrit: String(a + b + 1), attendue: String(a + b), activite: 1},
      {aujourdhui: jour, minute: 600 + k});
    r.rates.push({cle: `${jour} ${600 + k} ${a} + ${b}`, quand: `${jour} ${600 + k}`});
  }
  r.jours.add(jour);
  return p;
}

// Ce qu'une page de version 24 gardait d'une copie : 60 séances, 60 jours,
// 30 calculs ratés, pas de journal des étoiles ; le compte entier.
function enVersion24(p) {
  const q = JSON.parse(JSON.stringify(p));
  q.version = 24;
  const n = q.seances.length;
  q.seances = q.seances.slice(Math.max(0, n - 60));
  P.JOURNAL.forEach(champ => { q.journal[champ] = q.journal[champ].slice(Math.max(0, n - 60)); });
  q.jours = q.jours.slice(-60);
  q.rates = q.rates.slice(-30 * 23);
  delete q.gestes;
  return q;
}

const DEBUT = "2026-03-02"; // un lundi
const jourN = n => P.ajouterJours(DEBUT, n);
const FIN = jourN(259);

// L'histoire : 150 jours sur un seul appareil (X) ; puis A continue 110
// jours, B (hors ligne) en joue 50 de son côté, les mêmes jours ; C est la
// vieille page de version 24 restée sur l'ordinateur du collège, au jour 150.
// Chaque copie SAIT ce qu'ont fait certains appareils : x et c, X ; a, X et
// A ; b, X et B (c n'a pas de journal des étoiles : la version 24 n'en
// avait pas).
const histoire = (() => {
  const alea = hasard(20261214);
  const R = {X: releve(), A: releve(), B: releve()};
  let x = P.creerParcours();
  for (let n = 0; n < 150; n += 1) x = journee(x, jourN(n), alea, 0, R.X);
  let a = x;
  let b = x;
  for (let n = 150; n < 260; n += 1) a = journee(a, jourN(n), alea, 1, R.A);
  for (let n = 150; n < 200; n += 1) b = journee(b, jourN(n), alea, 2, R.B);
  const c = enVersion24(x);
  const sait = new Map([[x, ["X"]], [a, ["X", "A"]], [b, ["X", "B"]], [c, ["X"]]]);
  return {x, a, b, c, R, sait, noms: new Map([[x, "x"], [a, "a"], [b, "b"], [c, "c"]])};
})();

const o = {aujourdhui: FIN, carte: CARTE};
// Une réunion garde la liste des copies qu'elle réunit (pour la vérité).
const venues = new WeakMap();
const F = (p, q) => {
  const r = P.fusionner(p, q, o);
  venues.set(r, [...(venues.get(p) || [p]), ...(venues.get(q) || [q])]);
  return r;
};
const copiesDe = r => [...new Set(venues.get(r) || [r])];
const appareilsDe = r => [...new Set(copiesDe(r).flatMap(c => histoire.sait.get(c)))];
const relu = p => P.normaliserParcours(JSON.parse(JSON.stringify(p)), {aujourdhui: FIN});
// Tout sauf les séances (la séance ouverte, les séances finies, leur journal) : le lot n'y touche pas.
const sansLesSeances = p => { const {seance, seances, journal, ...reste} = relu(p); return reste; };
const egal = (p, q, quoi) => assert.deepEqual(sansLesSeances(p), sansLesSeances(q), quoi);

// La vérité d'une réunion, tirée des seuls relevés.
function verite(r) {
  const appareils = appareilsDe(r).map(n => histoire.R[n]);
  const seances = appareils.flatMap(x => x.seances);
  const jours = new Set(appareils.flatMap(x => [...x.jours]));
  // Les gestes : chaque copie compte ceux de ses appareils (c : aucun) ; la réunion, le plus grand.
  const gestes = new Map();
  copiesDe(r).forEach(copie => {
    const ici = new Map();
    if (copie !== histoire.c) histoire.sait.get(copie).forEach(n => histoire.R[n].gestes.forEach((k, cle) => ici.set(cle, (ici.get(cle) || 0) + k)));
    ici.forEach((k, cle) => gestes.set(cle, Math.max(gestes.get(cle) || 0, k)));
  });
  // Les calculs ratés : chaque copie garde les plus récents de ses appareils (100 ; la vieille page, 30) ;
  // la réunion, les 100 plus récents de ce que ses copies gardent. (Une minute par calcul sur un appareil ;
  // deux appareils peuvent noter à la même minute.)
  const rates = new Set();
  copiesDe(r).forEach(copie => {
    const siens = histoire.sait.get(copie).flatMap(n => histoire.R[n].rates).sort((x, y) => (x.quand < y.quand ? -1 : x.quand > y.quand ? 1 : 0));
    siens.slice(-(copie === histoire.c ? 30 : 100)).forEach(x => rates.add(x.cle));
  });
  return {seances, jours, gestes, rates};
}

test("l'histoire est bien au plafond : plus de 250 séances jouées, des jours sans séance et à deux séances, plus de 100 calculs ratés, un journal des étoiles plein", () => {
  const {a, b, R} = histoire;
  const toutes = [...R.X.seances, ...R.A.seances, ...R.B.seances];
  assert.ok(toutes.length > 250, `${toutes.length} séances`);
  assert.ok([...R.X.jours].some(j => !R.X.seances.includes(j)), "des jours sans séance");
  assert.ok(R.X.seances.some((j, i) => R.X.seances.indexOf(j) !== i), "des jours à deux séances");
  assert.equal(a.seances.length, 60, "60 séances gardées, comme en ligne");
  assert.equal(P.ratesDe(a.rates).length, 100);
  assert.ok(a.gestes.length > 1900 && a.gestes.length <= P.GESTES.garder, `${a.gestes.length} nombres`);
  assert.ok(a.gestes[0] >= P.GESTES.coupe, "des jours sont partis");
});

test("une copie écrite par le moteur se relit telle quelle (rien ne se perd à la première relecture)", () => {
  const {x, a, b, c} = histoire;
  for (const p of [x, a, b]) assert.deepEqual(relu(p), JSON.parse(JSON.stringify(p)));
  const lc = relu(c);
  assert.deepEqual([lc.seances, lc.journal, lc.seance.n], [c.seances, c.journal, c.seance.n]);
  assert.deepEqual(P.ratesDe(lc.rates), P.ratesDe(c.rates));
});

test("deux copies : le même résultat dans les deux sens ; réunir encore ne change rien ; écrire et relire non plus", () => {
  const {x, a, b, c} = histoire;
  const copies = {x, a, b, c};
  for (const [nx, p] of Object.entries(copies)) {
    for (const [ny, q] of Object.entries(copies)) {
      const pq = F(p, q);
      egal(pq, F(q, p), `${nx} + ${ny} = ${ny} + ${nx}`);
      egal(F(pq, pq), pq, `(${nx} + ${ny}) réuni à lui-même`);
      egal(F(pq, p), pq, `(${nx} + ${ny}) + ${nx} : déjà reçu`);
      egal(F(pq, q), pq, `(${nx} + ${ny}) + ${ny} : déjà reçu`);
      assert.deepEqual(relu(pq), JSON.parse(JSON.stringify(pq)), "écrit puis relu");
    }
  }
});

// Toutes les façons de réunir des copies, deux à deux, dans tous les ordres.
function reunions(copies) {
  if (copies.length === 1) return [copies[0]];
  const resultats = [];
  for (let i = 0; i < copies.length; i += 1) {
    for (let j = 0; j < copies.length; j += 1) {
      if (i === j) continue;
      const reste = copies.filter((_, k) => k !== i && k !== j);
      reunions([F(copies[i], copies[j]), ...reste]).forEach(r => resultats.push(r));
    }
  }
  return resultats;
}

test("trois et quatre copies (dont la vieille page de version 24) : le même résultat dans tous les ordres et tous les regroupements", () => {
  const {x, a, b, c} = histoire;
  for (const groupe of [[a, b, c], [x, b, c], [a, x, c], [a, b, x]]) {
    const tous = reunions(groupe);
    assert.equal(tous.length, 12);
    tous.forEach((r, i) => egal(r, tous[0], `réunion ${i}`));
  }
  const quatre = reunions([a, b, c, x]);
  assert.equal(quatre.length, 144);
  quatre.forEach((r, i) => egal(r, quatre[0], `quatre copies, réunion ${i}`));
});

// Toutes les réunions utiles : chaque copie, chaque paire, les trois et quatre.
const toutesLesReunions = () => {
  const {x, a, b, c} = histoire;
  const liste = [x, a, b, c];
  [[x, a], [x, b], [x, c], [a, b], [a, c], [b, c]].forEach(([p, q]) => liste.push(F(p, q)));
  [[a, b, c], [x, b, c], [a, x, c], [a, b, x]].forEach(([p, q, r]) => liste.push(F(F(p, q), r)));
  liste.push(F(F(a, c), F(b, x)));
  return liste;
};

test("le journal des étoiles réuni : 2 000 nombres au plus, rien d'un jour parti, chaque geste des jours gardés autant de fois que le relevé le dit", () => {
  for (const r of toutesLesReunions()) {
    const gestes = relu(r).gestes;
    assert.ok(gestes.length <= P.GESTES.garder);
    const coupe = gestes[0] >= P.GESTES.coupe && gestes[0] < P.GESTES.jour ? P.ajouterJours("2026-01-01", gestes[0] - P.GESTES.coupe) : "";
    const lus = new Map();
    P.gestesDe(gestes).forEach(g => {
      assert.ok(g.jour > coupe);
      const cle = `${g.jour} ${g.module}-${g.niveau} ${g.quoi}`;
      lus.set(cle, (lus.get(cle) || 0) + 1);
    });
    const attendu = new Map([...verite(r).gestes].filter(([cle]) => cle.slice(0, 10) > coupe));
    assert.deepEqual(lus, attendu, copiesDe(r).map(c => histoire.noms.get(c)).join(" + "));
  }
  const plein = F(F(histoire.a, histoire.c), histoire.b);
  assert.ok(plein.gestes[0] >= P.GESTES.coupe && plein.gestes[0] < P.GESTES.jour, "le journal réuni est plein : des jours sont partis");
});

test("les calculs ratés réunis : 100 au plus, tous vrais, et aucun oublié qui soit plus récent que le plus ancien gardé", () => {
  for (const r of toutesLesReunions()) {
    const vrais = verite(r).rates;
    const lus = P.ratesDe(r.rates).map(x => `${x.jour} ${x.minute} ${x.texte}`);
    assert.ok(lus.length <= 100);
    lus.forEach(cle => assert.ok(vrais.has(cle), cle));
    assert.equal(new Set(lus).size, lus.length, "chacun une fois");
    if (lus.length < 100) { assert.equal(lus.length, vrais.size); continue; }
    const quand = cle => cle.split(" ").slice(0, 2).join(" ");
    const plusAncien = lus.map(quand).sort()[0];
    [...vrais].filter(cle => quand(cle) > plusAncien).forEach(cle => assert.ok(lus.includes(cle), `${cle} oublié alors que plus récent`));
  }
});

