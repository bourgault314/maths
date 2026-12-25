// Solèy, étape 2 : les vingt points de la relecture Codex n°1 (gpt-6.3-astra,
// 18/12/2026, « je déconseille la fusion en l'état »), un scénario EXÉCUTÉ par
// point — le client (soley/js/parcours.js), l'habillage (soley/js/suivi.js),
// l'entrée (soley/js/entree.js) et le jeu (levels.js + engine.js) dans un faux
// monde : stockages, réseau, serveur et temps de tests/defi-tables-faux-monde.mjs,
// document de tests/splat-suivi-monde.mjs. Les lectures et écritures de
// « soley-save-v5 » sont comptées (espion) : « jamais lue » se vérifie, pas
// seulement « pas modifiée ». La recette au navigateur
// (tests/soley-suivi-ecrans.cjs) rejoue les plus visibles dans la vraie page.
//
// Chaque test porte le numéro du point qu'il garde (« Codex 7 »…).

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
const SOURCE_LEVELS = lire("outils/club_maths/soley/js/levels.js");
const SOURCE_ENGINE = lire("outils/club_maths/soley/js/engine.js");
const A = "AXKQ7T", B = "BZ4MHP", C = "CQ5NRW";
const BILLET = "0123456789abcdef0123456789abcdef";
const JOUR = "2026-12-18";
const SAVE = "soley-save-v5";
const reponse = (status, donnees, entetes = {}) => ({status, headers: {get: n => entetes[n] ?? null}, json: async () => donnees});

// Le serveur de suivi simulé (lecture, écriture, 409, forcer, retenir) et
// l'échange d'un billet pour « soley ».
function serveurSoley({identite = {prenom: "Léa", classe: "405", reglages: {}}} = {}) {
  const serveur = fauxServeur({identite});
  const brut = serveur.fetch;
  serveur.billets = [];
  serveur.identites = 0;
  serveur.identiteKo = false;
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
      serveur.identites += 1;
      if (serveur.identiteKo) return Promise.resolve(reponse(500, {ok: false}));
    }
    return brut(url, options);
  };
  return serveur;
}

// Un stockage espionné : chaque lecture et écriture de `cle` est notée.
function espion(stockage, cle = SAVE) {
  const journal = [];
  const s = {
    getItem: k => { if (k === cle) journal.push("lu"); return stockage.getItem(k); },
    setItem: (k, v) => { if (k === cle) journal.push("écrit"); stockage.setItem(k, v); },
    removeItem: k => { if (k === cle) journal.push("effacé"); stockage.removeItem(k); },
    key: i => stockage.key(i),
    get length() { return stockage.length; },
    cles: () => stockage.cles(),
    journal
  };
  return s;
}

// Un onglet : le client seul, branché sur une fausse fenêtre et un faux document.
function onglet({entree = {}, local, session, serveur, codeOnglet = "", geste = true, temps, beacon = () => true} = {}) {
  temps = temps || fauxTemps();
  local = local || fauxStockage();
  session = session || fauxStockage();
  if (codeOnglet) {
    P.sauverCode(session, codeOnglet);
    // Un code d'onglet vient TOUJOURS avec l'instant du dernier geste (relecture Codex, point 20) ;
    // `geste: false` simule un onglet sans instant valide.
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
    visibilite(etat) { document.visibilityState = etat; document.declencher("visibilitychange"); },
    envois: () => appels.filter(a => a.corps && a.corps.parcours),
    identites: () => appels.filter(a => a.url.endsWith("/api/eleve.php") && a.corps && !("billet" in a.corps))};
}

// Le moteur et l'habillage dans une fausse fenêtre, comme dans la page.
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
    navigator: {sendBeacon(url, blob) { balises.push({url, blob}); return beacon(); }}});
  return {s, fenetre, document, local, session, serveur, temps, appels, balises,
    envois: () => appels.filter(a => a.corps && a.corps.parcours)};
}

