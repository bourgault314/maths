// Défi calcul, lot « outil de classe », mode « au tableau, réponse sur le
// cahier » (19/12/2026, planche C-v1, choix de Gwenaël) : dans « Je choisis
// les étoiles », « Projeter au tableau » ouvre la série de calculs en plein
// écran. Au navigateur, sur une copie du VRAI serveur (PHP, SQLite), avec les
// outils de la recette du lot 3.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-outil-de-classe.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit.
//
//   réglages   rien de coché : le bouton est éteint ; deux étoiles, 10 calculs ;
//   diaporama  sans minuteur : espace = la réponse, flèche droite = le calcul d'après,
//              flèche gauche, un numéro, « Voir l'aide de l'étoile » ;
//   corrigé    les dix calculs et leurs réponses ; « Une autre série » ;
//   minuteur   10 secondes : « Pause » tient le temps ; à la fin la réponse s'écrit seule ;
//   à la fin   « toutes à la fin » : à la fin du temps, le calcul d'après arrive seul ;
//   rien       pas un envoi au serveur pendant tout cela, rien d'ouvert pour les élèves.

"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const playwright = require("playwright");
const {CLASSE, CORE, SORTIE, WEBKIT, net, servirLeSite, demarrer, phpPresent} = require("./defi-calcul-lot-evaluation-ecrans.cjs");

