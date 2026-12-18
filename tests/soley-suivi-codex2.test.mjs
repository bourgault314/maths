// Solèy, étapes 2 et 3 : la relecture Codex n°2 (gpt-6.3-astra, 18/12/2026,
// « je déconseille encore la fusion »), côté JEU — un scénario EXÉCUTÉ par
// point, qui échouait sur d0327bb : le client (soley/js/parcours.js),
// l'habillage (soley/js/suivi.js), l'entrée (soley/js/entree.js) dans le faux
// monde de tests/soley-suivi-codex.test.mjs (stockages, réseau, serveur et
// temps de tests/defi-tables-faux-monde.mjs, document de
// tests/splat-suivi-monde.mjs). Le côté serveur (B1 à B8) est gardé par
// tests/soley-serveur-codex2.test.mjs et _serveur/tests/lancer.php
// (« soley-codex2 »).
//
// Chaque test porte le nom du point qu'il garde (« A4/A7 », « C2 »…).

import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import vm from "node:vm";
import {fauxStockage, fauxServeur, fauxTemps, tic} from "./defi-tables-faux-monde.mjs";
import {fauxDocumentPage, fauxElement} from "./splat-suivi-monde.mjs";

const require = createRequire(import.meta.url);
const P = require("../outils/club_maths/soley/js/parcours.js");
const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const SOURCE_MOTEUR = lire("outils/club_maths/soley/js/parcours.js");
const SOURCE_SUIVI = lire("outils/club_maths/soley/js/suivi.js");
const SOURCE_ENTREE = lire("outils/club_maths/soley/js/entree.js");
const A = "AXKQ7T";
const BILLET = "0123456789abcdef0123456789abcdef";
const JOUR = "2026-12-18";
const SAVE = "soley-save-v5";
const FERME = "Solèy s’ouvre après ta séance de Défi calcul.";
const reponse = (status, donnees, entetes = {}) => ({status, headers: {get: n => entetes[n] ?? null}, json: async () => donnees});
const victoire = (id, jour = JOUR) => P.noterVictoire(P.creer(), id, {fruits: 0, pieces: 1}, jour);
const SAUVEGARDE = JSON.stringify({done: {"lagon:Premier rayon": true, "lagon:Zigzag dans le corail": true}, fruits: {}, pieces: {}, cours: {porte: true}});

// Le serveur de suivi simulé (celui de soley-suivi-codex.test.mjs), avec en
// plus : l'identité retenue à part (`retenirIdentite`), une réponse forcée à
// la LECTURE (`forcerLecture`), une identité en panne (`identiteKo`).
function serveurSoley({identite = {prenom: "Léa", classe: "405", reglages: {}}} = {}) {
  const serveur = fauxServeur({identite});
  const brut = serveur.fetch;
  serveur.billets = [];
  serveur.identiteKo = false;
  serveur.retenirIdentite = false;
  serveur.identitesRetenues = [];
  serveur.forcerLecture = null;
  serveur.relacherIdentite = () => serveur.identitesRetenues.splice(0).forEach(fin => fin());
  serveur.fetch = (url, options) => {
    const corps = options && options.body ? JSON.parse(String(options.body)) : {};
    if (url.endsWith("/api/eleve.php") && "billet" in corps) {
      serveur.billets.push(corps);
      const r = corps.billet === BILLET
        ? reponse(200, {ok: true, type: "entree", code: A, ...identite})
        : reponse(404, {ok: false, erreur: "Ce lien a expiré."});
      if (serveur.retenir) return new Promise(res => serveur.retenues.push(() => res(r)));
      return Promise.resolve(r);
    }
    if (url.endsWith("/api/eleve.php")) {
      if (serveur.identiteKo) return Promise.resolve(reponse(500, {ok: false}));
      if (serveur.retenirIdentite) {
        return new Promise(res => serveur.identitesRetenues.push(() => res(reponse(200, {ok: true, ...serveur.identiteVue}))));
      }
    }
    if (corps.lire && serveur.forcerLecture) {
      const f = serveur.forcerLecture;
      return Promise.resolve(reponse(f.statut, f.donnees ?? {ok: false}, f.entetes || {}));
    }
    return brut(url, options);
  };
  serveur.identiteVue = identite;
  return serveur;
}

