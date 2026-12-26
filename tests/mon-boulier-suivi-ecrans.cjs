// Mon boulier et le suivi (25/12/2026) : l'élève et le professeur, sur une copie
// du VRAI serveur (PHP, SQLite jetable) et les VRAIES pages, au navigateur.
//  1. sans code : l'appli comme avant, rien ne part ;
//  2. Mon espace (téléphone, tablette debout, ordinateur) : la porte « Mon boulier », le billet, la ligne
//     « ● Suivi · Léa · CP · Se déconnecter », une réponse
//     enregistrée au serveur, la flèche vers Mon espace, « C'est toujours toi ? » ;
//  3. Ma classe : l'onglet Mon boulier et la fiche de Léa ;
//  4. « Faire ensemble ↗ » : l'exercice exact, et rien n'est lu ni gardé.
// Hors CI : node tests/mon-boulier-suivi-ecrans.cjs (il faut php dans le PATH).
// Captures : SORTIE=<dossier> node tests/mon-boulier-suivi-ecrans.cjs
"use strict";
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");
const RACINE = path.join(__dirname, "..");
const SORTIE = process.env.SORTIE || "";
if (SORTIE) fs.mkdirSync(SORTIE, { recursive: true });
const M = require(path.join(RACINE, "outils/bouliers/rekenrek/mon_boulier/core.js"));
const E = require(path.join(RACINE, "outils/bouliers/rekenrek/mon_boulier/evaluations.js"));
const P = require(path.join(RACINE, "outils/bouliers/rekenrek/mon_boulier/parcours.js"));
const PAGE = "https://mathsgo.re/outils/bouliers/rekenrek/mon_boulier.html";
const ESPACE = "https://suivi.mathsgo.re/";
const FORMATS = [["telephone", { width: 390, height: 844 }], ["tablette", { width: 810, height: 1080 }], ["ordinateur", { width: 1366, height: 657 }]];

// Des séances jouées par le moteur de l'appli, les jours d'avant.
function parcours(generer, seances, evaluations = []) {
  const { hasard, jouer } = generer;
  const h = hasard(26);
  const lignes = [];
  for (const [jours, classe, activite, palier, porte, questions, rates = [], aides = []] of seances) {
    const debut = new Date();
    debut.setDate(debut.getDate() - jours);
    debut.setHours(0, 5 + lignes.length % 40, 0, 0);
    let instant = debut.getTime();
    const serie = M.nouvelleSerie(palier, h, { activite, porte });
    for (let q = 0; q < questions; q += 1) {
      if (activite === M.MANUSCRIT && [3, 7].includes(serie.nombre)) serie.miroir = 1;
      jouer(lignes, serie, classe, rates.includes(serie.attendu) ? 1 : 0, instant, h, aides.includes(serie.attendu));
      M.questionSuivante(serie, h);
      instant += 9000;
    }
  }
  const passees = evaluations.map(([jours, c, p, a, id, erreurs]) => {
    const t = new Date();
    t.setDate(t.getDate() - jours);
    t.setHours(0, 58, 0, 0);
    const e = E.pour(c, p, a).find((x) => x.id === id);
    const faux = new Map(erreurs);
    const vus = new Set();
    // Le tirage est refait jusqu'à contenir les nombres que l'on veut voir ratés.
    let series;
    do series = E.tirer(e, [], h); while (erreurs.some(([n]) => !series.some((x) => x.attendu === n)));
    return { t: t.getTime(), c, p, e: id, s: E.REGLE.valide, q: series.map((x) => { const rate = faux.has(x.attendu) && !vus.has(x.attendu); vus.add(x.attendu); return E.ligne(x, rate ? faux.get(x.attendu) : null); }) };
  });
  return P.pourServeur(passees.reduce(P.noterEvaluation, lignes.reduce(P.noter, P.creer())));
}

const portLibre = () => new Promise((r) => { const t = require("node:net").createServer(); t.listen(0, "127.0.0.1", () => { const n = t.address().port; t.close(() => r(n)); }); });

