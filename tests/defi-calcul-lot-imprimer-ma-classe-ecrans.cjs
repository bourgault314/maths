// Défi calcul, lot « Imprimer dans Ma classe » (23/12/2026) : la VRAIE page du
// professeur, sur une copie du VRAI serveur (PHP, SQLite), et la VRAIE page de
// Défi calcul dans le nouvel onglet.
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-imprimer-ma-classe-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit.
//
// Ce que la recette regarde (aucune erreur de page, rien ne sort sur le côté) :
//   le geste   rien de coché, rien à imprimer ; « Imprimer » ouvre un onglet
//              dont l'adresse ne porte que les étoiles et le nombre de calculs ;
//   la fiche   les étoiles cochées et elles seules, le bon nombre de calculs,
//              les réglages, pas de « ← Ma série » ; rechargée, les mêmes calculs ;
//   gardée     « Imprimer » sur une série gardée, sans la reprendre ;
//   refus      une adresse abîmée ouvre Défi calcul, sans erreur.
"use strict";
const assert = require("node:assert/strict");
const path = require("path");
const playwright = require("playwright");
const {CLASSE, SORTIE, WEBKIT, servirLeSite, demarrer, phpPresent} = require(path.join(__dirname, "defi-calcul-lot-evaluation-ecrans.cjs"));

const APPLI = "https://mathsgo.re/outils/calcul_mental/defi_calcul_modules.html";
const photo = async (p, nom, sel) => { if (SORTIE) await (sel ? p.locator(sel) : p).screenshot({path: path.join(SORTIE, `ma-classe-${nom}.png`)}); };
const sansDebord = async (p, large, quoi) => assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), large, `${quoi} : rien ne sort sur le côté`);

async function ouvrirMaClasse(nav, s, site, vp) {
  const ctx = await nav.newContext({viewport: vp, deviceScaleFactor: 2, hasTouch: vp.width <= 620, isMobile: !WEBKIT && vp.width <= 620, locale: "fr-FR"});
  // L'adresse publique, servie par les fichiers du dépôt.
  await ctx.route("https://mathsgo.re/**", async r => {
    const u = new URL(r.request().url());
    try { await r.fulfill({response: await r.fetch({url: site + u.pathname + u.search})}); } catch (_) { await r.abort().catch(() => {}); }
  });
  await ctx.addInitScript(j => { if (location.hostname === "127.0.0.1") sessionStorage.setItem("mathsgo-suivi-jeton", j); }, await s.connexion());
  const erreurs = [];
  ctx.on("page", x => x.on("pageerror", e => erreurs.push(String(e))));
  const p = await ctx.newPage();
  await p.goto(s.url + "/prof/index.php");
  await p.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 2, null, {timeout: 60000});
  await p.evaluate(() => document.querySelector('#choix-appli [data-appli="defi-calcul"]').click());
  await p.waitForFunction(() => !document.getElementById("vue-appli").hidden && !document.getElementById("dc-eval").hidden, null, {timeout: 60000});
  await p.waitForTimeout(600);
  await p.evaluate(() => { document.getElementById("dc-eval").open = true; });
  await p.waitForSelector("#dcv-ouvrir-entrainement", {timeout: 20000});
  await p.click('#dc-eval button[data-liste="choix"]');
  await p.waitForSelector("#dcs-garder");
  return {ctx, p, erreurs};
}

const nouvelOnglet = async (ctx, geste) => {
  const [f] = await Promise.all([ctx.waitForEvent("page"), geste()]);
  await f.waitForSelector("#fiche-a-imprimer .fi-page", {state: "attached", timeout: 60000});
  await f.evaluate(() => document.fonts.ready);
  return f;
};
const laFiche = f => f.evaluate(() => ({
  adresse: location.href,
  calculs: [...document.querySelectorAll("#fiche-a-imprimer .fi-t")].map(t => t.textContent),
  dit: document.querySelector("#series-projeter-choix .pj-cochees").textContent.replace(/\s+/g, " "),
  retour: document.querySelectorAll("#pi-retour").length,
  boutons: [...document.querySelectorAll("#pi-fiches, #pi-corrige, #pi-autres")].map(b => b.id)
}));