// Un onglet : le client seul (comme soley-suivi-codex.test.mjs).
function onglet({entree = {}, local, session, serveur, codeOnglet = "", geste = true, temps, beacon = () => true} = {}) {
  temps = temps || fauxTemps();
  local = local || fauxStockage();
  session = session || fauxStockage();
  if (codeOnglet) {
    P.sauverCode(session, codeOnglet);
    if (geste === true) session.setItem(P.CLE_DERNIER_GESTE, String(temps.maintenant));
    else if (typeof geste === "string") session.setItem(P.CLE_DERNIER_GESTE, geste);
  }
  serveur = serveur || serveurSoley();
  const appels = [];
  const fetch = (url, options = {}) => {
    appels.push({url, options, corps: options.body ? JSON.parse(String(options.body)) : null});
    return serveur.fetch(url, options);
  };
  const balises = [];
  const document = fauxDocumentPage();
  const ecouteurs = {};
  const rendus = [];
  const fenetre = {
    MATHSGO_ENTREE: Object.assign({billet: ""}, entree),
    location: {hash: "", pathname: "/outils/club_maths/soley.html", search: "", assign(url) { fenetre.allees.push(url); }},
    allees: [],
    setTimeout: (fn, ms) => temps.setTimeout(fn, ms),
    clearTimeout: id => temps.clearTimeout(id),
    setInterval: () => 1,
    addEventListener(type, fn) { (ecouteurs[type] = ecouteurs[type] || []).push(fn); }
  };
  const client = P.creerClient({
    fenetre, document, fetch, horloge: {now: () => temps.maintenant},
    navigator: {sendBeacon(url, blob) { balises.push({url, blob}); return beacon(); }},
    stockage: () => local, stockageSession: () => session,
    rendre: {parcours: () => rendus.push("parcours"), repere: () => rendus.push("repere"), garde: () => rendus.push("garde")}
  });
  return {client, local, session, serveur, fenetre, document, balises, rendus, appels, temps,
    declencher: (type, e = {}) => (ecouteurs[type] || []).forEach(fn => fn(e)),
    envois: () => appels.filter(a => a.corps && a.corps.parcours),
    lectures: () => appels.filter(a => a.corps && a.corps.lire),
    identites: () => appels.filter(a => a.url.endsWith("/api/eleve.php") && a.corps && !("billet" in a.corps))};
}

// Le moteur et l'habillage dans une fausse fenêtre, comme dans la page ; la
// ligne de suivi #suivi-repere est dans le document.
function page({local, session, codeOnglet = "", geste = true, entree = {billet: ""}, serveur, temps, beacon = () => true} = {}) {
  temps = temps || fauxTemps();
  local = local || fauxStockage();
  session = session || fauxStockage();
  if (codeOnglet) {
    P.sauverCode(session, codeOnglet);
    if (geste === true) session.setItem(P.CLE_DERNIER_GESTE, String(temps.maintenant));
    else if (typeof geste === "string") session.setItem(P.CLE_DERNIER_GESTE, geste);
  }
  serveur = serveur || serveurSoley();
  const document = fauxDocumentPage();
  const ligne = fauxElement("p");
  ligne.id = "suivi-repere";
  document.body.append(ligne);
  const ecouteurs = {};
  const appels = [];
  const balises = [];
  const fenetre = {
    MATHSGO_ENTREE: entree, localStorage: local, sessionStorage: session, rechargee: 0, allees: [],
    location: {hash: "", pathname: "/outils/club_maths/soley.html", search: "", assign(url) { fenetre.allees.push(url); }, reload() { fenetre.rechargee += 1; }},
    setTimeout: (fn, ms) => temps.setTimeout(fn, ms),
    clearTimeout: id => temps.clearTimeout(id),
    setInterval: () => 1,
    addEventListener(type, fn) { (ecouteurs[type] = ecouteurs[type] || []).push(fn); },
    declencher(type, evenement = {}) {
      const e = {type, arrete: false, stopImmediatePropagation() { e.arrete = true; }, ...evenement};
      for (const fn of ecouteurs[type] || []) { fn(e); if (e.arrete) break; }
      return e;
    }
  };
  new Function("window", "globalThis", SOURCE_MOTEUR)(fenetre, fenetre);
  new Function("window", "globalThis", "document", SOURCE_SUIVI)(fenetre, fenetre, document);
  const fetch = (url, options = {}) => {
    appels.push({url, options, corps: options.body ? JSON.parse(String(options.body)) : null});
    return serveur.fetch(url, options);
  };
  const s = fenetre.MathsGoSoleySuivi.creer({fenetre, document, fetch, horloge: {now: () => temps.maintenant},
    navigator: {sendBeacon(url, blob) { balises.push({url, blob}); return beacon(); }},
    nettoyer: save => save});
  return {s, fenetre, document, local, session, serveur, temps, appels, balises, ligne,
    attente: () => document.documentElement.classList.contains("suivi-attente"),
    envois: () => appels.filter(a => a.corps && a.corps.parcours)};
}