async function demarrer() {
  const generer = await import("../scripts/generer-parcours-reference-mon-boulier.mjs");
  const etats = {
    "Léa": parcours(generer, [
      [9, 1, M.CONSTRUIRE, 10, "oreille", 10], [8, 1, M.LIRE, 10, "chiffres", 12, [7]], [7, 1, M.CONTINUER, 10, "cinq", 10],
      [6, 1, M.CONSTRUIRE, 20, "chiffres", 12], [6, 1, M.LIRE, 20, "chiffres", 12, [14]], [5, 1, M.CONTINUER, 20, "dix", 10, [12, 13, 14, 15, 16, 17]],
      [4, 1, M.CONSTRUIRE, 20, "oreille", 20, [13, 16, 12]], [3, 1, M.CONTINUER, 20, "dix", 10, [13]], [3, 1, M.MANUSCRIT, 20, "billes", 8, [6]],
      [2, 1, M.CONSTRUIRE, 20, "lettres", 12, [15]], [2, 1, M.COMPARER, 20, "plus-tete", 10], [2, 1, M.COMPARER, 20, "moins-tete", 10, [3]],
      [2, 1, M.FLASH, 20, "flash-2", 6], [1, 1, M.AJOUTER, 20, "passage", 10, [12, 13, 14, 15]]],
    [[8, 1, 10, M.CONSTRUIRE, "construis-oreille", []], [7, 1, 10, M.LIRE, "lis-chiffres", [[7, 6]]], [6, 1, 10, M.CONTINUER, "continue", []],
      [5, 1, 20, M.CONSTRUIRE, "construis-chiffres", []], [4, 1, 20, M.LIRE, "lis-chiffres", [[14, 4]]], [1, 1, 20, M.CONSTRUIRE, "construis-oreille", [[13, 16], [16, 13], [15, 14]]]]),
    "Noé": parcours(generer, [[2, 1, M.LIRE, 20, "chiffres", 30, [13, 16]]]),
  };
  // Le nombre du jour : « Les doubles », réussis en évaluation, ratés deux fois de suite hier.
  const hier = Math.floor(Date.now() / 86400000) - 1;
  etats["Léa"] = P.noterCarte(etats["Léa"], 1, { j: hier, o: 1, p: 10, n: 4, g: ["construire", "double", "completer", "voisins"], e: ["juste", "montre", "juste", "juste"], r: { "double|10": [hier, 2, 0, hier + 1] }, v: [4] }, Date.now() - 86400000);
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "suivi-test-mon-boulier-"));
  fs.cpSync(path.join(RACINE, "_serveur/public"), dossier, { recursive: true });
  fs.writeFileSync(path.join(dossier, "config.php"), `<?php return ['bd' => ['dsn' => 'sqlite:${path.join(dossier, "test.sqlite")}'], 'origines' => ['https://mathsgo.re', 'https://suivi.mathsgo.re'], 'jeton_installation' => 'JETON-DE-TEST-ASSEZ-LONG', 'records_depuis' => '2026-01-01T00:00:00.000000Z'];\n`);
  const port = await portLibre();
  const php = cp.spawn("php", ["-S", `127.0.0.1:${port}`, "-t", dossier], { stdio: "ignore" });
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i += 1) { try { await fetch(`${url}/api/eleve.php`, { method: "POST", body: "{}" }); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  const poster = async (chemin, corps, jeton) => (await fetch(url + chemin, { method: "POST", headers: { "Content-Type": "application/json", ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) }, body: JSON.stringify(corps) })).json();
  await fetch(`${url}/installer.php`, { method: "POST", body: new URLSearchParams({ jeton: "JETON-DE-TEST-ASSEZ-LONG", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026" }) });
  const connexion = async () => (await poster("/api/prof.php", { action: "connexion", identifiant: "gwenael", motdepasse: "motdepasse-de-test-2026" })).jeton;
  const jeton = await connexion();
  const prof = (corps) => poster("/api/prof.php", corps, jeton);
  const classe = (await prof({ action: "classes.creer", libelle: "CP", applis: ["mon-boulier"] })).id;
  assert.ok(classe, "la classe est créée avec Mon boulier");
  const prenoms = ["Léa", "Noé", "Camille"];
  const eleves = (await prof({ action: "eleves.ajouter", classe_id: classe, nombre: prenoms.length })).eleves.sort((a, b) => a.id - b.id);
  for (const [i, prenom] of prenoms.entries()) {
    await prof({ action: "eleves.nommer", eleve_id: eleves[i].id, prenom, initiale: "" });
    if (!etats[prenom]) continue;
    const r = await poster("/api/parcours.php", { code: eleves[i].code, appli: "mon-boulier", parcours: etats[prenom], base_revision: 0, version: 1 });
    assert.ok(r.ok, `parcours de ${prenom} : ${JSON.stringify(r)}`);
  }
  const lire = async (i) => (await poster("/api/parcours.php", { code: eleves[i].code, appli: "mon-boulier", lire: true, version: 1 })).parcours;
  return { url, connexion, lire, codes: eleves.map((e) => e.code), arreter: () => { php.kill(); fs.rmSync(dossier, { recursive: true, force: true }); } };
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp" };
// Le site vient du dépôt, le suivi de la copie jetable, sous leurs vraies adresses.
async function monde(nav, s, vp) {
  const ctx = await nav.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: vp.width < 1000, locale: "fr-FR" });
  ctx.demandes = [];
  ctx.erreurs = [];
  await ctx.route("https://mathsgo.re/**", (route) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) });
  });
  await ctx.route("https://suivi.mathsgo.re/**", async (route) => {
    const adresse = new URL(route.request().url());
    ctx.demandes.push(adresse.pathname);
    try { await route.fulfill({ response: await route.fetch({ url: s.url + adresse.pathname + adresse.search }) }); } catch { await route.abort().catch(() => {}); }
  });
  ctx.on("page", (page) => page.on("pageerror", (e) => ctx.erreurs.push(String(e))));
  return ctx;
}
const photo = (page, nom, options = {}) => (SORTIE ? page.screenshot({ path: path.join(SORTIE, `${nom}.png`), ...options }) : null);
const deborde = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function sansCode(nav, s) {
  const ctx = await monde(nav, s, FORMATS[1][1]);
  const page = await ctx.newPage();
  await page.goto(PAGE);
  await page.waitForSelector(".haut");
  assert.equal(await page.locator("#suivi-repere").count(), 0, "sans code : pas de ligne de suivi");
  assert.equal(await page.locator('.haut a[href*="suivi"]').count(), 0, "sans code : pas de flèche vers Mon espace");
  await page.evaluate(() => {
    const serie = MonBoulier.nouvelleSerie(10, Math.random, { activite: MonBoulier.LIRE, porte: "chiffres" });
    const juste = serie.attendu;
    MonBoulier.repondre(serie, juste);
    MonBoulierMemoire.noterReponse(serie, { c: 0, a: serie.activite, m: serie.porte }, juste);
  });
  await page.waitForTimeout(1200);
  await page.reload();
  await page.waitForSelector(".haut");
  assert.equal(await page.evaluate(() => MonBoulierMemoire.reponses().length), 1, "sans code : la réponse est gardée sur l'appareil");
  assert.deepEqual(ctx.demandes, [], "sans code : rien ne part au serveur de suivi");
  assert.deepEqual(ctx.erreurs, []);
  await ctx.close();
}

