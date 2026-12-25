// Les réglages de Défi conversions (25/12/2026) : la fenêtre « Régler Défi
// conversions » de la VRAIE page « Ma classe », sur une copie du VRAI serveur
// (PHP, SQLite), puis la VRAIE page de l'élève, qui lit ce que ce serveur lui
// rend. Le modèle : tests/defi-calcul-ceinture-de-depart-ecrans.cjs.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-conversions-reglages-ecrans.cjs
// SORTIE=<dossier> pour les captures ; il faut php dans le PATH.
//
// Ce qui est vérifié, à chaque format, sans aucune erreur de page :
//   - sans réglage : 10 minutes, les six ceintures, le départ au CE1 ;
//   - 15 minutes, départ CM2, jusqu'à la 6e pour la classe ; Dylan part du CE1
//     et garde 10 minutes ; tout se relit, la ligne de l'onglet le dit ;
//   - Emma : quatre ceintures, la verte ouverte, « Commencer · 15 minutes »
//     pose une question de la verte ; celle qu'elle avait gagnée en violette
//     n'est ni sur la carte, ni dans ses conversions du jour, ni dans Mes boîtes ;
//     Dylan : la jaune, 10 minutes ;
//   - la page de l'élève restée ouverte suit un réglage changé ;
//   - « Jusqu'à » plus bas que le départ : le départ descend avec ;
//   - la classe rendue au défaut : Dylan garde le sien, puis « Comme la classe » ;
//   - sans code et en mode professeur : tout, comme avant.
//   - « Projeter une série sur ces étoiles » ouvre l'appli, étoiles cochées.
"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.join(__dirname, "..");
const SORTIE = process.env.SORTIE || "";
const P = require(path.join(RACINE, "outils/conversions/defi_conversions_parcours.js"));
const G = require(path.join(RACINE, "outils/conversions/conversions_generateurs.js"));
const CARTE = require(path.join(RACINE, "outils/conversions/conversions_carte.js"));
const AUJ = P.jourLocal();
const PRENOMS = ["Chloé", "Dylan", "Emma", "Farid", "Gaël", "Hina"];
const premiere = n => CARTE.lignesDuPalier(n)[0].etoiles[0].code;
const violette = CARTE.etoilesDuPalier(5).find(e => !e.parCoeur).code;

// Emma a gagné la première étoile de la jaune et une violette, il y a dix
// jours : les deux reviennent aujourd'hui. Farid et Gaël bloquent sur deux étoiles.
function parcoursDe(prenom) {
  let p = P.creer();
  const avant = P.ajouterJours(AUJ, -10);
  if (prenom === "Emma") [premiere(1), violette].forEach(c => {
    const e = CARTE.etoile(c);
    p = P.gagner(p, c, avant, {parTente: true, faits: e.parCoeur ? G.faitsEtoile(c) : null, parJour: e.parCoeur || 0}).parcours;
  });
  else if (prenom === "Farid" || prenom === "Gaël") ["P1", "C1"].forEach(c => [1, 2].forEach(() => { p = P.noterTenteRate(p, c, avant); }));
  else return null;
  return P.pourServeur(P.noterSeance(p, {id: 77, posees: 4, justes: 3, tentes: 2, reussis: 2, lecons: 0, gagnees: 0, perdues: 0, secondes: 300}, avant).parcours);
}

