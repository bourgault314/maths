// Anzan × ÷ sur le serveur de suivi (26/12/2026) : le moteur du
// parcours seul et le client de l'élève à code. Le serveur : anzan-fois-serveur.test.mjs.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";
import {parcoursComplet} from "../scripts/generer-parcours-reference-anzan-fois.mjs";

const require = createRequire(import.meta.url);
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const P = require("../outils/calcul_mental/anzan_fois_parcours.js");
const C = require("../outils/calcul_mental/anzan_fois_core.js");
const SUIVI = require("../outils/calcul_mental/flash_anzan_suivi.js");

test("les étapes recopiées dans le parcours sont celles du moteur", () => {
  const toutes = [...C.ETAPES.fois, ...C.ETAPES.divise];
  toutes.forEach(e => {
    const p = P.etape(e.numero);
    assert.deepEqual([p.grade, p.operation, p.rang, p.feuille, p.calculs, p.seuil], [e.grade, e.operation, e.rang, e.feuille, e.calculs, e.seuil]);
    assert.equal(P.nomGrade(e.grade), C.nomGrade(e.grade));
  });
  let vus = 0;
  for (let n = -10; n < 6000; n += 1) if (P.etape(n)) vus += 1;
  assert.equal(vus, toutes.length, "et aucune autre");
  assert.deepEqual([P.LIMITES, P.CALCULS, P.OPERATIONS], [C.LIMITES, C.CALCULS, C.OPERATIONS]);
});

// ------------------------------------------------ l'élève à code, sans navigateur
function memoire(depart = {}) {
  const m = new Map(Object.entries(depart));
  return {m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; }};
}
function serveur() {
  const comptes = {};
  const vus = [];
  const s = {comptes, vus, panne: false, versionMin: 1, async fetch(url, o) {
    if (s.panne) throw new Error("hors ligne");
    const corps = JSON.parse(o.body);
    vus.push({url, corps});
    const rendre = (status, donnees) => ({status, headers: {get: () => null}, json: async () => donnees});
    if (url.endsWith("/api/eleve.php")) return corps.billet ? rendre(200, {ok: true, type: "entree", code: corps.billet, prenom: "Léa", classe: "405"}) : rendre(200, {ok: true, prenom: "Léa", classe: "405"});
    const c = comptes[corps.code];
    if (corps.lire) return rendre(200, {ok: true, existe: Boolean(c), version_min: s.versionMin, ...(c || {})});
    if ((c ? c.revision : 0) !== corps.base_revision) return rendre(409, {ok: false, ...c});
    comptes[corps.code] = {revision: corps.base_revision + 1, parcours: corps.parcours};
    return rendre(200, {ok: true, revision: corps.base_revision + 1});
  }};
  return s;
}
function appareil(s, code, local = memoire()) {
  const minuteurs = [];
  const fenetre = {localStorage: local, sessionStorage: memoire(code ? {[P.CLE_CODE]: code} : {}), location: {hash: "", assign() {}}, setTimeout: f => { minuteurs.push(f); return minuteurs.length; }, clearTimeout: id => { minuteurs[id - 1] = null; }, addEventListener() {}, setInterval() {}};
  const client = P.creerClient({fenetre, document: null, navigator: {}, fetch: s.fetch});
  const souffler = async () => { for (let i = 0; i < 12; i += 1) { minuteurs.splice(0).filter(Boolean).forEach(f => f()); await new Promise(r => setImmediate(r)); } };
  return {client, local, fenetre, souffler};
}
const seance = (id, etape, x = {}) => ({id, mode: "grade", operation: P.etape(etape).operation, etape, faits: 10, score: 9, ...x});

test("sans code : rien ne part, et la case du visiteur n'est jamais mêlée à celle d'un élève", async () => {
  const s = serveur();
  const local = memoire();
  P.sauver(local, P.noterSeance(P.creer(), seance(5, 110), "2026-12-26"), "");
  const v = appareil(s, "", local);
  await v.client.demarrer(); await v.souffler();
  assert.equal(s.vus.length, 0);
  const e = appareil(s, "AB2C3D", local);
  await e.client.demarrer(); await e.souffler();
  assert.equal(P.resume(e.client.parcours).seances, 0);
  e.client.noterUneSeance(seance(8, 2410)); await e.souffler();
  assert.deepEqual([P.acquis(P.charger(local, ""), "divise"), P.acquis(s.comptes.AB2C3D.parcours, "divise")], [0, 2410]);
  assert.ok(![...local.m.entries()].flat().some(t => t.includes("AB2C3D")), "le code n'est écrit nulle part sur l'appareil");
  assert.ok(s.vus.every(x => !x.url.includes("AB2C3D")), "ni dans une adresse");
});

