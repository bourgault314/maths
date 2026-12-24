// Défi calcul, lot « Autrement, élève par élève » (15/12/2026, étape 5 du
// plan, planche C-1 variante A, choix de Gwenaël) : la fenêtre « Régler
// Défi calcul » de la VRAIE page « Ma classe », sur une copie du VRAI serveur
// (PHP, SQLite), au téléphone (360 × 740, 390 × 664) et à l'ordinateur.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-autrement-par-eleve-ecrans.cjs
// Captures : SORTIE=<dossier> node tests/defi-calcul-autrement-par-eleve-ecrans.cjs
// Il faut php dans le PATH ; CHROMIUM_EXECUTABLE_PATH pour un Chrome à soi ;
// NAVIGATEUR=webkit pour Safari.
//
// Ce qui est vérifié, à chaque format, sans aucune erreur de page :
//   - Rania est déjà réglée autrement (jusqu'à la 6e) : sa ligne
//     « Rania · jusqu’à la 6e · Changer… », rien d'autre que
//     « + Régler un élève autrement… » ;
//   - toucher Dylan dans « + Régler un élève autrement… » ouvre SA ligne,
//     le focus sur sa ceinture de départ (lot du 24/12/2026) ; les onze ceintures, celle de la classe
//     marquée « (la classe) » ; jusqu'à la 4e puis 15 minutes : le résumé
//     le dit ; rien ne sort de la fenêtre ;
//   - Enregistrer, relire : Dylan et Rania sont là ; la ligne de l'onglet dit
//     « autrement pour 2 élèves » ;
//   - « Comme la classe » sur Dylan et Rania, Enregistrer, relire :
//     « Tous les élèves suivent la classe. ».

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