// levels.js + engine.js dans un contexte (le jeu), avec (ou sans) le moteur et
// l'habillage, sur la page du jeu (#suivi-repere existe) ou dans un atelier.
function jeu({code = "", geste = true, entree = undefined, local = fauxStockage(), session = fauxStockage(), sansMoteur = false,
  sansHabillage = false, pageDuJeu = true, serveur = serveurSoley()} = {}) {
  if (code) {
    P.sauverCode(session, code);
    if (geste) session.setItem(P.CLE_DERNIER_GESTE, String(Date.now()));
  }
  const lu = espion(local);
  const document = fauxDocumentPage();
  if (pageDuJeu) { const r = fauxElement("p"); r.id = "suivi-repere"; document.body.append(r); }
  const appels = [];
  const ctx = {localStorage: lu, sessionStorage: session, location: {search: "", hash: "", pathname: "/outils/club_maths/soley.html"},
    document, console, URLSearchParams, setTimeout, clearTimeout, setInterval: () => 1, navigator: {sendBeacon: () => true},
    fetch: (url, options = {}) => { appels.push({url, corps: options.body ? JSON.parse(String(options.body)) : null}); return serveur.fetch(url, options); }};
  if (entree) ctx.MATHSGO_ENTREE = entree;
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.addEventListener = () => {};
  vm.createContext(ctx);
  if (!sansMoteur) vm.runInContext(SOURCE_MOTEUR, ctx);
  if (!sansHabillage) vm.runInContext(SOURCE_SUIVI, ctx);
  vm.runInContext(SOURCE_LEVELS, ctx);
  vm.runInContext(SOURCE_ENGINE, ctx);
  return {ctx, local, session, lu, appels, document, serveur, eval: c => vm.runInContext(c, ctx)};
}

// entree.js dans une fausse fenêtre : l'état de l'onglet est relevé au moment
// où l'adresse est nettoyée.
function entree({hash = "", session = fauxStockage()} = {}) {
  const nettoyages = [];
  const html = {className: ""};
  const fenetre = {
    location: {hash, pathname: "/outils/club_maths/soley.html", search: ""},
    sessionStorage: session,
    history: {replaceState(a, b, url) {
      nettoyages.push({url, code: session.getItem(P.CLE_CODE), identite: session.getItem(P.CLE_IDENTITE),
        geste: session.getItem(P.CLE_DERNIER_GESTE)});
      fenetre.location.hash = url.indexOf("#") >= 0 ? url.slice(url.indexOf("#")) : "";
    }},
    document: {documentElement: html},
    addEventListener() {}
  };
  vm.runInNewContext(SOURCE_ENTREE, {window: fenetre});
  return {fenetre, session, html, nettoyages};
}

const victoire = (id, jour = JOUR) => P.noterVictoire(P.creer(), id, {fruits: 0, pieces: 1}, jour);

// ===================================================================== 1
test("Codex 1 — entrée d'élève sans le suivi (suivi.js ou parcours.js absent) : soley-save-v5 ni lue ni écrite", () => {
  const SAUVEGARDE = JSON.stringify({done: {"lagon:Premier rayon": true}, fruits: {}, pieces: {}, cours: {}});
  for (const [nom, options] of [
    ["code dans l'onglet, suivi.js absent", {code: A, sansHabillage: true, sansMoteur: true}],
    ["code dans l'onglet, parcours.js absent", {code: A, sansMoteur: true}],
    ["billet dans l'adresse, suivi.js absent", {entree: {billet: BILLET, present: true}, sansHabillage: true, sansMoteur: true}],
    ["entrée commencée (marque de l'onglet), suivi.js absent", {session: fauxStockage({"mathsgo-soley-entree": "1"}), sansHabillage: true, sansMoteur: true}]
  ]) {
    const local = fauxStockage({[SAVE]: SAUVEGARDE});
    const j = jeu({local, ...options});
    assert.equal(j.eval("SUIVI"), null, nom);
    assert.equal(j.eval("suiviManquant"), true, `${nom} : le jeu sait que le suivi manque`);
    assert.deepEqual(JSON.parse(j.eval("JSON.stringify(save.done)")), {}, `${nom} : pas la progression de l'appareil`);
    j.eval("save.done['lagon:Le tour du lagon']=true;persist();");
    assert.deepEqual(j.lu.journal, [], `${nom} : soley-save-v5 jamais lue ni écrite`);
    assert.equal(local.getItem(SAVE), SAUVEGARDE, nom);
  }
  // Le visiteur sans suivi, et un atelier (pas de #suivi-repere) avec un code : rien ne change.
  const v = jeu({local: fauxStockage({[SAVE]: SAUVEGARDE}), sansHabillage: true, sansMoteur: true});
  assert.equal(v.eval("suiviManquant"), false);
  assert.equal(v.eval("save.done['lagon:Premier rayon']"), true);
  const atelier = jeu({local: fauxStockage({[SAVE]: SAUVEGARDE}), code: A, sansHabillage: true, sansMoteur: true, pageDuJeu: false});
  assert.equal(atelier.eval("suiviManquant"), false);
  assert.equal(atelier.eval("save.done['lagon:Premier rayon']"), true);
  // ui.js pose la carte #suivi-ferme (retour à Mon espace) quand le suivi manque.
  const ui = lire("outils/club_maths/soley/js/ui.js");
  assert.match(ui, /else if\(suiviManquant\)montrerSuiviManquant\(\);/);
});

