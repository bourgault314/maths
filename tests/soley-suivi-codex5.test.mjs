// Solèy, étapes 2 et 3 : la relecture Codex n°5 (gpt-6.3-astra, 19/12/2026,
// « je déconseille la fusion en l'état, pour le seul bloquant B1 »). Un
// scénario EXÉCUTÉ par point, dans le faux monde de tests/soley-suivi-monde.mjs.
// Chaque test ROUGIT quand on retire sa correction (vérifié à la main avant le
// dépôt, SOLEY.md §7, relecture Codex n°5).

import test, {after} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve, extname, sep} from "node:path";
import {fileURLToPath} from "node:url";
import {fauxTemps, fauxStockage} from "./defi-tables-faux-monde.mjs";
import {P, A, JOUR, SAVE, SAUVEGARDE, FERME, victoire, serveurSoley, onglet, page, deuxTics, stockagePlein} from "./soley-suivi-monde.mjs";

const nbVictoires = p => Object.values((p && p.n) || {}).filter(n => n && n.r).length;

// ===================================================================== B1
test("B1 — stockage plein : une VIEILLE case rangée avec une révision récente ne remplace jamais le parcours du serveur", async () => {
  const local = stockagePlein({});
  const serveur = serveurSoley();
  // 1. Sur la tablette, une victoire, envoyée.
  const t1 = onglet({codeOnglet: A, local, serveur});
  await t1.client.demarrer();
  await deuxTics();
  t1.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await t1.temps.avancer(5000);
  await deuxTics();
  assert.equal(nbVictoires(serveur.etat(A).parcours), 1);
  t1.client.eteindre();
  // 2. Sur un autre appareil, vingt victoires : le serveur est à la révision 29.
  const ids = P.CARTE_NIVEAUX.filter(l => !l[7]).slice(0, 20).map(l => l[0]);
  const vingt = ids.reduce((p, id) => P.noterVictoire(p, id, {fruits: 0, pieces: 1}, JOUR), P.creer());
  serveur.poser(A, P.pourServeur(vingt), 29);
  // 3. La tablette est pleine pour les cases ; sa petite fiche d'envoi passe encore.
  local.etat.cases = true;
  const t2 = onglet({codeOnglet: A, local, serveur});
  await t2.client.demarrer();
  await deuxTics();
  assert.equal(nbVictoires(t2.client.parcours), 20, "la page a bien reçu les vingt victoires");
  assert.equal(nbVictoires(P.charger(local.reel, A)), 1, "mais la case de l'appareil n'a pas pu les ranger");
  assert.equal(P.chargerSync(local.reel, A).revision, 29, "alors que la fiche d'envoi dit 29 (le piège)");
  t2.client.eteindre();
  // 4. Rechargement pendant une coupure, puis le réseau revient et l'élève gagne un niveau.
  serveur.mode = "coupe";
  const depuis = serveur.appels.length;
  const temps = fauxTemps();
  const t3 = onglet({codeOnglet: A, local, serveur, temps});
  await t3.client.demarrer();
  await deuxTics();
  serveur.mode = "ok";
  local.etat.cases = false;
  t3.client.noterUneVictoire("lg02", {fruits: 0, pieces: 1});
  await temps.avancer(1500);
  await deuxTics();
  const premier = serveur.appels.slice(depuis).find(a => !a.lire && a.parcours && a.url.endsWith("/api/parcours.php"));
  assert.equal(premier.base, 0, "sans confirmation du serveur dans cette page, la révision présentée est 0");
  await temps.avancer(100000);
  await deuxTics();
  const final = serveur.etat(A).parcours;
  assert.ok(nbVictoires(final) >= 20, `le serveur garde ses vingt victoires (il en a ${nbVictoires(final)})`);
  assert.ok(final.n.lg02 && final.n.lg02.r, "et la nouvelle victoire de la tablette arrive");
  // Et la page relit ensuite normalement : la case de l'appareil a tout.
  assert.ok(nbVictoires(P.charger(local.reel, A)) >= 20);
});

