// Solèy, étape 2 du branchement au serveur de suivi (« le jeu sous un code
// d'élève », 18/12/2026) : le rangement par code et le client du suivi de
// soley/js/parcours.js, l'habillage soley/js/suivi.js, et leur branchement
// dans engine.js — EXÉCUTÉS dans un faux monde (stockages, réseau, serveur et
// temps de tests/defi-tables-faux-monde.mjs, document de
// tests/splat-suivi-monde.mjs). Rien ne part vers un vrai serveur.
//
// Ce que ces tests tiennent : le billet, l'envoi groupé (700 ms), 409 → fusion
// → renvoi, rien ne part pendant la garde, rien ne part (et rien ne s'écrit)
// sans code, `depasse` (un parcours trop gros ne part jamais), la question de
// l'import (oui / non / jamais deux fois), `?classe` ignoré sous un code, la
// sauvegarde du jeu jamais écrite sous un code, le premier écouteur
// « pageshow », le rideau des deux ateliers.

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import vm from "node:vm";
import {fauxStockage, fauxServeur, fauxTemps, tic} from "./defi-tables-faux-monde.mjs";
import {fauxDocumentPage} from "./splat-suivi-monde.mjs";

const require = createRequire(import.meta.url);
const P = require("../outils/club_maths/soley/js/parcours.js");
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const SOURCE_MOTEUR = lire("outils/club_maths/soley/js/parcours.js");
const SOURCE_SUIVI = lire("outils/club_maths/soley/js/suivi.js");
const A = "AXKQ7T", B = "BZ4MHP";
const BILLET = "0123456789abcdef0123456789abcdef";
const JOUR = "2026-12-18";

// Le serveur de suivi simulé : celui de Défi tables (lecture, écriture, 409),
// plus l'échange d'un billet pour « soley ».
function serveurSoley({identite = {prenom: "Léa", classe: "405", reglages: {}}} = {}) {
  const serveur = fauxServeur({identite});
  const brut = serveur.fetch;
  serveur.fetch = (url, options) => {
    const corps = options && options.body ? JSON.parse(String(options.body)) : {};
    if (url.endsWith("/api/eleve.php") && corps.billet) {
      serveur.billets = (serveur.billets || []).concat([corps]);
      if (corps.billet !== BILLET) return Promise.resolve({status: 404, headers: {get: () => null}, json: async () => ({ok: false})});
      return Promise.resolve({status: 200, headers: {get: () => null}, json: async () => ({ok: true, type: "entree", code: A, ...identite})});
    }
    return brut(url, options);
  };
  return serveur;
}

// Un code d'onglet arrive TOUJOURS avec l'instant du dernier geste (relecture
// Codex n°1, point 20 : un code sans instant valide vaut « absence trop
// longue », la garde le demande — tests/soley-suivi-codex.test.mjs).
function poserCode(session, code, temps) {
  P.sauverCode(session, code);
  session.setItem(P.CLE_DERNIER_GESTE, String(temps ? temps.maintenant : Date.now()));
}

// Le client seul, dans un faux onglet.
function demarrer({entree = {}, local, session, serveur, codeOnglet = "", temps = null} = {}) {
  local = local || fauxStockage();
  session = session || fauxStockage();
  if (codeOnglet) poserCode(session, codeOnglet, temps);
  serveur = serveur || serveurSoley();
  const corps = [];
  const fetch = (url, options) => {
    corps.push({url, corps: options && options.body ? JSON.parse(String(options.body)) : null});
    return serveur.fetch(url, options);
  };
  const balises = [];
  const ecouteurs = {};
  const rendus = [];
  const fenetre = {
    MATHSGO_ENTREE: Object.assign({billet: ""}, entree),
    location: {hash: "", pathname: "/outils/club_maths/soley.html", search: "", assign(url) { fenetre.allees.push(url); }},
    allees: [],
    setTimeout: temps ? (fn, ms) => temps.setTimeout(fn, ms) : fn => { fn(); return 1; },
    clearTimeout: temps ? id => temps.clearTimeout(id) : () => {},
    addEventListener(type, fn) { (ecouteurs[type] = ecouteurs[type] || []).push(fn); }
  };
  const client = P.creerClient({
    fenetre, document: fauxDocumentPage(), navigator: {sendBeacon(url, blob) { balises.push({url, blob}); return true; }}, fetch,
    horloge: temps ? {now: () => temps.maintenant} : Date,
    stockage: () => local, stockageSession: () => session,
    rendre: {parcours: () => rendus.push("parcours"), repere: () => rendus.push("repere"), garde: () => rendus.push("garde")}
  });
  return {client, local, session, serveur, fenetre, balises, rendus, corps,
    declencher: (type, e) => (ecouteurs[type] || []).forEach(fn => fn(e)),
    envois: () => corps.filter(c => c.corps && c.corps.parcours)};
}

