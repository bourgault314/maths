// Défi calcul, lot « petites réparations » (23/12/2026) : la carte
// « Évaluation » du professeur quand le serveur tombe en panne, puis quand il
// refuse. Mineurs notés par Codex au lot 4 de l'évaluation :
//  - une panne (500) à la première lecture n'était jamais réessayée ;
//  - le message d'un refus restait affiché après le droit rendu.
// Le vrai serveur (PHP, SQLite), Chrome et Safari.
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-petites-reparations-prof-ecrans.cjs
//   NAVIGATEUR=webkit node tests/defi-calcul-lot-petites-reparations-prof-ecrans.cjs
const assert = require("node:assert/strict");
const playwright = require("playwright");
const {WEBKIT, CLASSE, demarrer, servirLeSite, phpPresent} = require("./defi-calcul-lot-evaluation-ecrans.cjs");

(async () => {
  if (!phpPresent()) { console.log("Lot « petites réparations » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const site = await servirLeSite();
  const s = await demarrer(Object.fromEntries(Object.entries(CLASSE).map(([prenom, e]) => [prenom, e.parcours])), `http://127.0.0.1:${site.address().port}`);
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  try {
    const ctx = await nav.newContext({viewport: {width: 1366, height: 657}});
    await ctx.addInitScript(j => sessionStorage.setItem("mathsgo-suivi-jeton", j), await s.connexion());
    const page = await ctx.newPage();
    const erreurs = [];
    page.on("pageerror", e => erreurs.push(String(e)));
    // Ce que le serveur répond à la lecture de l'état : null, il marche.
    let panne = null, lectures = 0;
    await page.route("**/api/prof.php", async r => {
      let action = "";
      try { action = JSON.parse(r.request().postData() || "{}").action || ""; } catch (_) { /* pas du JSON */ }
      if (action !== "evalcalcul.etat") { await r.continue(); return; }
      lectures += 1;
      if (panne) await r.fulfill({status: panne, contentType: "application/json", body: JSON.stringify({erreur: panne === 500 ? "Le serveur a eu un problème." : "Cette classe n’est plus à toi."})});
      else await r.continue();
    });
    await page.goto(s.url + "/prof/index.php");
    await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 4, null, {timeout: 60000});
    const message = () => page.evaluate(() => { const m = document.getElementById("message-dc-eval"); return m.hidden ? "" : m.textContent; });
    const attendre = async (vrai, quoi, tours = 40) => {
      for (let i = 0; i < tours; i += 1) { if (await vrai()) return; await page.waitForTimeout(400); }
      assert.fail(`${quoi} (message : « ${await message()} », ${lectures} lecture(s))`);
    };
    const ouvrir = oui => page.evaluate(o => { document.getElementById("dc-eval").open = o; }, oui);

    // 1. Une panne à l'arrivée : elle se dit, et la carte réessaie toute seule.
    panne = 500;
    await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
    await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && !document.getElementById("dc-eval").hidden, null, {timeout: 60000});
    await ouvrir(true);
    await attendre(async () => (await message()) === "Le serveur a eu un problème.", "la panne est dite");
    const avant = lectures;
    await attendre(async () => lectures > avant, "la carte réessaie sans qu'on touche à rien");
    panne = null;
    await attendre(async () => (await message()) === "", "le serveur revenu, le message s'en va tout seul");

    // 2. Un refus : dit, pas réessayé ; le droit rendu, le message s'en va à la lecture suivante.
    await ouvrir(false);
    await page.waitForTimeout(300);
    panne = 403;
    await ouvrir(true);
    await attendre(async () => (await message()) === "Cette classe n’est plus à toi.", "le refus est dit");
    const refusees = lectures;
    await page.waitForTimeout(9500);
    assert.equal(lectures, refusees, "un refus n'est pas réessayé en boucle");
    panne = null;
    await ouvrir(false);
    await page.waitForTimeout(300);
    await ouvrir(true);
    await attendre(async () => (await message()) === "", "le droit rendu, le message du refus s'en va");
    assert.deepEqual(erreurs, []);
    console.log(`Lot « petites réparations », la carte Évaluation du professeur : panne réessayée, messages effacés (${WEBKIT ? "Safari" : "Chrome"}).`);
  } finally {
    await nav.close();
    s.arreter();
    site.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