// ===================================================================== 2
test("Codex 2 — un billet efface l'ancienne identité AVANT de nettoyer l'adresse ; présence de b ≠ valeur", () => {
  const session = fauxStockage();
  P.sauverCode(session, B);
  P.sauverIdentiteOnglet(session, B, {prenom: "Noé", classe: "402"});
  session.setItem(P.CLE_DERNIER_GESTE, "123");
  P.sauverReglagesOnglet(session, B, {soley: {mondes: [1]}});
  const e = entree({hash: "#b=" + BILLET, session});
  assert.deepEqual({...e.fenetre.MATHSGO_ENTREE}, {billet: BILLET, present: true});
  assert.equal(e.nettoyages.length, 1);
  assert.deepEqual(e.nettoyages[0], {url: "/outils/club_maths/soley.html", code: null, identite: null, geste: null},
    "au nettoyage de l'adresse, l'ancienne identité est déjà partie");
  assert.equal(session.getItem(P.CLE_REGLAGES), null);
  assert.equal(session.getItem("mathsgo-soley-entree"), "1", "la marque d'une entrée commencée");
  assert.match(e.html.className, /suivi-eleve/);
  assert.match(e.html.className, /suivi-attente/);
  // #b= vide : une entrée quand même, refusée.
  const vide = entree({hash: "#b=&x=1", session: fauxStockage({[P.CLE_CODE]: B})});
  assert.deepEqual({...vide.fenetre.MATHSGO_ENTREE}, {billet: "", present: true});
  assert.equal(vide.session.getItem(P.CLE_CODE), null);
  assert.equal(vide.fenetre.location.hash, "#x=1");
  // Une ancre ordinaire n'est pas une entrée.
  const ancre = entree({hash: "#bas", session: fauxStockage({[P.CLE_CODE]: B})});
  assert.deepEqual({...ancre.fenetre.MATHSGO_ENTREE}, {billet: "", present: false});
  assert.equal(ancre.session.getItem(P.CLE_CODE), B);
});

test("Codex 2 — billet vide, ou rechargement avant l'échange : entrée refusée, aucun appel, jamais l'ancien code", async () => {
  // #b= vide, ancien code dans l'onglet (effacé par entree.js ; le client l'efface aussi s'il le trouve).
  const sessionVide = fauxStockage();
  P.sauverCode(sessionVide, B);
  const m = onglet({entree: {billet: "", present: true}, session: sessionVide});
  assert.equal(await m.client.demarrer(), false);
  assert.equal(m.client.codeSuivi, "");
  assert.equal(m.client.entreeRefusee, "expire");
  assert.equal(m.client.etatRepere().etat, "refuse");
  assert.deepEqual(m.appels, [], "aucun appel au serveur");
  assert.equal(sessionVide.getItem(P.CLE_CODE), null);
  // Rechargé pendant le chargement des scripts : adresse déjà propre, la marque reste.
  const e = entree({hash: "#b=" + BILLET, session: fauxStockage({[P.CLE_CODE]: B})});
  const recharge = entree({hash: "", session: e.session});
  assert.match(recharge.html.className, /suivi-eleve/, "toujours l'en-tête de l'élève");
  const r = onglet({entree: {...recharge.fenetre.MATHSGO_ENTREE}, session: e.session});
  assert.equal(await r.client.demarrer(), false);
  assert.equal(r.client.entreeRefusee, "expire");
  assert.deepEqual(r.appels, []);
  // Le jeu, dans ce même onglet : la sauvegarde de l'appareil n'est ni lue ni écrite.
  const local = fauxStockage({[SAVE]: JSON.stringify({done: {"lagon:Premier rayon": true}})});
  const j = jeu({local, session: e.session, entree: {...recharge.fenetre.MATHSGO_ENTREE}});
  assert.equal(j.eval("SUIVI.eleve()"), true);
  j.eval("persist()");
  assert.deepEqual(j.lu.journal, []);
  // Un billet accepté efface la marque.
  const ok = onglet({entree: {billet: BILLET, present: true}, session: fauxStockage({"mathsgo-soley-entree": "1"})});
  assert.equal(await ok.client.demarrer(), true);
  assert.equal(ok.session.getItem("mathsgo-soley-entree"), null);
});

