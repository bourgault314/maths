// Recette du correctif du 23/12/2026 (relecture de Codex : le travail des
// élèves dans le nouveau « J'apprends »). La vraie page, un élève connecté par
// code (serveur simulé) :
//  - la dernière réponse est gardée tout de suite, sans attendre l'écran d'après ;
//  - « Se déconnecter » arrête l'activité : rien dans la case du suivant ;
//  - le livre, à la dernière réponse d'une séance, laisse la fin de séance ;
//  - sans mémoire et sans réseau, la page ne promet pas « gardé ici » ;
//  - un calcul fini après l'aide n'est pas noté « sans aide » ;
//  - le livre ne rend pas un calcul d'avant une remise à zéro ou d'un autre élève ;
//  - des suites d'actions au hasard sur deux appareils : rien de perdu, rien
//    d'inventé (SUITES=50 pour en jouer plus).
//
//   node tests/defi-calcul-lot-correctif-codex-2312-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-correctif-codex-2312-ecrans.cjs
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const C = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test&essai-types=1";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const un = (texte, avant, apres) => { assert.equal(texte.split(avant).length, 2, "la page a changé : " + avant); return texte.replace(avant, () => apres); };

// (La page servie dit son état à la recette, et peut finir la séance.)
function servir() {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    let corps = fs.readFileSync(f);
    if (f.endsWith("defi_calcul_modules.html")) {
      corps = un(String(corps), "      function renderQuestion() {", "      window.__r = {etat: () => state, parcours: () => parcours, types: (a, b) => ouvrirTypes(a, b), tente: (a, b) => lancerTentative(a, b), envoyer: () => sauverParcours(), jour: () => lancerCalculsDuJour({plafond: true}), ecris: x => lancerEcris(x), reprendre: x => reprendrePratique(x)};\n      function renderQuestion() {");
      corps = un(corps, "return PARCOURS.moitieDeSeancePassee(", "return Boolean(window.__PAUSE) || PARCOURS.moitieDeSeancePassee(");
      corps = un(corps, "enSeance() && suivi.finie ? renderFinDeSeance", "enSeance() && (window.__FIN || suivi.finie) ? renderFinDeSeance");
    }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    r.end(corps);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}

const pause = async (p, ms) => { await p.clock.runFor(ms); await p.waitForTimeout(20); };

async function ouvrir(nav, base, sansTypes = false, serveur = {parcours: null, revision: 0, coupe: false}) {
  const ctx = await nav.newContext({viewport: {width: 390, height: 664}, deviceScaleFactor: 1, timezoneId: "Indian/Reunion"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
  await p.addInitScript(() => { try { sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} });
  await p.route(/^https:/, async r => {
    // (« Se déconnecter » part vers l’espace élève : la page reste là, pour la lire.)
    if (r.request().isNavigationRequest()) return r.fulfill({status: 204});
    if (!r.request().url().includes("suivi.mathsgo.re") || serveur.coupe) return r.abort();
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: Boolean(serveur.parcours), parcours: serveur.parcours, revision: serveur.revision});
    // (Comme le vrai serveur : une révision dépassée est refusée, et rendue.)
    if (c.parcours && serveur.parcours && c.base_revision !== serveur.revision) {
      return r.fulfill({status: 409, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify({ok: false, conflit: true, parcours: serveur.parcours, revision: serveur.revision})});
    }
    if (c.parcours) { serveur.parcours = c.parcours; serveur.revision += 1; }
    return ok({ok: true, revision: serveur.revision});
  });
  if (sansTypes) await p.route(/defi_calcul_types\.js/, r => r.abort());
  p.erreurs = [];
  p.on("pageerror", e => p.erreurs.push(e.message));
  await p.goto(base + PAGE);
  await prete(p);
  await p.clock.pauseAt(new Date("2026-12-15T09:05:00+04:00"));
  await pause(p, 300);
  return {ctx, p, serveur};
}
async function prete(p) {
  for (let i = 0; i < 100 && !(await p.evaluate(() => /minutes|Continuer|Encore/.test((document.getElementById("carte-continuer") || {}).textContent || ""))); i += 1) await pause(p, 100);
}