// Ce qui part au serveur : des nombres, des booléens, des dates, et seulement
// les clés déclarées (CLES_SERVEUR) ou un identifiant (motifsPhp).
const MOTIFS = P.motifsPhp().map(m => new RegExp(m.slice(1, -3) + "$"));
function chainesLibres(valeur, chemin = "") {
  const fautes = [];
  if (valeur === null || typeof valeur === "boolean") return fautes;
  if (typeof valeur === "number") return Number.isInteger(valeur) ? fautes : [`${chemin} : nombre non entier`];
  if (typeof valeur === "string") return /^\d{4}-\d{2}-\d{2}$/.test(valeur) ? fautes : [`${chemin} : chaîne « ${valeur} »`];
  if (Array.isArray(valeur)) return valeur.flatMap((v, i) => chainesLibres(v, `${chemin}[${i}]`));
  return Object.keys(valeur).flatMap(cle => {
    const f = P.CLES_SERVEUR.includes(cle) || MOTIFS.some(m => m.test(cle)) ? [] : [`${chemin}.${cle} : clé inconnue`];
    return f.concat(chainesLibres(valeur[cle], `${chemin}.${cle}`));
  });
}

// Une sauvegarde du jeu sans code (celle de l'appareil) : trois niveaux du lagon réussis.
const SAUVEGARDE_APPAREIL = JSON.stringify({done: {"lagon:Premier rayon": true, "lagon:Zigzag dans le corail": true, "lagon:Moitié-moitié": true},
  fruits: {"lagon:Zigzag dans le corail": 1}, pieces: {"lagon:Premier rayon": 1}, cours: {demi: true}});

// ------------------------------------------------------------- le rangement

test("les cases : une par empreinte du code, jamais le code en clair ; AUCUNE case sans code (soley-save-v5 reste la mémoire)", () => {
  const local = fauxStockage();
  const p = P.noterVictoire(P.creer(), "lg01", {fruits: 0, pieces: 1}, JOUR);
  assert.equal(P.sauver(local, p, A), true);
  assert.equal(P.charger(local, A).n.lg01.r, JOUR);
  assert.ok(P.cleStockage(A, local).startsWith("mathsgo-soley-parcours:"));
  assert.equal(P.clesRevelentUnCode(local), false);
  assert.equal(P.estVide(P.charger(local, B)), true, "un autre code : une autre case");
  assert.equal(P.sauver(local, p, ""), false, "sans code, rien ne s'écrit");
  assert.equal(P.sauverSync(local, "", {revision: 2}), false);
  assert.equal(local.getItem("mathsgo-soley-parcours"), null);
  assert.ok(local.cles().every(c => /^mathsgo-soley-(parcours|sel)(:[0-9a-f]{16})?$/.test(c)), local.cles().join(", "));
  P.sauverSync(local, A, {revision: 3, dirty: false, maj: 1000, question: true});
  assert.deepEqual(P.chargerSync(local, A), {revision: 3, dirty: false, detache: false, maj: 1000, question: true});
  // (Relecture Codex n°3, A1 : sans l'empreinte du dernier parcours confirmé, la case reste.)
  assert.equal(P.purger(local, {maintenant: 1000 + P.DUREE_CONSERVATION_MS + 1}), 0, "rien de confirmé : gardée");
  P.sauverSync(local, A, {revision: 3, dirty: false, maj: 1000, question: true, confirme: P.empreinteParcours(p)});
  assert.equal(P.chargerSync(local, A).confirme, P.empreinteParcours(p));
  assert.equal(P.purger(local, {maintenant: 1000 + P.DUREE_CONSERVATION_MS + 1}), 1, "la purge des 90 jours");
  assert.equal(local.getItem(P.cleStockage(A, local)), null);
});

test("les réglages de la classe (étape 4) : rangés dans l'onglet, liés au code ; dans le doute, tout ouvert", () => {
  assert.deepEqual(P.reglagesDeClasse(null), {mondes: null, progression: null});
  assert.deepEqual(P.reglagesDeClasse({soley: {mondes: [3, 1, 3, 12, "2"], progression: false}}), {mondes: [1, 3], progression: false});
  assert.deepEqual(P.reglagesDeClasse({soley: {mondes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]}}), {mondes: null, progression: null});
  assert.deepEqual(P.reglagesDeClasse({coffres: {niveaux: [1]}}), {mondes: null, progression: null});
  const session = fauxStockage();
  assert.equal(P.sauverReglagesOnglet(session, A, {soley: {mondes: [2]}}), true);
  assert.deepEqual(P.chargerReglagesOnglet(session, A), {mondes: [2], progression: null});
  assert.deepEqual(P.chargerReglagesOnglet(session, B), {mondes: null, progression: null});
  P.sauverReglagesOnglet(session, A, {mondes: null, progression: null});
  assert.equal(session.getItem(P.CLE_REGLAGES), null, "tout ouvert : la clé s'en va");
  P.sauverReglagesOnglet(session, A, {soley: {progression: true}});
  P.effacerCode(session);
  assert.equal(session.getItem(P.CLE_REGLAGES), null, "effacer le code emporte les réglages");
});

// ------------------------------------------------------------------ le client

test("client : l'entrée par un billet — le code, l'identité, la lecture du serveur, « prêt » (serveur vide)", async () => {
  const m = demarrer({entree: {billet: BILLET}});
  assert.equal(m.client.suiviActif(), false, "rien avant l'échange");
  assert.equal(await m.client.demarrer(), true);
  assert.equal(m.client.codeSuivi, A);
  assert.deepEqual(await m.client.pret(), {actif: true, lu: true, serveurVide: true});
  assert.equal(m.serveur.billets[0].appli, "soley", "le billet s'échange pour « soley »");
  assert.equal(P.chargerCode(m.session), A, "le code dans l'onglet, jamais dans une adresse");
  assert.equal(m.client.etatRepere().texte, "Suivi par ton professeur · Léa · 405");
  assert.ok(m.corps.every(c => !c.url.includes(A)), "le code ne voyage jamais dans une adresse");
});