// ===================================================================== 3
test("Codex 3 — date du dernier geste absente, illisible ou future sous un code : la garde, rien ne part", async () => {
  for (const geste of [false, "abc", String(10 * 60 * 1000 * 6)]) {
    const temps = fauxTemps();
    await temps.avancer(1000);
    const m = onglet({codeOnglet: A, geste, temps});
    await m.client.demarrer();
    await tic();
    assert.equal(m.client.gardeVisible, true, `geste ${geste} : la question est posée`);
    assert.deepEqual(m.appels, [], `geste ${geste} : rien n'est lu ni envoyé avant le bon code`);
    assert.equal(m.client.repondreGarde(true, A), true);
    await tic();
    assert.ok(m.appels.length > 0, "après le bon code, le serveur est lu");
  }
  // Une entrée fraîchement validée (billet) initialise l'activité : pas de garde.
  const b = onglet({entree: {billet: BILLET, present: true}});
  await b.client.demarrer();
  assert.equal(b.client.gardeVisible, false);
});

// ===================================================================== 4
test("Codex 4 — deux onglets hors ligne du même élève : les deux victoires restent sur l'appareil ; l'écouteur storage", async () => {
  const temps = fauxTemps();
  const local = fauxStockage();
  const serveur = serveurSoley();
  serveur.mode = "coupe";
  const o1 = onglet({codeOnglet: A, local, serveur, temps});
  const o2 = onglet({codeOnglet: A, local, serveur, temps});
  await o1.client.demarrer();
  await o2.client.demarrer();
  await tic();
  o1.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  o2.client.noterUneVictoire("lg02", {fruits: 0, pieces: 2});
  assert.deepEqual(Object.keys(P.charger(local, A).n).sort(), ["lg01", "lg02"], "aucune victoire écrasée");
  // L'autre onglet a écrit : le premier relit la case de l'élève et le jeu redessine.
  o1.rendus.length = 0;
  o1.declencher("storage", {key: P.cleStockage(A, local), storageArea: local});
  assert.deepEqual(Object.keys(o1.client.parcours.n).sort(), ["lg01", "lg02"]);
  assert.ok(o1.rendus.includes("parcours"));
  // La case d'un AUTRE code, ou une autre clé : ignorées.
  P.sauver(local, victoire("lg05"), B);
  o1.declencher("storage", {key: P.cleStockage(B, local), storageArea: local});
  assert.equal(o1.client.parcours.n.lg05, undefined);
  // La réponse à la question de l'import, donnée dans un onglet, n'est pas effacée par l'autre.
  o2.client.noterQuestionRepondue();
  o1.client.noterUneOuverture("lg03");
  assert.equal(P.chargerSync(local, A).question, true);
});

// ===================================================================== 5
test("Codex 5 — « Se déconnecter » : l'onglet est vidé et le circuit commun ?sortie=1 rejoint Mon espace", async () => {
  const session = fauxStockage({"mathsgo-coffres-reglages": JSON.stringify({code: A})});
  const m = onglet({codeOnglet: A, session});
  P.sauverIdentiteOnglet(session, A, {prenom: "Léa", classe: "405"});
  await m.client.demarrer();
  await tic();
  m.client.quitterSuivi();
  assert.deepEqual(m.fenetre.allees, ["https://mathsgo.re/?sortie=1"]);
  for (const cle of [P.CLE_CODE, P.CLE_IDENTITE, P.CLE_DERNIER_GESTE, P.CLE_REGLAGES, "mathsgo-soley-entree"]) {
    assert.equal(session.getItem(cle), null, cle);
  }
  assert.ok(lire("assets/js/eleve-retour-espace.js").includes("window.sessionStorage.clear()"),
    "?sortie=1 vide tout l'onglet (mathsgo-coffres-reglages compris) avant ?oublier=1");
});

// ===================================================================== 6
test("Codex 6 — un lien direct n'ouvre rien avant l'identité et la garde ; la carte ne se libère pas pendant l'échange", async () => {
  // Billet : rien avant l'échange, puis une fois, élève actif.
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.retenir = true;
  const p = page({entree: {billet: BILLET, present: true}, serveur, temps});
  p.document.documentElement.classList.add("suivi-attente");
  const ouvertures = [];
  p.s.lancer();
  p.s.apresEntree(() => ouvertures.push(p.s.actif()));
  await temps.avancer(7000);
  assert.deepEqual(ouvertures, [], "rien avant l'échange du billet");
  assert.equal(p.document.documentElement.classList.contains("suivi-attente"), true, "la carte attend, même après 6 s");
  serveur.retenir = false;
  serveur.relacher();
  await tic(); await tic();
  assert.deepEqual(ouvertures, [true], "ouvert une fois, sous le code");
  assert.equal(p.document.documentElement.classList.contains("suivi-attente"), false);
  // Ancien code, dernier geste il y a plus de dix minutes : la garde d'abord.
  const tg = fauxTemps();
  await tg.avancer(P.GARDE_INACTIVITE_MS + 1000);
  const g = page({codeOnglet: A, geste: "0", temps: tg});
  const apres = [];
  g.s.lancer();
  g.s.apresEntree(() => apres.push("ouvert"));
  await tic(); await tic();
  assert.equal(g.s.client.gardeVisible, true);
  assert.deepEqual(apres, []);
  g.s.client.repondreGarde(true, A);
  await tic(); await tic();
  assert.deepEqual(apres, ["ouvert"]);
  // Billet refusé : jamais.
  const r = page({entree: {billet: "f".repeat(32), present: true}});
  const jamais = [];
  r.s.lancer();
  r.s.apresEntree(() => jamais.push(1));
  await tic(); await tic();
  assert.deepEqual(jamais, []);
  // Le visiteur : tout de suite.
  const v = page();
  const visiteur = [];
  v.s.apresEntree(() => visiteur.push(1));
  assert.deepEqual(visiteur, [1]);
  assert.match(lire("outils/club_maths/soley/js/ui.js"), /if\(SUIVI&&SUIVI\.eleve\(\)\)SUIVI\.apresEntree\(ouvrir\);/);
});