test("deux appareils hors ligne : au retour, tout y est, et rouvrir ne renvoie rien", async () => {
  const s = serveur();
  const x = appareil(s, "AB2C3D");
  const y = appareil(s, "AB2C3D");
  for (const a of [x, y]) { await a.client.demarrer(); await a.souffler(); }
  s.panne = true;
  x.client.noterUneSeance(seance(11, 110)); y.client.noterUneSeance(seance(12, 2410)); y.client.noterUneSeance(seance(13, 2420));
  await x.souffler(); await y.souffler();
  assert.equal(x.client.etatRepere().etat, "hors-ligne");
  s.panne = false;
  for (const a of [x, y, x]) { a.client.envoyerMaintenant(); await a.souffler(); }
  const p = s.comptes.AB2C3D.parcours;
  assert.deepEqual([P.acquis(p, "fois"), P.acquis(p, "divise"), P.resume(p).seances], [110, 2420, 3]);
  const z = appareil(s, "AB2C3D", x.local);
  const avant = s.vus.length;
  await z.client.demarrer(); await z.souffler();
  assert.equal(s.vus.slice(avant).filter(v => v.corps.parcours).length, 0);
});

test("le site en ligne avant le serveur : rien ne se perd, tout attend sur l'appareil", async () => {
  const s = serveur();
  s.versionMin = undefined;
  const a = appareil(s, "AB2C3D");
  await a.client.demarrer(); await a.souffler();
  a.client.noterUneSeance(seance(3, 110)); await a.souffler();
  assert.equal(s.comptes.AB2C3D, undefined);
  s.versionMin = 1;
  const b = appareil(s, "AB2C3D", a.local);
  await b.client.demarrer(); await b.souffler();
  assert.equal(P.acquis(s.comptes.AB2C3D.parcours, "fois"), 110);
});

test("le ménage d'une appli ne touche pas aux mémoires de l'autre", () => {
  const F = require("../outils/calcul_mental/flash_anzan_parcours.js");
  const h = "0123456789abcdef";
  for (const [moteur, garde] of [[F, P], [P, F]]) {
    const local = memoire({[`${garde.CLE_STOCKAGE}:${h}`]: "{}", [`${garde.CLE_SYNC}:${h}`]: "{}", [`${moteur.CLE_SYNC.replace("sync", "memo")}:${h}`]: "1"});
    SUIVI.creer({moteur, fenetre: {localStorage: local, sessionStorage: memoire(), location: {hash: ""}}, document: null, fetch: null});
    assert.deepEqual([...local.m.keys()].sort(), [`${garde.CLE_STOCKAGE}:${h}`, `${garde.CLE_SYNC}:${h}`].sort());
  }
});

test("la page de l'élève : le billet sort de l'adresse, la visite n'a pas de suivi, l'élève n'efface rien", () => {
  const page = lire("outils/calcul_mental/anzan_fois.html");
  const anzan = lire("outils/calcul_mental/flash_anzan.html");
  const tete = t => /<script>\n    \/\/ Suivi de classe[\s\S]*?<\/script>/.exec(t)[0].replace(/\((?:flash_anzan|anzan_fois)_parcours\.js\)/, "()");
  assert.equal(tete(page), tete(anzan), "le même petit script que dans Anzan");
  const js = lire("outils/calcul_mental/anzan_fois.js");
  assert.match(js, /const SUIVI = !VISITE && window\.MathsGoFlashAnzanSuivi/);
  assert.match(js, /if \(modeEleve\(\)\) return; relire\(\); garder\(PARCOURS\.effacer/);
  assert.ok(page.indexOf("anzan_fois_parcours.js") < page.indexOf("flash_anzan_suivi.js") && page.indexOf("flash_anzan_suivi.js") < page.indexOf("anzan_fois.js?"));
});

test("les mots pour le professeur", () => {
  const p = parcoursComplet();
  const r = P.resumeProf(p);
  const net = t => t.replace(/\u00a0/g, " ");
  assert.equal(net(P.nomGrade(r.parMode.fois.grade)), "1er dan");
  assert.equal(net(r.parMode.divise.enCours), "10e kyu · étape 2 sur 3");
  const h = P.historique(p);
  assert.deepEqual(h.slice(0, 2).map(P.libelleGrade).map(l => [net(l.mode), l.details]), [["🥋 × 1er dan", "Étape 2 sur 2 · réussie"], ["🥋 ÷ 10e kyu", "Étape 1 sur 3 · réussie"]]);
  assert.equal(h[0].arretee, false, "une feuille pas finie n'est pas « arrêtée »");
  const s = P.resumeSuivi(p, "2026-12-30");
  assert.deepEqual([s.appli, s.dernier, s.jours.length, s.feliciter.map(x => x.grade)], ["anzan-fois", "2026-12-30", 4, [14]]);
});