// entree.js dans une fausse fenêtre.
function entree({hash = "", session = fauxStockage()} = {}) {
  const html = {className: ""};
  const fenetre = {
    location: {hash, pathname: "/outils/club_maths/soley.html", search: ""},
    sessionStorage: session,
    history: {replaceState(a, b, url) { fenetre.location.hash = url.indexOf("#") >= 0 ? url.slice(url.indexOf("#")) : ""; }},
    document: {documentElement: html},
    addEventListener() {}
  };
  vm.runInNewContext(SOURCE_ENTREE, {window: fenetre});
  return {fenetre, session, html};
}

const deuxTics = async () => { await tic(); await tic(); };

// ===================================================================== A4/A7
test("A4/A7 — deux onglets et un accusé tardif : la victoire de l'autre onglet n'est pas déclarée envoyée", async () => {
  const temps = fauxTemps();
  const local = fauxStockage();
  const serveur = serveurSoley();
  serveur.poser(A, P.creer(), 1);
  const o1 = onglet({codeOnglet: A, local, serveur, temps});
  const o2 = onglet({codeOnglet: A, local, serveur, temps});
  await o1.client.demarrer();
  await o2.client.demarrer();
  await deuxTics();
  serveur.retenir = true;
  o1.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await temps.avancer(700);
  assert.equal(o1.envois().length, 1, "lg01 part de l'onglet 1 (en vol)");
  // Pendant l'attente, l'onglet 2 gagne lg02 puis se ferme avant d'avoir envoyé.
  o2.client.noterUneVictoire("lg02", {fruits: 0, pieces: 2});
  o2.client.eteindre();
  // L'onglet 1 reçoit l'événement « storage », puis son accusé.
  o1.declencher("storage", {key: P.cleStockage(A, local), storageArea: local});
  assert.ok(o1.client.parcours.n.lg02, "l'onglet 1 a fusionné la victoire de l'onglet 2");
  serveur.retenir = false;
  serveur.relacher();
  await deuxTics();
  assert.equal(serveur.etat(A).parcours.n.lg02, undefined, "l'accusé ne confirme que lg01");
  assert.equal(o1.client.sync.dirty, true, "lg02 reste à envoyer dans la page");
  assert.equal(P.chargerSync(local, A).dirty, true, "et sur l'appareil (pas de purge à J+91)");
  await temps.avancer(700);
  await deuxTics();
  assert.ok(serveur.etat(A).parcours.n.lg02 && serveur.etat(A).parcours.n.lg02.r, "lg02 repart de l'onglet 1 et arrive");
  assert.equal(o1.client.sync.dirty, false, "puis tout est confirmé");
});

// ===================================================================== A6
test("A6 — parcours lu d'abord, identité « Solèy fermé » ensuite : rien ne s'ouvre, ni plateau, ni question, ni cours", async () => {
  const serveur = serveurSoley();
  serveur.retenirIdentite = true;
  serveur.identiteVue = {prenom: "Léa", classe: "405", reglages: {}, applis: [{cle: "soley", ferme: FERME}]};
  const local = fauxStockage({[SAVE]: SAUVEGARDE});
  const p = page({codeOnglet: A, local, serveur});
  p.document.documentElement.classList.add("suivi-attente");
  const ouvertures = [];
  p.s.lancer();
  p.s.apresEntree(() => ouvertures.push("lien direct"));
  await deuxTics();
  assert.equal(p.s.client.lectureEnCours, false, "le parcours est lu");
  assert.deepEqual(ouvertures, [], "le lien direct attend l'identité");
  assert.equal(p.s.elementsQuestion(), null, "la question de l'import attend l'identité");
  assert.equal(p.attente(), true, "la carte attend");
  serveur.relacherIdentite();
  await deuxTics();
  assert.equal(p.s.client.fermeture, FERME);
  assert.deepEqual(ouvertures, [], "Solèy fermé : le lien direct ne s'ouvre jamais");
  assert.equal(p.s.elementsQuestion(), null, "ni la question");
  assert.ok(p.s.elementsFerme(), "la carte « fermé »");
  assert.equal(p.envois().length, 0, "rien n'est noté ni envoyé");
  // Ouvert : l'identité arrive après le parcours, le lien s'ouvre APRÈS elle.
  const s2 = serveurSoley();
  s2.retenirIdentite = true;
  const q = page({codeOnglet: A, serveur: s2});
  const apres = [];
  q.s.lancer();
  q.s.apresEntree(() => apres.push(q.s.client.identiteLue));
  await deuxTics();
  assert.deepEqual(apres, []);
  s2.relacherIdentite();
  await deuxTics();
  assert.deepEqual(apres, [true], "ouvert une fois, l'identité lue");
});

