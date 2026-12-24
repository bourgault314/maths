// Solèy, étapes 4 et 5 (19/12/2026) : la recette des écrans de Ma classe, sur
// une copie du VRAI serveur (PHP, SQLite jetable) et la VRAIE page du jeu,
// au navigateur (téléphone 390 × 844 et ordinateur 1366 × 657).
//  1. l'onglet Solèy : « Bloque sur » (sous le prénom au téléphone, dans sa
//     colonne à l'ordinateur), le tri « bloqués d'abord » ;
//  2. la fiche d'un élève qui bloque : « Bloque sur … », « Voir ce niveau »,
//     les niveaux monde par monde (fruits, pièces), les points de cours vus ;
//  3. « Voir ce niveau » : le niveau ouvert dans Solèy en mode classe, dans
//     un nouvel onglet, sans code d'élève (rien n'est envoyé au serveur) ;
//  4. « La classe » : « À aider » nomme l'élève qui bloque sur Solèy.
// Aucune erreur de page, rien ne sort sur le côté.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/soley-ma-classe-ecrans.cjs
// Captures : SORTIE=<dossier> node tests/soley-ma-classe-ecrans.cjs
// AVANT=1 : seulement les captures (pour l'état d'avant un lot), sans
// vérifier ce que le lot ajoute.
// Il faut php dans le PATH ; CHROMIUM_EXECUTABLE_PATH pour un Chrome à soi.
"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");
const RACINE = path.join(__dirname, "..");
const SORTIE = process.env.SORTIE || "";
const AVANT = process.env.AVANT === "1";
if (SORTIE) fs.mkdirSync(SORTIE, {recursive: true});
const M = require(path.join(RACINE, "outils/club_maths/soley/js/parcours.js"));
const AUJ = M.jourLocal();
const jour = n => { const d = new Date(`${AUJ}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// Le k-ième niveau d'un monde, dans l'ordre du jeu.
const nieme = (monde, k) => M.CARTE_NIVEAUX.filter(l => l[1] === monde && !l[7]).map(l => M.nomDuNiveau(l[0])).sort((a, b) => a.place - b.place)[k - 1].id;
const gagner = (p, id, j, fruits = 0, pieces = 9) => M.noterVictoire(M.noterOuverture(p, id, j), id, {fruits, pieces}, j);

// Des élèves fabriqués par le moteur (les gestes du jeu).
function lea() {
  let p = M.creer();
  for (let k = 1; k <= 5; k += 1) p = gagner(p, nieme("lagon", k), jour(-10 + k), 1, 3);
  p = M.noterCours(p, "demi", jour(-8));
  p = M.noterCours(p, "tiers", jour(-6));
  const coince = nieme("lagon", 6);
  [-4, -2, 0].forEach(d => { p = M.noterOuverture(p, coince, jour(d)); });
  p = M.noterCoupDePouce(p, coince, jour(0));
  return M.pourServeur(p);
}
function noe() {
  let p = M.creer();
  for (let k = 1; k <= 8; k += 1) p = gagner(p, nieme("lagon", k), jour(-12 + k), 2, 1);
  for (let k = 1; k <= 3; k += 1) p = gagner(p, nieme("canne", k), jour(-2), 0, 4);
  return M.pourServeur(p);
}
function ines() {
  let p = M.creer();
  for (let k = 1; k <= 7; k += 1) p = gagner(p, nieme("lagon", k), jour(-20 + k));
  for (let k = 1; k <= 4; k += 1) p = gagner(p, nieme("canne", k), jour(-9));
  const coince = nieme("canne", 5);
  [-7, -5].forEach(d => { p = M.noterOuverture(p, coince, jour(d)); });
  return M.pourServeur(p);
}
const ETATS = {"Léa": lea(), "Noé": noe(), "Inès": ines()};
const SANS_RIEN = ["Camille"];

const FORMATS = [["telephone", {width: 390, height: 844}], ["ordinateur", {width: 1366, height: 657}]];

function phpPresent() {
  try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; }
}
const portLibre = () => new Promise(r => { const t = require("node:net").createServer(); t.listen(0, "127.0.0.1", () => { const n = t.address().port; t.close(() => r(n)); }); });

async function demarrer() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-test-soley45-"));
  fs.cpSync(path.join(RACINE, "_serveur/public"), dossier, {recursive: true});
  const base = path.join(dossier, "test.sqlite");
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${base}'], 'origines' => ['https://mathsgo.re'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG', 'records_depuis' => '2026-01-01T00:00:00.000000Z'];\n`);
  const port = await portLibre();
  const php = cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], {stdio: "ignore"});
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i += 1) { try { await fetch(url + "/api/eleve.php", {method: "POST", body: "{}"}); break; } catch (_) { await new Promise(r => setTimeout(r, 200)); } }
  const api = async (corps, jeton) => (await (await fetch(url + "/api/prof.php", {method: "POST", headers: Object.assign({"Content-Type": "application/json"}, jeton ? {Authorization: `Bearer ${jeton}`} : {}), body: JSON.stringify(corps)})).json());
  await fetch(url + "/installer.php", {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({jeton: "JETON-DE-TEST-ASSEZ-LONG", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})});
  const connexion = async () => (await api({action: "connexion", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})).jeton;
  const jeton = await connexion();
  const classe = (await api({action: "classes.creer", libelle: "405", applis: ["soley"]}, jeton)).id;
  assert.ok(classe, "la classe est créée avec Solèy");
  const prenoms = [...Object.keys(ETATS), ...SANS_RIEN];
  const ajoutes = (await api({action: "eleves.ajouter", classe_id: classe, nombre: prenoms.length}, jeton)).eleves.sort((a, b) => a.id - b.id);
  for (let i = 0; i < prenoms.length; i += 1) await api({action: "eleves.nommer", eleve_id: ajoutes[i].id, prenom: prenoms[i], initiale: ""}, jeton);
  // Les parcours, écrits par l'API élève (comme le jeu).
  for (let i = 0; i < Object.keys(ETATS).length; i += 1) {
    const r = await (await fetch(url + "/api/parcours.php", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({code: ajoutes[i].code, appli: "soley", parcours: ETATS[prenoms[i]], base_revision: 0, version: 1})})).json();
    assert.ok(r.ok, `parcours de ${prenoms[i]} : ${JSON.stringify(r)}`);
  }
  return {url, connexion, arreter: () => php.kill()};
}

