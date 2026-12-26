// Relecture GPT du 26/12/2026 : chaque perte qu'elle a reproduite, rejouée dans
// les DEUX moteurs (Anzan, Anzan × ÷) avec un serveur et des appareils simulés.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const HABILLAGE = require("../outils/calcul_mental/flash_anzan_suivi.js");
const FOIS = require("../outils/calcul_mental/anzan_fois_parcours.js");
const FLASH = require("../outils/calcul_mental/flash_anzan_parcours.js");
const CORE = require("../outils/calcul_mental/flash_anzan_core.js");
const CORE_FOIS = require("../outils/calcul_mental/anzan_fois_core.js");
const CODE = "ABCDEF";

const reglagesDe = numero => { const e = CORE.etape(numero); return {operations: e.operations, chiffresMin: e.chiffresMin, chiffresMax: e.chiffresMax, nombres: e.nombres, calculs: e.calculs, etape: numero}; };
const APPLIS = [
  {nom: "Anzan × ÷", P: FOIS, version: 1, seance: (id, x = {}) => ({id, mode: "grade", operation: "fois", etape: 110, faits: 10, score: 9, ...x}),
    autre: id => ({id, mode: "grade", operation: "divise", etape: 2410, faits: 10, score: 9}), rang: p => p.fois || 0,
    note: (p, s, jour) => FOIS.noterSeance(p, s, jour), reglages: {operation: "divise"}, iJour: 0, iId: 9, iOrdre: 10},
  {nom: "Anzan", P: FLASH, version: 3, seance: (id, x = {}) => ({id, mode: "grade", reglages: reglagesDe(101), faits: 10, score: 9, ...x}),
    autre: id => ({id, mode: "grade", reglages: reglagesDe(201), faits: 10, score: 9}), rang: p => p.etapeFlash || 0,
    note: (p, s, jour) => FLASH.noterSeance(p, s, jour).parcours, reglages: {mode: "colonne"}, iJour: 0, iId: 10, iOrdre: 11}
];
function memoire() {
  const m = new Map();
  const s = {m, pleine: false, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (s.pleine) throw new Error("plein"); m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; }};
  return s;
}
function serveur(version) {
  const s = {compte: null, envois: [], retenir: null, async fetch(url, o) {
    const corps = JSON.parse(o.body);
    const rendre = (status, donnees) => ({status, headers: {get: () => null}, json: async () => JSON.parse(JSON.stringify(donnees))});
    if (url.endsWith("/api/eleve.php")) return rendre(200, {ok: true, prenom: "Léa", classe: "405"});
    if (corps.lire) {
      const reponse = {ok: true, existe: Boolean(s.compte), version_min: version, ...(s.compte || {})};
      if (s.retenir) await s.retenir;
      return rendre(200, reponse);
    }
    s.envois.push(corps);
    if ((s.compte ? s.compte.revision : 0) !== corps.base_revision) return rendre(409, {ok: false, ...s.compte});
    s.compte = {revision: corps.base_revision + 1, parcours: corps.parcours};
    return rendre(200, {ok: true, revision: s.compte.revision});
  }};
  return s;
}
function page(A, s, local) {
  const minuteurs = [];
  const session = memoire();
  session.setItem(A.P.CLE_CODE, CODE);
  const fenetre = {localStorage: local, sessionStorage: session, location: {hash: "", assign() {}}, setTimeout: f => { minuteurs.push(f); return minuteurs.length; }, clearTimeout: id => { minuteurs[id - 1] = null; }, addEventListener() {}, setInterval() {}};
  const suivi = HABILLAGE.creer({moteur: A.P, fenetre, document: null, navigator: {}, fetch: s.fetch});
  const souffler = async (envoyer = true) => { for (let i = 0; i < 12; i += 1) { if (envoyer) minuteurs.splice(0).filter(Boolean).forEach(f => f()); await new Promise(r => setImmediate(r)); } };
  return {suivi, client: suivi.client, souffler};
}
const nb = p => Object.keys(p.seances).length;