// ===================================================================== A9
test("A9 — identité en panne au démarrage, accusé pendant la garde : relue après le bon code, même sans travail à envoyer", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.identiteKo = true;
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  assert.equal(m.client.suiviIdentite, null);
  serveur.retenir = true;
  m.client.noterUneOuverture("lg01");
  await temps.avancer(700);
  await temps.avancer(P.GARDE_INACTIVITE_MS);
  assert.equal(m.client.verifierGarde(), true);
  serveur.identiteKo = false;
  serveur.retenir = false;
  serveur.relacher();
  await deuxTics();
  assert.equal(m.client.sync.dirty, false, "plus rien à envoyer");
  const avant = m.identites().length;
  m.client.repondreGarde(true, A);
  await deuxTics();
  await temps.avancer(3000);
  assert.equal(m.identites().length, avant + 1, "l'identité est relue après le bon code");
  assert.deepEqual(m.client.suiviIdentite, {prenom: "Léa", classe: "405"});
});

// ===================================================================== A10
test("A10 — après le retour du cache, la page éteinte est inerte : aucun geste noté, « Se déconnecter » ne fait rien", async () => {
  const temps = fauxTemps();
  const p = page({codeOnglet: A, temps});
  p.s.lancer();
  await deuxTics();
  const geste = p.session.getItem(P.CLE_DERNIER_GESTE);
  p.fenetre.declencher("pageshow", {persisted: true});
  assert.equal(p.s.client.eteint, true);
  await temps.avancer(5000);
  const e = p.document.declencher("pointerdown", {target: p.document.body});
  assert.equal(e.retenu, true, "le geste est retenu");
  assert.equal(p.session.getItem(P.CLE_DERNIER_GESTE), geste, "l'instant du dernier geste de l'onglet ne bouge pas");
  p.s.quitter();
  assert.deepEqual(p.fenetre.allees, [], "« Se déconnecter » de l'ancien client ne fait rien");
  assert.equal(p.session.getItem(P.CLE_CODE), A, "l'onglet n'est pas vidé par l'ancien client");
  assert.equal(p.s.client.repondreGarde(false), false, "« Non, ce n'est pas moi » non plus");
  assert.deepEqual(p.fenetre.allees, []);
  assert.equal(p.s.noter("victoire", "lagon:Premier rayon", {fruits: 0, pieces: 1}), true);
  assert.equal(P.charger(p.local, A).n.lg01, undefined, "aucun geste noté");
});

// ===================================================================== A13
test("A13 — démarrage à 9 min 59 s, garde pendant la lecture, serveur vide : la question d'import vient après le bon code", async () => {
  const temps = fauxTemps();
  await temps.avancer(P.GARDE_INACTIVITE_MS * 2);
  const serveur = serveurSoley();
  serveur.retenir = true;
  serveur.retenirIdentite = true;
  const local = fauxStockage({[SAVE]: SAUVEGARDE});
  const p = page({codeOnglet: A, local, serveur, temps, geste: String(temps.maintenant - P.GARDE_INACTIVITE_MS + 1000)});
  p.s.lancer();
  await deuxTics();
  await temps.avancer(2000);
  assert.equal(p.s.client.verifierGarde(), true, "la garde apparaît pendant la lecture");
  serveur.retenir = false;
  serveur.relacher();
  serveur.relacherIdentite();
  await deuxTics();
  assert.equal(p.s.elementsQuestion(), null, "pas pendant la garde");
  p.s.client.repondreGarde(true, A);
  await deuxTics();
  const q = p.s.elementsQuestion();
  assert.ok(q, "la question est posée une fois le bon code retapé");
  assert.match(q.racine.texte, /2 niveaux réussis/);
});

// ===================================================================== A16
function stockagePlein({cases = false, sync = false}) {
  const reel = fauxStockage();
  const etat = {cases, sync};
  const s = {
    getItem: k => reel.getItem(k), removeItem: k => reel.removeItem(k), key: i => reel.key(i), get length() { return reel.length; },
    setItem(k, v) {
      if (etat.cases && k.startsWith(P.CLE_STOCKAGE + ":")) throw new Error("QuotaExceededError");
      if (etat.sync && k.startsWith(P.CLE_SYNC + ":")) throw new Error("QuotaExceededError");
      reel.setItem(k, v);
    },
    reel, etat
  };
  return s;
}

