"use strict";
// Recette d'écran (24/12/2026) : Mon espace s'affiche d'un coup. Vraie page servie
// par PHP, serveur simulé (api/*). Ce qui n'est pas encore lu se voit « pas encore
// lu », jamais « rien fait » ; rien ne bouge et aucune image n'est refaite quand la
// progression arrive ; les images et les moteurs sont prêts avant « Entrer ».
// Usage : node tests/suivi-accueil-d-un-coup-ecrans.cjs [dossier d'images]
const cp = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const {chromium, webkit} = require("playwright");
const PUBLIC = path.join(__dirname, "..", "_serveur", "public"), T = path.join(__dirname, "..", "_serveur", "tests");
const PORT = 8127, URL_ = `http://127.0.0.1:${PORT}/`;
const images = process.argv[2] || "";
const REFERENCES = {"defi-tables": "", coffres: "-coffres", "flash-anzan": "-anzan", "defi-calcul": "-defi-calcul", "defi-conversions": "-defi-conversions", splat: "-splat", soley: "-soley"};
const lire = cle => JSON.parse(fs.readFileSync(path.join(T, `parcours-reference${REFERENCES[cle]}.json`), "utf8"));
const pause = ms => new Promise(r => setTimeout(r, ms));

// La page de Défi calcul, simulée : deux scripts à elle, un d'ailleurs (jamais pris).
const APPLI = '<script src="noyau.js?v=7"></script><script src="/assets/aide.js?v=2"></script><script src="' + "https:" + '//ailleurs.example/z.js"></script>';

async function ouvrirPage(nav, {l, h, attente = 0, cas = "plein", ferme = false, econome = false}) {
  const c = await nav.newContext({viewport: {width: l, height: h}, deviceScaleFactor: 2, hasTouch: l < 1000, isMobile: l < 1000, locale: "fr-FR"});
  const p = await c.newPage();
  p.erreurs = []; p.demandes = [];
  p.on("pageerror", e => p.erreurs.push(String(e)));
  p.on("request", q => p.demandes.push(q.url()));
  p.attente = attente;
  if (econome) await p.addInitScript(() => Object.defineProperty(navigator, "connection", {value: {saveData: true}}));
  await p.route(/^https:/, (r, q) => r.fulfill({status: 200, headers: {"access-control-allow-origin": "*"},
    contentType: q.url().includes("defi-calcul.html") ? "text/html" : "application/javascript", body: q.url().includes("defi-calcul.html") ? APPLI : "window.APPLI_LANCEE = 1;"}));
  await p.route("**/api/**", async (r, q) => {
    const rendre = (corps, status = 200) => r.fulfill({status, contentType: "application/json", body: JSON.stringify(corps)}).catch(() => {});
    if (q.url().includes("eleve.php")) return rendre({ok: true, prenom: "Lina", classe: "5e B", billet: "", reglages: {},
      applis: Object.keys(REFERENCES).map(cle => ({cle, nom: cle, description: "", url: `https://mathsgo.re/outils/${cle}.html`, ancre: null, disponible: !(ferme && cle === "defi-calcul")}))});
    if (q.url().includes("direct.php")) return rendre({ok: true, direct: false, evaluation: null, rythme: 60000});
    await pause(p.attente);
    if (cas === "panne") return rendre({}, 503);
    const parcours = cas === "neuf" ? null : lire(JSON.parse(q.postData()).appli);
    return rendre({ok: true, existe: Boolean(parcours), parcours});
  });
  await p.goto(URL_);
  await p.waitForTimeout(1500);
  return p;
}
async function entrer(p) {
  await p.fill("#code", "ABC234");
  await p.click("#valider");
  await p.waitForSelector("#ecran-espace:not([hidden])");
}
const etat = p => p.evaluate(() => ({
  attend: document.querySelectorAll(".porte-ligne.attend").length, semaine: document.querySelector("#semaine").classList.contains("attend"),
  lignes: [...document.querySelectorAll(".porte-ligne")].map(e => e.textContent.trim()),
  places: [...document.querySelectorAll(".semaine, #semaine-jours li, .rond-porte")].map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }).join(" ")}));

