// Les menus de l'espace prof (24/12/2026, version 4 choisie par Gwenaël) sur la VRAIE page et une copie du VRAI
// serveur (PHP, SQLite), au téléphone, à la tablette et à l'ordinateur : la colonne de gauche (un menu qui s'ouvre
// en dessous de 1000 px), la page « Applis » et la page « Séries et évaluations ».
//
//   node tests/suivi-menus-espace-prof-ecrans.cjs
//   NAVIGATEUR=webkit node tests/suivi-menus-espace-prof-ecrans.cjs      (Safari)
// Captures : SORTIE=<dossier>. Il faut php dans le PATH ; CHROMIUM_EXECUTABLE_PATH pour un Chrome à soi.
//
// Ce qui est vérifié, sans aucune erreur de page :
//   - chaque ligne de la colonne ouvre sa page, son titre est écrit, elle seule est choisie, rien ne dépasse en
//     largeur ; au téléphone, le menu se referme dès qu'on a choisi, au voile et avec Échap ;
//   - « Applis » : l'interrupteur ouvre et ferme pour de vrai (relu sur le serveur) sans toucher aux réglages ;
//     « Annuler » ne change rien ; la dernière appli ne se ferme pas ; « Régler » ouvre sa fenêtre sur place ;
//   - « Séries et évaluations » se vide quand on la quitte, et reste ouverte en changeant de classe ;
//   - un collègue ne voit ni interrupteur ni « Régler », et en lecture seule ni Élèves, ni Réglages, ni direct ;
//   - se déconnecter ne laisse aucun prénom.

"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const playwright = require("playwright");
const {WEBKIT, CLASSE, demarrer, phpPresent} = require("./defi-calcul-lot-evaluation-ecrans.cjs");

const SORTIE = process.env.SORTIE || "";
const FORMATS = [["telephone", {width: 390, height: 664}], ["petit", {width: 320, height: 568}], ["tablette", {width: 1024, height: 768}],
  ["tablette-debout", {width: 768, height: 1024}], ["ordinateur", {width: 1366, height: 657}]];
const LIGNES = [["#onglet-classe", "La classe"], ["#onglet-applis", "Applis"], ['#choix-appli [data-appli="defi-calcul"]', "Défi calcul"],
  ["#onglet-series", "Séries et évaluations"], ["#onglet-eleves", "Élèves"], ["#onglet-reglages", "Réglages"]];

async function preparer(s) {
  s.autre = (await s.api({action: "classes.creer", libelle: "Troisième groupe de remédiation", applis: ["splat"]}, s.jeton)).id;
  await s.api({action: "eleves.ajouter", classe_id: s.autre, nombre: 2}, s.jeton);
  s.jetons = {proprietaire: s.connexion};
  for (const droit of ["lecture", "ecriture"]) {
    const compte = await s.api({action: "profs.ajouter", identifiant: droit}, s.jeton);
    const provisoire = (await s.api({action: "connexion", identifiant: droit, motdepasse: compte.motdepasse})).jeton;
    await s.api({action: "profs.motdepasse", ancien: compte.motdepasse, nouveau: "motdepasse-de-test-2026"}, provisoire);
    await s.api({action: "partages.ajouter", classe_id: s.classe, prof_id: compte.id, droit}, s.jeton);
    s.jetons[droit] = async () => (await s.api({action: "connexion", identifiant: droit, motdepasse: "motdepasse-de-test-2026"})).jeton;
  }
}

async function ouvrir(nav, s, vp, droit = "proprietaire") {
  const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2, locale: "fr-FR", timezoneId: "Indian/Reunion", reducedMotion: "reduce"});
  await ctx.addInitScript(({jeton, classe}) => {
    if (sessionStorage.getItem("deja")) return;
    sessionStorage.setItem("deja", "1");
    sessionStorage.setItem("mathsgo-suivi-jeton", jeton);
    localStorage.setItem("mathsgo-suivi-prof-derniere-classe", String(classe));
  }, {jeton: await s.jetons[droit](), classe: s.classe});
  const page = await ctx.newPage();
  page.erreurs = [];
  // (Safari dit « access control checks » pour une lecture coupée quand on recharge la page : pas une erreur.)
  page.on("pageerror", e => { if (!/access control checks/.test(String(e))) page.erreurs.push(String(e)); });
  await page.goto(s.url + "/prof/index.php");
  await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 4, null, {timeout: 60000});
  page.tiroir = vp.width < 1000;
  page.titre = () => page.evaluate(() => document.getElementById("titre-vue").textContent);
  page.menuOuvert = () => page.evaluate(() => document.body.classList.contains("menu-ouvert"));
  page.vers = async (ligne, titre) => {
    if (page.tiroir) await page.click("#bouton-menu");
    await page.click(ligne);
    await page.waitForFunction(t => document.getElementById("titre-vue").textContent === t, titre, {timeout: 20000});
    await page.waitForTimeout(300);
  };
  page.changer = async libelle => {
    await page.click(page.tiroir ? "#bouton-classes-colle" : "#bouton-classes");
    await page.locator("#menu-classes-liste button", {hasText: libelle}).click();
    await page.waitForFunction(l => document.getElementById("titre-classe").textContent === l, libelle, {timeout: 20000});
    await page.waitForTimeout(500);
  };
  page.finir = async () => { assert.deepEqual(page.erreurs, []); await ctx.close(); };
  return page;
}