test("A16 (a) — écriture refusée : le repère dit « pas encore enregistré » TOUT DE SUITE, avant la réponse du réseau", async () => {
  const temps = fauxTemps();
  const local = stockagePlein({});
  const serveur = serveurSoley();
  const p = page({codeOnglet: A, local, serveur, temps});
  p.s.lancer();
  await deuxTics();
  assert.match(p.ligne.texte, /Suivi · Léa · 405/);
  serveur.retenir = true;
  local.etat.cases = true;
  p.s.noter("victoire", "lagon:Premier rayon", {fruits: 0, pieces: 1});
  assert.match(p.ligne.texte, /pas encore enregistré/, "la ligne dessinée le dit déjà");
  assert.doesNotMatch(p.ligne.texte, /gardé ici/);
});

test("A16 (b) — seul l'état d'envoi refuse de s'écrire : « pas encore enregistré », puis réécrit « à envoyer » dès que possible", async () => {
  const temps = fauxTemps();
  const local = stockagePlein({});
  const serveur = serveurSoley();
  serveur.mode = "coupe";
  const m = onglet({codeOnglet: A, local, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  local.etat.sync = true;
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  assert.ok(P.charger(local.reel, A).n.lg01, "la case, elle, est rangée");
  assert.equal(P.chargerSync(local.reel, A).dirty, false, "mais l'appareil croit encore que tout est parti");
  assert.equal(m.client.ecritureRatee, true, "le client le sait");
  assert.equal(m.client.etatRepere().etat, "pas-garde");
  local.etat.sync = false;
  await temps.avancer(15000);
  assert.equal(P.chargerSync(local.reel, A).dirty, true, "réécrit : à envoyer");
  assert.equal(m.client.etatRepere().etat, "hors-ligne", "gardé ici, pour de vrai");
});

test("A16 (c) / C5 — stockage refusé et Solèy fermé par le serveur : la carte de fermeture garde l'avertissement ; l'écriture est retentée", async () => {
  const temps = fauxTemps();
  const local = stockagePlein({});
  const serveur = serveurSoley();
  const p = page({codeOnglet: A, local, serveur, temps});
  p.s.lancer();
  await deuxTics();
  local.etat.cases = true;
  serveur.forcer = {statut: 403, donnees: {ok: false, motif: "ferme", erreur: FERME}};
  p.s.noter("victoire", "lagon:Premier rayon", {fruits: 0, pieces: 1});
  await temps.avancer(700);
  await deuxTics();
  assert.equal(p.s.client.fermeture, FERME);
  const m = p.s.morceauxFerme();
  assert.ok(m, "la carte « fermé »");
  assert.equal(m.perte.hidden, false, "l'avertissement de perte est DANS la carte");
  assert.match(m.perte.textContent, /pas pu être enregistré/);
  local.etat.cases = false;
  await temps.avancer(15000);
  assert.ok(P.charger(local.reel, A).n.lg01, "nouvelle tentative : rangé sur l'appareil");
  assert.equal(m.perte.hidden, true, "l'avertissement s'en va");
});

// ===================================================================== A17
test("A17 — 429 à la LECTURE du démarrage (Retry-After 60) : la victoire suivante attend aussi", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.forcerLecture = {statut: 429, donnees: {ok: false}, entetes: {"Retry-After": "60"}};
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await deuxTics();
  serveur.forcerLecture = null;
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await temps.avancer(700);
  await temps.avancer(5000);
  m.declencher("pagehide", {});
  assert.equal(m.envois().length, 0, "rien ne part avant 60 s");
  assert.equal(m.balises.length, 0, "pas même à la fermeture");
  await temps.avancer(60000);
  await deuxTics();
  assert.ok(serveur.etat(A) && serveur.etat(A).parcours.n.lg01.r, "une fois le délai passé");
});

// ===================================================================== A20
test("A20 — une VRAIE réponse tardive d'échange de billet, page éteinte entre-temps : elle ne touche à rien", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.retenir = true;
  const session = fauxStockage({"mathsgo-soley-entree": "1"});
  const m = onglet({entree: {billet: BILLET, present: true}, session, serveur, temps});
  const fin = m.client.demarrer();
  await tic();
  assert.equal(m.client.billetEnCours, true, "l'échange est en vol");
  m.client.eteindre();
  serveur.retenir = false;
  serveur.relacher();
  assert.equal(await fin, false);
  await deuxTics();
  assert.equal(m.client.codeSuivi, "", "le code de la réponse n'est pas adopté");
  assert.equal(session.getItem(P.CLE_CODE), null, "ni rangé dans l'onglet");
  assert.equal(m.lectures().length, 0, "aucune lecture sous ce code");
  assert.equal(session.getItem("mathsgo-soley-entree"), "1", "la marque reste : la page qui se recharge refusera l'entrée inachevée");
});

