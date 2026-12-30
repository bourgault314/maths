// Recette des écrans du lot « deux appareils » (Défi calcul, 29/11/2026 ;
// correctif du 30/11, le lot simplifié).
// La vraie page, servie en local ; UN serveur de suivi simulé, partagé par
// deux appareils (deux contextes du navigateur : deux onglets, deux sources).
//
//   node tests/defi-calcul-lot-deux-appareils-ecrans.cjs                 (Chromium)
//   NAVIGATEUR=webkit node tests/defi-calcul-lot-deux-appareils-ecrans.cjs (WebKit, comme Safari)
//
// Les cas :
//   version 15  la progression rangée en version 15 est lue, l'étoile est là,
//               et la page la récrit une fois en version 16 (avec `w`, sans `es`)
//   409         la tablette (sans connexion) et l'ordinateur du collège ratent
//               chacun « Je tente » sur la même étoile ; la connexion revient,
//               l'envoi de la tablette reçoit un 409, la page fusionne et
//               renvoie : le serveur garde UN essai (le plus grand des deux
//               comptes : deux essais joués sans connexion sur deux appareils
//               comptent pour un, limite connue du lot simplifié), le dernier
//               aujourd'hui, et rien d'autre ne se perd. (Un onglet resté ouvert AVEC la
//               connexion se resynchronise dès son premier geste : l'ouverture
//               de la séance part, reçoit le 409 et fusionne avant le calcul.)
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const JOUR = "2026-11-30";
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const NAVIGATEUR = process.env.NAVIGATEUR || "chromium";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const V15 = JSON.parse(fs.readFileSync(path.join(RACINE, "_serveur/tests/parcours-version-15-defi-calcul.json"), "utf8"));

function servir() {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}

// Le serveur de suivi : une progression, sa révision ; une écriture sur une
// révision dépassée reçoit le 409 avec l'état rangé (api/parcours.php).
function suivi(depart) {
  const etat = {parcours: depart, revision: depart ? 1 : 0, ecritures: [], conflits: 0};
  etat.repondre = corps => {
    if (corps.lire) return {ok: true, existe: Boolean(etat.parcours), parcours: etat.parcours, revision: etat.revision};
    if (corps.base_revision !== etat.revision) { etat.conflits += 1; return [409, {ok: false, parcours: etat.parcours, revision: etat.revision}]; }
    etat.parcours = corps.parcours;
    etat.revision += 1;
    etat.ecritures.push(corps.parcours);
    return {ok: true, revision: etat.revision};
  };
  return etat;
}

const pause = async (p, ms) => { await p.clock.runFor(ms); await p.waitForTimeout(30); };
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const texte = (p, s) => p.evaluate(sel => { const e = document.querySelector(sel); return e ? e.innerText : ""; }, s).then(espaces);