async function lesPages(nav, s, format, vp) {
  const page = await ouvrir(nav, s, vp);
  for (const [i, [ligne, titre]] of LIGNES.entries()) {
    await page.vers(ligne, titre);
    const lu = await page.evaluate(q => ({
      large: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      choisies: [...document.querySelectorAll('#onglets button[aria-pressed="true"]')].length,
      elle: document.querySelector(q).getAttribute("aria-pressed"),
      haut: window.scrollY
    }), ligne);
    assert.ok(lu.large <= 0, `${format}, ${titre} : rien ne dépasse en largeur (${lu.large} px)`);
    assert.deepEqual([lu.choisies, lu.elle, lu.haut], [1, "true", 0], `${format}, ${titre} : une seule ligne choisie, la page en haut`);
    if (page.tiroir) assert.equal(await page.menuOuvert(), false, `${format}, ${titre} : le menu s'est refermé`);
    if (titre === "Séries et évaluations") await page.waitForFunction(() => document.querySelectorAll("#dc-eval .dce-eleve").length >= 4, null, {timeout: 30000});
    if (SORTIE) await page.screenshot({path: path.join(SORTIE, `${format}-${i + 1}.png`)});
  }
  assert.equal(await page.evaluate(() => document.getElementById("dc-eval-corps").textContent), "", `${format} : « Séries » quittée, plus un prénom dedans`);
  assert.equal(await page.evaluate(() => document.getElementById("liste-applis").textContent), "", `${format} : « Applis » aussi`);
  // Le menu des classes, avec un nom long : il tient dans l'écran.
  await page.click(page.tiroir ? "#bouton-classes-colle" : "#bouton-classes");
  const menu = await page.evaluate(() => { const r = document.getElementById("menu-classes").getBoundingClientRect(); return [r.left, window.innerWidth - r.right]; });
  assert.ok(menu.every(x => x >= 0), `${format} : le menu des classes tient (${menu})`);
  await page.keyboard.press("Escape");
  assert.equal(await page.isVisible("#menu-classes"), false);
  if (page.tiroir) {
    await page.click("#bouton-menu");
    if (SORTIE) await page.screenshot({path: path.join(SORTIE, `${format}-menu.png`)});
    await page.keyboard.press("Escape");
    assert.equal(await page.menuOuvert(), false, `${format} : Échap ferme le menu`);
    await page.click("#bouton-menu");
    await page.mouse.click(8, Math.round(vp.height * 0.7));
    assert.equal(await page.menuOuvert(), false, `${format} : toucher à côté ferme le menu`);
  }
  await page.finir();
}

