// Recette du correctif du 23/12/2026 (relecture de Codex : le travail des
// élèves dans le nouveau « J'apprends »). La vraie page, un élève connecté par
// code (serveur simulé) :
//  - la dernière réponse est gardée tout de suite, sans attendre l'écran d'après ;
//  - « Se déconnecter » arrête l'activité : rien dans la case du suivant ;
//  - le livre, à la dernière réponse d'une séance, laisse la fin de séance ;
//  - sans mémoire et sans réseau, la page ne promet pas « gardé ici » ;
//  - un calcul fini après l'aide n'est pas noté « sans aide ».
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
      corps = un(String(corps), "      function renderQuestion() {", "      window.__r = {etat: () => state, parcours: () => parcours, types: (a, b) => ouvrirTypes(a, b), tente: (a, b) => lancerTentative(a, b)};\n      function renderQuestion() {");
      corps = un(corps, "enSeance() && suivi.finie ? renderFinDeSeance", "enSeance() && (window.__FIN || suivi.finie) ? renderFinDeSeance");
    }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    r.end(corps);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}

const pause = async (p, ms) => { await p.clock.runFor(ms); await p.waitForTimeout(20); };

async function ouvrir(nav, base, sansTypes = false) {
  const ctx = await nav.newContext({viewport: {width: 390, height: 664}, deviceScaleFactor: 1, timezoneId: "Indian/Reunion"});
  const p = await ctx.newPage();
  const serveur = {parcours: null, revision: 0, coupe: false};
  await p.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} });
  await p.route(/^https:/, async r => {
    // (« Se déconnecter » part vers l’espace élève : la page reste là, pour la lire.)
    if (r.request().isNavigationRequest()) return r.fulfill({status: 204});
    if (!r.request().url().includes("suivi.mathsgo.re") || serveur.coupe) return r.abort();
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: Boolean(serveur.parcours), parcours: serveur.parcours, revision: serveur.revision});
    if (c.parcours) { serveur.parcours = c.parcours; serveur.revision += 1; }
    return ok({ok: true, revision: serveur.revision});
  });
  if (sansTypes) await p.route(/defi_calcul_types\.js/, r => r.abort());
  p.erreurs = [];
  p.on("pageerror", e => p.erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 100 && !(await p.evaluate(() => /minutes|Continuer|Encore/.test((document.getElementById("carte-continuer") || {}).textContent || ""))); i += 1) await pause(p, 100);
  await p.clock.pauseAt(new Date("2026-12-15T09:05:00+04:00"));
  await pause(p, 300);
  return {ctx, p, serveur};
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
  for (let i = 0; i < 4 && !(await p.evaluate(() => { const s = window.__r.etat(); return Boolean(s.running && s.serie && s.serie.points); })); i += 1) {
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
async function jusquALaDerniere(p, [id, n]) {
  await p.evaluate(([a, b]) => window.__r.tente(a, b), [id, n]);
  await pause(p, 500);
  for (let i = 0; i < 20 && await p.evaluate(() => { const s = window.__r.etat().serie; return s.index + 1 < s.questions.length; }); i += 1) { await repondre(p); await pause(p, 1500); }
}
// Ce que l'appareil garde (toutes les cases), et ce que la page tient.
const gardees = p => p.evaluate(() => Object.keys(localStorage).filter(k => k.includes("progression-")).map(k => [k, JSON.parse(localStorage.getItem(k))]));
const marques = (parcours, [id, n]) => P.marquesDe(parcours, id, n);
const ETOILE = ["R3", 1];

const CAS = {
  "la dernière réponse d'un type est gardée avant l'écran d'après, et la flèche ne la perd pas": async ({p}) => {
    await sansAide(p, ETOILE);
    await finirType(p);
    const [[, garde]] = await gardees(p);
    assert.equal(marques(garde, ETOILE).filter(m => m === "ok").length, 1, "gardée tout de suite");
    await p.locator("#game-menu").click();
    await pause(p, 3000);
    assert.equal(await p.locator("#jap .jap-type").first().isVisible(), true, "la liste des types");
    assert.equal(marques(await p.evaluate(() => window.__r.parcours()), ETOILE).filter(m => m === "ok").length, 1);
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
  "ni mémoire ni réseau : la page le dit": async ({p, serveur}) => {
    serveur.coupe = true;
    await p.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("plein"); }; });
    await sansAide(p, ETOILE);
    await finirType(p);
    await pause(p, 8000);
    assert.match(await p.evaluate(() => document.getElementById("suivi-repere").textContent), /travail pas gardé : laisse la page ouverte/);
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
  await nav.close();
  serveur.close();
  console.log(rates ? `${rates} échec(s)` : "tout est bon");
  process.exitCode = rates ? 1 : 0;
})();