(async () => {
  if (!phpPresent()) { console.log("Lot « outil de classe » : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  const site = await servirLeSite();
  const origine = `http://127.0.0.1:${site.address().port}`;
  const s = await demarrer(Object.fromEntries(Object.entries(CLASSE).map(([prenom, e]) => [prenom, e.parcours])), origine);
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const ligne4e = CORE.carte().lignes.find(l => l.etage === 8 && l.cles.length >= 2);
  const [E1, E2] = ligne4e.cles;
  try {
    const vp = {width: 1366, height: 768};
    const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2});
    await ctx.addInitScript(j => { sessionStorage.setItem("mathsgo-suivi-jeton", j); window.print = () => {}; }, await s.connexion());
    const page = await ctx.newPage();
    const erreurs = [];
    page.on("pageerror", e => erreurs.push(String(e)));
    await page.goto(s.url + "/prof/index.php");
    await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 4, null, {timeout: 60000});
    await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
    await page.waitForFunction(() => !document.getElementById("vue-appli").hidden && !document.getElementById("dc-eval").hidden, null, {timeout: 60000});
    await page.waitForTimeout(800);
    const carte = async () => net(await page.evaluate(() => document.getElementById("dc-eval").innerText));
    const tableau = async () => net(await page.evaluate(() => document.getElementById("dcp-tableau").innerText));
    const ouvert = () => page.evaluate(() => document.getElementById("dcp-tableau").open);
    const photo = async nom => { if (SORTIE) { await page.waitForTimeout(150); await page.screenshot({path: path.join(SORTIE, `outil-de-classe-${nom}.png`)}); } };
    const attendreTableau = async (motif, quoi, essais = 40) => {
      for (let i = 0; i < essais; i += 1) { if (motif.test(await tableau())) return; await page.waitForTimeout(250); }
      assert.fail(`au tableau : ${quoi} (« ${(await tableau()).slice(0, 400)} »)`);
    };

    // ----- réglages -----
    await page.evaluate(() => { const c = document.getElementById("dc-eval"); c.open = true; c.dispatchEvent(new Event("toggle")); });
    await page.waitForFunction(() => Boolean(document.getElementById("dcv-ouvrir-entrainement")), null, {timeout: 20000});
    assert.equal(await page.evaluate(() => Boolean(document.getElementById("dcp-projeter"))), false, "sans « Je choisis les étoiles », pas de bouton « Projeter au tableau »");
    await page.click('#dc-eval .dc-paliers-choix button[data-liste="choix"]');
    await page.waitForFunction(() => Boolean(document.getElementById("dcp-projeter")), null, {timeout: 10000});
    assert.equal(await page.evaluate(() => document.getElementById("dcp-projeter").disabled), true, "rien de coché : rien à projeter");
    await page.selectOption("#dcx-etage", "8");
    await page.click(`.dcx-ligne button[data-cle="${E1}"]`);
    await page.click(`.dcx-ligne button[data-cle="${E2}"]`);
    assert.match(await carte(), /Au tableau : .*par calcul · la réponse s’affiche/, "la ligne des réglages du tableau");
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#dcv-ouvrir-entrainement, #dcp-projeter, #dcv-ouvrir-officielle")].map(b => b.id)),
      ["dcp-projeter", "dcv-ouvrir-entrainement", "dcv-ouvrir-officielle"], "les trois boutons, côte à côte");
    assert.equal(await page.evaluate(() => document.getElementById("dcp-secondes").value), "20", "20 secondes par défaut");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), vp.width, "rien ne sort sur le côté");
    if (SORTIE) {
      await page.evaluate(() => { document.getElementById("dcp-projeter").scrollIntoView({block: "center"}); });
      await photo("1-reglages");
    }

    // Tout ce qui part vers le serveur à partir d'ici (rien ne doit partir pour projeter).
    const envois = [];
    // (Le signal de présence de la page, qui tient la session du professeur en vie, n'est pas la série : il ne porte ni calcul ni résultat.)
    page.on("request", r => { if (r.method() !== "GET" && !/"action":\s*"presence"/.test(r.postData() || "")) envois.push(`${r.url()} ${(r.postData() || "").slice(0, 120)}`); });

    // ----- diaporama, sans minuteur -----
    await page.selectOption("#dcp-secondes", "0");
    await page.click("#dcp-projeter");
    assert.equal(await ouvert(), true, "le tableau est ouvert");
    assert.match(await tableau(), /Calcul 1 sur 10 .*Sans minuteur/, "le premier calcul, sans minuteur");
    assert.equal(await page.evaluate(() => document.querySelectorAll("#dcp-calcul .dcp-case").length > 0), true, "une case à remplir");
    assert.equal(await page.evaluate(() => document.querySelectorAll("#dcp-tableau .dcp-rep, #dcp-tableau .dcp-rep-ligne").length), 0, "pas de réponse avant de la demander");
    assert.equal(await page.evaluate(() => document.querySelectorAll("#dcp-tableau .dcp-numeros button").length), 10, "dix numéros");
    assert.equal(await page.evaluate(() => { const d = document.getElementById("dcp-tableau").getBoundingClientRect(); return d.width === window.innerWidth && d.height === window.innerHeight; }), true, "en plein écran");
    assert.equal(await page.evaluate(() => document.getElementById("dcp-tableau").scrollHeight <= window.innerHeight + 1), true, "tout tient dans l'écran");
    await photo("2-calcul");
    await page.keyboard.press("Space");
    await attendreTableau(/La réponse .*Voir l’aide de l’étoile/, "la barre d'espace écrit la réponse");
    assert.equal(await page.evaluate(() => document.querySelectorAll("#dcp-tableau .dcp-rep, #dcp-tableau .dcp-rep-ligne").length), 1, "la réponse est écrite");
    assert.match(await page.evaluate(() => document.querySelector("#dcp-tableau .dcp-rep, #dcp-tableau .dcp-rep-ligne").textContent), /\S/, "une vraie réponse");
    const aide = await page.evaluate(() => { const a = document.getElementById("dcp-aide"); return {href: a.href, target: a.target}; });
    assert.match(aide.href, /prof=1/, "l'aide ouvre l'étoile en mode professeur");
    assert.equal(aide.target, "_blank", "dans un autre onglet");
    await photo("3-reponse");
    await page.keyboard.press("ArrowRight");
    await attendreTableau(/Calcul 2 sur 10/, "la flèche droite passe au calcul d'après");
    await page.keyboard.press("ArrowLeft");
    await attendreTableau(/Calcul 1 sur 10/, "la flèche gauche revient");
    await page.click('#dcp-tableau .dcp-numeros button:nth-child(9)');
    await attendreTableau(/Calcul 9 sur 10/, "un numéro mène à son calcul");
    await page.click("#dcp-suivant");
    await attendreTableau(/Calcul 10 sur 10 .*Le corrigé ›/, "le dernier calcul annonce le corrigé");

    // ----- corrigé -----
    await page.click("#dcp-suivant");
    await attendreTableau(/^Le corrigé /, "le corrigé");
    assert.equal(await page.evaluate(() => document.querySelectorAll("#dcp-corrige li").length), 10, "dix lignes");
    assert.equal(await page.evaluate(() => [...document.querySelectorAll("#dcp-corrige li")].every(li => li.querySelector(".dcp-rep, .dcp-rep-ligne"))), true, "chaque ligne a sa réponse");
    assert.equal(await page.evaluate(() => document.getElementById("dcp-tableau").scrollHeight <= window.innerHeight + 1), true, "le corrigé tient dans l'écran");
    await photo("4-corrige");
    const avant = await page.evaluate(() => document.getElementById("dcp-corrige").textContent);
    await page.click("#dcp-autre");
    await attendreTableau(/Calcul 1 sur 10/, "une autre série repart du premier calcul");
    await page.click('#dcp-tableau .dcp-numeros button:nth-child(10)');
    await page.click("#dcp-suivant");
    await attendreTableau(/^Le corrigé /, "le corrigé de l'autre série");
    assert.notEqual(await page.evaluate(() => document.getElementById("dcp-corrige").textContent), avant, "d'autres calculs");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.getElementById("dcp-tableau").open, null, {timeout: 5000});
    // (L'événement « close » arrive APRÈS que la boîte s'est fermée : on
    // l'attend, sinon la recette rougit au hasard quand la machine est chargée.)
    await page.waitForFunction(() => document.getElementById("dcp-tableau").childElementCount === 0, null, {timeout: 5000}).catch(() => {});
    assert.equal(await page.evaluate(() => document.getElementById("dcp-tableau").childElementCount), 0, "fermé : plus rien dans le tableau");

    // ----- minuteur : 10 secondes, la réponse après chaque calcul -----
    await page.selectOption("#dcp-secondes", "10");
    await page.click("#dcp-projeter");
    await attendreTableau(/Calcul 1 sur 10 .*(10|9) secondes/, "le minuteur est parti");
    await page.click("#dcp-pause");
    const pause = await tableau();
    assert.match(pause, /En pause · \d+ secondes?/, "en pause");
    await page.waitForTimeout(2200);
    assert.equal(await tableau(), pause, "en pause, le temps ne bouge pas");
    await page.keyboard.press("p");
    await attendreTableau(/Le temps est fini .*Voir l’aide de l’étoile/, "à la fin du temps, la réponse s'écrit seule", 60);
    assert.match(await tableau(), /Calcul 1 sur 10/, "et le tableau attend le professeur");
    await page.click("#dcp-quitter");
    assert.equal(await ouvert(), false, "« Quitter le tableau » ferme");

    // ----- toutes les réponses à la fin -----
    await page.selectOption("#dcp-quand", "fin");
    await page.click("#dcp-projeter");
    await attendreTableau(/Calcul 1 sur 10/, "le premier calcul");
    assert.equal(await page.evaluate(() => Boolean(document.getElementById("dcp-reponse"))), false, "pas de bouton « Réponse »");
    await attendreTableau(/Calcul 2 sur 10/, "à la fin du temps, le calcul d'après arrive seul", 60);
    assert.equal(await page.evaluate(() => document.querySelectorAll("#dcp-tableau .dcp-rep, #dcp-tableau .dcp-rep-ligne").length), 0, "toujours pas de réponse");
    await page.keyboard.press("Space");
    await attendreTableau(/Calcul 3 sur 10/, "la barre d'espace avance sans montrer la réponse");
    await page.click("#dcp-quitter");

    // ----- rien d'enregistré -----
    assert.deepEqual(envois, [], "projeter n'envoie rien au serveur");
    assert.equal(s.lire("SELECT COUNT(*) AS n FROM evaluations_calcul")[0].n, 0, "aucune évaluation ouverte");
    assert.match(await carte(), /2 étoiles cochées/, "les étoiles restent cochées pour la suite");
    assert.deepEqual(erreurs, [], "aucune erreur de page");
    console.log(`Lot « outil de classe » (${WEBKIT ? "Safari" : "Chrome"}) : le tableau projeté est vert — réglages, diaporama, réponse, aide, corrigé, minuteur, pause, réponses à la fin, rien d'enregistré.`);
  } finally {
    await nav.close();
    s.arreter();
    site.close();
  }
})().catch(erreur => { console.error(erreur); process.exitCode = 1; });