// ===================================================================== C1
test("C1 — entrée refusée (billet vide, expiré, serveur muet) ou code détaché : une carte qui BLOQUE, « ← Mon espace » ; la marque part avec ce geste", async () => {
  for (const [nom, options, motif] of [
    ["billet vide", {entree: {billet: "", present: true}}, "expire"],
    ["billet expiré", {entree: {billet: "f".repeat(32), present: true}}, "expire"],
    ["rechargé avant l'échange", {entree: {billet: ""}}, "expire"]
  ]) {
    const session = fauxStockage({"mathsgo-soley-entree": "1"});
    const p = page({session, ...options});
    p.document.documentElement.classList.add("suivi-attente");
    const ouvertures = [];
    p.s.lancer();
    p.s.apresEntree(() => ouvertures.push(1));
    await deuxTics();
    const carte = p.s.elementsFerme();
    assert.ok(carte, `${nom} : la carte`);
    assert.equal(carte.getAttribute("data-motif"), motif, nom);
    const m = p.s.morceauxFerme();
    assert.match(m.titre.textContent, /Ce lien a expiré/, nom);
    assert.equal(m.retour.getAttribute("href"), "https://suivi.mathsgo.re/", `${nom} : l'adresse nue de Mon espace`);
    assert.match(m.retour.textContent, /← Mon espace/);
    assert.deepEqual(ouvertures, [], `${nom} : on ne peut pas jouer`);
    assert.equal(p.s.sauvegarde().done && Object.keys(p.s.sauvegarde().done).length, 0, `${nom} : rien de l'appareil`);
    m.retour.declencher("click");
    assert.equal(p.session.getItem("mathsgo-soley-entree"), null, `${nom} : la marque d'entrée part quand l'élève repart vers Mon espace`);
  }
  // Serveur muet pendant l'échange.
  const muet = serveurSoley();
  muet.fetch = () => Promise.reject(new TypeError("Failed to fetch"));
  const pm = page({entree: {billet: BILLET, present: true}, serveur: muet});
  pm.s.lancer();
  await deuxTics();
  assert.equal(pm.s.elementsFerme().getAttribute("data-motif"), "injoignable");
  assert.match(pm.s.morceauxFerme().titre.textContent, /Le serveur ne répond pas/);
  // Code détaché (le serveur ne le connaît plus, 404 à la lecture).
  const s404 = serveurSoley();
  s404.forcerLecture = {statut: 404, donnees: {ok: false}};
  const pd = page({codeOnglet: A, serveur: s404});
  const jamais = [];
  pd.s.lancer();
  pd.s.apresEntree(() => jamais.push(1));
  await deuxTics();
  assert.equal(pd.s.elementsFerme().getAttribute("data-motif"), "detache");
  assert.match(pd.s.morceauxFerme().titre.textContent, /Ton code ne marche plus/);
  assert.deepEqual(jamais, []);
  // Un nouveau billet valide efface la marque (rien ne change ici).
  const ok = onglet({entree: {billet: BILLET, present: true}, session: fauxStockage({"mathsgo-soley-entree": "1"})});
  assert.equal(await ok.client.demarrer(), true);
  assert.equal(ok.session.getItem("mathsgo-soley-entree"), null);
});