async function scenario(nav, s, site, vp) {
  const {ctx, p, erreurs} = await ouvrirMaClasse(nav, s, site, vp);
  assert.equal(await p.isDisabled("#dcp-imprimer"), true, "rien de coché, rien à imprimer");
  await p.selectOption("#dcx-etage", "6");
  const cles = [];
  for (const i of [0, 1, 2]) {
    const b = p.locator(".dcx-ligne button[data-cle]").nth(i);
    cles.push(await b.getAttribute("data-cle"));
    await b.click();
  }
  await p.selectOption("#dce-calculs", "30");
  await sansDebord(p, vp.width, "Ma classe");
  await photo(p, `gestes-${vp.width}`, ".dcv-ouvrir");
  await photo(p, `carte-${vp.width}`, "#dc-eval");

  let f = await nouvelOnglet(ctx, () => p.click("#dcp-imprimer"));
  const vue = await laFiche(f);
  const adresse = new URL(vue.adresse);
  assert.equal(adresse.origin + adresse.pathname + adresse.search, APPLI, "rien avant le « # »");
  const demande = new URLSearchParams(adresse.hash.slice(1));
  assert.deepEqual([...demande.keys()], ["imprimer", "calculs"], "les étoiles et le nombre de calculs, rien d'autre");
  assert.deepEqual(demande.get("imprimer").split(",").sort(), [...cles].sort());
  assert.equal(vue.calculs.length, 30, "le nombre de calculs choisi");
  assert.equal(vue.dit, "3 étoiles · 30 calculs");
  assert.equal(vue.retour, 0, "la série est dans l'autre onglet");
  assert.deepEqual(vue.boutons, ["pi-fiches", "pi-autres"]);
  await sansDebord(f, vp.width, "la fiche");
  await photo(f, `onglet-${vp.width}`);
  await f.reload();
  await f.waitForSelector("#fiche-a-imprimer .fi-page", {state: "attached"});
  assert.deepEqual((await laFiche(f)).calculs, vue.calculs, "rechargée, les mêmes calculs");
  await f.click("#pi-usage button:nth-child(2)");
  assert.deepEqual((await laFiche(f)).boutons, ["pi-fiches", "pi-corrige", "pi-autres"], "évaluer : le corrigé du professeur");
  await f.close();

  // Une série gardée s'imprime sans être reprise.
  const nom = `Lundi ${vp.width}`;
  await p.click("#dcs-garder");
  await p.fill("#dcs-nom", nom);
  await p.keyboard.press("Enter");
  const ligne = p.locator(".dcs-gardee", {hasText: nom});
  await ligne.waitFor();
  await photo(p, `gardees-${vp.width}`, "#dcs-gardees");
  await p.locator("#dcx-choisies").waitFor();
  await p.locator(".dcx-ligne button[data-cle]").nth(0).click();
  const cochees = () => p.evaluate(() => document.getElementById("dcx-choisies").innerText);
  const avant = await cochees();
  f = await nouvelOnglet(ctx, () => ligne.getByRole("button", {name: "Imprimer"}).click());
  assert.equal((await laFiche(f)).dit, "3 étoiles · 30 calculs", "la série gardée, entière");
  assert.doesNotMatch(f.url(), /Lundi/, "le nom de la série ne part pas");
  assert.equal(await cochees(), avant, "les étoiles cochées n'ont pas bougé");
  await f.close();
  await sansDebord(p, vp.width, "Ma classe, série gardée");

  for (const abimee of ["#imprimer=", "#imprimer=ZZ-9,<b>&calculs=20", "#imprimer=%E0%A4%A&calculs=x"]) {
    const q = await ctx.newPage();
    await q.goto(APPLI + abimee);
    await q.waitForFunction(() => !document.getElementById("ecran-carte").classList.contains("en-attente"));
    assert.equal(await q.locator("#fiche-a-imprimer .fi-page").count(), 0, `${abimee} : pas de fiche`);
    await q.close();
  }
  assert.deepEqual(erreurs, [], "aucune erreur de page");
  await ctx.close();
}

(async () => {
  if (!phpPresent()) { console.error("PHP absent : la recette a besoin du vrai serveur."); process.exit(1); }
  const site = await servirLeSite();
  const url = `http://127.0.0.1:${site.address().port}`;
  const nav = await playwright[WEBKIT ? "webkit" : "chromium"].launch();
  let s = null;
  try {
    s = await demarrer(Object.fromEntries(Object.entries(CLASSE).map(([n, e]) => [n, e.parcours])), url);
    for (const vp of [{width: 1366, height: 768}, {width: 900, height: 700}, {width: 390, height: 844}]) await scenario(nav, s, url, vp);
    console.log(`Lot « Imprimer dans Ma classe » : recette réussie${WEBKIT ? " (Safari)" : ""}.`);
  } finally {
    await nav.close();
    if (s && s.arreter) s.arreter();
    site.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