// Répondre au calcul affiché ; l'horloge ne bouge pas.
const repondre = (p, juste = true) => p.evaluate(juste => {
  const s = window.__r.etat(), C = window.MATHSGO_DEFI_CALCUL_CORE, c = s.serie.questions[s.serie.index].calcul;
  s.answer = Array.isArray(c.choix) ? String(juste ? c.reponse : c.choix.find(x => String(x) !== String(c.reponse)))
    : juste ? C.ecrireReponse(c, c.reponse) : "987";
  document.getElementById("validate").click();
}, juste);
// Le type ouvert, sous « Sans aide ».
async function sansAide(p, [id, n], rang = 0) {
  await p.evaluate(([a, b]) => window.__r.types(a, b), [id, n]);
  await pause(p, 300);
  await p.locator("#jap .jap-type").nth(rang).click();
  await pause(p, 300);
  for (let i = 0; i < 12 && !(await p.evaluate(() => { const s = window.__r.etat(); return Boolean(s.running && s.serie && s.serie.points); })); i += 1) {
    await p.locator("#jap .jap-bas .primary").click();
    await pause(p, 300);
  }
  await p.locator("#jap-tete button", {hasText: "Sans aide"}).click();
  await pause(p, 300);
}
// Jusqu'à la dernière réponse du type, juste ; l'écran d'après attend encore.
async function finirType(p) {
  for (let i = 0; i < 12; i += 1) {
    await repondre(p);
    if (await p.evaluate(() => { const s = window.__r.etat(), q = s.serie.questions[s.serie.index]; return window.MATHSGO_DEFI_CALCUL_TYPES.repondre(JSON.parse(JSON.stringify(s.serie.points)), {juste: true, cas: q.casCle, aideVue: false, reprise: false}) === "fini"; })) return;
    await pause(p, 1500);
  }
  assert.fail("le type ne finit pas");
}
// « Je tente », tout juste, jusqu'au dernier calcul (à faire).
async function jusquALaDerniere(p, [id, n], justes = true) {
  await p.evaluate(([a, b]) => window.__r.tente(a, b), [id, n]);
  await pause(p, 500);
  for (let i = 0; i < 20 && await p.evaluate(() => { const s = window.__r.etat().serie; return s.index + 1 < s.questions.length; }); i += 1) { await repondre(p, justes || i === 0); await pause(p, 1500); }
}
// Le professeur remet l'élève à zéro.
function remettreAZero(serveur) {
  const epoque = ((serveur.parcours && serveur.parcours.epoque) || 0) + 1;
  serveur.parcours = JSON.parse(JSON.stringify(Object.assign(P.creerParcours(), {epoque})));
  serveur.revision += 1;
}
const lireParcours = p => p.evaluate(() => window.__r.parcours());
// Ce que l'appareil garde (toutes les cases), et ce que la page tient.
const gardees = p => p.evaluate(() => Object.keys(localStorage).filter(k => k.includes("progression-")).map(k => [k, JSON.parse(localStorage.getItem(k))]));
const marques = (parcours, [id, n]) => P.marquesDe(parcours, id, n);
const ETOILE = ["R3", 1];