for (const A of APPLIS) {
  test(`${A.nom}, B1 : la mémoire de l'appareil est pleine — changer un réglage n'envoie jamais un parcours vidé`, async () => {
    const s = serveur(A.version);
    s.compte = {revision: 14, parcours: A.note(A.P.creer(), A.seance(5), "2026-12-20")};
    const local = memoire();
    const x = page(A, s, local);
    local.pleine = true;
    x.client.demarrer(); await x.souffler();
    x.suivi.ecrire((P, avant) => P.sauverReglages(avant, A.reglages));
    await x.souffler();
    assert.equal(nb(s.compte.parcours), 1, "la séance est toujours là");
    assert.ok(A.rang(s.compte.parcours) > 0, "le grade aussi");
    assert.ok(s.envois.every(e => nb(e.parcours) === 1), "aucun envoi amputé");
  });

  test(`${A.nom}, B2 : une réponse tardive n'efface pas la séance d'un autre onglet, et elle finit par partir`, async () => {
    const s = serveur(A.version);
    s.compte = {revision: 3, parcours: A.note(A.P.creer(), A.autre(8), "2026-12-20")};
    const local = memoire();
    const a = page(A, s, local);
    a.client.demarrer(); await a.souffler();
    let lacher; s.retenir = new Promise(r => { lacher = r; });
    const b = page(A, s, local);
    b.client.demarrer(); await b.souffler();
    a.client.noterUneSeance(A.seance(77)); // l'onglet A se ferme avant son envoi
    lacher(); s.retenir = null;
    await b.souffler();
    assert.equal(nb(A.P.charger(local, CODE)), 2, "la case garde les deux");
    assert.equal(nb(s.compte.parcours), 2, "et B l'a envoyée");
    assert.equal(b.client.sync.dirty, false);
  });

  test(`${A.nom}, B3 : le professeur restaure pendant une série — elle ne compte pas dans le nouveau parcours`, async () => {
    const s = serveur(A.version);
    s.compte = {revision: 3, parcours: A.note(A.P.creer(), A.autre(8), "2026-12-20")};
    const x = page(A, s, memoire());
    x.client.demarrer(); await x.souffler();
    const serie = {};
    x.suivi.parcoursChange(serie, true);
    x.client.noterUneSeance(A.seance(9, {faits: 5, score: 5})); await x.souffler();
    assert.equal(x.suivi.parcoursChange(serie), false, "un envoi ordinaire ne l'arrête pas");
    s.compte = {revision: 9, parcours: {version: A.version, epoque: 1}};
    x.client.noterUneSeance(A.seance(9, {faits: 6, score: 6})); await x.souffler();
    assert.equal(x.suivi.parcoursChange(serie), true, "la page doit s'arrêter");
    assert.equal(nb(x.client.parcours), 0);
    x.suivi.parcoursChange(serie, true);
    assert.equal(x.suivi.parcoursChange(serie), false, "la série suivante compte");
  });

  test(`${A.nom}, I2 : du travail jamais envoyé attend un an ; une copie déjà envoyée part à 90 jours`, () => {
    const jour = 24 * 60 * 60 * 1000;
    for (const [dirty, age, reste] of [[true, 91, true], [true, 361, false], [false, 91, false]]) {
      const st = memoire();
      A.P.sauver(st, A.note(A.P.creer(), A.seance(5), "2026-09-01"), CODE);
      A.P.sauverSync(st, CODE, {revision: 1, dirty, detache: false, maj: 1000});
      A.P.purger(st, {maintenant: 1000 + age * jour});
      assert.equal(nb(A.P.charger(st, CODE)) === 1, reste, `${dirty} ${age}`);
    }
  });

  test(`${A.nom}, I3 : deux séances différentes au même identifiant restent deux, pareil dans les deux sens, et ne se multiplient pas`, () => {
    const a = A.note(A.P.creer(), A.seance(42), "2026-12-24");
    const b = A.note(A.P.creer(), A.autre(42), "2026-12-25");
    const f = A.P.fusionner(a, b);
    assert.equal(nb(f), 2);
    assert.deepEqual(f, A.P.fusionner(b, a));
    for (const g of [A.P.fusionner(f, a), A.P.fusionner(b, f), A.P.fusionner(f, f)]) assert.deepEqual(g, f);
    // La série en cours continue sous son identifiant, sans doubler.
    const suite = A.P.fusionner(A.note(a, A.seance(42, {score: 10}), "2026-12-24"), f);
    assert.equal(nb(suite), 2);
  });

  test(`${A.nom}, I4 et I5 : la séance du jour d'un appareil en retard reste parmi les 500 ; le premier et le dernier jour sont des dates`, () => {
    let plein = A.P.creer();
    const modele = Object.values(A.note(A.P.creer(), A.seance(1), "2026-11-01").seances)[0];
    for (let i = 1; i <= 500; i += 1) { const l = modele.slice(); l[A.iJour] = `2026-${i <= 250 ? "11" : "12"}-01`; l[A.iId] = 1000 + i; l[A.iOrdre] = i; plein.seances[i] = l; }
    plein = A.P.normaliser(plein);
    assert.equal(nb(plein), 500);
    const f = A.P.fusionner(plein, A.note(A.P.creer(), A.autre(7), "2026-12-26"));
    assert.equal(nb(f), 500);
    assert.ok(Object.values(f.seances).some(s => s[A.iId] === 7), "gardée");
    assert.ok(!Object.values(f.seances).some(s => s[A.iId] === 1001), "la plus ancienne est sortie");
    const r = A.P.resume(f);
    assert.deepEqual([r.premier, r.dernier], ["2026-11-01", "2026-12-26"]);
  });

  test(`${A.nom}, I6 : une copie abîmée ne l'emporte pas ; une vraie remise à zéro, si`, () => {
    const sain = A.note(A.P.creer(), A.seance(5), "2026-12-20");
    for (const seances of ["???", null, 12]) assert.deepEqual(A.P.fusionner(sain, {version: A.version, epoque: 9, seances}), sain);
    assert.equal(nb(A.P.fusionner(sain, {version: A.version, epoque: 1})), 0);
  });
}

