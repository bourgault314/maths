// Défi calcul, lot « ceinture de départ » (24/12/2026, planche validée par
// Gwenaël) : la fenêtre « Régler Défi calcul » de la VRAIE page « Ma
// classe », sur une copie du VRAI serveur (PHP, SQLite), puis la VRAIE page
// de l'élève, qui lit ce que ce serveur lui rend.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-ceinture-de-depart-ecrans.cjs
// SORTIE=<dossier> pour les captures ; NAVIGATEUR=webkit pour Safari ; il
// faut php dans le PATH.
//
// Ce qui est vérifié, à chaque format, sans aucune erreur de page :
//   - sans réglage, la liste dit le CP, et l'élève commence au CP ;
//   - « CM1 » pour la classe, « CE1 » pour Dylan, Enregistrer, relire : tout
//     est là ; la ligne de l'onglet le dit ;
//   - Emma (la classe) : sa carte s'ouvre au CM1, les ceintures d'avant se
//     touchent toujours, « Commencer » pose un calcul du CM1 ; Dylan : CE1 ;
//   - « Jusqu'à » plus bas que le départ : le départ descend avec ;
//   - la classe rejoint le réglage de Dylan puis repart : il garde le sien ;
//   - « Comme la classe », puis le CP : plus rien d'écrit.

"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.join(__dirname, "..");
const SORTIE = process.env.SORTIE || "";
const PRENOMS = ["Anaïs", "Brice", "Chloé", "Dylan", "Emma", "Farid", "Gaël", "Hina", "Ilan", "Jade", "Kenzo", "Léa", "Maël", "Nina", "Océane", "Paul", "Rania", "Sacha", "Théo", "Ugo", "Valentin"];

async function demarrer() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-autrement-"));
  fs.cpSync(path.join(RACINE, "_serveur/public"), dossier, {recursive: true});
  const base = path.join(dossier, "test.sqlite").replace(/\\/g, "/");
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${base}'], 'origines' => ['https://mathsgo.re'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG', 'records_depuis' => '2026-01-01T00:00:00.000000Z'];\n`);
  const port = await new Promise(resolve => { const t = require("node:net").createServer(); t.listen(0, "127.0.0.1", () => { const n = t.address().port; t.close(() => resolve(n)); }); });
  const php = cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], {stdio: "ignore"});
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i += 1) { try { await fetch(url + "/api/eleve.php", {method: "POST", body: "{}"}); break; } catch (_) { await new Promise(r => setTimeout(r, 200)); } }
  const api = async (corps, jeton) => (await (await fetch(url + "/api/prof.php", {method: "POST", headers: Object.assign({"Content-Type": "application/json"}, jeton ? {Authorization: `Bearer ${jeton}`} : {}), body: JSON.stringify(corps)})).json());
  const installe = await fetch(url + "/installer.php", {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({jeton: "JETON-DE-TEST-ASSEZ-LONG", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})});
  assert.match(await installe.text(), /Compte créé/, "le serveur de test s’installe");
  const connexion = async () => (await api({action: "connexion", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})).jeton;
  const jeton = await connexion();
  assert.ok(jeton, "le serveur de test est installé");
  const classe = (await api({action: "classes.creer", libelle: "3e B", applis: ["defi-calcul"]}, jeton)).id;
  await api({action: "eleves.ajouter", classe_id: classe, nombre: PRENOMS.length}, jeton);
  const lus = ((await api({action: "tableau", classe_id: classe, appli: "defi-calcul"}, jeton)).eleves || []).sort((a, b) => a.id - b.id);
  for (let i = 0; i < PRENOMS.length; i += 1) await api({action: "eleves.nommer", eleve_id: lus[i].id, prenom: PRENOMS[i], initiale: ""}, jeton);
  return {url, connexion, api, classe, ids: lus.map(e => e.id), arreter: () => php.kill()};
}

function phpPresent() {
  try { return cp.spawnSync("php", ["-v"], {encoding: "utf8"}).status === 0; } catch (_) { return false; }
}