const CAS = {
  "la dernière réponse d'un type est gardée avant l'écran d'après, et la flèche ne la perd pas": async ({p}) => {
    await sansAide(p, ["A1", 1]);
    await finirType(p);
    const [[, garde]] = await gardees(p);
    assert.equal(marques(garde, ["A1", 1]).filter(m => m === "ok").length, 1, "gardée tout de suite");
    await p.locator("#game-menu").click();
    await pause(p, 3000);
    assert.equal(await p.locator("#jap").isVisible(), true, "l'écran d'après : la liste, ou le cours (un seul type)");
    assert.equal(marques(await p.evaluate(() => window.__r.parcours()), ["A1", 1]).filter(m => m === "ok").length, 1);
  },
  "la dernière réponse de « Je tente » est gardée avant le bilan, une seule fois": async ({p}) => {
    const cle = ["A1", 1];
    await jusquALaDerniere(p, cle);
    await repondre(p);
    const [[, garde]] = await gardees(p);
    assert.ok(garde.modules.A1 && garde.modules.A1.b[0] > 0, "gagnée tout de suite");
    const gestes = garde.gestes.length;
    await pause(p, 3000);
    assert.equal((await gardees(p))[0][1].gestes.length, gestes, "comptée une seule fois");
  },
  "une remise à zéro reçue pendant « Je tente » : ni étoile ni marques dans le parcours neuf": async ({p}) => {
    // (Un autre onglet a reçu la remise à zéro : la case de l'appareil est neuve.)
    await jusquALaDerniere(p, ["A1", 1]);
    await p.evaluate(() => window.dispatchEvent(new Event("pagehide")));
    await p.evaluate(neuf => Object.keys(localStorage).filter(k => k.includes("progression-")).forEach(k => {
      localStorage.setItem(k, JSON.stringify(Object.assign(neuf, {epoque: (JSON.parse(localStorage.getItem(k)).epoque || 0) + 1})));
    }), P.creerParcours());
    await repondre(p);
    await pause(p, 3000);
    const parcours = await p.evaluate(() => window.__r.parcours());
    assert.equal(parcours.epoque, 1, "le parcours neuf");
    assert.deepEqual(marques(parcours, ["A1", 1]), [null, null, null, null]);
    assert.ok(!parcours.modules.A1 || !parcours.modules.A1.b[0], "pas d'étoile");
  },
  "sans le script des types (chargement raté), le bilan de « Je tente » s'affiche": async ({p}) => {
    await jusquALaDerniere(p, ["A1", 1]);
    await repondre(p);
    await pause(p, 3000);
    assert.equal(await p.locator("#result").isVisible(), true);
  },
  "« Se déconnecter » pendant l'attente : rien chez le suivant": async ({p}) => {
    await sansAide(p, ETOILE);
    await finirType(p);
    await p.evaluate(() => document.querySelector("#suivi-repere .sortie").click());
    await pause(p, 5000);
    assert.equal(await p.evaluate(() => Boolean(window.__r.etat().running || window.__r.etat().serie)), false, "l'activité est arrêtée");
    assert.deepEqual(marques(await p.evaluate(() => window.__r.parcours()), ETOILE), [null, null, null, null]);
    for (const [cle, garde] of await gardees(p)) if (!cle.includes(":")) assert.deepEqual(marques(garde, ETOILE), [null, null, null, null], cle);
  },
  "le livre à la dernière réponse d'une séance : la fin de séance reste": async ({p}) => {
    await sansAide(p, ETOILE);
    await finirType(p);
    await p.evaluate(() => { window.__FIN = true; });
    await p.locator("#bouton-lecon").click();
    await pause(p, 500);
    assert.equal(await p.evaluate(() => document.body.classList.contains("jap-jeu")), false, "pas de cours par-dessus la fin de séance");
  },
  "le livre ouvert pendant une remise à zéro : l'ancien calcul ne revient pas": async ({p, serveur}) => {
    await sansAide(p, ["A1", 1]);
    await repondre(p);
    await pause(p, 1500);
    remettreAZero(serveur);
    await p.evaluate(() => window.__r.envoyer());
    await p.locator("#bouton-lecon").click();
    await pause(p, 3000);
    assert.equal((await lireParcours(p)).epoque, 1, "le parcours neuf est arrivé");
    await p.locator("#jap .jap-bas .primary").click();
    await pause(p, 500);
    assert.equal(await p.evaluate(() => Boolean(window.__r.etat().serie)), false, "l'ancien calcul ne reprend pas");
    assert.equal(await p.locator("#jap").isVisible(), false, "retour à la carte : l'étoile y est peut-être refermée");
    assert.deepEqual(marques(await lireParcours(p), ["A1", 1]), [null, null, null, null]);
  },
  "remise à zéro pendant la liste d'une étoile qui se referme : ni marques ni leçon": async ({p, serveur}) => {
    // (A1-3 s'ouvre avec A1-2 ; la remise à zéro la referme.)
    let avant = P.creerParcours();
    for (const niveau of [1, 2]) avant = P.appliquerTentative(avant, {module: "A1", niveau, reponses: Array.from({length: 12}, () => ({juste: true, ms: 2000}))}, {aujourdhui: "2026-12-14", carte: C.carte()}).parcours;
    serveur.parcours = JSON.parse(JSON.stringify(avant));
    serveur.revision += 1;
    await p.evaluate(() => window.__r.envoyer());
    await pause(p, 3000);
    await sansAide(p, ["A1", 3]);
    remettreAZero(serveur);
    await p.evaluate(() => window.__r.envoyer());
    await p.locator("#game-menu").click();
    await pause(p, 3000);
    assert.equal((await lireParcours(p)).epoque, 1, "le parcours neuf est arrivé");
    await sansAide(p, ["A1", 3]);
    await finirType(p);
    await pause(p, 3000);
    const parcours = await lireParcours(p);
    assert.deepEqual(marques(parcours, ["A1", 3]), [null, null, null, null]);
    assert.ok(!parcours.modules.A1 || !parcours.modules.A1.ar[2], "la leçon n'est pas dite faite");
  },
  "remise à zéro pendant la pause des calculs du jour : l'ancienne série ne reprend pas": async ({p, serveur}) => {
    let avant = P.creerParcours();
    for (const cle of C.carte().ordre.slice(0, 8)) avant = P.appliquerTentative(avant, {module: cle.split("-")[0], niveau: Number(cle.split("-")[1]), reponses: Array.from({length: 12}, () => ({juste: true, ms: 2000}))}, {aujourdhui: "2026-12-07", carte: C.carte()}).parcours;
    serveur.parcours = JSON.parse(JSON.stringify(avant));
    serveur.revision += 1;
    await p.evaluate(() => window.__r.envoyer());
    await pause(p, 3000);
    await p.evaluate(() => { window.__PAUSE = true; window.__r.jour(); });
    await pause(p, 500);
    for (let i = 0; i < 6 && !(await p.locator(".ck-finir-jour").isVisible()); i += 1) { await repondre(p); await pause(p, 3000); }
    assert.equal(await p.locator(".ck-finir-jour").isVisible(), true, "la pause " + await p.evaluate(() => { const s = window.__r.etat(); return JSON.stringify([s.running, s.serie && [s.serie.genre, s.serie.index, s.serie.questions.length, s.serie.plafond, s.serie.pause]]); }));
    remettreAZero(serveur);
    await p.evaluate(() => window.__r.envoyer());
    await pause(p, 3000);
    assert.equal((await lireParcours(p)).epoque, 1, "le parcours neuf est arrivé");
    await p.locator(".ck-finir-jour").evaluate(b => b.click());
    await pause(p, 500);
    assert.equal(await p.evaluate(() => window.__r.etat().running), false, "aucun ancien calcul");
    assert.deepEqual((await lireParcours(p)).rates, []);
  },
  "remise à zéro pendant « J'écris » : la série qui attend ne reprend pas": async ({p, serveur}) => {
    await p.evaluate(() => {
      const lecon = window.MATHSGO_DEFI_CALCUL_CORE.niveauDe("A1-1").niveau.apprends;
      window.__r.ecris({genre: "apprends", module: "A1", niveau: 1, lecon, questions: [], reponses: [], index: 0, causes: {}});
    });
    await pause(p, 300);
    remettreAZero(serveur);
    await p.evaluate(() => window.__r.envoyer());
    await pause(p, 3000);
    assert.equal((await lireParcours(p)).epoque, 1, "le parcours neuf est arrivé");
    await p.evaluate(() => window.__r.reprendre(window.__r.etat().serie.pratique));
    await pause(p, 300);
    assert.equal(await p.evaluate(() => window.__r.etat().running), false);
  },
  "« Se déconnecter » pendant le livre : aucun bouton ne ramène au calcul": async ({p}) => {
    await sansAide(p, ETOILE);
    await p.locator("#bouton-lecon").click();
    await pause(p, 300);
    const retour = await p.locator("#jap .jap-bas .primary").elementHandle();
    await p.evaluate(() => document.querySelector("#suivi-repere .sortie").click());
    await pause(p, 300);
    assert.equal(await retour.isVisible(), false, "le bouton n'est plus à l'écran");
    await retour.evaluate(b => b.click());
    await pause(p, 300);
    assert.equal(await p.evaluate(() => Boolean(window.__r.etat().running || window.__r.etat().serie)), false, "et il ne relance rien");
  },
  "ni mémoire ni réseau : la page le dit tout de suite, jusqu'à ce que le travail soit envoyé": async ({p, serveur}) => {
    const repere = () => p.evaluate(() => document.getElementById("suivi-repere").textContent);
    serveur.coupe = true;
    await p.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("plein"); }; });
    await sansAide(p, ["A1", 1]);
    await finirType(p);
    assert.match(await repere(), /Travail pas gardé : laisse la page ouverte/, "sans attendre l'échec du réseau");
    // Le message et « Se déconnecter » tiennent en entier, jusqu'au petit téléphone.
    const taille = p.viewportSize();
    for (const width of [320, 360, 390]) {
      await p.setViewportSize({width, height: 640});
      const [gauche, droite] = await p.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById("suivi-repere")); const c = r.getBoundingClientRect(); return [c.left, c.right]; });
      assert.ok(gauche >= 0 && droite <= width, `${width} px : de ${gauche} à ${droite}`);
    }
    await p.setViewportSize(taille);
    await pause(p, 8000);
    assert.match(await repere(), /Travail pas gardé : laisse la page ouverte/);
    serveur.coupe = false;
    for (let i = 0; i < 20; i += 1) await pause(p, 5000);
    assert.doesNotMatch(await repere(), /pas gardé/, "envoyé : plus rien à craindre");
    assert.equal(marques(serveur.parcours, ["A1", 1]).filter(m => m === "ok").length, 1);
  },
  "aucun onglet gris : seulement les aides qui dessinent le calcul, et toujours celle qu'on lui demande": async ({p}) => {
    // (A5-1, « 12 + 9 » : le boulier et la droite ; « En ligne » sert à d'autres calculs.)
    await p.evaluate(() => window.__r.types("A5", 1));
    await pause(p, 300);
    await p.locator("#jap .jap-type").first().click();
    await pause(p, 300);
    for (let i = 0; i < 12 && !(await p.evaluate(() => { const s = window.__r.etat(); return Boolean(s.running && s.serie && s.serie.points); })); i += 1) { await p.locator("#jap .jap-bas .primary").click(); await pause(p, 300); }
    const vus = new Set(), etats = new Set();
    for (let i = 0; i < 14 && await p.evaluate(() => window.__r.etat().running); i += 1) {
      const tete = await p.evaluate(() => [...document.querySelectorAll("#jap-tete button")].map(b => ({nom: b.querySelector("span").textContent, ici: b.className === "ici", visible: b.offsetWidth > 0, gris: b.disabled})));
      assert.ok(tete.every(b => !b.gris), "aucun onglet gris");
      const ici = tete.find(b => b.ici);
      assert.ok(ici && ici.visible, "l'onglet demandé est montré");
      vus.add(ici.nom);
      etats.add(tete.filter(b => b.visible).map(b => b.nom).join());
      // (Les gestes du boulier se jouent ailleurs : ici, il passe à la droite.)
      if (ici.nom === "Perles") { await p.locator("#jap-tete button", {hasText: "Droite"}).click(); await pause(p, 300); continue; }
      await repondre(p);
      await pause(p, 1500);
    }
    assert.deepEqual([...vus], ["Perles", "Droite", "En ligne", "Sans aide"], "aucune aide perdue");
    assert.ok(etats.has("Perles,Droite,Sans aide") && [...etats].some(e => e.includes("En ligne")), [...etats].join(" | "));
  },
  "un calcul fini après l'aide n'est pas noté « sans aide »": async ({p}) => {
    await sansAide(p, ETOILE);
    await p.locator("#jap-tete button", {hasText: "Droite"}).click();
    await pause(p, 300);
    await p.locator("#jap-tete button", {hasText: "Sans aide"}).click();
    await pause(p, 300);
    await repondre(p);
    assert.equal(await p.evaluate(() => window.__r.etat().serie.reponses.at(-1).outil), "image");
    await pause(p, 1500);
    await repondre(p);
    assert.equal(await p.evaluate(() => window.__r.etat().serie.reponses.at(-1).outil), "aucun");
  }
};