test("client : remis à zéro par le professeur (parcours vide, époque montée) — la case de l'appareil s'efface, et sa vieille partie n'est pas reproposée", async () => {
  const serveur = serveurSoley();
  serveur.poser(A, Object.assign(P.creer(), {epoque: 1}), 3);
  const m = demarrer({codeOnglet: A, serveur});
  P.sauver(m.local, P.noterVictoire(P.creer(), "lg01", {fruits: 0, pieces: 1}, "2026-12-15"), A);
  await m.client.demarrer();
  await tic();
  assert.deepEqual(await m.client.pret(), {actif: true, lu: true, serveurVide: false}, "pas « le serveur n'a rien » : la question de l'import ne se pose pas");
  assert.equal(P.estVide(m.client.parcours), true, "l'ancienne partie ne revient pas");
  assert.equal(m.client.parcours.epoque, 1);
  m.client.noterUneVictoire("lg02", {fruits: 0, pieces: 3});
  assert.deepEqual(Object.keys(m.client.parcours.n), ["lg02"], "la nouvelle partie se joue par-dessus");
});

test("client : un billet refusé — personne n'est suivi, rien ne part, le repère explique", async () => {
  const m = demarrer({entree: {billet: "ffffffffffffffffffffffffffffffff"}});
  assert.equal(await m.client.demarrer(), false);
  assert.deepEqual(await m.client.pret(), {actif: false, lu: false, serveurVide: false});
  assert.equal(m.client.etatRepere().etat, "refuse");
  m.client.noterUneOuverture("lg01");
  assert.equal(m.envois().length, 0);
  assert.deepEqual(m.local.cles(), [], "rien sur l'appareil");
});

