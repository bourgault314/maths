import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";

// Relecture de Codex du 23/12/2026 (le travail des élèves dans le nouveau
// « J'apprends ») : un test par défaut trouvé dans le moteur. Ceux de la page
// (dernière réponse, déconnexion, livre) se jouent dans le navigateur :
// tests/defi-calcul-lot-correctif-codex-2312-ecrans.cjs.
const require = createRequire(import.meta.url);
const P = require("../outils/calcul_mental/defi_calcul_mon_parcours.js");
const C = require("../outils/calcul_mental/defi_calcul_core.js");
const page = readFileSync(new URL("../outils/calcul_mental/defi_calcul_modules.html", import.meta.url), "utf8");
const CARTE = C.carte();
const [J0, J1] = ["2026-12-23", "2026-12-24"];
const deCle = cle => { const [module, n] = cle.split("-"); return {module, niveau: Number(n)}; };
const JUSTES = Array.from({length: 12}, () => ({juste: true, ms: 2000}));
const marquer = (p, cle, marques, aujourdhui = J0) => P.appliquerMarques(p, {...deCle(cle), marques}, {aujourdhui}).parcours;
const lues = (p, cle) => P.marquesDe(p, deCle(cle).module, deCle(cle).niveau);
const tenter = (p, cle, aujourdhui = J0) => P.appliquerTentative(p, {...deCle(cle), reponses: JUSTES}, {aujourdhui, carte: CARTE}).parcours;

const sansMarques = p => { const q = JSON.parse(JSON.stringify(P.normaliserParcours(p, {aujourdhui: J0}))); Object.values(q.modules).forEach(ligne => { delete ligne.m; }); return q; };
const dus = (p, aujourdhui) => JSON.parse(JSON.stringify(P.tirerCalculsDuJour(p, CARTE, {aujourdhui})));

test("A1 — l'étoile gagnée ne revient pas plus tôt à cause de ses marques, sur toutes les étoiles", () => {
  // (Toutes gagnées dans l'ordre de la carte ; chacune seule, comparée avec et
  // sans ses marques.)
  let vues = 0;
  let p = P.creerParcours();
  for (const cle of CARTE.ordre) {
    const avant = p;
    p = tenter(p, cle);
    const {module, niveau} = deCle(cle);
    if (!p.modules[module] || !p.modules[module].b[niveau - 1]) { p = avant; continue; }
    vues += 1;
    const marque = marquer(p, cle, {1: "ok", 2: "ok"});
    assert.deepEqual(sansMarques(marque), sansMarques(p), `${cle} : seules les marques changent`);
    for (const jour of [J1, P.ajouterJours(J0, 7)]) assert.deepEqual(dus(marque, jour), dus(p, jour), `${cle} : les calculs du ${jour}`);
    p = marque;
  }
  assert.equal(vues, CARTE.ordre.length, "toutes les étoiles sont essayées");
});

test("A2 — un ✓ d'un côté, l'étoile gagnée de l'autre : les deux restent, même face à une page de version 33", () => {
  const cle = CARTE.ordre[0];
  const coche = marquer(P.creerParcours(), cle, {1: "ok"});
  const gagnee = JSON.parse(JSON.stringify(tenter(P.creerParcours(), cle)));
  const de33 = JSON.parse(JSON.stringify(gagnee));
  de33.version = 33;
  Object.values(de33.modules).forEach(ligne => { delete ligne.m; });
  for (const autre of [gagnee, P.normaliserParcours(de33, {aujourdhui: J0})]) for (const [a, b] of [[coche, autre], [autre, coche]]) {
    const reuni = P.fusionner(a, b, {aujourdhui: J0, carte: CARTE});
    assert.equal(lues(reuni, cle)[0], "ok");
    assert.ok(reuni.modules[deCle(cle).module].b[0] > 0, "l'étoile est tenue");
  }
});

test("A2 — l'étoile perdue efface ses marques, et aucune vieille copie ne les ramène", () => {
  const cle = CARTE.ordre[0];
  const {module, niveau} = deCle(cle);
  const tenue = marquer(tenter(P.creerParcours(), cle), cle, {1: "ok", 2: "ok"});
  const jour = tenue.modules[module].e[0];
  let p = tenue;
  for (const [k, aujourdhui] of [[0, jour], [1, P.ajouterJours(jour, 1)]]) {
    p = P.appliquerRetour(p, {module, niveau, juste: false, ms: 3000, type: "P", cause: 0, deuxieme: k === 1}, {aujourdhui, carte: CARTE}).parcours;
  }
  assert.equal(p.modules[module].pe[0], 1, "perdue");
  assert.deepEqual(lues(p, cle), [null, null, null, null]);
  assert.deepEqual(lues(P.fusionner(p, tenue, {aujourdhui: jour}), cle), [null, null, null, null]);
  assert.deepEqual(lues(P.fusionner(tenue, p, {aujourdhui: jour}), cle), [null, null, null, null]);
  const refait = marquer(p, cle, {2: "ok"});
  assert.deepEqual(lues(P.fusionner(tenue, refait, {aujourdhui: jour}), cle), [null, "ok", null, null], "les nouvelles marques valent");
});