// ===================================================================== C2
test("C2 — sous un code existant, la carte et les liens attendent la première lecture, même au-delà de 6 s", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.poser(A, Object.assign(P.creer(), {epoque: 1}), 4);
  serveur.retenir = true;
  serveur.retenirIdentite = true;
  const local = fauxStockage();
  P.sauver(local, victoire("lg05"), A);
  P.sauverSync(local, A, {revision: 2, dirty: false, maj: 1});
  const p = page({codeOnglet: A, local, serveur, temps});
  // entree.js pose « suivi-attente » sous un code d'onglet.
  const e = entree({session: p.session});
  assert.match(e.html.className, /suivi-attente/, "entree.js : la carte attend sous un code existant");
  p.document.documentElement.classList.add("suivi-attente");
  const ouvertures = [];
  p.s.lancer();
  p.s.apresEntree(() => ouvertures.push(1));
  await temps.avancer(7000);
  assert.equal(p.attente(), true, "toujours « Chargement… » après 7 s de réponse retardée");
  assert.deepEqual(ouvertures, []);
  serveur.retenir = false;
  serveur.relacher();
  serveur.relacherIdentite();
  await deuxTics();
  assert.equal(p.attente(), false, "lu : la carte se libère");
  assert.deepEqual(ouvertures, [1]);
  assert.equal(p.s.client.parcours.epoque, 1, "la restauration du professeur l'emporte");
  assert.equal(p.s.client.parcours.n.lg05, undefined);
  // Le visiteur n'attend jamais.
  const v = entree({session: fauxStockage()});
  assert.doesNotMatch(v.html.className, /suivi/);
});

test("C2 — hors ligne, l'élève joue sur sa case ; au retour du réseau, une restauration du professeur (époque plus haute) ne perd pas la victoire", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  // Le professeur a restauré à vide (époque 1, révision 4) ; l'appareil a une case d'époque 0.
  serveur.poser(A, Object.assign(P.creer(), {epoque: 1}), 4);
  const local = fauxStockage();
  P.sauver(local, victoire("lg05", "2026-12-01"), A);
  P.sauverSync(local, A, {revision: 2, dirty: false, maj: 1});
  serveur.mode = "coupe";
  const p = page({codeOnglet: A, local, serveur, temps});
  p.document.documentElement.classList.add("suivi-attente");
  p.s.lancer();
  await deuxTics();
  assert.equal(p.attente(), false, "hors ligne : la carte se libère, on joue");
  p.s.noter("ouverture", "lagon:Premier rayon");
  p.s.noter("victoire", "lagon:Premier rayon", {fruits: 0, pieces: 1});
  p.s.noter("cours", "demi");
  assert.equal(P.chargerSync(local, A).evenements.length, 3, "les gestes pas encore confirmés sont gardés sur l'appareil");
  serveur.mode = "ok";
  p.fenetre.declencher("online");
  await deuxTics();
  await temps.avancer(700);
  await deuxTics();
  const final = serveur.etat(A).parcours;
  assert.equal(final.epoque, 1, "l'époque du professeur");
  assert.ok(final.n.lg01 && final.n.lg01.r, "la victoire hors ligne est arrivée");
  assert.ok(final.c.c01, "et le point de cours");
  assert.equal(final.n.lg05, undefined, "ce que le professeur a retiré reste retiré");
  assert.equal(P.chargerSync(local, A).evenements, undefined, "confirmés : la liste se vide");
  assert.equal(p.s.client.sync.dirty, false);
});

test("C2 — le journal des gestes : rejoué dans l'ordre, sauté s'il est déjà là, borné ; un vieux parcours sans journal se relit", () => {
  const base = Object.assign(P.creer(), {epoque: 3});
  const gestes = [[JOUR, "o", "lg01"], [JOUR, "v", "lg01", 0, 1], [JOUR, "i", "lg02"], [JOUR, "c", "c03"], [JOUR, "m", "cn01", 1, null]];
  const p = P.rejouer(base, gestes);
  assert.equal(p.epoque, 3);
  assert.deepEqual(Object.keys(p.n).sort(), ["cn01", "lg01", "lg02"]);
  assert.equal(p.n.lg02.i, true);
  assert.equal(p.c.c03, JOUR);
  assert.equal(p.n.cn01.f, 1);
  assert.equal(p.n.cn01.p, undefined);
  for (const g of gestes) assert.equal(P.evenementCouvert(p, g), true, JSON.stringify(g));
  assert.deepEqual(P.rejouer(p, gestes).n, p.n, "rejouer deux fois ne change rien aux niveaux");
  assert.equal(P.normaliserEvenement([JOUR, "v", "lg01", 21, 1]), null, "fruits hors bornes : écarté");
  assert.equal(P.normaliserEvenement([JOUR, "x", "lg01"]), null);
  assert.equal(P.normaliserEvenement(["2026-02-30", "o", "lg01"]), null);
  assert.equal(P.normaliserEvenement([JOUR, "c", "lg01"]), null);
  const beaucoup = Array.from({length: P.EVENEMENTS_MAX + 50}, (_, k) => [JOUR, "o", "lg0" + (1 + (k % 9))]);
  assert.equal(P.unionEvenements(beaucoup, []).length, P.EVENEMENTS_MAX, "borné");
  assert.equal(P.unionEvenements([[JOUR, "v", "lg01", 0, 1], [JOUR, "v", "lg01", 0, 1]], [[JOUR, "v", "lg01", 0, 1]]).length, 2,
    "deux victoires du même jour restent deux, l'autre onglet n'en ajoute pas une troisième");
  assert.deepEqual(P.chargerSync(fauxStockage(), A), {revision: 0, dirty: false, detache: false, maj: 0, question: false},
    "sans geste en attente, l'état d'envoi a sa forme d'avant");
});