async function eleve(nav, s, format, vp) {
  const ctx = await monde(nav, s, vp);
  const page = await ctx.newPage();
  await page.goto(ESPACE);
  await page.locator("#code").pressSequentially(s.codes[0]);
  if (await page.locator("#ecran-espace").isHidden()) await page.click("#valider");
  const porte = page.locator("#applis li", { hasText: "Mon boulier" });
  await porte.waitFor();
  await page.waitForTimeout(900);
  assert.ok(await deborde(page) <= 0, `${format} : Mon espace ne déborde pas`);
  await photo(page, `${format}-1-mon-espace`);
  await porte.locator("a, button").first().click();
  await page.waitForURL(/mon_boulier\.html/);
  await page.waitForSelector("#suivi-repere:not([hidden]) .repere-prenom");
  await page.waitForTimeout(900);
  const ligne = (await page.locator("#suivi-repere").innerText()).replace(/\s+/g, " ");
  assert.match(ligne, /Suivi · Léa · CP · Se déconnecter/, `${format} : la ligne`);
  assert.ok(!page.url().includes("#"), "le billet est sorti de l'adresse");
  assert.equal(await page.locator(".haut a.rond").getAttribute("href"), `${ESPACE}?retour=1`);
  await photo(page, `${format}-2-choix-de-la-classe`);
  const avant = await page.evaluate(() => MonBoulierMemoire.reponses().length);
  assert.equal(avant, P.lignes(await s.lire(0)).length, "les réponses du serveur sont là");

  // Une réponse, notée comme le fait l'écran de jeu.
  await page.locator('[data-faire="classe"]').first().click();
  await page.waitForTimeout(500);
  assert.ok(await deborde(page) <= 0, `${format} : le menu ne déborde pas`);
  await page.waitForSelector("#suivi-repere");
  const defile = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  await photo(page, `${format}-3-menu`);
  await page.evaluate(() => {
    const serie = MonBoulier.nouvelleSerie(10, Math.random, { activite: MonBoulier.LIRE, porte: "chiffres" });
    const juste = serie.attendu;
    MonBoulier.repondre(serie, juste);
    MonBoulierMemoire.noterReponse(serie, { c: 0, a: serie.activite, m: serie.porte }, juste);
  });
  await page.waitForTimeout(2000);
  assert.equal(P.lignes(await s.lire(0)).length, avant + 1, `${format} : la réponse est au serveur`);

  // L'aide (l'appli la donne d'elle-même après des hésitations) : comptée à part.
  await page.evaluate(() => {
    const serie = MonBoulier.nouvelleSerie(10, Math.random, { activite: MonBoulier.ECRIRE, porte: "oreille" });
    MonBoulierMemoire.noterAide(serie, { c: 0, a: serie.activite, m: serie.porte });
    // Une évaluation finie, comme à la dernière question.
    const e = MonBoulierEvaluations.pour(1, 20, MonBoulier.CONSTRUIRE)[1];
    MonBoulierMemoire.noterEvaluation({ t: Date.now(), c: 1, p: 20, e: e.id, s: 8, q: MonBoulierEvaluations.tirer(e).map((x) => MonBoulierEvaluations.ligne(x, null)) });
  });
  await page.waitForTimeout(2000);
  assert.equal(P.evaluations(await s.lire(0)).at(-1).e, "construis-chiffres", `${format} : l'évaluation est au serveur`);
  assert.equal(P.lignes(await s.lire(0)).at(-1).h, 1, `${format} : l'aide est au serveur`);

  // Le nombre du jour : trois évaluations réussies, la carte apparaît, et elle est gardée au serveur.
  const passees = P.evaluations(await s.lire(0)).length;
  await page.evaluate(() => {
    const M = MonBoulier, E = MonBoulierEvaluations;
    [[M.CONSTRUIRE, "construis-chiffres"], [M.ECRIRE, "trouve-oreille"], [M.CACHEES, "cachees"]].forEach(([a, id], i) => {
      const e = E.pour(0, 10, a).find((x) => x.id === id);
      MonBoulierMemoire.noterEvaluation({ t: Date.now() + 1000 * i, c: 0, p: 10, e: id, s: 8, q: E.tirer(e).map((x) => E.ligne(x, null)) });
    });
  });
  await page.reload();
  await page.locator('main [data-faire="menu"], main [data-faire="classe"]').first().waitFor();
  if (await page.locator('main [data-faire="classe"]').count()) await page.locator('main [data-faire="classe"]').first().click();
  await page.locator(".bandeau-jour").waitFor();
  assert.ok(await deborde(page) <= 0, `${format} : le menu avec la carte ne déborde pas`);
  await photo(page, `${format}-3b-menu-nombre-du-jour`);
  await page.locator(".bandeau-jour").click();
  await page.locator(".carte-jour").waitFor();
  await photo(page, `${format}-3c-nombre-du-jour`);
  await page.waitForTimeout(1500);
  assert.equal(P.evaluations(await s.lire(0)).length, passees + 3);
  const carte = P.carteDuJour(await s.lire(0), 0);
  assert.ok(carte, `${format} : la carte est au serveur`);
  assert.deepEqual(await page.evaluate(() => MonBoulierMemoire.carteDuJour(0)), carte, `${format} : la même des deux côtés`);
  await page.evaluate(() => {
    const c = MonBoulierJour.depuis(MonBoulierMemoire.carteDuJour(0), 0);
    if (MonBoulierJour.finie(c)) return;
    c.ici = MonBoulierJour.prochaine(c);
    while (MonBoulierJour.avancer(c, false)) { /* la deuxième question de la case */ }
    MonBoulierMemoire.noterCarteDuJour(0, MonBoulierJour.garder(c));
  });
  await page.waitForTimeout(1500);
  assert.ok(P.carteDuJour(await s.lire(0), 0).e.includes("montre"), `${format} : la case ratée est au serveur`);
  await page.locator('.haut [data-faire="maison"], .haut [data-faire="retour"]').first().click();
  await page.locator(".apres[data-faire=bilan]").click();
  await page.waitForTimeout(500);
  await photo(page, `${format}-4-bilan`);

  // Un code sans l'instant du dernier geste vaut « trop vieux » (AGENTS.md).
  await page.evaluate(() => sessionStorage.removeItem("mathsgo-suivi-dernier-geste"));
  await page.reload();
  await page.waitForSelector("#suivi-garde:not([hidden])");
  // Dix minutes sans un geste, puis le retour sur la page.
  await page.evaluate(() => sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now() - 11 * 60000)));
  await page.reload();
  await page.waitForSelector("#suivi-garde:not([hidden])");
  await page.waitForTimeout(500);
  assert.ok(await deborde(page) <= 0);
  await photo(page, `${format}-5-toujours-toi`);
  await page.locator("#suivi-garde-code").pressSequentially(s.codes[0]);
  if (await page.locator("#suivi-garde").isVisible()) await page.click("#suivi-garde-oui");
  await page.waitForSelector("#suivi-garde", { state: "hidden" });

  // La même question posée pendant un jeu : le code tapé au clavier ne répond pas à la place de l'enfant.
  await page.locator('main [data-faire="menu"], main [data-faire="classe"]').first().waitFor();
  if (await page.locator('main [data-faire="classe"]').count()) await page.locator('main [data-faire="classe"]').first().click();
  await page.locator('main [data-faire="menu"]', { hasText: "Je lis" }).first().click();
  await page.locator('main [data-faire="activite"]', { hasText: "Je lis" }).first().click();
  await page.locator('[data-faire="repondre"]').first().waitFor();
  const notees = await page.evaluate(() => MonBoulierMemoire.reponses().length);
  await page.evaluate(() => { const vrai = Date.now; Date.now = () => vrai() + 11 * 60000; document.dispatchEvent(new Event("visibilitychange")); });
  await page.waitForSelector("#suivi-garde:not([hidden])");
  await page.locator("#suivi-garde-code").focus();
  await page.keyboard.type("2");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => MonBoulierMemoire.reponses().length), notees, `${format} : le code tapé n'est pas une réponse`);
  await page.keyboard.press("Backspace");
  await page.locator("#suivi-garde-code").pressSequentially(s.codes[0]);
  if (await page.locator("#suivi-garde").isVisible()) await page.click("#suivi-garde-oui");
  await page.waitForSelector("#suivi-garde", { state: "hidden" });

  // La flèche rend Mon espace.
  while (!(await page.locator(".haut a.rond").count())) await page.locator('.haut [data-faire="retour"]').click();
  await page.locator(".haut a.rond").click();
  await page.waitForURL(`${ESPACE}**`);
  await page.locator("#applis li", { hasText: "Mon boulier" }).waitFor();

  // « Non, ce n'est pas moi » avec sa carte ouverte : l'écran qu'un retour en arrière rouvrirait n'a plus rien d'elle.
  await page.locator("#applis li", { hasText: "Mon boulier" }).locator("a, button").first().click();
  await page.locator('main [data-faire="menu"], main [data-faire="classe"]').first().waitFor();
  if (await page.locator('main [data-faire="classe"]').count()) await page.locator('main [data-faire="classe"]').first().click();
  await page.locator(".bandeau-jour").click();
  await page.locator(".carte-jour").waitFor();
  await ctx.route(`${ESPACE}?*`, (route) => route.fulfill({ status: 204 })); // la page reste, comme au retour en arrière
  await page.evaluate(() => { const vrai = Date.now; Date.now = () => vrai() + 11 * 60000; document.dispatchEvent(new Event("visibilitychange")); });
  await page.locator("#suivi-garde-non").click();
  await page.waitForFunction(() => !document.querySelector(".carte-jour") && document.querySelector('main [data-faire="classe"]'));
  await page.locator('main [data-faire="classe"]').first().click();
  assert.equal(await page.locator(".bandeau-jour").count(), 0, `${format} : le visiteur n'a pas la carte de l'élève`);
  assert.equal(await page.evaluate(() => localStorage.getItem("mathsgo-mon-boulier-jour")), null, `${format} : ni sur l'appareil`);
  assert.deepEqual(ctx.erreurs, [], `${format} : aucune erreur de page`);
  await ctx.close();
  return { format, defile };
}