test("B1 — fonctionnement ordinaire : après une lecture réussie, la révision lue est présentée (pas de 409 inutile)", async () => {
  const serveur = serveurSoley();
  const m = onglet({codeOnglet: A, serveur});
  await m.client.demarrer();
  await deuxTics();
  m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
  await m.temps.avancer(5000);
  await deuxTics();
  m.client.noterUneVictoire("lg02", {fruits: 0, pieces: 1});
  await m.temps.avancer(5000);
  await deuxTics();
  const envois = serveur.appels.filter(a => !a.lire && a.parcours);
  assert.deepEqual(envois.map(a => a.base), [0, 1], "0 (rien sur le serveur), puis la révision 1 confirmée");
  assert.equal(serveur.etat(A).revision, 2);
});

// ===================================================================== point 4
// Le retour sur l'onglet fait lui-même apparaître « C'est toujours toi ? »
// (dix minutes d'absence) : les deux lectures sont retenues, et partent quand
// l'élève a redonné son code.
for (const [panne, avant, apres] of [
  ["l'IDENTITÉ seule", s => { s.identiteKo = true; }, () => {}],
  ["l'ÉCRITURE seule", () => {}, s => { s.forcer = {statut: 503, donnees: {ok: false}}; }]
]) {
  test(`point 4 — panne de ${panne}, retour sur l'onglet APRÈS dix minutes : la garde, puis le bon code relit les DEUX`, async () => {
    const temps = fauxTemps();
    const serveur = serveurSoley();
    serveur.poser(A, victoire("lg03", "2026-12-10"), 2);
    avant(serveur);
    const m = onglet({codeOnglet: A, serveur, temps});
    await m.client.demarrer();
    await deuxTics();
    apres(serveur);
    m.client.noterUneVictoire("lg01", {fruits: 0, pieces: 1});
    await temps.avancer(100000);
    await deuxTics();
    assert.equal(m.client.suiviHorsLigne || m.client.identiteARelire, true, "une panne en cours");
    serveur.identiteKo = false;
    serveur.forcer = null;
    serveur.identiteVue = {prenom: "Léa", classe: "405", reglages: {}, applis: [{cle: "soley", ferme: FERME}]};
    serveur.poser(A, Object.assign(victoire("lg03", "2026-12-10"), {epoque: 1}), 9);
    await temps.avancer(P.GARDE_INACTIVITE_MS + 1000);
    await deuxTics();
    m.document.visibilityState = "visible";
    m.document.declencher("visibilitychange");
    await deuxTics();
    assert.equal(m.client.gardeVisible, true, "la garde est posée");
    const lectures = m.lectures().length, identites = m.identites().length;
    m.client.repondreGarde(true, A);
    await deuxTics();
    assert.ok(m.identites().length > identites, "l'identité est relue après la garde");
    assert.ok(m.lectures().length > lectures, "le parcours aussi");
    assert.equal(m.client.fermeture, FERME, "la fermeture est connue");
    assert.equal(m.client.parcours.epoque, 1, "la restauration aussi");
  });
}

// ===================================================================== point 5
test("point 5 — question ouverte, un 409 apporte un parcours existant : la question est retirée, « Oui » n'importe rien", async () => {
  const local = fauxStockage({[SAVE]: SAUVEGARDE});
  const serveur = serveurSoley();
  const p = page({codeOnglet: A, local, serveur});
  p.s.lancer();
  await deuxTics();
  const q = p.s.elementsQuestion();
  assert.ok(q, "serveur vide : la question");
  serveur.poser(A, victoire("lg03", "2026-12-10"), 4);   // un autre appareil a joué
  p.s.client.noterUneVictoire("lg05", {fruits: 0, pieces: 1});
  await p.temps.avancer(3000);
  await deuxTics();
  assert.ok(serveur.appels.some(a => !a.lire && a.parcours), "un envoi est parti (409 puis renvoi)");
  assert.equal(p.s.client.serveurVide, false, "le serveur n'est plus « vide »");
  assert.equal(p.s.elementsQuestion(), null, "la question est retirée");
  q.oui.declencher("click");
  await p.temps.avancer(3000);
  await deuxTics();
  assert.deepEqual(Object.keys(serveur.etat(A).parcours.n).sort(), ["lg03", "lg05"], "rien de la sauvegarde visiteur n'est importé");
});