async function ouvrir(nav, base, serveur, {heure = "09:00", reseau = {coupe: false}} = {}) {
  const ctx = await nav.newContext({viewport: {width: 810, height: 980}, deviceScaleFactor: 1, hasTouch: true, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(`${JOUR}T${heure}:00+04:00`)});
  await p.addInitScript(() => { try { if (!sessionStorage.getItem("mathsgo-suivi-code")) { localStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } } catch (e) {} });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const corps = JSON.parse(r.request().postData() || "{}");
    const envoyer = (statut, d) => r.fulfill({status: statut, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    // Hors connexion : la demande n'arrive pas.
    if (reseau.coupe) return r.abort("internetdisconnected");
    if (r.request().url().endsWith("/api/eleve.php")) return envoyer(200, {ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    const reponse = serveur.repondre(corps);
    return Array.isArray(reponse) ? envoyer(reponse[0], reponse[1]) : envoyer(200, reponse);
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}

async function taper(p, juste) {
  let t = String(await p.evaluate(() => window.MATHSGO_DEFI_CALCUL_CORE.reponseEcrite(window.__MATHSGO_DEFI_CALCUL_TEST__.calcul()))).replace(/[\s  ]/g, "");
  if (!juste) t = t.replace(/\d/, d => String((Number(d) + 1) % 10));
  await p.keyboard.type(t);
  await p.evaluate(() => document.getElementById("validate").click());
  if (!juste) { await pause(p, 4500); await p.evaluate(() => document.getElementById("validate").click()); }
  await pause(p, 2200);
}

async function toucherEtoile(p, cle) {
  for (let n = 0; n < 6; n += 1) {
    if (await p.evaluate(c => Boolean(document.querySelector(`#carte-lignes [data-cle="${c}"]`)), cle)) break;
    await p.evaluate(n => document.querySelectorAll("#carte-etages button")[n].click(), n);
    await pause(p, 300);
  }
  await p.click(`#carte-lignes [data-cle="${cle}"]`);
  await pause(p, 400);
}

// « Je tente », deux calculs faux : le bilan « Pas encore. ».
async function rater(p, cle) {
  await toucherEtoile(p, cle);
  await p.evaluate(() => [...document.querySelectorAll("#panneau-corps button")].find(b => /^Je tente/.test(b.textContent.trim())).click());
  await pause(p, 1500);
  for (let i = 0; i < 12 && !(await p.evaluate(() => !document.getElementById("result").hidden)); i += 1) await taper(p, false);
  await pause(p, 800);
  assert.match(await texte(p, "#result"), /Pas encore validée\./, `${cle} : « Je tente » raté`);
  // Les envois groupés partent (700 ms), et un 409 se fusionne puis repart.
  for (let i = 0; i < 20; i += 1) await pause(p, 200);
}

let echecs = 0;
async function cas(nom, f) {
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}

(async () => {
  const http0 = await servir();
  const base = `http://127.0.0.1:${http0.address().port}`;
  const lancer = playwright[NAVIGATEUR];
  const nav = await lancer.launch(NAVIGATEUR === "chromium" && process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log(`Recette du lot « deux appareils » (${NAVIGATEUR})`);

  await cas("version 15 : la progression rangée est lue (« Sommes jusqu’à 20 » tenue), puis récrite une fois en version 16, avec `w` (et plus de `es`)", async () => {
    const serveur = suivi(JSON.parse(JSON.stringify(V15)));
    const s = await ouvrir(nav, base, serveur);
    assert.equal(await s.p.evaluate(() => window.MATHSGO_DEFI_CALCUL_MON_PARCOURS.VERSION), 16, "la page a chargé le moteur de la version 16 (adresse de cache neuve)");
    for (let i = 0; i < 10; i += 1) await pause(s.p, 200);
    assert.equal(serveur.ecritures.length, 1, "une seule écriture");
    const ecrit = serveur.parcours;
    assert.equal(ecrit.version, 16);
    assert.deepEqual([ecrit.modules.A1.b[1], ecrit.modules.A10.r[0], ecrit.modules.M1.pe[0]], [4, 2, 1], "rien n'est perdu : A1-2 tenue, deux « Je tente » ratés sur A10-1, M1-1 perdue une fois");
    assert.ok(Array.isArray(ecrit.modules.A1.w) && !("es" in ecrit.modules.A1), "`w` est là, `es` n'existe plus");
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
  });

  await cas("409 : la tablette (sans connexion) et l'ordinateur du collège ratent chacun « Je tente » sur « Ajouter 1, 2… 9 sans passer la dizaine » — après le 409, le serveur garde un essai, le dernier aujourd'hui (lot simplifié)", async () => {
    // (Rien de dû : le premier paquet de Mes calculs du jour ne passe pas devant la carte.)
    const serveur = suivi(null);
    const reseau = {coupe: false};
    const tablette = await ouvrir(nav, base, serveur, {heure: "09:00", reseau});
    const college = await ouvrir(nav, base, serveur, {heure: "10:00"});
    // Les deux pages ont lu « rien » au démarrage (révision 0). La tablette perd la connexion.
    reseau.coupe = true;
    await rater(college.p, "A10-1");
    const apresCollege = serveur.parcours.modules.A10;
    assert.equal(apresCollege.r[0], 1, "le collège : un essai");
    // La tablette joue sans connexion, puis la connexion revient : son envoi part sur une révision dépassée.
    const conflitsAvant = serveur.conflits;
    await rater(tablette.p, "A10-1");
    assert.equal(serveur.parcours.modules.A10.r[0], 1, "rien n'est encore arrivé de la tablette");
    reseau.coupe = false;
    await tablette.p.evaluate(() => window.dispatchEvent(new Event("online")));
    for (let i = 0; i < 20; i += 1) await pause(tablette.p, 200);
    assert.ok(serveur.conflits > conflitsAvant, "la tablette a reçu un 409");
    const fin = serveur.parcours.modules.A10;
    assert.deepEqual([fin.r[0], fin.q[0]], [1, JOUR], "un essai (le plus grand des deux comptes), le dernier aujourd'hui");
    assert.ok(!("es" in fin), "plus d'identifiants d'essai");
    assert.deepEqual([tablette.erreurs, college.erreurs], [[], []]);
    await tablette.ctx.close();
    await college.ctx.close();
  });

  await nav.close();
  http0.close();
  if (echecs) { console.log(`${echecs} cas en échec`); process.exit(1); }
  console.log("recette des écrans réussie");
})().catch(e => { console.error(e); process.exit(1); });