test("I1 : les séances de la toute première version d'Anzan × ÷ sont reprises, même écrites plus tard ; un effacement les efface", () => {
  const st = memoire();
  const vieille = (id, jour) => ({version: 1, epoque: 0, reglages: {}, seances: {1: [jour, "grade", "fois", 0, 0, 110, 10, 10, 9, id, 1]}});
  st.setItem(FOIS.CLE_STOCKAGE_PREMIERE, JSON.stringify(vieille(123456789, "2026-12-26")));
  let p = FOIS.charger(st, "");
  assert.equal(nb(p), 1);
  FOIS.sauver(st, p, "");
  assert.equal(st.getItem(FOIS.CLE_STOCKAGE_PREMIERE), null, "elle ne reste pas");
  st.setItem(FOIS.CLE_STOCKAGE_PREMIERE, JSON.stringify(vieille(999999999, "2026-12-27"))); // un onglet resté ouvert
  p = FOIS.charger(st, "");
  assert.equal(nb(p), 2);
  FOIS.sauver(st, FOIS.effacer(p), "");
  st.setItem(FOIS.CLE_STOCKAGE_PREMIERE, JSON.stringify(vieille(999999999, "2026-12-27")));
  assert.equal(nb(FOIS.charger(st, "")), 0, "effacé pour de bon");
});

test("I12 : une feuille des dan réussie n'est pas « arrêtée », et se lit sur ses calculs prévus, chez l'élève et chez le professeur", () => {
  const feuille = CORE.ETAPES_COLONNE ? CORE.ETAPES_COLONNE.find(e => e.feuille).numero : 235;
  const numero = CORE.etape(feuille) && CORE.etape(feuille).feuille ? feuille : Array.from({length: 66}, (_, i) => 201 + i).find(n => CORE.etape(n).feuille);
  const p = FLASH.noterSeance(FLASH.creer(), {id: 3, mode: "grade", reglages: reglagesDe(numero), faits: 10, score: 10}, "2026-12-26").parcours;
  const [vue] = FLASH.historique(p);
  assert.deepEqual([vue.arretee, vue.reussi, vue.feuille, vue.calculs], [false, true, true, 30]);
  assert.match(FLASH.libelleGrade({...vue, score: 3}).details, /pas encore/);
  const [autre] = FOIS.historique(FOIS.noterSeance(FOIS.creer(), {id: 3, mode: "grade", operation: "fois", etape: 1420, faits: 20, score: 20}, "2026-12-26"));
  assert.deepEqual([autre.arretee, autre.feuille, autre.calculs], [false, true, 60]);
  assert.match(lire("_serveur/public/prof/index.php"), /score: `\$\{s\.score\}\/\$\{s\.feuille \? s\.calculs : s\.faits\}`/);
});

test("I13, I14 : chaque colonne part du haut, et se redimensionne aussi pendant un grade", () => {
  const html = lire("outils/calcul_mental/flash_anzan.html");
  assert.match(html, /tailleColonne\(\);\s*\$\("scene"\)\.scrollTop = 0;/);
  assert.match(html, /seance\.phase === "reponse" && !\$\("colonne"\)\.hidden\) tailleColonne\(\)/);
});

test("M2, M3, M4 : pas deux fois le même calcul en libre ; sans retenue, jamais cinq fois le même quotient ; la fin du 2e kyu est mêlée", () => {
  const rng = CORE_FOIS.mulberry32(26);
  for (let t = 0; t < 400; t += 1) {
    const l = CORE.tirerSeance({operations: "plus", chiffresMin: 1, chiffresMax: 1, nombres: 2, calculs: 10}, rng);
    assert.equal(new Set(l.map(c => JSON.stringify(c.termes))).size, 10);
  }
  const plus = l => Math.max(...Object.values(l.reduce((m, v) => ({...m, [v]: (m[v] || 0) + 1}), {})));
  const formes = new Set();
  for (let t = 0; t < 400; t += 1) {
    const l = CORE_FOIS.tirerEtape(2520, rng);
    assert.ok(plus(l.map(c => c.b)) <= 4 && plus(l.map(c => c.a)) <= 3, JSON.stringify(l));
    formes.add(CORE_FOIS.tirerEtape(1220, rng).map(c => String(c.a).length).join(""));
  }
  assert.ok(formes.size > 4, "l'ordre des largeurs varie");
});

test("les épreuves à imprimer s'ouvrent depuis l'écran des grades des deux Anzan, et la flèche y ramène — pas de troisième icône", () => {
  for (const [f, d] of [["flash_anzan", "anzan"], ["anzan_fois", "anzan-fois"]]) {
    assert.ok(lire(`outils/calcul_mental/${f}.html`).includes(`href="./epreuves_soroban.html?epreuve=tete&amp;depuis=${d}"`));
    assert.ok(lire("outils/calcul_mental/epreuves_soroban.js").includes(`["./${f}.html", "`));
  }
  assert.doesNotMatch(lire("_serveur/public/index.php"), /epreuves_soroban/);
});