// ===================================================================== la vraie page (ui.js) : points 1, 2, 3
const racine = fileURLToPath(new URL("../", import.meta.url));
const charger = createRequire(import.meta.url);
let navigateur;
try { navigateur = charger("playwright").chromium; } catch { /* facultatif en CI */ }
const ignorer = navigateur ? false : "Playwright absent : exécuter ce contrôle dans l’environnement de revue équipé.";
const PLAFOND = 120000;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".ico": "image/x-icon"};
let serveurHttp = null;
let base = "";
async function demarrerServeur() {
  if (serveurHttp) return base;
  serveurHttp = createServer(async (req, res) => {
    const chemin = resolve(racine, "." + decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!chemin.startsWith(racine.replace(/[\\/]$/, "") + sep) && chemin !== racine) { res.writeHead(403); res.end(); return; }
    try {
      const corps = await readFile(chemin);
      res.writeHead(200, {"Content-Type": TYPES[extname(chemin)] || "application/octet-stream"});
      res.end(corps);
    } catch {
      res.writeHead(404); res.end();
    }
  });
  await new Promise(ok => serveurHttp.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${serveurHttp.address().port}`;
  return base;
}
after(() => serveurHttp && serveurHttp.close());

function fauxSuivi(etat) {
  return async route => {
    const req = route.request();
    let corps = {};
    try { corps = JSON.parse(req.postData() || "{}"); } catch { corps = {}; }
    const H = {"Access-Control-Allow-Origin": "*"};
    const json = (status, d) => route.fulfill({status, contentType: "application/json", body: JSON.stringify(d), headers: H});
    if (req.url().includes("/api/eleve.php")) {
      const tuile = etat.ferme ? {cle: "soley", ferme: etat.ferme} : {cle: "soley"};
      return json(200, {ok: true, prenom: "Léa", classe: "405", applis: [tuile], reglages: {}});
    }
    if (corps.lire) return json(200, etat.parcours ? {ok: true, existe: true, parcours: etat.parcours, revision: etat.revision} : {ok: true, existe: false, revision: 0});
    if (etat.ferme) return json(403, {ok: false, motif: "ferme", erreur: etat.ferme});
    if (etat.parcours && corps.base_revision !== etat.revision) return json(409, {ok: false, conflit: true, parcours: etat.parcours, revision: etat.revision});
    etat.parcours = corps.parcours;
    etat.revision = (etat.revision || 0) + 1;
    return json(200, {ok: true, revision: etat.revision});
  };
}

async function ouvrirSousCode(nav, {etat, adresse, sauvegarde = null, horloge = false}) {
  const contexte = await nav.newContext({viewport: {width: 1200, height: 800}});
  await contexte.route("https://suivi.mathsgo.re/**", fauxSuivi(etat));
  await contexte.addInitScript(([code, save]) => {
    if (sessionStorage.getItem("__init")) return;
    sessionStorage.setItem("__init", "1");
    sessionStorage.setItem("mathsgo-suivi-code", code);
    sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now()));
    if (save) localStorage.setItem("soley-save-v5", save);
  }, [A, sauvegarde]);
  const pg = await contexte.newPage();
  const erreurs = [];
  pg.on("pageerror", e => erreurs.push(String(e)));
  if (horloge) await pg.clock.install();
  await pg.goto((await demarrerServeur()) + adresse);
  return {pg, erreurs};
}

test("point 1 — la VRAIE page : un cours affiché, puis « C'est toujours toi ? » ; Échap dans le champ du code n'enchaîne aucun cours", {skip: ignorer, timeout: PLAFOND}, async () => {
  const nav = await navigateur.launch();
  try {
    const {pg, erreurs} = await ouvrirSousCode(nav, {etat: {}, adresse: "/outils/club_maths/soley.html?niveau=pitons-6", horloge: true});
    await pg.waitForSelector("#coursov.show");
    assert.equal(await pg.evaluate(() => coursId), "neuvieme");
    // Dix minutes sans geste, puis l'élève revient sur l'onglet : la garde.
    await pg.clock.fastForward(11 * 60 * 1000);
    await pg.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await pg.waitForSelector("#suivi-garde:not([hidden])");
    await pg.keyboard.press("Escape");
    await pg.waitForTimeout(200);
    assert.equal(await pg.evaluate(() => coursId), "neuvieme", "le cours derrière la garde n'a pas changé");
    assert.equal(await pg.evaluate(() => SUIVI.client.parcours.c.c08), undefined, "le douzième n'est pas noté vu");
    await pg.evaluate(() => { openWorld("lagon"); });
    assert.equal(await pg.evaluate(() => document.querySelector(".screen.active").id), "play", "openWorld ne fait rien derrière la garde");
    assert.deepEqual(erreurs, []);
  } finally { await nav.close(); }
});

test("point 2 — la VRAIE page : Solèy fermé PENDANT l'animation de victoire ; le cours de victoire n'est ni montré ni noté derrière la carte", {skip: ignorer, timeout: PLAFOND}, async () => {
  const nav = await navigateur.launch();
  try {
    const etat = {};
    const {pg, erreurs} = await ouvrirSousCode(nav, {etat, adresse: "/outils/club_maths/soley.html"});
    await pg.waitForFunction(() => typeof SUIVI === "object" && SUIVI && SUIVI.client && SUIVI.client.identiteLue);
    // Le premier niveau dont la victoire enseigne un cours sans présentation à l'arrivée.
    const {i, cours} = await pg.evaluate(() => {
      const i = LV.findIndex(l => (l.dec || l.cours) && !l.intro && mondeDeverrouille(l.w) && !save.cours[l.dec || l.cours]);
      return {i, cours: LV[i].dec || LV[i].cours};
    });
    assert.ok(i >= 0);
    await pg.evaluate(k => { openLevel(k); if (document.getElementById("coursov").classList.contains("show")) fermerCours(); }, i);
    etat.ferme = "Solèy est fermé pour l’instant.";
    const r = await pg.evaluate(k => SOLEY.solve(k), i);
    assert.equal(r.win, true);
    await pg.waitForSelector("#suivi-ferme");
    await pg.waitForTimeout(5000);   // l'animation (T + 2,1 s) est passée
    assert.equal(await pg.evaluate(() => document.getElementById("coursov").classList.contains("show")), false, "pas de cours derrière la carte");
    assert.equal(await pg.evaluate(c => Boolean(save.cours[c]), cours), false, `le cours « ${cours} » n'est pas noté vu`);
    assert.deepEqual(erreurs, []);
  } finally { await nav.close(); }
});