// ===================================================================== 7
test("Codex 7 — un accusé de réception n'efface pas une victoire partie par sendBeacon sur une révision périmée", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.poser(A, P.creer(), 1);
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await tic();
  serveur.retenir = true;
  m.client.noterUneOuverture("lg01");
  await temps.avancer(700);
  assert.equal(m.envois().length, 1, "l'ouverture est en vol");
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  m.visibilite("hidden");
  assert.equal(m.balises.length, 1, "la victoire part par sendBeacon (révision 1, périmée)");
  serveur.retenir = false;
  serveur.relacher();
  await tic(); await tic();
  assert.equal(m.client.sync.dirty, true, "la réponse ne confirme que l'ouverture : la victoire reste à envoyer");
  m.visibilite("visible");
  await temps.avancer(700);
  await tic();
  assert.ok(serveur.etat(A).parcours.n.lg01.r, "la victoire est arrivée au serveur");
  assert.equal(m.client.sync.dirty, false);
});

// ===================================================================== 8
test("Codex 8 — sendBeacon refusé : fetch keepalive, puis reprise au retour de la page", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.mode = "coupe";
  const m = onglet({codeOnglet: A, serveur, temps, beacon: () => false});
  await m.client.demarrer();
  await tic();
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  const avant = m.envois().length;
  m.declencher("pagehide", {});
  assert.equal(m.balises.length, 1);
  const repli = m.envois().slice(avant);
  assert.equal(repli.length, 1, "le refus est vu : l'envoi repart par fetch");
  assert.equal(repli[0].options.keepalive, true);
  serveur.mode = "ok";
  await tic();
  m.visibilite("visible");
  // (Relecture Codex n°3, B6 et A2 : au retour de la page après une panne, l'identité et le
  // parcours se relisent d'abord ; l'envoi part après elles.)
  await tic(); await tic();
  await temps.avancer(700);
  await tic();
  assert.ok(serveur.etat(A) && serveur.etat(A).parcours.n.lg01.r, "repris au retour de la page");
});

// ===================================================================== 9
test("Codex 9 — une réponse tardive ne relit pas l'identité pendant « C'est toujours toi ? »", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.identiteKo = true; // l'identité n'a pas pu être lue au démarrage
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await tic();
  assert.equal(m.client.suiviIdentite, null);
  serveur.retenir = true;
  m.client.noterUneOuverture("lg01");
  await temps.avancer(700);
  await temps.avancer(P.GARDE_INACTIVITE_MS);
  assert.equal(m.client.verifierGarde(), true);
  const avant = m.identites().length;
  serveur.identiteKo = false;
  serveur.retenir = false;
  serveur.relacher();
  await tic(); await tic();
  assert.equal(m.identites().length, avant, "rien ne part pendant la question");
  m.client.repondreGarde(true, A);
  await temps.avancer(700);
  await tic();
});

// ===================================================================== 10
test("Codex 10 — retour du cache : l'ancien client est éteint avant reload() ; rien ne repart sous l'ancien code", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  const p = page({codeOnglet: A, serveur, temps});
  p.s.lancer();
  await tic(); await tic();
  serveur.retenir = true;
  p.s.noter("ouverture", "lagon:Premier rayon");
  await temps.avancer(700);
  p.s.noter("victoire", "lagon:Premier rayon", {fruits: 0, pieces: 1});
  // Entre-temps, l'onglet a changé d'élève (Se déconnecter, puis un autre code).
  p.session.setItem(P.CLE_CODE, B);
  const e = p.fenetre.declencher("pageshow", {persisted: true});
  assert.equal(p.fenetre.rechargee, 1);
  assert.equal(e.arrete, true);
  const appels = p.appels.length;
  p.fenetre.declencher("pagehide", {});
  p.document.visibilityState = "hidden";
  p.document.declencher("visibilitychange");
  assert.equal(p.balises.length, 0, "aucun sendBeacon sous l'ancien code");
  serveur.retenir = false;
  serveur.relacher();
  await temps.avancer(70000);
  assert.equal(p.appels.length, appels, "ni réponse tardive, ni relance, ni identité");
});