async function demarrer() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-regl-conv-"));
  fs.cpSync(path.join(RACINE, "_serveur/public"), dossier, {recursive: true});
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${path.join(dossier, "test.sqlite").replace(/\\/g, "/")}'], 'origines' => ['https://mathsgo.re'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG', 'records_depuis' => '2026-01-01T00:00:00.000000Z'];\n`);
  const port = await new Promise(resolve => { const t = require("node:net").createServer(); t.listen(0, "127.0.0.1", () => { const n = t.address().port; t.close(() => resolve(n)); }); });
  const php = cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], {stdio: "ignore", env: Object.assign({}, process.env, {PHP_CLI_SERVER_WORKERS: "4"})});
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i += 1) { try { await fetch(url + "/api/eleve.php", {method: "POST", body: "{}"}); break; } catch (_) { await new Promise(r => setTimeout(r, 200)); } }
  const poster = async (chemin, corps, jeton) => (await (await fetch(url + chemin, {method: "POST", headers: Object.assign({"Content-Type": "application/json"}, jeton ? {Authorization: `Bearer ${jeton}`} : {}), body: JSON.stringify(corps)})).json());
  const api = (corps, jeton) => poster("/api/prof.php", corps, jeton);
  await fetch(url + "/installer.php", {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({jeton: "JETON-DE-TEST-ASSEZ-LONG", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})});
  const jeton = (await api({action: "connexion", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})).jeton;
  assert.ok(jeton, "le serveur de test est installé");
  const classe = (await api({action: "classes.creer", libelle: "405", applis: ["defi-conversions"]}, jeton)).id;
  const eleves = (await api({action: "eleves.ajouter", classe_id: classe, nombre: PRENOMS.length}, jeton)).eleves.sort((a, b) => a.id - b.id);
  const codes = {};
  for (let i = 0; i < PRENOMS.length; i += 1) {
    await api({action: "eleves.nommer", eleve_id: eleves[i].id, prenom: PRENOMS[i], initiale: ""}, jeton);
    codes[PRENOMS[i]] = eleves[i].code;
    const parcours = parcoursDe(PRENOMS[i]);
    if (parcours) assert.ok((await poster("/api/parcours.php", {code: eleves[i].code, appli: "defi-conversions", parcours, base_revision: 0})).ok, PRENOMS[i]);
  }
  const reglages = async () => Object.fromEntries((await api({action: "tableau", classe_id: classe, appli: "defi-conversions"}, jeton)).eleves
    .map(e => [PRENOMS[eleves.findIndex(x => x.id === e.id)], e.acces.reglages["defi-conversions"] || {}]));
  return {url, api, jeton, classe, codes, reglages, arreter: () => php.kill()};
}