// ===================================================================== C3
test("C3 — deux onglets : « Non » dans le premier, puis « Oui » dans le second → rien n'est importé ; la question ouverte se ferme", async () => {
  const local = fauxStockage({[SAVE]: SAUVEGARDE});
  const serveur = serveurSoley();
  const p1 = page({codeOnglet: A, local, serveur});
  const p2 = page({codeOnglet: A, local, serveur});
  p1.s.lancer();
  p2.s.lancer();
  await deuxTics();
  const q1 = p1.s.elementsQuestion(), q2 = p2.s.elementsQuestion();
  assert.ok(q1 && q2, "la question dans les deux onglets");
  q1.non.declencher("click");
  q2.oui.declencher("click");
  assert.deepEqual(p2.s.client.parcours.n, {}, "« Non » d'abord : rien n'est importé");
  assert.deepEqual(P.charger(local, A).n, {});
  // L'autre ordre d'arrivée : l'événement « storage » ferme la question restée ouverte.
  const local2 = fauxStockage({[SAVE]: SAUVEGARDE});
  const r1 = page({codeOnglet: A, local: local2, serveur: serveurSoley()});
  const r2 = page({codeOnglet: A, local: local2, serveur: serveurSoley()});
  r1.s.lancer(); r2.s.lancer();
  await deuxTics();
  r1.s.elementsQuestion().non.declencher("click");
  r2.fenetre.declencher("storage", {key: P.cleSync(A, local2), storageArea: local2});
  assert.equal(r2.s.elementsQuestion(), null, "répondue ailleurs : fermée ici, sans import");
  assert.deepEqual(r2.s.client.parcours.n, {});
});

// ===================================================================== C4
test("C4 — ?niveau= avec la question d'import : le lien attend la réponse, puis s'ouvre sur la sauvegarde relue", async () => {
  const local = fauxStockage({[SAVE]: SAUVEGARDE});
  const p = page({codeOnglet: A, local});
  const ouvertures = [];
  p.s.lancer();
  p.s.apresEntree(() => ouvertures.push(Object.keys(p.s.sauvegarde().cours)));
  await deuxTics();
  assert.ok(p.s.elementsQuestion(), "la question");
  assert.deepEqual(ouvertures, [], "le lien direct (et son explication) attend la réponse");
  p.s.elementsQuestion().oui.declencher("click");
  assert.deepEqual(ouvertures, [["porte"]], "ouvert une fois, après « Oui » : le cours « porte » est déjà vu (pas d'explication en double)");
  // « Non » : ouvert aussi, sur la case de l'élève.
  const pn = page({codeOnglet: A, local: fauxStockage({[SAVE]: SAUVEGARDE})});
  const apres = [];
  pn.s.lancer();
  pn.s.apresEntree(() => apres.push(1));
  await deuxTics();
  pn.s.elementsQuestion().non.declencher("click");
  assert.deepEqual(apres, [1]);
});

// ===================================================================== C6
test("C6 — les intitulés des points de cours pour le professeur, repris des titres du jeu", () => {
  const ctx = vm.createContext({localStorage: {getItem() { return null; }, setItem() {}}});
  vm.runInContext(lire("outils/club_maths/soley/js/levels.js") + "\n;this.__c = COURS;", ctx);
  P.COURS.forEach(([id, nom]) => assert.equal(P.intituleDuCours(id), ctx.__c[nom].titre, `${id} (${nom}) : le titre du jeu`));
  assert.equal(P.intituleDuCours("c99"), null);
  let p = P.creer();
  p = P.noterCours(p, "sixieme", JOUR);
  p = P.noterCours(p, "equivalence", JOUR);
  assert.deepEqual(P.resumeProf(p).cours.map(c => [c.cours, c.intitule]), [["sixieme", "Le sixième"], ["equivalence", "La même part, écrite autrement"]]);
  assert.equal(lire("_serveur/public/prof/soley-parcours.js"), lire("outils/club_maths/soley/js/parcours.js"), "la copie du serveur, octet pour octet");
});