// ===================================================================== 11
test("Codex 11 — la purge ne tourne qu'en suivi actif après identification, et jamais sur une case à envoyer", async () => {
  const vieux = 1;
  const local = fauxStockage();
  P.sauver(local, victoire("lg05"), B);
  P.sauverSync(local, B, {revision: 2, dirty: true, maj: vieux});
  P.sauver(local, victoire("lg06"), C);
  // (Relecture Codex n°3, A1 : « déjà envoyée » = la case est celle que le serveur a confirmé.)
  P.sauverSync(local, C, {revision: 2, dirty: false, maj: vieux, confirme: P.empreinteParcours(victoire("lg06"))});
  const cleB = P.cleStockage(B, local), cleC = P.cleStockage(C, local);
  const temps = fauxTemps();
  await temps.avancer(P.DUREE_CONSERVATION_MS + 10);
  // Le visiteur : rien.
  const v = onglet({local, temps});
  await v.client.demarrer();
  assert.ok(local.getItem(cleB) && local.getItem(cleC), "un visiteur ne purge rien");
  // Sous un code, pendant la garde (dernier geste ancien) : rien.
  const g = onglet({local, temps, codeOnglet: A, geste: "0"});
  await g.client.demarrer();
  await tic();
  assert.ok(local.getItem(cleB) && local.getItem(cleC), "pas avant l'identification");
  // Après le bon code et la lecture du serveur : la vieille case envoyée part, la case à envoyer reste.
  g.client.repondreGarde(true, A);
  await tic(); await tic();
  assert.equal(local.getItem(cleC), null, "la vieille case déjà envoyée est purgée");
  assert.ok(local.getItem(cleB), "une case non envoyée n'est jamais purgée");
  assert.equal(P.purger(local, {maintenant: temps.maintenant}), 0, "purger() lui-même épargne une case à envoyer");
});