// Une suite au hasard : deux appareils du même élève, un seul serveur. Ce que
// la page a montré à l'élève (✓, étoile) doit être là à la fin, partout ; et
// aucun ✓ sans le travail qui le donne. Une remise à zéro efface tout ce qui
// est d'avant, et rien d'autre.
async function auHasard(nav, base, graine) {
  let g = graine * 2654435761 % 4294967296;
  const tirer = n => { g = (Math.imul(g ^ (g >>> 15), 2246822519) + 0x6D2B79F5) >>> 0; return ((g ^ (g >>> 13)) >>> 0) % n; };
  const options = {aujourdhui: "2026-12-10", carte: require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js")).carte()};
  const depart = [1, 2].reduce((p, niveau) => P.appliquerTentative(p, {module: "A1", niveau, reponses: Array.from({length: 12}, () => ({juste: true, ms: 2000}))}, options).parcours, P.creerParcours());
  const serveur = {parcours: JSON.parse(JSON.stringify(depart)), revision: 1, coupe: false};
  const pages = [await ouvrir(nav, base, false, serveur), await ouvrir(nav, base, false, serveur)];
  const ETOILES = [["A1", 1], ["A1", 3], ["A1", 4]];
  const suite = [], montres = [], faits = [];
  const epoque = async p => (await lireParcours(p)).epoque || 0;
  const retenir = async (p, [id, n]) => {
    const parcours = await lireParcours(p);
    marques(parcours, [id, n]).forEach((m, t) => { if (m) montres.push({epoque: parcours.epoque || 0, id, n, t, m}); });
    if (parcours.modules[id] && parcours.modules[id].b[n - 1]) montres.push({epoque: parcours.epoque || 0, id, n, etoile: true});
  };
  try {
    for (let k = 0; k < 9; k += 1) {
      const i = tirer(2), {p} = pages[i], cle = ETOILES[tirer(3)], action = tirer(9);
      // (Une remise à zéro d'avant peut arriver pendant qu'il ouvre le type :
      // le calcul, commencé ensuite, est au parcours neuf.)
      const travail = async quoi => faits.push({epoque: await epoque(p), cle: cle.join("-"), quoi});
      if (action < 2) {
        suite.push(`${i} finit un type de ${cle.join("-")}`);
        const boutons = await p.evaluate(([a, b]) => { window.__r.types(a, b); return document.querySelectorAll("#jap .jap-type").length; }, cle);
        await sansAide(p, cle, tirer(boutons));
        await travail("ok");
        await finirType(p);
        await retenir(p, cle);
        if (tirer(2)) await p.locator("#game-menu").click();
      } else if (action === 2) {
        suite.push(`${i} ouvre ${cle.join("-")} et quitte`);
        await sansAide(p, cle);
        await p.locator("#game-menu").click();
      } else if (action < 5) {
        const justes = action === 3;
        suite.push(`${i} ${justes ? "gagne" : "rate"} ${cle.join("-")}`);
        await jusquALaDerniere(p, cle, justes);
        await travail("ok"); await travail("revoir");
        await repondre(p, justes);
        await retenir(p, cle);
      } else if (action === 5) {
        const zero = tirer(2);
        suite.push(`${i} ouvre le livre dans ${cle.join("-")}${zero ? ", remise à zéro" : ""}`);
        await sansAide(p, cle);
        const avant = await epoque(p);
        await p.evaluate(() => window.__r.envoyer());
        if (zero) remettreAZero(serveur);
        await p.locator("#bouton-lecon").click();
        await pause(p, 3000);
        await p.locator("#jap .jap-bas .primary").click();
        await pause(p, 300);
        if (await p.evaluate(() => Boolean(window.__r.etat().serie))) { assert.equal(await epoque(p), avant, "un calcul d'avant la remise à zéro"); await travail("ok"); await finirType(p); await retenir(p, cle); }
      } else if (action === 6) {
        suite.push(`${i} se déconnecte dans ${cle.join("-")} puis revient`);
        await sansAide(p, cle);
        if (tirer(2)) await p.locator("#bouton-lecon").click();
        else { await travail("ok"); await finirType(p); await retenir(p, cle); }
        await p.evaluate(() => document.querySelector("#suivi-repere .sortie").click());
        await pause(p, 3000);
        assert.deepEqual(marques(await lireParcours(p), cle), [null, null, null, null], "rien chez le visiteur");
        await p.goto(base + PAGE);
        await prete(p);
      } else if (action === 7) { suite.push("remise à zéro"); remettreAZero(serveur); }
      else { suite.push(`${i} recharge`); await p.goto(base + PAGE); await prete(p); }
      await pause(p, tirer(2) ? 200 : 5000);
    }
    for (const {p} of [pages[0], pages[1], pages[0]]) { await p.goto(base + PAGE); await prete(p); await pause(p, 5000); }
    const [a, b] = [await lireParcours(pages[0].p), await lireParcours(pages[1].p)];
    for (const parcours of [a, b, serveur.parcours]) {
      const ici = parcours.epoque || 0;
      for (const vu of montres.filter(v => v.epoque === ici)) {
        if (vu.etoile) assert.ok(parcours.modules[vu.id].b[vu.n - 1] > 0, `étoile perdue ${vu.id}-${vu.n}`);
        else assert.ok(marques(parcours, [vu.id, vu.n])[vu.t], `✓ perdu ${vu.id}-${vu.n} type ${vu.t + 1}`);
      }
      for (const cle of ETOILES) marques(parcours, cle).forEach((m, t) => {
        if (m) assert.ok(faits.some(f => f.epoque === ici && f.cle === cle.join("-") && f.quoi === m), `✓ inventé ${cle.join("-")} type ${t + 1}`);
        const vus = montres.filter(v => v.epoque === ici && v.id === cle[0] && v.n === cle[1] && v.t === t);
        if (vus.length && vus.every(v => v.m === "ok")) assert.equal(m, "ok", `✓ perdu ${cle.join("-")} type ${t + 1}`);
      });
    }
    assert.deepEqual(pages.flatMap(({p}) => p.erreurs), []);
  } catch (e) { e.message = `suite ${graine} : ${suite.join(" ; ")}\n${e.message}`; throw e; }
  finally { for (const {ctx} of pages) await ctx.close(); }
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await (process.env.NAVIGATEUR === "webkit" ? playwright.webkit : playwright.chromium).launch();
  let rates = 0;
  for (const [nom, jouer] of Object.entries(CAS)) {
    if (process.env.SEULEMENT && !nom.includes(process.env.SEULEMENT)) continue;
    const page = await ouvrir(nav, base, nom.includes("sans le script des types"));
    try { await jouer(page); assert.deepEqual(page.p.erreurs, []); console.log("ok     " + nom); }
    catch (e) { rates += 1; console.log("ÉCHEC  " + nom + "\n       " + page.p.erreurs.concat(String(e.message)).join("\n").split("\n").slice(0, 6).join("\n       ")); if (process.env.SORTIE) await page.p.screenshot({path: path.join(process.env.SORTIE, rates + ".png")}); }
    await page.ctx.close();
  }
  const [premiere, combien] = [Number(process.env.PREMIERE || 1), Number(process.env.SUITES || 4)];
  if (!process.env.SEULEMENT || process.env.SEULEMENT === "hasard") for (let graine = premiere; graine < premiere + combien; graine += 1) {
    try { await auHasard(nav, base, graine); console.log("ok     au hasard, deux appareils, suite " + graine); }
    catch (e) { rates += 1; console.log("ÉCHEC  au hasard\n       " + String(e.message).split("\n").slice(0, 8).join("\n       ")); }
  }
  await nav.close();
  serveur.close();
  console.log(rates ? `${rates} échec(s)` : "tout est bon");
  process.exitCode = rates ? 1 : 0;
})();