async function lesApplis(nav, s, format, vp) {
  const page = await ouvrir(nav, s, vp);
  const classe = async () => (await s.api({action: "tableau", classe_id: s.classe, appli: "defi-calcul"}, s.jeton)).classe;
  const message = motif => page.waitForFunction(m => new RegExp(m).test(document.getElementById("message-applis").textContent), motif, {timeout: 20000});
  await s.api({action: "classes.modifier", classe_id: s.classe, applis: ["defi-calcul"], reglages: {"defi-calcul": {etage: 6}}}, s.jeton);
  await page.reload();
  await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 4, null, {timeout: 60000});
  await page.vers("#onglet-applis", "Applis");
  assert.equal(await page.locator("#liste-applis li").count(), 8, "toutes les applis, ouvertes ou non");
  // La dernière : elle reste.
  await page.click("#applis-inter-defi-calcul");
  await message("^Une classe garde au moins une appli");
  assert.deepEqual((await classe()).applis, ["defi-calcul"]);
  // Ouvrir SPLAT!, puis fermer Défi calcul (« Annuler », puis oui) et le rouvrir : ses réglages l'ont attendu.
  await page.click("#applis-inter-splat");
  await message("^SPLAT! ouvert à toute la 405");
  assert.deepEqual((await classe()).applis.slice().sort(), ["defi-calcul", "splat"]);
  assert.equal(await page.getAttribute("#applis-inter-splat", "aria-checked"), "true");
  await page.click("#applis-inter-defi-calcul");
  await page.waitForSelector("#boite[open]");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  assert.ok((await classe()).applis.includes("defi-calcul"), "annulé : rien ne change");
  await page.click("#applis-inter-defi-calcul");
  await page.click("#boite-oui");
  await message("^Défi calcul retiré de la 405");
  assert.deepEqual((await classe()).applis, ["splat"]);
  assert.equal(await page.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').hidden), true, "fermée : plus dans la colonne");
  // Ses séries le disent, et la carte la rouvre.
  await page.vers("#onglet-series", "Séries et évaluations");
  assert.equal(await page.isVisible("#appli-fermee"), true);
  await page.click("#af-toute");
  await page.waitForFunction(() => document.getElementById("appli-fermee").hidden, null, {timeout: 20000});
  assert.equal((await classe()).reglages["defi-calcul"].etage, 6, "rouverte avec ses réglages");
  assert.equal(await page.titre(), "Séries et évaluations", "on reste sur la page");
  // « Régler », de chacune.
  await page.vers("#onglet-applis", "Applis");
  for (const cle of await page.locator("#liste-applis li").evaluateAll(l => l.map(li => li.dataset.appli))) {
    await page.click(`#applis-regler-${cle}`);
    await page.waitForSelector("#regler[open]", {timeout: 20000});
    await page.click("#regler-annuler");
    await page.waitForFunction(() => !document.getElementById("regler").open);
    assert.equal(await page.titre(), "Applis", `${cle} : réglée sur place`);
  }
  // Une autre classe : la page reste.
  await page.changer("Troisième groupe de remédiation");
  assert.equal(await page.titre(), "Applis");
  assert.equal(await page.getAttribute("#applis-inter-defi-calcul", "aria-checked"), "false");
  await page.vers("#onglet-series", "Séries et évaluations");
  await page.changer("405");
  assert.equal(await page.titre(), "Séries et évaluations");
  // Mon compte et retour, puis se déconnecter.
  const bas = async q => { if (page.tiroir) await page.click("#bouton-menu"); await page.click(q); };
  await bas("#colonne-compte");
  assert.deepEqual([await page.isVisible("#ecran-compte"), await page.isVisible("#colonne")], [true, false]);
  await page.click("#retour-compte");
  await page.waitForSelector("#ecran-classe:not([hidden])");
  await bas("#colonne-deconnexion");
  await page.waitForSelector("#ecran-connexion:not([hidden])");
  const reste = await page.evaluate(() => [...document.body.children].filter(e => e.tagName !== "SCRIPT").map(e => e.textContent).join(" "));
  for (const prenom of Object.keys(CLASSE)) assert.ok(!reste.includes(prenom), `${format}, déconnecté : ${prenom} n'est plus dans la page`);
  await page.finir();
}

async function lesCollegues(nav, s) {
  for (const [droit, absentes] of [["ecriture", ["#onglet-reglages"]], ["lecture", ["#onglet-reglages", "#onglet-eleves", "#seance-direct"]]]) {
    const page = await ouvrir(nav, s, {width: 1366, height: 657}, droit);
    for (const q of ["#onglet-reglages", "#onglet-eleves"]) assert.equal(await page.isVisible(q), !absentes.includes(q), `${droit} : ${q}`);
    if (droit === "lecture") assert.equal(await page.isVisible("#seance-direct"), false);
    await page.vers("#onglet-applis", "Applis");
    assert.equal(await page.locator("#liste-applis .inter, #liste-applis .regler").count(), 0, `${droit} : il voit l'état, il ne change rien`);
    assert.equal(await page.locator("#liste-applis .voir").count(), 8);
    await page.finir();
  }
}

(async () => {
  if (!phpPresent()) { console.log("Les menus de l'espace prof : PHP absent sur ce poste — la recette (le vrai serveur) n'est pas jouée ici."); return; }
  if (SORTIE) fs.mkdirSync(SORTIE, {recursive: true});
  const s = await demarrer(Object.fromEntries(Object.entries(CLASSE).map(([prenom, e]) => [prenom, e.parcours])), "http://127.0.0.1:1");
  const nav = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  try {
    await preparer(s);
    for (const [format, vp] of FORMATS) await lesPages(nav, s, format, vp);
    await lesCollegues(nav, s);
    for (const [format, vp] of [FORMATS[0], FORMATS[4]]) await lesApplis(nav, s, format, vp);
    console.log(`Les menus de l'espace prof : ${FORMATS.length} formats, l'interrupteur, les collègues, la déconnexion (${WEBKIT ? "Safari" : "Chrome"}).`);
  } finally {
    await nav.close();
    s.arreter();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