function servirPages() {
  const types = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
  const serveur = require("node:http").createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": types[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}

(async () => {
  if (!phpPresent()) { console.log("Lot « ceinture de départ » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  if (SORTIE) fs.mkdirSync(SORTIE, {recursive: true});
  const s = await demarrer();
  const pages = await servirPages();
  const moteur = process.env.NAVIGATEUR === "webkit" ? playwright.webkit : playwright.chromium;
  const nav = await moteur.launch(process.env.NAVIGATEUR === "webkit" ? {} : {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  let bilan = 0;
  try {
    const jeton = await s.connexion();
    const lus = (await s.api({action: "tableau", classe_id: s.classe, appli: "defi-calcul"}, jeton)).eleves || [];
    const codeDe = prenom => { const e = lus.find(x => x.id === s.ids[PRENOMS.indexOf(prenom)]); assert.ok(e && e.code, `le code de ${prenom}`); return e.code; };

    // La page de l'élève, avec son code, devant le vrai serveur.
    const jouer = async (prenom, format, vp, classeAttendue, etage) => {
      const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2, reducedMotion: "reduce"});
      const page = await ctx.newPage();
      const erreurs = [];
      page.on("pageerror", e => erreurs.push(String(e)));
      await page.addInitScript(code => { sessionStorage.setItem("mathsgo-suivi-code", code); }, codeDe(prenom));
      await page.route("https://suivi.mathsgo.re/**", async route => {
        const r = route.request();
        const rep = await fetch(s.url + new URL(r.url()).pathname, {method: "POST", headers: {"Content-Type": "application/json", Origin: "https://mathsgo.re"}, body: r.postData() || "{}"});
        await route.fulfill({status: rep.status, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: await rep.text()});
      });
      await page.goto(`http://127.0.0.1:${pages.address().port}/outils/calcul_mental/defi_calcul_modules.html?test`);
      await page.waitForFunction(p => document.body.innerText.includes(p), prenom, {timeout: 30000});
      await page.waitForFunction(c => new RegExp(`${c} · 0 étoile sur`).test(document.body.innerText.replace(/\s+/g, " ")), classeAttendue, {timeout: 15000});
      if (SORTIE) await page.screenshot({path: path.join(SORTIE, `eleve-${format}-${prenom}-${etage}-carte.png`)});
      // Les ceintures d'avant : toutes là, et elles s'ouvrent.
      if (etage > 1) {
        await page.locator('button[aria-label*="(CP)"]').first().click();
        await page.waitForFunction(() => /Le CP · 0 étoile sur/.test(document.body.innerText.replace(/\s+/g, " ")), null, {timeout: 10000});
      }
      await page.getByRole("button", {name: /^Commencer/}).first().click();
      await page.waitForFunction(() => { const e = document.getElementById("expression"); return e && e.getClientRects().length && e.innerText.trim(); }, null, {timeout: 15000});
      const pose = await page.evaluate(() => {
        const etape = window.__MATHSGO_DEFI_CALCUL_TEST__.etape();
        const carte = window.MATHSGO_DEFI_CALCUL_MON_PARCOURS.carteEleve(null, window.MATHSGO_DEFI_CALCUL_CORE.carte());
        const e = carte.etages.find(x => x.lignes.some(l => l.etoiles.some(y => y.module === etape.module && y.niveau === etape.niveau)));
        return e && e.etage;
      });
      assert.equal(pose, etage, `${format}, ${prenom} : « Commencer » pose un calcul de sa ceinture de départ`);
      if (SORTIE) await page.screenshot({path: path.join(SORTIE, `eleve-${format}-${prenom}-${etage}-commencer.png`)});
      assert.deepEqual(erreurs, [], `${format}, ${prenom} : aucune erreur de page`);
      await ctx.close();
    };

    for (const [format, vp] of [["360", {width: 360, height: 740}], ["390", {width: 390, height: 664}], ["ordinateur", {width: 1366, height: 657}]]) {
      if (!bilan) await jouer("Gaël", format, vp, "Le CP", 1);
      const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
      await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); }, await s.connexion());
      const page = await ctx.newPage();
      const erreurs = [];
      page.on("pageerror", e => erreurs.push(String(e)));
      await page.goto(s.url + "/prof/index.php");
      await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 21, null, {timeout: 30000});
      await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
      await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && !document.getElementById("regler-appli").hidden, null, {timeout: 30000});
      const capture = async nom => { if (SORTIE) await page.screenshot({path: path.join(SORTIE, `prof-${format}-${nom}.png`)}); };
      const ouvrirRegler = async () => {
        await page.evaluate(() => document.getElementById("regler-appli").click());
        await page.waitForFunction(() => document.getElementById("regler").open && document.querySelector('[data-focus="depart"]'), null, {timeout: 15000});
      };
      const enregistrer = async () => {
        await page.locator("#regler-enregistrer").click();
        await page.waitForFunction(() => !document.getElementById("regler").open && document.getElementById("regler-corps").textContent === "", null, {timeout: 15000});
      };
      const depart = page.locator('[data-focus="depart"]');
      const texte = () => page.evaluate(() => document.getElementById("regler-corps").innerText.replace(/\s+/g, " "));
      const attendreEtat = motif => page.waitForFunction(m => new RegExp(m).test(document.getElementById("qui-voit-etat").textContent), motif, {timeout: 15000});
      const reglages = async () => (await s.api({action: "tableau", classe_id: s.classe, appli: "defi-calcul"}, await s.connexion())).eleves
        .reduce((o, e) => { o[PRENOMS[s.ids.indexOf(e.id)]] = (e.acces.reglages["defi-calcul"] || {}).depart || 0; return o; }, {});

      // 1. Le CP, comme avant.
      await ouvrirRegler();
      assert.equal(await depart.inputValue(), "1", `${format} : le CP de base`);
      assert.match(await texte(), /partent du CP, puis montent\./);
      await capture("1-cp");

      // 2. Le CM1 pour la classe, le CE1 pour Dylan.
      await depart.selectOption("4");
      assert.match(await texte(), /partent du CM1, puis montent\. Les ceintures d’avant restent ouvertes/);
      assert.equal(await page.evaluate(() => document.activeElement.dataset.focus), "depart", `${format} : le focus reste`);
      await capture("2-cm1");
      await page.locator("#regler-corps .ajouter-eleve > summary").click();
      await page.locator("#regler-corps .grille-prenoms .prenom", {hasText: /^Dylan$/}).click();
      const sien = page.locator('#regler-corps select[data-focus^="depart-"]');
      assert.match((await sien.locator("option").allTextContents()).join("|"), /orange · CM1 \(la classe\)/);
      await sien.selectOption("2");
      assert.match(await texte(), /Dylan part du CE1 Changer…/);
      const sortent = await page.evaluate(() => {
        const cadre = document.getElementById("regler-corps").getBoundingClientRect();
        return [...document.querySelectorAll("#regler-corps select")].filter(n => { const r = n.getBoundingClientRect(); return r.right > cadre.right + 1 || r.left < cadre.left - 1; }).length;
      });
      assert.equal(sortent, 0, `${format} : rien ne sort de la fenêtre`);
      await page.locator("#regler-corps .ligne-eleve").scrollIntoViewIfNeeded();
      await capture("3-dylan");
      await enregistrer();
      await attendreEtat("part du CM1.*autrement pour 1 élève");
      await capture("4-onglet");
      let r = await reglages();
      assert.equal(r.Dylan, 2);
      assert.equal(r.Emma, 4);
      await ouvrirRegler();
      assert.equal(await depart.inputValue(), "4", `${format} : relu`);
      assert.match(await texte(), /Dylan part du CE1 Changer…/, `${format} : Dylan relu`);

      // 3. Les élèves.
      if (format !== "390") {
        await jouer("Emma", format, vp, "Le CM1", 4);
        await jouer("Dylan", format, vp, "Le CE1", 2);
      }

      // 4. « Jusqu'à » le CE2 : le départ descend avec, sans aller plus haut.
      await page.locator('input[name="regler-defi-calcul-palier"][value="3"]').check();
      assert.equal(await depart.inputValue(), "3", `${format} : le départ descend avec « Jusqu’à »`);
      assert.equal(await depart.locator("option").count(), 3);
      await page.locator('input[name="regler-defi-calcul-palier"][value="11"]').check();

      // 5. La classe rejoint le CE1 de Dylan, puis repart au CM1 : il garde son
      //    CE1 (relecture Codex, point 1).
      await depart.selectOption("2");
      assert.match(await texte(), /Dylan part du CE1 Changer…/, `${format} : Dylan reste montré`);
      await enregistrer();
      await attendreEtat("part du CE1");
      await ouvrirRegler();
      assert.match(await texte(), /Dylan part du CE1 Changer…/, `${format} : Dylan garde son réglage`);
      await depart.selectOption("4");
      await enregistrer();
      await attendreEtat("part du CM1.*autrement pour 1 élève");
      r = await reglages();
      assert.equal(r.Dylan, 2, `${format} : la classe repartie, Dylan est resté au CE1`);
      assert.equal(r.Emma, 4);

      // 6. Dylan au CM2, puis « jusqu'au CE2 » : son départ descend avec, et
      //    ne remonte pas tout seul (point 3).
      await ouvrirRegler();
      await page.locator("#regler-corps .ligne-eleve summary").click();
      // (« toggle » arrive juste après le clic : la page note la ligne ouverte.)
      await page.evaluate(() => new Promise(suite => setTimeout(suite, 60)));
      await sien.selectOption("5");
      await page.locator('#regler-corps select[data-focus^="palier-"]').selectOption("3");
      assert.equal(await sien.inputValue(), "3");
      await enregistrer();
      await page.waitForFunction(() => /autrement pour 1 élève/.test(document.getElementById("qui-voit-etat").textContent), null, {timeout: 15000});
      assert.equal((await reglages()).Dylan, 3, `${format} : le départ enregistré ne dépasse pas sa dernière ceinture`);

      // 7. Dylan rendu à la classe, la classe rendue au CP : rien d'écrit.
      await ouvrirRegler();
      await page.locator("#regler-corps .ligne-eleve summary").click();
      // (« toggle » arrive juste après le clic : la page note la ligne ouverte.)
      await page.evaluate(() => new Promise(suite => setTimeout(suite, 60)));
      await page.locator("#regler-corps .lien-rendre").click();
      await depart.selectOption("1");
      await enregistrer();
      await page.waitForFunction(() => !/part d|autrement/.test(document.getElementById("qui-voit-etat").textContent), null, {timeout: 15000});
      r = await reglages();
      assert.deepEqual(Object.values(r).filter(Boolean), [], `${format} : plus rien d’écrit`);
      assert.deepEqual(erreurs, [], `${format} : aucune erreur de page`);
      await ctx.close();
      bilan += 1;
    }
  } finally {
    await nav.close();
    pages.close();
    s.arreter();
  }
  console.log(`Lot « ceinture de départ » : ${bilan} formats vérifiés (${process.env.NAVIGATEUR || "chromium"}).`);
})().catch(e => { console.error(e); process.exitCode = 1; });