// ===================================================================== 12
test("Codex 12 — un cours vu s'enregistre par UNE fonction (save.cours, persist, suivi), partout", () => {
  const engine = lire("outils/club_maths/soley/js/engine.js");
  const ui = lire("outils/club_maths/soley/js/ui.js");
  const ecritures = (engine + ui).match(/save\.cours\[[^\]]+\]=true/g) || [];
  assert.equal(ecritures.length, 1, "save.cours ne s'écrit qu'à un endroit : " + ecritures.join(" "));
  assert.match(engine, /function voirCours\(id\)\{/);
  assert.equal((engine.match(/voirCours\(idCours\)/g) || []).length, 1, "la fin de niveau");
  assert.match(engine, /function coursSuivant\(\)\{[\s\S]{0,300}voirCours\(id\);/, "l'explication d'entrée et le rattrapage (file coursSuivant)");
  assert.match(ui, /\{const \[c,\.\.\.suite\]=bt\.dataset\.cours\.split\(' '\);[\s\S]{0,400}voirCours\(c\);/, "« Revoir le cours »");
  // Exécuté : sous un code, le cours va dans la case de l'élève ; sans code, dans soley-save-v5.
  const local = fauxStockage();
  const j = jeu({code: A, local});
  j.eval("SUIVI.client.demarrer()");
  assert.equal(j.eval("voirCours('tiers')"), true);
  assert.equal(j.eval("save.cours.tiers"), true);
  assert.ok(P.charger(local, A).c.c02, "le cours vu est noté au suivi");
  assert.deepEqual(j.lu.journal, []);
  assert.equal(j.eval("voirCours('tiers')"), false, "déjà vu");
  const v = jeu();
  v.eval("voirCours('tiers')");
  assert.equal(JSON.parse(v.local.getItem(SAVE)).cours.tiers, true, "le visiteur : comme avant");
  assert.equal(v.eval("voirCours('inconnu')"), false);
});

// ===================================================================== 13
test("Codex 13 — la question de l'import se décide après la PREMIÈRE lecture effective (après la garde)", async () => {
  const local = fauxStockage({[SAVE]: JSON.stringify({done: {"lagon:Premier rayon": true, "lagon:Zigzag dans le corail": true}})});
  const temps = fauxTemps();
  await temps.avancer(P.GARDE_INACTIVITE_MS + 1000);
  const p = page({codeOnglet: A, geste: "0", local, temps});
  p.s.lancer();
  await tic(); await tic();
  assert.equal(p.s.client.gardeVisible, true);
  assert.equal(p.s.elementsQuestion(), null, "pas pendant la garde");
  p.s.client.repondreGarde(true, A);
  await tic(); await tic();
  assert.ok(p.s.elementsQuestion(), "la question est posée après le bon code et la lecture du serveur");
});

// ===================================================================== 14 et 15
test("Codex 14 — l'import nettoie la sauvegarde comme le jeu (propreSauvegarde), sans modifier l'original", async () => {
  const BRUT = JSON.stringify({done: {"lagon:Premier rayon": true, "lagon:Zigzag dans le corail": true},
    fruits: {"lagon:Zigzag dans le corail": "1"}, pieces: {"lagon:Zigzag dans le corail": "3"}, cours: {demi: "false", tiers: true}});
  const local = fauxStockage({[SAVE]: BRUT});
  const j = jeu({code: A, local});
  j.eval("SUIVI.lancer()");
  await tic(); await tic(); await tic();
  const q = j.eval("SUIVI.elementsQuestion()");
  assert.ok(q, "la question");
  assert.match(q.racine.texte, /2 niveaux réussis/);
  q.oui.declencher("click");
  const p = P.charger(local, A);
  assert.deepEqual(Object.keys(p.n).sort(), ["lg01", "lg02"]);
  assert.equal(p.n.lg02.f, 1, "« 1 » compte comme dans le jeu");
  assert.equal(p.n.lg02.p, 3);
  assert.deepEqual(Object.keys(p.c), ["c02"], "« false » n'est pas un cours vu ; tiers l'est");
  assert.equal(local.getItem(SAVE), BRUT, "l'original intact");
  // Le moteur seul (sans le jeu) refuse aussi un cours qui n'est pas exactement vrai.
  assert.deepEqual(P.depuisSauvegarde({done: {}, cours: {demi: "false", tiers: true}}, JOUR).c, {c02: JOUR});
});

test("Codex 15 — un import accepté entre dans l'époque active ; la réponse n'est retenue que si le résultat est là", async () => {
  const serveur = serveurSoley();
  serveur.poser(A, Object.assign(P.creer(), {epoque: 1}), 3);
  const local = fauxStockage({[SAVE]: JSON.stringify({done: {"lagon:Premier rayon": true, "lagon:Zigzag dans le corail": true}})});
  const p = page({codeOnglet: A, local, serveur});
  p.s.lancer();
  await tic(); await tic();
  // (23/12/2026 : un parcours vide d'une époque montée a été remis à zéro par
  // le professeur. La question ne se pose plus : la vieille partie de
  // l'appareil reviendrait d'un toucher. L'import, lui, suit toujours l'époque.)
  assert.equal(p.s.elementsQuestion(), null, "remis à zéro (époque 1) : pas de question");
  assert.equal(p.s.client.importerSauvegarde(JSON.parse(local.getItem(SAVE))), true);
  assert.equal(p.s.client.parcours.epoque, 1);
  assert.deepEqual(Object.keys(p.s.client.parcours.n).sort(), ["lg01", "lg02"], "les niveaux sont bien entrés");
  // Le client dit si l'import a pris : sans code, non (et la réponse n'est pas retenue).
  const v = onglet();
  assert.equal(v.client.importerSauvegarde({done: {"lagon:Premier rayon": true}}), false);
});

// ===================================================================== 16
test("Codex 16 — stockage plein et réseau coupé : le repère ne dit pas « gardé ici » ; l'écriture est retentée", async () => {
  const temps = fauxTemps();
  const reel = fauxStockage();
  let plein = false;
  const local = {
    getItem: k => reel.getItem(k), removeItem: k => reel.removeItem(k), key: i => reel.key(i), get length() { return reel.length; },
    setItem(k, v) { if (plein && k.startsWith(P.CLE_STOCKAGE + ":")) throw new Error("QuotaExceededError"); reel.setItem(k, v); }
  };
  const serveur = serveurSoley();
  serveur.mode = "coupe";
  const m = onglet({codeOnglet: A, local, serveur, temps});
  await m.client.demarrer();
  await tic();
  plein = true;
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await temps.avancer(700);
  const e = m.client.etatRepere();
  assert.equal(e.etat, "pas-garde");
  assert.equal(e.texte, P.TEXTES.pasGarde);
  assert.doesNotMatch(e.texte, /gardé ici/);
  plein = false;
  await temps.avancer(2000);
  assert.equal(m.client.etatRepere().etat, "hors-ligne", "réécrit à la relance : gardé ici, pour de vrai");
  assert.ok(P.charger(reel, A).n.lg01.r);
});

// ===================================================================== 17
test("Codex 17 — 429 : Retry-After vaut pour TOUT envoi (geste suivant, fermeture)", async () => {
  const temps = fauxTemps();
  const serveur = serveurSoley();
  const m = onglet({codeOnglet: A, serveur, temps});
  await m.client.demarrer();
  await tic();
  serveur.forcer = {statut: 429, donnees: {ok: false}, entetes: {"Retry-After": "60"}};
  m.client.noterUneOuverture("lg01");
  await temps.avancer(700);
  assert.equal(m.envois().length, 1);
  serveur.forcer = null;
  await temps.avancer(1000);
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await temps.avancer(5000);
  m.declencher("pagehide", {});
  assert.equal(m.envois().length, 1, "rien ne part avant 60 s");
  assert.equal(m.balises.length, 0, "pas même à la fermeture");
  await temps.avancer(60000);
  await tic();
  assert.equal(m.envois().length, 2, "une fois le délai passé");
  assert.ok(serveur.etat(A).parcours.n.lg01.r);
});

// ===================================================================== 18
test("Codex 18 — réouverture : un parcours identique à celui du serveur ne repart pas", async () => {
  const temps = fauxTemps();
  const local = fauxStockage();
  const p = victoire("lg01");
  P.sauver(local, p, A);
  P.sauverSync(local, A, {revision: 3, dirty: true, maj: 1});
  const serveur = serveurSoley();
  serveur.poser(A, P.pourServeur(p), 3);
  const m = onglet({codeOnglet: A, local, serveur, temps});
  await m.client.demarrer();
  await temps.avancer(3000);
  assert.equal(m.envois().length, 0, "révision 3 → 4 inutile");
  assert.equal(m.client.sync.dirty, false);
  assert.equal(serveur.etat(A).revision, 3);
});

// ===================================================================== 19
test("Codex 19 — niveau renommé : les scores d'une clé sans réussite ne rejoignent pas la réussite d'une autre", () => {
  const moteur = SOURCE_ENGINE;
  const debut = moteur.indexOf("/* DEUX ONGLETS"), fin = moteur.indexOf("/* LE SUIVI DE CLASSE");
  assert.ok(debut > 0 && fin > debut);
  const ctx = vm.createContext({
    LV: [{w: "lagon", name: "Premier rayon", fruits: [1, 2]}],
    MathsGoSoleyParcours: {
      idDuNiveau: k => (k === "lagon:Vieux nom" || k === "lagon:Premier rayon") ? "lg01" : null,
      cleJeuDe: id => id === "lg01" ? "lagon:Premier rayon" : null
    }
  });
  vm.runInContext(moteur.slice(debut, fin), ctx);
  const propre = b => JSON.parse(JSON.stringify(vm.runInContext("propreSauvegarde(" + JSON.stringify(b) + ")", ctx)));
  const s = propre({done: {"lagon:Premier rayon": true}, fruits: {"lagon:Vieux nom": 2, "lagon:Premier rayon": 1},
    pieces: {"lagon:Vieux nom": 1, "lagon:Premier rayon": 5}});
  assert.deepEqual(s.fruits, {"lagon:Premier rayon": 1}, "les fruits de l'ancienne clé, sans sa réussite, ne comptent pas");
  assert.deepEqual(s.pieces, {}, "un fruit sur deux : le compte de pièces ne vaut rien (25/12/2026)");
  const t = propre({done: {"lagon:Vieux nom": true}, fruits: {"lagon:Vieux nom": 2, "lagon:Premier rayon": 1},
    pieces: {"lagon:Premier rayon": 1}});
  assert.deepEqual(t, {done: {"lagon:Premier rayon": true}, cours: {}, fruits: {"lagon:Premier rayon": 2}, pieces: {}});
});

// ===================================================================== 20
test("Codex 20 — réponse tardive d'un billet après changement de code : elle ne touche à rien", async () => {
  // Deux entrées successives dans la même page n'existent pas (un billet recharge), mais la
  // lecture du serveur d'un code qui n'est plus actif est ignorée.
  const temps = fauxTemps();
  const serveur = serveurSoley();
  serveur.poser(A, victoire("lg07"), 2);
  serveur.retenir = true;
  const m = onglet({codeOnglet: A, serveur, temps});
  m.client.demarrer();
  await tic();
  m.client.quitterSuivi();
  serveur.retenir = false;
  serveur.relacher();
  await tic(); await tic();
  assert.equal(m.client.suiviActif(), false);
  assert.deepEqual(m.client.parcours.n, {}, "la lecture tardive n'entre pas dans la page");
  assert.equal(P.charger(m.local, A).n.lg07, undefined, "ni dans la case de l'élève parti");
});