test("client : sous un code, les gestes du jeu partent groupés (700 ms) avec la révision lue ; seulement le format", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.poser(A, P.noterVictoire(P.creer(), "lg01", {fruits: 0, pieces: 1}, "2026-12-15"), 2);
  const m = demarrer({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await tic();
  assert.deepEqual(await m.client.pret(), {actif: true, lu: true, serveurVide: false});
  assert.equal(m.envois().length, 0, "la case était vide : rien à renvoyer, le serveur fait foi");
  assert.equal(m.client.parcours.n.lg01.r, "2026-12-15", "le parcours du serveur est dans la case");
  m.client.noterUneOuverture("lg02");
  m.client.noterUnCoupDePouce("lg02");
  m.client.noterUneVictoire("lg02", {fruits: 1, pieces: 3});
  m.client.noterUnCours("demi");
  assert.equal(m.envois().length, 0, "pas encore parti");
  await temps.avancer(700);
  await tic();
  assert.equal(m.envois().length, 1, "un seul envoi pour quatre gestes");
  const envoi = m.envois()[0].corps;
  assert.equal(envoi.appli, "soley");
  assert.equal(envoi.base_revision, 2);
  assert.deepEqual(Object.keys(envoi.parcours.n).sort(), ["lg01", "lg02"]);
  assert.equal(envoi.parcours.n.lg02.f, 1);
  assert.equal(envoi.parcours.n.lg02.p, 3);
  assert.equal(envoi.parcours.n.lg02.i, true);
  assert.ok(envoi.parcours.c.c01, "le point de cours « demi » sous son identifiant");
  assert.equal(P.idDeCodeDernier(envoi.parcours.dernier), "lg02");
  assert.deepEqual(chainesLibres(envoi.parcours), []);
  assert.equal(m.client.sync.revision, 3);
  assert.equal(m.client.sync.dirty, false);
  // Un geste qui ne change rien (un niveau inconnu, un cours déjà vu ce jour-là) ne part pas.
  m.client.noterUneOuverture("zz01");
  m.client.noterUnCours("demi");
  await temps.avancer(700);
  await tic();
  assert.equal(m.envois().length, 1, "rien de neuf, rien ne part");
});

test("client : 409 — un autre appareil a écrit ; fusion avec ce que rend le serveur, puis renvoi", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.poser(A, P.creer(), 1);
  const m = demarrer({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await tic();
  // L'autre appareil (la tablette du collège) réussit lg03 : révision 4 au serveur.
  serveur.poser(A, P.noterVictoire(P.creer(), "lg03", {fruits: 0, pieces: 1}, "2026-12-16"), 4);
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await temps.avancer(700);
  await tic();
  const envois = m.envois();
  assert.equal(envois.length, 2, "refusé (409), fusionné, renvoyé");
  assert.equal(envois[0].corps.base_revision, 1);
  assert.equal(envois[1].corps.base_revision, 4, "renvoyé sur la révision du serveur");
  assert.deepEqual(Object.keys(envois[1].corps.parcours.n).sort(), ["lg01", "lg03"], "les deux appareils");
  assert.equal(m.client.sync.revision, 5);
  assert.deepEqual(Object.keys(serveur.etat(A).parcours.n).sort(), ["lg01", "lg03"]);
  assert.ok(m.rendus.includes("parcours"), "le jeu relit sa sauvegarde après la fusion");
});

test("client : à la fermeture, sendBeacon emporte ce qui n'est pas parti", async () => {
  const temps = fauxTemps();
  const m = demarrer({codeOnglet: A, temps});
  await m.client.demarrer();
  await tic();
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  m.declencher("pagehide", {});
  assert.equal(m.balises.length, 1, "sendBeacon part avant les 700 ms");
  const paquet = JSON.parse(await m.balises[0].blob.text());
  assert.equal(paquet.appli, "soley");
  assert.equal(paquet.parcours.n.lg01.p, 1);
});

test("client : rien ne part pendant la garde « C'est toujours toi ? » ; le bon code libère l'envoi", async () => {
  const temps = fauxTemps();
  const m = demarrer({codeOnglet: A, temps});
  await m.client.demarrer();
  await tic();
  await temps.avancer(P.GARDE_INACTIVITE_MS + 1);
  assert.equal(m.client.verifierGarde(), true);
  assert.equal(m.client.gardeVisible, true);
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await temps.avancer(5000);
  await tic();
  m.declencher("pagehide", {});
  assert.equal(m.envois().length, 0, "ni envoi groupé…");
  assert.equal(m.balises.length, 0, "…ni sendBeacon pendant la question");
  assert.equal(P.charger(m.local, A).n.lg01.p, 1, "le travail est rangé ici");
  assert.equal(m.client.repondreGarde(true, "FAUX12"), false);
  assert.equal(m.client.repondreGarde(true, A.toLowerCase()), true, "le bon code, en minuscules");
  await temps.avancer(700);
  await tic();
  assert.equal(m.envois().length, 1, "parti après le bon code");
});

test("client : sans code ni billet, rien ne part et RIEN ne s'écrit (ni case, ni sel, ni onglet)", async () => {
  const m = demarrer();
  assert.equal(await m.client.demarrer(), false);
  assert.deepEqual(await m.client.pret(), {actif: false, lu: false, serveurVide: false});
  m.client.noterUneOuverture("lg01");
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  m.client.importerSauvegarde(JSON.parse(SAUVEGARDE_APPAREIL));
  m.declencher("pagehide", {});
  assert.equal(m.corps.length, 0, "aucun appel au serveur");
  assert.equal(m.balises.length, 0);
  assert.deepEqual(m.local.cles(), [], "rien sur l'appareil");
  assert.equal(m.client.etatRepere().etat, "cache");
});

test("client : un parcours qui dépasse les plafonds du serveur ne part JAMAIS (traité comme un refus 413)", async () => {
  const temps = fauxTemps();
  const local = fauxStockage();
  // Un parcours énorme : des centaines de niveaux bien formés (d'une version future).
  const enorme = P.creer();
  for (const m of P.MONDES) {
    for (let k = 1; k <= 99; k += 1) {
      const id = m.code + String(k).padStart(2, "0");
      enorme.n[id] = {r: "2026-12-10", f: 3, p: 4, o: "2026-11-01", d: "2026-12-10",
        j: ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07", "2026-11-08", "2026-11-09"], i: true};
    }
  }
  assert.notEqual(P.depasse(enorme), null, "le parcours d'essai dépasse bien");
  P.sauver(local, enorme, A);
  const m = demarrer({codeOnglet: A, local, temps});
  await m.client.demarrer();
  await tic();
  await temps.avancer(3000);
  await tic();
  m.client.noterUneOuverture("lg01");
  await temps.avancer(3000);
  await tic();
  m.declencher("pagehide", {});
  assert.equal(m.envois().length, 0, "aucun envoi");
  assert.equal(m.balises.length, 0, "aucun sendBeacon");
  assert.equal(m.client.erreurDefinitive, true);
  assert.equal(m.client.etatRepere().etat, "erreur");
  assert.equal(P.charger(local, A).n.lg01.r, "2026-12-10", "le travail reste rangé ici");
});

test("client : un code refusé (404) détache ; « Se déconnecter » oublie le code et passe par le circuit commun (?sortie=1)", async () => {
  const serveur = serveurSoley();
  const m = demarrer({codeOnglet: A, serveur});
  await m.client.demarrer();
  await tic();
  serveur.forcer = {statut: 404, donnees: {ok: false}};
  m.client.noterUneOuverture("lg01");
  await tic();
  assert.equal(m.client.sync.detache, true);
  assert.equal(m.client.etatRepere().etat, "detache");
  m.client.quitterSuivi();
  assert.equal(m.client.suiviActif(), false);
  // https://mathsgo.re/?sortie=1 vide tout l'onglet côté site, puis rejoint Mon espace avec ?oublier=1.
  assert.deepEqual(m.fenetre.allees, ["https://mathsgo.re/?sortie=1"]);
  assert.equal(m.session.getItem(P.CLE_CODE), null);
});

// ----------------------------------------------------------- l'habillage

// Le moteur et l'habillage chargés dans une fausse fenêtre, comme dans la page.
function fauxOnglet({local, session, codeOnglet = "", entree = {billet: ""}, serveur = null, temps = null} = {}) {
  local = local || fauxStockage();
  session = session || fauxStockage();
  if (codeOnglet) poserCode(session, codeOnglet, temps);
  serveur = serveur || serveurSoley();
  const document = fauxDocumentPage();
  const ecouteurs = {};
  const appels = [];
  const fenetre = {
    MATHSGO_ENTREE: entree, localStorage: local, sessionStorage: session, rechargee: 0, allees: [],
    location: {hash: "", pathname: "/outils/club_maths/soley.html", search: "", assign(url) { fenetre.allees.push(url); }, reload() { fenetre.rechargee += 1; }},
    setTimeout: temps ? (fn, ms) => temps.setTimeout(fn, ms) : () => 1,
    clearTimeout: temps ? id => temps.clearTimeout(id) : () => {},
    setInterval: () => 1,
    addEventListener(type, fn) { (ecouteurs[type] = ecouteurs[type] || []).push(fn); },
    declencher(type, evenement = {}) {
      const e = {type, arrete: false, stopImmediatePropagation() { e.arrete = true; }, ...evenement};
      for (const fn of ecouteurs[type] || []) { fn(e); if (e.arrete) break; }
      return e;
    },
    ecouteurs
  };
  new Function("window", "globalThis", SOURCE_MOTEUR)(fenetre, fenetre);
  new Function("window", "globalThis", "document", SOURCE_SUIVI)(fenetre, fenetre, document);
  const fetch = (url, options) => {
    appels.push({url, corps: options && options.body ? JSON.parse(String(options.body)) : null});
    return serveur.fetch(url, options);
  };
  const relus = [];
  const creer = (options = {}) => fenetre.MathsGoSoleySuivi.creer(Object.assign({fenetre, document, fetch,
    navigator: {sendBeacon() { return true; }}, horloge: temps ? {now: () => temps.maintenant} : Date,
    surParcours: () => relus.push("relu")}, options));
  return {fenetre, document, local, session, serveur, appels, relus, creer, envois: () => appels.filter(a => a.corps && a.corps.parcours)};
}

test("habillage : sans code, rien — ni élève, ni écouteur, ni écriture ; la sauvegarde du jeu reste celle de l'appareil", async () => {
  const local = fauxStockage({"soley-save-v5": SAUVEGARDE_APPAREIL});
  const o = fauxOnglet({local});
  const s = o.creer();
  assert.equal(s.eleve(), false);
  assert.equal(await s.lancer(), false);
  assert.equal(s.noter("victoire", "lagon:Premier rayon", {fruits: 0, pieces: 1}), false);
  assert.deepEqual(o.appels, []);
  assert.deepEqual(local.cles(), ["soley-save-v5"]);
  assert.equal(local.getItem("soley-save-v5"), SAUVEGARDE_APPAREIL, "à l'octet");
  assert.deepEqual(o.session.cles(), [], "rien dans l'onglet");
  assert.deepEqual(Object.keys(o.fenetre.ecouteurs), ["pageshow"], "seulement le retour du cache (qui ne fait rien sans code)");
  const e = o.fenetre.declencher("pageshow", {persisted: true});
  assert.equal(e.arrete, false);
  assert.equal(o.fenetre.rechargee, 0);
});

test("habillage : sous un code, la sauvegarde du jeu est celle de L'ÉLÈVE ; noter() range les événements du jeu", async () => {
  const temps = fauxTemps();
  const local = fauxStockage({"soley-save-v5": SAUVEGARDE_APPAREIL});
  const o = fauxOnglet({local, codeOnglet: A, temps});
  const s = o.creer();
  assert.equal(s.eleve(), true);
  assert.deepEqual(s.sauvegarde(), {done: {}, fruits: {}, pieces: {}, cours: {}}, "pas la progression de l'appareil");
  s.lancer();
  await tic();
  assert.equal(s.noter("ouverture", "lagon:Premier rayon"), true);
  assert.equal(s.noter("victoire", "lagon:Premier rayon", {fruits: 0, pieces: 1}), true);
  assert.equal(s.noter("pouce", "lagon:Zigzag dans le corail"), true);
  assert.equal(s.noter("cours", "demi"), true);
  assert.equal(s.noter("ouverture", "atelier:Mon brouillon"), false, "un niveau que la carte ne connaît pas");
  const save = s.sauvegarde();
  assert.equal(save.done["lagon:Premier rayon"], true);
  assert.equal(save.pieces["lagon:Premier rayon"], 1);
  assert.equal(save.cours.demi, true);
  assert.equal(save.done["lagon:Zigzag dans le corail"], undefined, "un Coup de pouce n'est pas une réussite");
  await temps.avancer(700);
  await tic();
  assert.equal(o.envois().length, 1);
  assert.equal(local.getItem("soley-save-v5"), SAUVEGARDE_APPAREIL, "la sauvegarde de l'appareil n'a pas bougé");
  // « Se déconnecter » : la page ne retombe pas sur la progression de l'appareil.
  s.quitter();
  assert.equal(s.actif(), false);
  assert.equal(s.eleve(), true, "toujours « élève » dans cette page");
  assert.deepEqual(s.sauvegarde(), {done: {}, fruits: {}, pieces: {}, cours: {}});
});

test("habillage : le premier écouteur « pageshow » recharge la page ressortie du cache sous un code, et arrête les autres", () => {
  const o = fauxOnglet({codeOnglet: A});
  o.creer();
  const apres = [];
  o.fenetre.addEventListener("pageshow", () => apres.push("ui.js"));
  assert.equal(o.fenetre.ecouteurs.pageshow.length, 2);
  o.fenetre.declencher("pageshow", {persisted: false});
  assert.equal(o.fenetre.rechargee, 0, "un chargement ordinaire n'est pas un retour du cache");
  const e = o.fenetre.declencher("pageshow", {persisted: true});
  assert.equal(o.fenetre.rechargee, 1);
  assert.equal(e.arrete, true);
  assert.deepEqual(apres, ["ui.js"], "les autres écouteurs ne jouent pas après un retour du cache");
  // Et dans la page : la création du suivi (engine.js) passe avant ui.js.
  const page = lire("outils/club_maths/soley.html");
  assert.ok(page.indexOf("soley/js/suivi.js") < page.indexOf("soley/js/engine.js"));
  assert.match(lire("outils/club_maths/soley/js/engine.js"), /const SUIVI=typeof MathsGoSoleySuivi==='object'/);
  assert.ok(lire("outils/club_maths/soley/js/ui.js").indexOf("SUIVI.lancer()") > lire("outils/club_maths/soley/js/ui.js").indexOf("addEventListener('pageshow'"));
});

test("import : serveur vide + niveaux réussis sur l'appareil → la question, une fois ; « Oui » les range et les envoie", async () => {
  const temps = fauxTemps();
  const local = fauxStockage({"soley-save-v5": SAUVEGARDE_APPAREIL});
  const o = fauxOnglet({local, codeOnglet: A, temps});
  const s = o.creer();
  s.lancer();
  await tic();
  await tic();
  const q = s.elementsQuestion();
  assert.ok(q, "la question est posée");
  assert.match(q.racine.texte, /^Ce téléphone a déjà 3 niveaux réussis\. Sont-ils à toi\u00a0\?Oui, ce sont les miensNon$/);
  q.oui.declencher("click");
  assert.equal(s.elementsQuestion(), null, "la fenêtre se ferme");
  const save = s.sauvegarde();
  assert.deepEqual(Object.keys(save.done).sort(), ["lagon:Moitié-moitié", "lagon:Premier rayon", "lagon:Zigzag dans le corail"]);
  assert.equal(save.fruits["lagon:Zigzag dans le corail"], 1);
  assert.equal(save.cours.demi, true);
  assert.ok(o.relus.includes("relu"), "le jeu relit sa sauvegarde");
  await temps.avancer(700);
  await tic();
  assert.equal(Object.keys(o.envois().at(-1).corps.parcours.n).length, 3, "les trois niveaux partent au serveur");
  assert.equal(local.getItem("soley-save-v5"), SAUVEGARDE_APPAREIL, "la sauvegarde de l'appareil n'est jamais modifiée");
  // Une réouverture de la page : on ne redemande pas (et le serveur n'est plus vide).
  const o2 = fauxOnglet({local, session: o.session, serveur: o.serveur, temps});
  const s2 = o2.creer();
  s2.lancer();
  await tic();
  await tic();
  assert.equal(s2.elementsQuestion(), null);
});

test("import : « Non » ne range rien et la question n'est plus posée pour ce code ; un autre code, si", async () => {
  const temps = fauxTemps();
  const local = fauxStockage({"soley-save-v5": SAUVEGARDE_APPAREIL});
  const session = fauxStockage();
  const serveur = serveurSoley();
  const o = fauxOnglet({local, session, codeOnglet: A, serveur, temps});
  const s = o.creer();
  s.lancer();
  await tic();
  await tic();
  s.elementsQuestion().non.declencher("click");
  assert.equal(s.elementsQuestion(), null);
  assert.deepEqual(s.sauvegarde().done, {}, "rien d'importé");
  await temps.avancer(700);
  await tic();
  assert.equal(o.envois().length, 0, "rien ne part");
  assert.equal(P.chargerSync(local, A).question, true, "la réponse est retenue pour ce code");
  // Même code, page rouverte : serveur toujours vide, mais on ne redemande pas.
  const s2 = fauxOnglet({local, session, serveur, temps}).creer();
  s2.lancer();
  await tic();
  await tic();
  assert.equal(s2.elementsQuestion(), null);
  // Un autre élève sur le même appareil : la question est pour lui aussi.
  const sessionB = fauxStockage();
  const s3 = fauxOnglet({local, session: sessionB, codeOnglet: B, serveur, temps}).creer();
  s3.lancer();
  await tic();
  await tic();
  assert.ok(s3.elementsQuestion());
});

test("import : jamais si le serveur a déjà un parcours, ni sans niveau réussi sur l'appareil, ni hors ligne", async () => {
  const temps = fauxTemps();
  // Le serveur a déjà quelque chose.
  const serveur = serveurSoley();
  serveur.poser(A, P.noterOuverture(P.creer(), "lg01", "2026-12-01"), 1);
  const s1 = fauxOnglet({local: fauxStockage({"soley-save-v5": SAUVEGARDE_APPAREIL}), codeOnglet: A, serveur, temps}).creer();
  s1.lancer();
  await tic(); await tic();
  assert.equal(s1.elementsQuestion(), null, "serveur non vide");
  // L'appareil n'a rien de réussi.
  const s2 = fauxOnglet({local: fauxStockage({"soley-save-v5": JSON.stringify({done: {}, cours: {demi: true}})}), codeOnglet: A, temps}).creer();
  s2.lancer();
  await tic(); await tic();
  assert.equal(s2.elementsQuestion(), null, "rien de réussi sur l'appareil");
  // Hors ligne : on ne sait pas si le serveur est vide.
  const muet = serveurSoley();
  muet.mode = "coupe";
  const s3 = fauxOnglet({local: fauxStockage({"soley-save-v5": SAUVEGARDE_APPAREIL}), codeOnglet: A, serveur: muet, temps}).creer();
  s3.lancer();
  await tic(); await tic();
  assert.equal(s3.elementsQuestion(), null, "serveur injoignable");
});

// ------------------------------------------------------- le branchement du jeu

// levels.js + engine.js dans un contexte, avec (ou sans) le moteur et l'habillage.
function jeu({code = "", search = "", local = fauxStockage(), session = fauxStockage(), sansSuivi = false} = {}) {
  if (code) poserCode(session, code);
  const ctx = {localStorage: local, sessionStorage: session, location: {search, hash: "", pathname: "/outils/club_maths/soley.html"},
    document: {documentElement: {classList: {toggle() {}, remove() {}}}}, console, URLSearchParams};
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.addEventListener = () => {};
  ctx.setTimeout = () => 1;
  ctx.clearTimeout = () => {};
  vm.createContext(ctx);
  if (!sansSuivi) {
    vm.runInContext(SOURCE_MOTEUR, ctx);
    vm.runInContext(SOURCE_SUIVI, ctx);
  }
  vm.runInContext(lire("outils/club_maths/soley/js/levels.js"), ctx);
  vm.runInContext(lire("outils/club_maths/soley/js/engine.js"), ctx);
  return {ctx, local, session, eval: code => vm.runInContext(code, ctx)};
}

test("le jeu : sans code, soley-save-v5 est lue et écrite comme avant ; ?classe ouvre tout", () => {
  const local = fauxStockage({"soley-save-v5": SAUVEGARDE_APPAREIL});
  const j = jeu({local, search: "?classe"});
  assert.equal(j.eval("SUIVI!==null&&!SUIVI.eleve()"), true);
  assert.equal(j.eval("save.done['lagon:Premier rayon']"), true);
  assert.equal(j.eval("modeClasse"), true);
  j.eval("save.done['lagon:Le tour du lagon']=true;persist();");
  assert.equal(JSON.parse(local.getItem("soley-save-v5")).done["lagon:Le tour du lagon"], true);
  assert.deepEqual(local.cles(), ["soley-save-v5"], "aucune autre clé");
  // Les ateliers et le Worker : pas de suivi chargé, SUIVI vaut null.
  const atelier = jeu({local: fauxStockage({"soley-save-v5": SAUVEGARDE_APPAREIL}), code: A, sansSuivi: true});
  assert.equal(atelier.eval("SUIVI"), null);
  assert.equal(atelier.eval("save.done['lagon:Premier rayon']"), true, "sans suivi, l'onglet à code ne change rien");
});

test("le jeu : sous un code, la sauvegarde est celle de l'élève, persist() n'écrit rien, ?classe est ignoré", () => {
  const local = fauxStockage({"soley-save-v5": SAUVEGARDE_APPAREIL});
  P.sauver(local, P.noterVictoire(P.creer(), "lg04", {fruits: 2, pieces: 6}, JOUR), A);
  const j = jeu({local, code: A, search: "?classe"});
  assert.equal(j.eval("SUIVI.eleve()"), true);
  assert.equal(j.eval("modeClasse"), false, "?classe ignoré sous un code");
  assert.deepEqual(JSON.parse(j.eval("JSON.stringify(save.done)")), {"lagon:Le tour du lagon": true}, "la case de l'élève, pas l'appareil");
  assert.equal(j.eval("save.fruits['lagon:Le tour du lagon']"), 2);
  j.eval("save.done['lagon:Premier rayon']=true;persist();");
  assert.equal(local.getItem("soley-save-v5"), SAUVEGARDE_APPAREIL, "soley-save-v5 n'est jamais écrite sous un code");
  // Les événements notés par le jeu (engine.js : victoire et cours ; ui.js : ouverture, Coup de pouce).
  j.eval("suiviNoter('victoire','lagon:Premier rayon',{fruits:0,pieces:1});suiviNoter('cours','tiers');");
  const caseEleve = P.charger(local, A);
  assert.equal(caseEleve.n.lg01.p, 1);
  assert.ok(caseEleve.c.c02);
  // La case relue par le jeu (rechargerSauvegarde, sans DOM du jeu ici).
  j.eval("rechargerSauvegarde()");
  assert.equal(j.eval("save.done['lagon:Premier rayon']"), true);
});

test("le jeu note ses événements aux bons endroits (victoire, cours, ouverture, Coup de pouce, explication d'entrée)", () => {
  const engine = lire("outils/club_maths/soley/js/engine.js");
  const ui = lire("outils/club_maths/soley/js/ui.js");
  assert.match(engine, /persist\(\);\n  suiviNoter\('victoire',lvId\(cur\),\{fruits:sim\.fruits\.size,pieces:nbPieces\}\);/);
  // Le cours vu passe par UNE fonction (voirCours : save.cours, persist, suivi) — relecture Codex n°1, point 12.
  assert.match(engine, /if\(coursANouveau\)voirCours\(idCours\);/);
  assert.match(engine, /function voirCours\(id\)\{\n  if\(!id\|\|!COURS\[id\]\)return false;\n  const neuf=!save\.cours\[id\];\n  if\(neuf\)\{save\.cours\[id\]=true;persist\(\);\}\n  suiviNoter\('cours',id\);/);
  assert.match(ui, /cur=i;state\.placed=\{\};[^\n]*\n  suiviNoter\('ouverture',lvId\(i\)\);/);
  assert.match(ui, /addEventListener\('click',\(\)=>\{\n  const L=LV\[cur\];\n  suiviNoter\('pouce',lvId\(cur\)\);/);
  assert.match(engine, /function coursSuivant\(\)\{[\s\S]{0,300}voirCours\(id\);/, "explication d'entrée et rattrapage");
});

// ------------------------------------------------------------ les ateliers

test("les ateliers : le rideau ferme aussi en écriture les clés du suivi ; ils ne chargent jamais le suivi", () => {
  for (const chemin of ["outils/club_maths/soley-atelier.html", "outils/club_maths/soley-atelier-eleve.html"]) {
    const page = lire(chemin);
    assert.doesNotMatch(page, /parcours\.js|suivi\.js|entree\.js|code-en-cases/, chemin);
    const bloc = page.slice(page.indexOf("<script>") + 8, page.indexOf("</script>"));
    const memoire = new Map();
    function Storage() {}
    Storage.prototype.getItem = function (k) { return memoire.has(k) ? memoire.get(k) : null; };
    Storage.prototype.setItem = function (k, v) { memoire.set(k, String(v)); };
    Storage.prototype.removeItem = function (k) { memoire.delete(k); };
    vm.runInContext(bloc, vm.createContext({Storage, window: {}}));
    const s = new Storage();
    for (const cle of ["mathsgo-soley-parcours:0123456789abcdef", "mathsgo-soley-sync:0123456789abcdef", "mathsgo-soley-sel",
      "mathsgo-soley-reglages", "mathsgo-suivi-code", "mathsgo-suivi-identite", "mathsgo-suivi-dernier-geste", "soley-save-v5"]) {
      memoire.set(cle, "avant");
      assert.throws(() => s.setItem(cle, "x"), `${chemin} : ${cle}`);
      s.removeItem(cle);
      assert.equal(memoire.get(cle), "avant", `${chemin} : ${cle}`);
    }
    s.setItem("soley-atelier-v1", "{}");
    s.setItem("mathsgo-suivi-autre", "1");
    assert.equal(memoire.get("soley-atelier-v1"), "{}", `${chemin} : ses propres clés passent`);
  }
});

test("un niveau renommé : la clé « monde:ancien nom » de soley-save-v5 est relue sous le nom actuel (module du parcours), sans rien perdre", () => {
  const moteur = lire("outils/club_maths/soley/js/engine.js");
  const debut = moteur.indexOf("/* DEUX ONGLETS"), fin = moteur.indexOf("/* ===== Progression");
  assert.ok(debut > 0 && fin > debut);
  const brut = {
    done: {"lagon:Vieux nom": true, "lagon:Premier rayon": true, "lagon:Inconnu": true},
    fruits: {"lagon:Vieux nom": 9, "lagon:Premier rayon": 1, "lagon:Inconnu": 3},
    pieces: {"lagon:Vieux nom": 2, "lagon:Premier rayon": 4},
    cours: {demi: true}
  };
  const jouer = avecModule => {
    const ctx = vm.createContext({
      LV: [{w: "lagon", name: "Premier rayon", fruits: [1, 2]}],
      localStorage: {getItem: () => JSON.stringify(brut), setItem() {}},
      memStore: {done: {}, fruits: {}, pieces: {}},
      ...(avecModule ? {MathsGoSoleyParcours: {
        idDuNiveau: k => (k === "lagon:Vieux nom" || k === "lagon:Premier rayon") ? "lg01" : null,
        cleJeuDe: id => id === "lg01" ? "lagon:Premier rayon" : null
      }} : {})
    });
    vm.runInContext(moteur.slice(debut, fin) + "\n;globalThis.resultat = JSON.parse(JSON.stringify(save));", ctx);
    return JSON.parse(JSON.stringify(ctx.resultat));
  };
  const s = jouer(true);
  assert.deepEqual(s.done, {"lagon:Premier rayon": true, "lagon:Inconnu": true});
  assert.deepEqual(s.fruits, {"lagon:Premier rayon": 2, "lagon:Inconnu": 3}, "le plus de fruits, ramené au nombre du niveau");
  assert.deepEqual(s.pieces, {"lagon:Premier rayon": 2}, "le moins de pièces");
  assert.deepEqual(s.cours, {demi: true});
  // Sans le module (ateliers, Worker) : rien n'est renommé.
  const t = jouer(false);
  assert.equal(t.done["lagon:Vieux nom"], true);
  assert.equal(t.fruits["lagon:Vieux nom"], 9);
});