// Le site (le jeu), servi d'ici : « https://mathsgo.re/… » est détourné vers le dépôt.
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".mp3": "audio/mpeg"};
async function servirLeSite(ctx, journal) {
  await ctx.route("https://mathsgo.re/**", async route => {
    const chemin = decodeURIComponent(new URL(route.request().url()).pathname);
    const f = path.join(RACINE, chemin);
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { await route.fulfill({status: 404, body: ""}); return; }
    await route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f)});
  });
  // Le jeu ne doit RIEN demander au serveur de suivi en mode classe.
  await ctx.route("https://suivi.mathsgo.re/**", async route => { journal.push(route.request().url()); await route.fulfill({status: 404, body: "{}"}); });
}

(async () => {
  if (!phpPresent()) { console.log("Solèy, Ma classe : PHP absent sur ce poste — la recette n'est pas jouée ici."); return; }
  const s = await demarrer();
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const mesures = {};
  const prefixe = AVANT ? "avant-" : "";
  try {
    for (const [format, vp] of FORMATS) {
      const m = mesures[format] = {erreurs: [], suivi: []};
      const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
      await servirLeSite(ctx, m.suivi);
      await ctx.addInitScript(j => { if (location.hostname === "127.0.0.1") sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
      const page = await ctx.newPage();
      page.on("pageerror", e => m.erreurs.push("prof : " + String(e)));
      await page.goto(s.url + "/prof/index.php");
      await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 4, null, {timeout: 30000});
      await page.waitForTimeout(800);
      // 4. « La classe » : « À aider ».
      await page.evaluate(() => { document.getElementById("lc-aider").open = true; });
      // Machine chargée : attendre la fin de « Lecture des applis… ».
      await page.waitForFunction(() => !/Lecture des applis/.test(document.getElementById("lc-aider").innerText), null, {timeout: 20000});
      m.aider = await page.evaluate(() => document.getElementById("lc-aider").innerText.replace(/\u00a0/g, " "));
      if (SORTIE) await page.locator("#lc-aider").screenshot({path: path.join(SORTIE, `${prefixe}${format}-la-classe-a-aider.png`)});
      // 1. L'onglet Solèy.
      await page.evaluate(() => document.querySelector('#choix-appli [data-appli="soley"]').click());
      await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && !document.getElementById("entete-soley").hidden
        && document.querySelectorAll("#corps tr").length >= 4 && /Léa/.test(document.getElementById("corps").textContent), null, {timeout: 30000});
      await page.waitForTimeout(600);
      m.largeur = await page.evaluate(() => document.documentElement.scrollWidth);
      m.tableau = await page.evaluate(() => [...document.querySelectorAll("#corps tr")].map(tr => tr.innerText.replace(/\s+/g, " ").trim()));
      m.entete = await page.evaluate(() => document.getElementById("entete-soley").innerText.replace(/\s+/g, " "));
      if (SORTIE) await page.screenshot({path: path.join(SORTIE, `${prefixe}${format}-onglet-soley.png`), fullPage: true});
      if (!AVANT) {
        // Le tri « Bloque sur » : bloqués d'abord.
        await page.evaluate(() => document.querySelector('#entete-soley [data-tri="soley-bloque"]').click());
        await page.waitForTimeout(300);
        m.trie = await page.evaluate(() => [...document.querySelectorAll("#corps tr")].map(tr => tr.querySelector("td").innerText.split("\n")[0].trim()));
        m.liens = await page.evaluate(() => [...document.querySelectorAll("#corps a.soley-voir")].filter(a => a.offsetParent).map(a => ({href: a.getAttribute("href"), target: a.target, rel: a.rel})));
      }
      // 2. La fiche de Léa (elle bloque).
      await page.evaluate(() => [...document.querySelectorAll("#corps tr")].find(tr => /Léa/.test(tr.textContent)).querySelector("button.lien-eleve").click());
      await page.waitForTimeout(800);
      m.fiche = await page.evaluate(() => document.getElementById("fe-contenu").innerText.replace(/\u00a0/g, " "));
      m.ficheLarge = await page.evaluate(() => { const z = document.getElementById("fe-contenu"); return z.scrollWidth - z.clientWidth; });
      if (SORTIE) await page.screenshot({path: path.join(SORTIE, `${prefixe}${format}-fiche-Lea.png`)});
      if (!AVANT) {
        // 3. « Voir ce niveau » : un nouvel onglet, le jeu en mode classe.
        const lien = page.locator("#fe-contenu a.soley-voir");
        m.lienFiche = await lien.getAttribute("href");
        const [onglet] = await Promise.all([ctx.waitForEvent("page"), lien.click()]);
        onglet.on("pageerror", e => m.erreurs.push("jeu : " + String(e)));
        await onglet.waitForLoadState("load");
        await onglet.waitForFunction(() => document.querySelector(".screen.active") && document.querySelector(".screen.active").id === "play", null, {timeout: 30000});
        await onglet.waitForTimeout(1500);
        m.jeu = await onglet.evaluate(() => ({
          ecran: document.querySelector(".screen.active").id,
          titre: (document.getElementById("pname") || {}).textContent || "",
          adresse: location.href,
          classe: document.documentElement.classList.contains("suivi-eleve"),
          code: sessionStorage.getItem("mathsgo-suivi-code"),
          cles: Object.keys(localStorage).concat(Object.keys(sessionStorage))
        }));
        if (SORTIE) await onglet.screenshot({path: path.join(SORTIE, `${format}-voir-ce-niveau.png`)});
        await onglet.close();
      }
      await ctx.close();
    }
  } finally {
    await nav.close();
    s.arreter();
  }
  console.log(JSON.stringify(mesures, null, 1));
  for (const [format, m] of Object.entries(mesures)) {
    assert.deepEqual(m.erreurs, [], `${format} : aucune erreur de page`);
    assert.ok(m.largeur <= FORMATS.find(f => f[0] === format)[1].width, `${format} : rien ne sort sur le côté (${m.largeur})`);
    if (AVANT) continue;
    const ligneLea = m.tableau.find(t => /Léa/.test(t));
    // Au téléphone, sous le prénom ; à l'ordinateur, dans la colonne, avec le lien.
    assert.match(ligneLea, format === "telephone" ? /Léa bloque : Le lagon 6 5 \/ \d+/ : /Le lagon 6 · Partage en tiers 3 jours d’essai · coup de pouce ouvert · depuis le .* Voir ce niveau ↗/,
      `${format} : la ligne de Léa dit qu'elle bloque`);
    if (format === "ordinateur") assert.equal(m.liens.length, 2, "un lien par élève qui bloque");
    if (format === "telephone") assert.equal(m.liens.length, 0, "au téléphone, le lien est dans la fiche");
    assert.ok(!/bloque|Voir ce niveau/.test(m.tableau.find(t => /Noé/.test(t))), "Noé ne bloque pas");
    assert.deepEqual(m.trie.slice(0, 2).sort(), ["Inès", "Léa"], `${format} : bloqués d'abord`);
    assert.match(m.fiche, /Bloque sur : Partage en tiers \(Le lagon, niveau 6\)/);
    assert.match(m.fiche, /Voir ce niveau/);
    assert.match(m.fiche, /Points de cours vus/);
    assert.match(m.fiche, /fruit/);
    assert.equal(m.ficheLarge, 0, `${format} : la fiche ne déborde pas`);
    assert.equal(m.lienFiche, M.lienDuNiveau(nieme("lagon", 6)));
    assert.equal(m.jeu.ecran, "play", "le jeu s'ouvre sur le plateau du niveau");
    assert.match(m.jeu.titre, new RegExp(M.nomDuNiveau(nieme("lagon", 6)).nom), "le bon niveau");
    assert.equal(m.jeu.code, null, "aucun code d'élève dans l'onglet du jeu");
    assert.equal(m.jeu.classe, false, "le jeu n'est pas sous une entrée d'élève");
    assert.ok(!m.jeu.cles.some(k => /^mathsgo-soley-|^mathsgo-suivi-/.test(k)), `aucune clé du suivi : ${m.jeu.cles}`);
    assert.deepEqual(m.suivi, [], "le jeu en mode classe ne parle pas au serveur de suivi");
    assert.match(m.aider, /Léa[\s\S]*Solèy/, `${format} : « À aider » nomme Léa pour Solèy`);
  }
  console.log("Solèy, Ma classe (étapes 4 et 5) : recette " + (AVANT ? "AVANT (captures seulement)" : "verte"));
})().catch(e => { console.error(e); process.exit(1); });