async function recette(nom, nav) {
  let n = 0;
  const ok = (v, m) => { assert.ok(v, `${nom} : ${m}`); n += 1; };
  for (const [l, h] of [[320, 568], [390, 844], [820, 1180], [1280, 800]]) for (const cas of ["plein", "neuf", "panne"]) {
    const p = await ouvrirPage(nav, {l, h, attente: 1500, cas});
    const quoi = `${l} px, ${cas}`;
    ok(["images/menu/coffres.webp", "images/menu/ceinture-jaune.webp", "prof/defi_calcul_core.js"].every(f => p.demandes.some(u => u.includes(f))), `${quoi} : images et moteurs demandés avant « Entrer »`);
    ok(await p.evaluate(() => !window.MATHSGO_DEFI_CALCUL_CORE), `${quoi} : aucun moteur lancé pendant la saisie`);
    await entrer(p);
    const avant = await etat(p);
    ok(avant.attend === 7 && avant.semaine && avant.lignes.every(t => !t), `${quoi} : pas encore lu, et ça se voit`);
    if (images) await p.screenshot({path: path.join(images, `${nom}-${l}-${cas}-attente.png`)});
    await p.evaluate(() => { window.ronds = [...document.querySelectorAll(".rond-porte img")]; });
    await p.waitForFunction(() => !document.querySelector(".attend"), null, {timeout: 20000});
    const apres = await etat(p);
    // (Au téléphone, une information longue passe à la ligne, comme avant : la rangée du dessous descend d'une ligne au plus.)
    const y = e => e.places.split(" ").map(x => Number(x.split(",")[1]));
    ok(l < 600 ? y(apres).every((v, i) => Math.abs(v - y(avant)[i]) <= 16) : apres.places === avant.places, `${quoi} : rien ne bouge quand la progression arrive`);
    ok(await p.evaluate(() => window.ronds.filter(img => !/boulier-/.test(img.src)).every(img => img.isConnected)), `${quoi} : aucune image refaite`);
    if (cas === "plein") ok(apres.lignes.every(Boolean), `${quoi} : toutes les lignes sont là`);
    if (images) await p.screenshot({path: path.join(images, `${nom}-${l}-${cas}.png`)});
    ok(!p.erreurs.length, p.erreurs.join());
    await p.context().close();
  }
  // Un serveur rapide : un seul dessin, complet, jamais de trait gris.
  const p = await ouvrirPage(nav, {l: 390, h: 844});
  await p.evaluate(() => { window.gris = 0; new MutationObserver(() => { if (document.querySelector(".porte-ligne.attend")) window.gris += 1; }).observe(document.querySelector("#applis"), {childList: true}); });
  await entrer(p);
  ok((await etat(p)).lignes.every(Boolean) && await p.evaluate(() => window.gris) === 0, "réseau rapide : tout d'un coup");
  // Retour d'une appli : la copie est complète tout de suite, ceinture de Défi calcul comprise.
  p.attente = 3000;
  await p.reload();
  await p.waitForSelector("#ecran-espace:not([hidden])");
  const copie = await etat(p);
  ok(copie.attend === 0 && copie.lignes.every(Boolean) && await p.evaluate(() => !window.MATHSGO_DEFI_CALCUL_CORE), "retour : complet avant la réponse du serveur");
  ok(!p.erreurs.length, p.erreurs.join());
  await p.context().close();
  // Défi calcul se télécharge en silence une fois l'accueil complet, jamais avant.
  const dehors = page => page.demandes.filter(u => u.startsWith("https://"));
  const a = await ouvrirPage(nav, {l: 390, h: 844, attente: 1500});
  a.on("console", m => { if (/Content Security Policy/i.test(m.text())) a.erreurs.push(m.text()); });
  await entrer(a);
  ok((await etat(a)).attend === 7 && !dehors(a).length, "préchargement : rien tant que l'accueil n'est pas complet");
  await a.waitForFunction(() => !document.querySelector(".attend"));
  await a.waitForTimeout(1200);
  ok(dehors(a).sort().join(" ") === "https://mathsgo.re/assets/aide.js?v=2 https://mathsgo.re/outils/defi-calcul.html https://mathsgo.re/outils/noyau.js?v=7", `préchargement : Défi calcul seul, ses fichiers du jour (${dehors(a).join(" ")})`);
  ok(await a.evaluate(() => !window.APPLI_LANCEE), "préchargement : téléchargé, pas lancé");
  a.demandes.length = 0;
  await a.reload();
  await a.waitForTimeout(3000);
  ok(!dehors(a).length, "retour à l'accueil : rien de retéléchargé");
  ok(!a.erreurs.length, a.erreurs.join());
  await a.context().close();
  for (const [quoi, options] of [["porte fermée", {ferme: true}], ["économie de données", {econome: true}]]) {
    const b = await ouvrirPage(nav, {l: 390, h: 844, ...options});
    await entrer(b);
    await b.waitForTimeout(1200);
    ok(!dehors(b).length, `${quoi} : rien de préchargé`);
    await b.context().close();
  }
  console.log(`${nom} : ${n} vérifications justes`);
}
(async () => {
  if (images) fs.mkdirSync(images, {recursive: true});
  const php = cp.spawn("php", ["-S", `127.0.0.1:${PORT}`, "-t", PUBLIC], {stdio: "ignore", env: {...process.env, PHP_CLI_SERVER_WORKERS: "6"}});
  let faute = null;
  try {
    await pause(700);
    for (const [nom, moteur] of [["chromium", chromium], ["webkit", webkit]]) {
      let nav = null;
      try { nav = await moteur.launch(); } catch (e) { console.log(`${nom} : absent, pas joué`); continue; }
      try { await recette(nom, nav); } finally { await nav.close(); }
    }
  } catch (e) { faute = e; } finally { php.kill(); }
  if (faute) { console.error(faute); process.exit(1); }
})();