async function professeur(nav, s, format, vp) {
  const ctx = await monde(nav, s, vp);
  await ctx.addInitScript((j) => { if (location.hostname === "suivi.mathsgo.re") sessionStorage.setItem("mathsgo-suivi-jeton", j); }, await s.connexion());
  const page = await ctx.newPage();
  await page.goto(`${ESPACE}prof/index.php`);
  await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 3, null, { timeout: 30000 });
  await page.evaluate(() => { document.getElementById("lc-aider").open = true; });
  await page.waitForFunction(() => /Léa[\s\S]*Je construis, à l’écoute, jusqu’à 20/.test(document.getElementById("lc-aider").textContent.replace(/\s/g, " ")), null, { timeout: 20000 });
  await photo(page, `${format}-6a-la-classe`);
  await page.evaluate(() => document.querySelector('#choix-appli [data-appli="mon-boulier"]').click());
  await page.waitForFunction(() => !document.getElementById("entete-mon-boulier").hidden && /Léa/.test(document.getElementById("corps").textContent), null, { timeout: 30000 });
  await page.waitForTimeout(700);
  assert.ok(await deborde(page) <= 0, `${format} : l'onglet ne déborde pas`);
  await photo(page, `${format}-6-ma-classe`);
  const tableau = await page.evaluate(() => [...document.querySelectorAll("#corps tr")].map((tr) => tr.innerText.replace(/\s+/g, " ").trim()));
  assert.equal(tableau.length, 3);
  assert.match(tableau.join("\n"), format === "telephone" ? /Léa bloque : Je construis, à l’écoute, jusqu’à 20/ : /Léa .*Je construis, à l’écoute, jusqu’à 20/);
  await page.evaluate(() => [...document.querySelectorAll("#corps tr")].find((tr) => /Léa/.test(tr.textContent)).querySelector("button.lien-eleve").click());
  await page.waitForTimeout(900);
  const fiche = await page.evaluate(() => document.getElementById("fe-contenu").innerText.replace(/\u00a0/g, " "));
  assert.match(fiche, /Dernière séance (?:hier|aujourd’hui)[\s\S]*À reprendre avec Léa[\s\S]*Évaluation à refaire, 7 sur 10\. Confond 13 et 16\.[\s\S]*treize, dix et trois[\s\S]*Les doubles[\s\S]*Raté deux fois de suite dans « Le nombre du jour », la dernière fois hier\. L’évaluation reste réussie\.[\s\S]*Prêt à évaluer[\s\S]*En progrès[\s\S]*Où en est Léa[\s\S]*Les nombres[\s\S]*Ses dernières séances[\s\S]*Toutes ses réponses[\s\S]*Comment c’est jugé/);
  const tient = async (quoi) => assert.equal(await page.evaluate(() => { const z = document.getElementById("fe-contenu"); return z.scrollWidth - z.clientWidth; }), 0, `${format} : ${quoi} ne déborde pas`);
  await tient("la fiche");
  await photo(page, `${format}-7-fiche`);
  if (SORTIE) { await page.setViewportSize({ width: vp.width, height: format === "ordinateur" ? 1500 : 2700 }); await page.waitForTimeout(400); await photo(page, `${format}-8-fiche-entiere`); await page.setViewportSize(vp); }
  await page.locator(".mb-paliers button", { hasText: /^(CP, j|J)usqu’à 10/ }).first().click();
  await page.locator(".mb-groupes summary").first().click();
  assert.match(await page.locator(".mb-groupes").innerText(), /Je construis, à l’écoute[\s\S]*✓ 10 sur 10/, `${format} : le niveau d'avant`);
  await tient("un autre niveau");
  await page.locator("#fe-contenu .mb-bas summary", { hasText: "Toutes ses réponses" }).click();
  await page.locator("#fe-contenu .mb-bas summary", { hasText: "Comment" }).click();
  assert.match(await page.locator("#fe-contenu .mb-bas").innerText(), /Par exercice[\s\S]*Ses erreurs/);
  await tient("le détail");

  // « Régler » : quel que soit le nombre d'élèves cochés, « Annuler » et « Enregistrer » restent côte à côte.
  const reglage = await ctx.newPage();
  await reglage.goto(`${ESPACE}prof/index.php`);
  await reglage.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 3, null, { timeout: 30000 });
  await reglage.evaluate(() => document.getElementById("onglet-applis").click());
  await reglage.locator("#liste-applis li", { hasText: "Coffres" }).locator("button.regler").click();
  for (let i = 0; i < 3; i += 1) {
    await reglage.locator("#regler .grille-cases input").nth(i).check();
    const [a, e] = await reglage.evaluate(() => ["regler-annuler", "regler-enregistrer"].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return { haut: Math.round(r.top), droite: Math.round(r.right), gauche: Math.round(r.left) }; }));
    assert.ok(a.haut === e.haut && a.droite < e.gauche, `${format} : ${i + 1} élève(s), les boutons côte à côte`);
    await photo(reglage, `${format}-10-regler-${i + 1}`);
  }
  await reglage.close();

  // « Faire ensemble ↗ » : Je construis à l'écoute, sur un des nombres ratés ; l'appareil et le serveur ne reçoivent rien.
  const avant = JSON.stringify(await s.lire(0));
  const [appli] = await Promise.all([ctx.waitForEvent("page"), page.locator(".mb-reprendre a").first().click()]);
  await appli.waitForSelector("main.jeu");
  await appli.waitForTimeout(500);
  assert.match(await appli.locator(".haut").innerText(), /Je construis/);
  await photo(appli, `${format}-9-faire-ensemble`);
  assert.ok(await appli.evaluate(() => {
    const serie = MonBoulier.nouvelleSerie(20, Math.random, { activite: MonBoulier.CONSTRUIRE, porte: "oreille" });
    MonBoulier.repondre(serie, serie.attendu);
    MonBoulierMemoire.noterReponse(serie, { c: 1, a: serie.activite, m: serie.porte }, serie.attendu);
    MonBoulierMemoire.garderReglages({ classe: 1 });
    return MonBoulierMemoire.reponses().length === 1;
  }));
  await appli.waitForTimeout(1500);
  assert.deepEqual(await appli.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("mathsgo-mon-boulier"))), [], `${format} : rien sur l'appareil`);
  assert.equal(JSON.stringify(await s.lire(0)), avant, `${format} : rien au serveur`);
  assert.deepEqual(ctx.erreurs, [], `${format} : aucune erreur de page`);
  await ctx.close();
  return { format, tableau, fiche };
}