function servirPages() {
  const types = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp"};
  const serveur = require("node:http").createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": types[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}

(async () => {
  if (cp.spawnSync("php", ["-v"]).status !== 0) { console.log("Réglages de Défi conversions : PHP absent sur ce poste — la recette n'est pas jouée ici."); return; }
  if (SORTIE) fs.mkdirSync(SORTIE, {recursive: true});
  const s = await demarrer();
  const pages = await servirPages();
  const APPLI = `http://127.0.0.1:${pages.address().port}/outils/conversions/defi_conversions.html`;
  const nav = await playwright.chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  let bilan = 0;
  try {
    for (const [format, vp] of [["360", {width: 360, height: 640}], ["390", {width: 390, height: 664}], ["ordinateur", {width: 1366, height: 657}]]) {
      const erreurs = [];
      const contexte = async init => {
        const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2, reducedMotion: "reduce"});
        if (init) await ctx.addInitScript(([k, v]) => { sessionStorage.setItem(k, v); }, init);
        const page = await ctx.newPage();
        page.on("pageerror", e => erreurs.push(String(e)));
        await page.route("https://suivi.mathsgo.re/**", async route => {
          const r = route.request();
          const rep = await fetch(s.url + new URL(r.url()).pathname, {method: "POST", headers: {"Content-Type": "application/json", Origin: "https://mathsgo.re"}, body: r.postData() || "{}"});
          await route.fulfill({status: rep.status, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: await rep.text()});
        });
        return page;
      };
      const capture = async (page, nom) => { if (SORTIE) await page.screenshot({path: path.join(SORTIE, `${format}-${nom}.png`)}); };
      const etatCarte = page => page.evaluate(() => ({
        ceintures: document.querySelectorAll(".ce-onglet").length, ici: (document.querySelector(".ce-onglet.ici") || {getAttribute: () => ""}).getAttribute("aria-label").split(",")[0],
        bouton: (document.getElementById("carte-continuer") || {innerText: ""}).innerText.replace(/\s+/g, " "), large: document.documentElement.scrollWidth <= innerWidth,
        reviennent: document.querySelectorAll(".ce-onglet.revient").length}));
      const ouvrirEleve = async (prenom, ceintures) => {
        const page = await contexte(["mathsgo-suivi-code", s.codes[prenom]]);
        await page.goto(APPLI);
        await page.waitForFunction(([p, n]) => document.querySelector(".repere-prenom") && document.body.innerText.includes(p) && document.querySelectorAll(".ce-onglet").length === n, [prenom, ceintures], {timeout: 20000});
        await page.waitForTimeout(300);
        return page;
      };

      // 1. Sans réglage : comme avant.
      let page = await ouvrirEleve("Hina", 6);
      let e = await etatCarte(page);
      assert.deepEqual([e.ici, e.large], ["Ceinture jaune", true]);
      assert.match(e.bouton, /^Commencer · 10 minutes/);
      await page.context().close();

      // 2. Le professeur règle.
      const prof = await contexte(["mathsgo-suivi-jeton", s.jeton]);
      await prof.goto(s.url + "/prof/index.php");
      await prof.waitForFunction(n => document.querySelectorAll("#lc-tableau tbody tr").length >= n, PRENOMS.length, {timeout: 30000});
      await prof.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-conversions"]').click());
      await prof.waitForFunction(() => !document.getElementById("regler-appli").hidden && document.querySelector(".cv-projeter-serie"), null, {timeout: 30000});
      const texte = () => prof.evaluate(() => document.getElementById("regler-corps").innerText.replace(/\s+/g, " "));
      const ligneOnglet = motif => prof.waitForFunction(m => new RegExp(m).test(document.getElementById("qui-voit-etat").textContent), motif, {timeout: 15000});
      const ouvrirRegler = async () => {
        await prof.evaluate(() => document.getElementById("regler-appli").click());
        await prof.waitForFunction(() => document.getElementById("regler").open && document.querySelector('[data-focus="depart"]'), null, {timeout: 15000});
      };
      const enregistrer = async () => {
        await prof.locator("#regler-enregistrer").click();
        await prof.waitForFunction(() => !document.getElementById("regler").open && document.getElementById("regler-corps").textContent === "", null, {timeout: 15000});
      };
      const depart = prof.locator('[data-focus="depart"]');
      const palier = n => prof.locator(`input[name="regler-defi-conversions-palier"][value="${n}"]`);
      const minutes = n => prof.locator(`input[name="regler-defi-conversions-minutes"][value="${n}"]`);
      const deplier = async () => {
        await prof.locator("#regler-corps .ligne-eleve summary").click();
        await prof.evaluate(() => new Promise(suite => setTimeout(suite, 60)));
      };
      await ouvrirRegler();
      assert.equal(await depart.inputValue(), "1");
      assert.ok(await palier(6).isChecked() && await minutes(10).isChecked(), "les défauts");
      assert.match(await texte(), /partent du CE1, puis montent\..*Ceinture jaune · CE1-CE2.*Ceinture noire · 4e et 3e.*ne revient pas dans ses conversions du jour\./);
      assert.doesNotMatch(await texte(), /Je fais le point|calcul/i);
      await capture(prof, "prof-1-defaut");
      await minutes(15).check();
      await depart.selectOption("3");
      await palier(4).check();
      assert.equal(await depart.locator("option").count(), 4);
      await prof.locator("#regler-corps .ajouter-eleve > summary").click();
      await prof.locator("#regler-corps .grille-prenoms .prenom", {hasText: /^Dylan$/}).click();
      const sien = prof.locator('#regler-corps select[data-focus^="depart-"]');
      await sien.selectOption("1");
      await prof.locator('#regler-corps input[data-focus$="-10"]').check();
      assert.match(await texte(), /Dylan part du CE1, 10 minutes Changer…/);
      await prof.locator("#regler-corps .ligne-eleve").scrollIntoViewIfNeeded();
      await capture(prof, "prof-2-dylan");
      const sortent = await prof.evaluate(() => { const c = document.getElementById("regler-corps").getBoundingClientRect(); return [...document.querySelectorAll("#regler-corps select, #regler-corps label")].filter(n => { const r = n.getBoundingClientRect(); return r.width && (r.right > c.right + 1 || r.left < c.left - 1); }).length; });
      assert.equal(sortent, 0, `${format} : rien ne sort de la fenêtre`);
      await enregistrer();
      await ligneOnglet("15 minutes.*part du CM2.*Ceinture bleue · 6e.*autrement pour 1 élève");
      await capture(prof, "prof-3-onglet");
      let r = await s.reglages();
      assert.deepEqual(r.Emma, {minutes: 15, etage: 4, depart: 3});
      assert.deepEqual(r.Dylan, {minutes: 10, etage: 4, depart: 1});

      // 3. Emma : la verte, 15 minutes, quatre ceintures, une seule étoile à revoir.
      page = await ouvrirEleve("Emma", 4);
      e = await etatCarte(page);
      assert.deepEqual([e.ici, e.large, e.reviennent], ["Ceinture verte", true, 1], `${format} : Emma`);
      assert.match(e.bouton, /^Continuer · 15 minutes D'abord : 1 étoile à revoir/);
      assert.match(await page.locator("#carte-boites").innerText(), /1 étoile/);
      await capture(page, "eleve-1-emma");
      await page.locator("#carte-boites").click();
      assert.equal(await page.locator(`.bo-etoile[data-code="${violette}"]`).count(), 0, "la violette n'est pas dans Mes boîtes");
      assert.match(await page.locator("#app").innerText(), /dans tes boîtes sur \d+/);
      await page.context().close();
      page = await ouvrirEleve("Chloé", 4);
      assert.match((await etatCarte(page)).bouton, /^Commencer · 15 minutes/);
      const attendue = await page.locator(".ce-case.suivante").getAttribute("data-code");
      assert.equal(attendue, premiere(3), `${format} : la première étoile de la verte`);
      // Les ceintures d'avant restent ouvertes.
      await page.locator('.ce-onglet[aria-label^="Ceinture jaune"]').click();
      assert.equal((await etatCarte(page)).ici, "Ceinture jaune");
      await page.locator("#carte-continuer").click();
      await page.waitForFunction(() => document.getElementById("app").dataset.forme === "seance", null, {timeout: 10000});
      await capture(page, "eleve-2-chloe-commence");
      await page.context().close();
      page = await ouvrirEleve("Dylan", 4);
      e = await etatCarte(page);
      assert.equal(e.ici, "Ceinture jaune");
      assert.match(e.bouton, /^Commencer · 10 minutes/);
      await capture(page, "eleve-3-dylan");

      // 4. « Jusqu'à » le CM1 : le départ descend avec. La page de Dylan, restée
      //    ouverte, suit quand il y revient (une minute après au moins).
      await ouvrirRegler();
      await palier(2).check();
      assert.equal(await depart.inputValue(), "2", `${format} : le départ descend avec « Jusqu’à »`);
      await enregistrer();
      await ligneOnglet("part du CM1.*Ceinture orange");
      // Le panneau d'une étoile bleue est ouvert : elle n'est plus montrée, il se ferme.
      await page.locator('.ce-onglet[aria-label^="Ceinture bleue"]').click();
      await page.locator(".ce-case").first().click();
      assert.equal(await page.locator(".ce-panneau").count(), 1);
      await page.evaluate(() => { const vrai = Date.now; const plus = 61000; Date.now = () => vrai() + plus; document.dispatchEvent(new Event("visibilitychange")); });
      await page.waitForFunction(() => document.querySelectorAll(".ce-onglet").length === 2, null, {timeout: 10000});
      assert.equal(await page.locator(".ce-panneau").count(), 0, `${format} : le panneau de l'étoile fermée`);
      await page.context().close();

      // 5. La classe rendue au défaut : Dylan garde le sien ; puis « Comme la classe ».
      await ouvrirRegler();
      await palier(6).check();
      await depart.selectOption("1");
      await minutes(10).check();
      await enregistrer();
      await prof.waitForFunction(() => !/part d|autrement/.test(document.getElementById("qui-voit-etat").textContent), null, {timeout: 15000});
      r = await s.reglages();
      assert.deepEqual([r.Emma, r.Dylan], [{}, {minutes: 10, depart: 1}], `${format} : Dylan garde le sien`);
      await ouvrirRegler();
      await deplier();
      await prof.locator("#regler-corps .lien-rendre").click();
      await enregistrer();
      await prof.waitForTimeout(300);
      r = await s.reglages();
      assert.deepEqual(Object.values(r).filter(x => Object.keys(x).length), [], `${format} : plus rien d'écrit`);

      // 6. Le lien vers la série : l'appli, ces étoiles cochées.
      const lien = await prof.locator(".cv-projeter-serie").getAttribute("href");
      assert.match(lien, /\?prof=1&serie=(P1,C1|C1,P1)$/);
      await prof.locator(".cv-projeter-serie").scrollIntoViewIfNeeded();
      await capture(prof, "prof-4-projeter");
      page = await contexte();
      await page.goto(APPLI + new URL(lien).search);
      await page.waitForFunction(() => /2 étoiles/.test(document.body.innerText.replace(/\s+/g, " ")), null, {timeout: 15000});
      await page.context().close();
      // Sans code, et en mode professeur : tout.
      for (const fin of ["", "?prof=1"]) {
        page = await contexte();
        await page.goto(APPLI + fin);
        await page.waitForFunction(() => document.querySelectorAll(".ce-onglet").length === 6, null, {timeout: 15000});
        await page.context().close();
      }
      await prof.context().close();
      assert.deepEqual(erreurs, [], `${format} : aucune erreur de page`);
      bilan += 1;
    }
  } finally {
    await nav.close();
    pages.close();
    s.arreter();
  }
  console.log(`Réglages de Défi conversions : ${bilan} formats vérifiés.`);
})().catch(e => { console.error(e); process.exitCode = 1; });