(async () => {
  if (!phpPresent()) { console.log("Lot « Autrement, élève par élève » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  if (SORTIE) fs.mkdirSync(SORTIE, {recursive: true});
  const s = await demarrer();
  const moteur = process.env.NAVIGATEUR === "webkit" ? playwright.webkit : playwright.chromium;
  const nav = await moteur.launch(process.env.NAVIGATEUR === "webkit" ? {} : {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  const rania = s.ids[PRENOMS.indexOf("Rania")];
  let bilan = 0;
  try {
    for (const [format, vp] of [["360", {width: 360, height: 740}], ["390", {width: 390, height: 664}], ["ordinateur", {width: 1366, height: 657}]]) {
      // Rania jusqu'à la 6e (réglée avant, comme le fait la vraie page).
      const j = await s.connexion();
      const r = await s.api({action: "eleves.reglages", eleve_id: rania, avant: {}, reglages: {"defi-calcul": {etage: 6}}, etages: 10}, j);
      assert.ok(!r.erreur, `Rania réglée : ${JSON.stringify(r)}`);
      const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
      await ctx.addInitScript(jeton => { sessionStorage.setItem("mathsgo-suivi-jeton", jeton); }, j);
      const page = await ctx.newPage();
      const erreurs = [];
      page.on("pageerror", e => erreurs.push(String(e)));
      await page.goto(s.url + "/prof/index.php");
      await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 21, null, {timeout: 30000});
      await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
      await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && !document.getElementById("regler-appli").hidden, null, {timeout: 30000});
      const capture = async nom => { if (SORTIE) await page.screenshot({path: path.join(SORTIE, `autrement-${format}-${nom}.png`)}); };
      const ouvrirRegler = async () => {
        await page.evaluate(() => document.getElementById("regler-appli").click());
        await page.waitForFunction(() => document.getElementById("regler").open && /Autrement pour quelques élèves/.test(document.getElementById("regler-corps").innerText), null, {timeout: 15000});
      };
      const enregistrer = async () => {
        await page.locator("#regler-enregistrer").click();
        // Fermée, puis vidée : l'événement « close » arrive après (WebKit le
        // fait attendre) ; rouvrir avant, il viderait la fenêtre rouverte.
        await page.waitForFunction(() => !document.getElementById("regler").open && document.getElementById("regler-corps").textContent === "", null, {timeout: 15000});
      };
      const texte = () => page.evaluate(() => document.getElementById("regler-corps").innerText.replace(/\s+/g, " "));
      // Après « Enregistrer », la page relit la classe et redessine : on
      // attend le texte voulu (WebKit est plus lent à le redessiner).
      const attendreTexte = async (motif, message) => {
        try { await page.waitForFunction(m => new RegExp(m).test(document.getElementById("regler-corps").innerText.replace(/\s+/g, " ")), motif.source, {timeout: 15000}); }
        catch (_) { /* l'assertion dit ce qui est écrit */ }
        assert.match(await texte(), motif, message);
      };
      const ligneDe = prenom => page.locator("#regler-corps .ligne-eleve", {has: page.locator(".quoi", {hasText: new RegExp(`^${prenom}$`)})});
      const sortent = () => page.evaluate(() => {
        const corps = document.getElementById("regler-corps").getBoundingClientRect();
        return [...document.querySelectorAll("#regler-corps .plus-ligne .choisir, #regler-corps .ligne-eleve select, #regler-corps .ligne-eleve .lien-rendre, #regler-corps .ligne-eleve label")]
          .filter(n => { const r = n.getBoundingClientRect(); return r.width && (r.right > corps.right + 1 || r.left < corps.left - 1); }).map(n => n.textContent.trim());
      });

      // 1. Rania, et rien d'autre.
      await ouvrirRegler();
      await attendreTexte(/Autrement pour quelques élèves Le choix de l’élève l’emporte sur celui de la classe\. Rania jusqu’à la 6e Changer… \+ Régler un élève autrement…$/, `${format} : la ligne de Rania`);
      await page.locator("#regler-corps .ajouter-eleve").scrollIntoViewIfNeeded();
      await capture("1-rania");

      // 2. Dylan : jusqu'à la 4e, 15 minutes.
      await page.locator("#regler-corps .ajouter-eleve > summary").click();
      assert.ok(!(await page.locator("#regler-corps .grille-prenoms .prenom", {hasText: /^Rania$/}).count()), `${format} : Rania n'est pas à ajouter`);
      await capture("2-ajouter");
      await page.locator("#regler-corps .grille-prenoms .prenom", {hasText: /^Dylan$/}).click();
      const dylan = ligneDe("Dylan");
      await dylan.waitFor();
      assert.equal(await dylan.evaluate(d => d.open), true, `${format} : la ligne de Dylan s'ouvre`);
      assert.equal((await dylan.locator(".qui").textContent()).trim(), "comme la classe");
      assert.match(await page.evaluate(() => (document.activeElement && document.activeElement.dataset.focus) || ""), /^depart-/, `${format} : le focus sur sa ceinture de départ`);
      const options = await dylan.locator('select[data-focus^="palier-"] option').allTextContents();
      assert.equal(options.length, 11, `${format} : les onze ceintures`);
      assert.deepEqual(options.filter(o => o.endsWith(" (la classe)")), ["noire, 2e dan · première spé (la classe)"], `${format} : la ceinture de la classe marquée`);
      await dylan.locator('select[data-focus^="palier-"]').selectOption("8");
      await page.waitForFunction(() => /jusqu’à la 4e/.test(document.getElementById("regler-corps").innerText));
      assert.equal((await ligneDe("Dylan").locator(".qui").textContent()).trim(), "jusqu’à la 4e");
      await ligneDe("Dylan").locator('input[type="radio"][value="15"]').check();
      await page.waitForFunction(() => /jusqu’à la 4e · 15 minutes/.test(document.getElementById("regler-corps").innerText));
      assert.deepEqual(await sortent(), [], `${format} : rien ne sort de la fenêtre`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, `${format} : rien ne sort sur le côté`);
      await ligneDe("Dylan").scrollIntoViewIfNeeded();
      await capture("3-dylan");

      // 3. Enregistré, relu.
      await enregistrer();
      assert.match(await page.evaluate(() => document.getElementById("qui-voit-etat").textContent), /autrement pour 2 élèves/, `${format} : la ligne de l’onglet`);
      await ouvrirRegler();
      await attendreTexte(/Dylan jusqu’à la 4e · 15 minutes Changer… Rania jusqu’à la 6e Changer… \+ Régler un élève autrement…$/, `${format} : relu`);
      assert.equal(await ligneDe("Dylan").evaluate(d => d.open), false, `${format} : relue, la ligne est fermée`);
      await capture("4-relu");

      // 4. Comme la classe.
      for (const prenom of ["Dylan", "Rania"]) {
        await ligneDe(prenom).locator("summary").click();
        await ligneDe(prenom).locator(".lien-rendre").click();
        await page.waitForFunction(p => ![...document.querySelectorAll("#regler-corps .ligne-eleve .quoi")].some(q => q.textContent === p), prenom);
      }
      assert.match(await texte(), /Tous les élèves suivent la classe\. \+ Régler un élève autrement…$/, `${format} : rendus à la classe`);
      await enregistrer();
      await ouvrirRegler();
      await attendreTexte(/Tous les élèves suivent la classe\. \+ Régler un élève autrement…$/, `${format} : relu, plus personne autrement`);
      await capture("5-personne");
      assert.deepEqual(erreurs, [], `${format} : aucune erreur de page`);
      await ctx.close();
      bilan += 1;
    }
  } finally {
    await nav.close();
    s.arreter();
  }
  console.log(`Lot « Autrement, élève par élève » : ${bilan} formats vérifiés (${process.env.NAVIGATEUR || "chromium"}).`);
})().catch(e => { console.error(e); process.exitCode = 1; });