// Ma classe › Applis : Mon boulier se coche dans « Le travail du jour » ; Noé a le point orange, jusqu'à dix bonnes réponses.
async function travailDuJour(nav, s) {
  for (const [format, vp] of [FORMATS[0], FORMATS[2]]) {
    const ctx = await monde(nav, s, vp);
    await ctx.addInitScript((j) => { if (location.pathname.startsWith("/prof")) sessionStorage.setItem("mathsgo-suivi-jeton", j); }, await s.connexion());
    const page = await ctx.newPage();
    await page.goto(`${ESPACE}prof/index.php`);
    await page.waitForFunction(() => document.querySelectorAll("#lc-tableau tbody tr").length >= 3, null, { timeout: 30000 });
    await page.evaluate(() => document.getElementById("onglet-applis").click());
    await page.click("#jour-tete");
    const boite = page.locator('#jour-choix input[value="mon-boulier"]');
    await boite.waitFor();
    assert.match(await page.locator("#jour-choix").innerText(), /Mon boulier\s*Le nombre du jour, ou 10.réussites du premier coup/);
    await boite.check();
    await page.click("#jour-enregistrer");
    await page.waitForFunction(() => !document.getElementById("message-jour").hidden);
    assert.ok(await deborde(page) <= 0, `${format} : la carte ne déborde pas`);
    await page.locator("#bloc-jour").scrollIntoViewIfNeeded();
    await photo(page, `${format}-10-travail-du-jour`);
    const eleve = await ctx.newPage();
    const points = async () => { await eleve.locator("#applis li", { hasText: "Mon boulier" }).waitFor(); await eleve.waitForTimeout(1200); return eleve.locator("#applis li", { hasText: "Mon boulier" }).locator(".point-a-faire").count(); };
    if (format === "telephone") {
      await eleve.goto(ESPACE);
      await eleve.locator("#code").pressSequentially(s.codes[1]);
      if (await eleve.locator("#ecran-espace").isHidden()) await eleve.click("#valider");
      assert.equal(await points(), 1, "Noé : à faire");
      await photo(eleve, `${format}-11-a-faire`);
      await eleve.locator("#applis li", { hasText: "Mon boulier" }).locator("a, button").first().click();
      await eleve.waitForSelector("#suivi-repere:not([hidden]) .repere-prenom");
      await eleve.evaluate(() => {
        const vrai = Date.now;
        for (let i = 0; i < 10; i += 1) {
          Date.now = () => vrai() + 1000 * i; // une réponse par seconde
          const serie = MonBoulier.nouvelleSerie(10, Math.random, { activite: MonBoulier.LIRE, porte: "chiffres" });
          const juste = serie.attendu;
          MonBoulier.repondre(serie, juste);
          MonBoulierMemoire.noterReponse(serie, { c: 0, a: serie.activite, m: serie.porte }, juste);
        }
        Date.now = vrai;
      });
      await eleve.waitForTimeout(2000);
      await eleve.locator(".haut a.rond").click();
      await eleve.waitForURL(`${ESPACE}**`);
      assert.equal(await points(), 0, "Noé : dix bonnes réponses, fini");
      await photo(eleve, `${format}-12-fini`);
    }
    assert.deepEqual(ctx.erreurs, []);
    await ctx.close();
  }
}

(async () => {
  if (cp.spawnSync("php", ["-v"]).status !== 0) { console.log("Mon boulier et le suivi : PHP absent, la recette n'est pas jouée ici."); return; }
  const s = await demarrer();
  const nav = await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {});
  try {
    await sansCode(nav, s);
    // PROF=1 : la partie professeur seule.
    if (!process.env.PROF) for (const [format, vp] of FORMATS) console.log(JSON.stringify(await eleve(nav, s, format, vp)));
    await travailDuJour(nav, s);
    for (const [format, vp] of [FORMATS[0], FORMATS[2]]) console.log(JSON.stringify(await professeur(nav, s, format, vp), null, 1));
  } finally {
    await nav.close();
    s.arreter();
  }
  console.log("Mon boulier et le suivi : recette verte");
})().catch((e) => { console.error(e); process.exit(1); });