test("A3 — au bout du compteur, une erreur reste une erreur après la réunion avec la copie d'avant", () => {
  const cle = CARTE.ordre[0];
  let p = P.creerParcours();
  for (let i = 0; i < 200; i += 1) {
    const avant = p;
    const marque = i % 2 ? "revoir" : "ok";
    p = marquer(p, cle, {1: marque, ...(i === 5 ? {3: "revoir"} : {})});
    for (const [a, b] of [[p, avant], [avant, p]]) assert.equal(lues(P.fusionner(a, b, {aujourdhui: J0}), cle)[0], marque, `au ${i}e changement`);
    assert.equal(lues(p, cle)[2], i >= 5 ? "revoir" : null, "le type d'à côté garde sa marque");
  }
  assert.ok(p.modules[deCle(cle).module].m[0] <= P.MARQUES.max);
});

test("les marques : la réunion ne dépend ni de l'ordre ni des répétitions", () => {
  const cle = CARTE.ordre[0];
  const m = p => p.modules[deCle(cle).module].m[0];
  let graine = 7;
  const tirer = n => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine % n; };
  const copies = Array.from({length: 24}, () => {
    let p = P.creerParcours();
    for (let i = tirer(40); i > 0; i -= 1) p = marquer(p, cle, {[1 + tirer(4)]: tirer(2) ? "ok" : "revoir"});
    if (tirer(2)) p = tenter(p, cle);
    if (!p.modules[deCle(cle).module]) p = marquer(p, cle, {1: "ok"});
    if (!tirer(3)) p.modules[deCle(cle).module].m[0] = P.MARQUES.tour * (1 + tirer(3)) + tirer(1000);
    return p;
  });
  const f = (a, b) => P.fusionner(a, b, {aujourdhui: J0});
  for (let i = 0; i < 60; i += 1) {
    const [a, b, c] = [copies[tirer(24)], copies[tirer(24)], copies[tirer(24)]];
    assert.equal(m(f(a, b)), m(f(b, a)));
    assert.equal(m(f(f(a, b), c)), m(f(a, f(b, c))));
    assert.equal(m(f(f(a, b), b)), m(f(a, b)));
  }
});

test("A5 — les types réussis sur deux appareils : la leçon est faite, l'étoile vient de J'apprends", () => {
  const cle = "A1-3";
  const {module, niveau} = deCle(cle);
  let base = P.creerParcours();
  for (const k of CARTE.ordre) { if (k === cle) break; base = tenter(base, k); }
  base = P.noterLeconCommencee(base, {module, niveau}, {aujourdhui: J0});
  const reuni = P.fusionner(marquer(base, cle, {1: "ok"}), marquer(base, cle, {2: "ok"}), {aujourdhui: J0});
  assert.deepEqual(lues(reuni, cle).slice(0, 2), ["ok", "ok"]);
  const {parcours, change} = P.noterLeconFaite(reuni, {module, niveau}, {aujourdhui: J0});
  assert.equal(change, true);
  assert.equal(P.noterLeconFaite(parcours, {module, niveau}, {aujourdhui: J0}).change, false, "une seule fois");
  const geste = p => tenter(p, cle).gestes.at(-1);
  assert.notDeepEqual(geste(parcours), geste(reuni), "le professeur voit « gagnée après J'apprends »");
  const faite = P.appliquerSerie(base, {module, niveau, genre: "apprends", types: "faits", reponses: [{juste: true, outil: "aucun"}], causes: {}}, {aujourdhui: J0, carte: CARTE});
  assert.deepEqual(geste(parcours), geste(faite.parcours));
  // Jamais ouverte, ou déjà gagnée : rien.
  assert.equal(P.noterLeconFaite(P.creerParcours(), {module, niveau}, {aujourdhui: J0}).change, false);
  assert.equal(P.noterLeconFaite(tenter(base, cle), {module, niveau}, {aujourdhui: J0}).change, false);
});

test("la page : résultat et marques en une seule sauvegarde, sans le script des types non plus", () => {
  const corps = nom => { const i = page.indexOf(`function ${nom}(`); return page.slice(i, page.indexOf("\n      }\n", i)); };
  assert.equal((corps("enregistrerType").match(/sauverParcours\(\)/g) || []).length, 1);
  assert.equal((corps("rangerTentative").match(/sauverParcours\(\)/g) || []).length, 1);
  assert.doesNotMatch(corps("poserMarques"), /sauverParcours\(\)/);
  assert.match(corps("noterTypesDeTentative"), /if \(serie\.perimee \|\| !TYPES\) return;/);
  assert.match(corps("quitterSuivi"), /arreterActivite\(\);\s+state\.serie = null;/);
  assert.doesNotMatch(corps("marquerSeriePerimee"), /state\.running/);
});