test("point 3 — la VRAIE page : ?niveau=canne-4, question ouverte, une relecture trouve un parcours qui a `porte` : le cours n'est pas remontré", {skip: ignorer, timeout: PLAFOND}, async () => {
  const nav = await navigateur.launch();
  try {
    const etat = {};
    const save = JSON.stringify({done: {"lagon:Premier rayon": true, "lagon:Zigzag dans le corail": true}, fruits: {}, pieces: {}, cours: {}});
    const {pg, erreurs} = await ouvrirSousCode(nav, {etat, adresse: "/outils/club_maths/soley.html?niveau=canne-4", sauvegarde: save});
    await pg.waitForSelector("#suivi-import-oui");
    // Un autre appareil a joué : le serveur a lg01 et le cours `porte` (c06).
    etat.parcours = P.pourServeur(P.noterCours(victoire("lg01", "2026-12-10"), "porte", "2026-12-10"));
    etat.revision = 3;
    await pg.evaluate(() => window.dispatchEvent(new Event("online")));
    await pg.waitForSelector("#suivi-import-oui", {state: "detached"});
    await pg.waitForSelector("#play.active");
    await pg.waitForTimeout(300);
    assert.equal(await pg.evaluate(() => LV[cur].intro), "porte", "le niveau du lien direct");
    assert.equal(await pg.evaluate(() => save.cours.porte), true, "la sauvegarde du jeu a `porte` avant l'ouverture");
    assert.equal(await pg.evaluate(() => document.getElementById("coursov").classList.contains("show")), false, "le cours `porte` n'est PAS remontré");
    assert.deepEqual(erreurs, []);
  } finally { await nav.close(); }
});

// ===================================================================== contre-épreuve R1
test("R1 (contre-épreuve) — purge : un JSON LISIBLE mais qui n'est pas un parcours ([], null, une chaîne) est illisible, donc gardé", () => {
  const loin = 1 + P.DUREE_CONSERVATION_MS + 1;
  for (const brut of ["[]", "null", "\"lg01\"", "42"]) {
    const reel = fauxStockage();
    P.sauver(reel, victoire("lg01"), A);
    P.sauverSync(reel, A, {revision: 1, dirty: false, maj: 1, confirme: P.empreinteParcours(P.creer())});
    const cle = P.cleStockage(A, reel);
    reel.setItem(cle, brut);
    assert.equal(P.purger(reel, {maintenant: loin}), 0, `contenu ${brut} : rien n'est supprimé`);
    assert.equal(reel.getItem(cle), brut);
    assert.ok(reel.getItem(P.cleSync(A, reel)), "l'état d'envoi reste aussi");
  }
});
