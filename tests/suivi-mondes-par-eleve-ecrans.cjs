"use strict";
// Recette d'écran (26/12/2026) : « Régler SPLAT! » quand la classe n'a pas
// SPLAT! — les mondes de chaque élève, sur la VRAIE page « Ma classe » et une
// copie du VRAI serveur (PHP, SQLite), au téléphone et à l'ordinateur.
// Vérifié : Marie garde « mondes 5 et 6 » sans être touchée ; Adrien reçoit
// les mondes 1 et 2 ; le serveur les range, l'élève les reçoit ; rien ne sort
// de la fenêtre.
//   [SORTIE=<dossier d'images>] node tests/suivi-mondes-par-eleve-ecrans.cjs
const assert = require("node:assert/strict"), cp = require("node:child_process"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const {chromium} = require("playwright");
const SORTIE = process.env.SORTIE || "", PRENOMS = ["Adèle", "Adrien", "Axelle", "Inès", "Mahé", "Marie", "Shïma"];

async function demarrer() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-mondes-"));
  fs.cpSync(path.join(__dirname, "../_serveur/public"), dossier, {recursive: true});
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${path.join(dossier, "test.sqlite").replace(/\\/g, "/")}'], 'origines' => ['https://mathsgo.re'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG'];\n`);
  const port = await new Promise(r => { const t = require("node:net").createServer(); t.listen(0, "127.0.0.1", () => { const n = t.address().port; t.close(() => r(n)); }); });
  const php = cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], {stdio: "ignore"}), url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i += 1) { try { await fetch(url + "/api/eleve.php", {method: "POST", body: "{}"}); break; } catch (_) { await new Promise(r => setTimeout(r, 100)); } }
  const api = async (corps, jeton) => (await fetch(url + "/api/prof.php", {method: "POST", headers: Object.assign({"Content-Type": "application/json"}, jeton ? {Authorization: `Bearer ${jeton}`} : {}), body: JSON.stringify(corps)})).json();
  await fetch(url + "/installer.php", {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({jeton: "JETON-DE-TEST-ASSEZ-LONG", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})});
  const connexion = async () => (await api({action: "connexion", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026"})).jeton;
  return {url, api, connexion, arreter: () => { php.kill(); }};
}

(async () => {
  if (cp.spawnSync("php", ["-v"]).status !== 0) { console.log("PHP absent : recette non jouée."); return; }
  if (SORTIE) fs.mkdirSync(SORTIE, {recursive: true});
  const nav = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  try {
    for (const [format, viewport] of [["320", {width: 320, height: 640}], ["390", {width: 390, height: 740}], ["ordinateur", {width: 1366, height: 700}]]) {
      const s = await demarrer();
      try {
      const jeton = await s.connexion();
      const classe = (await s.api({action: "classes.creer", libelle: `cours ${format}`, applis: ["defi-tables"]}, jeton)).id;
      const {eleves} = await s.api({action: "eleves.ajouter", classe_id: classe, nombre: PRENOMS.length}, jeton);
      for (const [i, prenom] of PRENOMS.entries()) await s.api({action: "eleves.nommer", eleve_id: eleves[i].id, prenom, initiale: ""}, jeton);
      const rangs = async () => Object.fromEntries((await s.api({action: "tableau", classe_id: classe, appli: "splat"}, jeton)).eleves.map(e => [e.prenom, e]));
      const marie = eleves[5].id;
      assert.ok((await s.api({action: "eleves.acces", eleve_id: marie, avant: {}, ajouts: {splat: {mondes: [5, 6]}}}, jeton)).ok);
      const ctx = await nav.newContext({viewport, deviceScaleFactor: 2, hasTouch: format !== "ordinateur"});
      await ctx.addInitScript(j => sessionStorage.setItem("mathsgo-suivi-jeton", j), jeton);
      const page = await ctx.newPage(), erreurs = [];
      page.on("pageerror", e => erreurs.push(String(e)));
      await page.goto(s.url + "/prof/index.php");
      await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 7, null, {timeout: 20000});
      await page.evaluate(() => document.querySelector('#choix-appli [data-appli="splat"]').click());
      await page.waitForFunction(() => !document.getElementById("regler-appli").hidden && /Marie/.test(document.getElementById("qui-voit-etat").textContent), null, {timeout: 20000});
      await page.evaluate(() => document.getElementById("regler-appli").click());
      const bloc = nom => page.locator(".eleve-choix", {has: page.locator(".mots", {hasText: new RegExp(`^${nom}$`)})});
      const mondes = nom => bloc(nom).locator("[data-liste=mondes]").evaluateAll(t => t.filter(c => c.checked).map(c => Number(c.dataset.numero)));
      await bloc("Marie").waitFor();
      assert.deepEqual(await mondes("Marie"), [5, 6]);
      assert.equal(await bloc("Adrien").locator(".rangees-choix").isVisible(), false);
      await bloc("Adrien").locator(".case-a-cocher input").check();
      for (const n of [3, 4, 5, 6]) await bloc("Adrien").locator(`[data-numero="${n}"]`).click();
      await bloc("Inès").locator(".case-a-cocher input").check();
      const dehors = await page.evaluate(() => { const c = document.getElementById("regler-corps").getBoundingClientRect(); return [...document.querySelectorAll(".puce-choix")].filter(n => { const r = n.getBoundingClientRect(); return r.width && (r.right > c.right || r.left < c.left); }).length; });
      assert.equal(dehors, 0, `${format} : une puce sort de la fenêtre`);
      if (SORTIE) await page.screenshot({path: path.join(SORTIE, `mondes-${format}.png`)});
      await page.locator("#regler-enregistrer").click();
      await page.waitForFunction(() => !document.getElementById("regler").open, null, {timeout: 15000});
      const apres = await rangs();
      assert.deepEqual(apres.Marie.ajouts, {splat: {mondes: [5, 6]}}, "Marie n'a pas bougé");
      assert.deepEqual(apres.Adrien.ajouts, {splat: {mondes: [1, 2]}});
      assert.deepEqual(apres["Inès"].ajouts, {splat: {}});
      assert.deepEqual(apres.Adrien.acces.reglages.splat, {mondes: [1, 2]}, "ce que voit Adrien");
      assert.deepEqual(erreurs, []);
      await ctx.close();
      console.log(`✓ ${format}`);
      } finally { s.arreter(); }
    }
  } finally { await nav.close(); }
})().catch(e => { console.error(e); process.exit(1); });
