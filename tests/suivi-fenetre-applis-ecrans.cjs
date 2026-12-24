"use strict";
// Recette d'écran (24/12/2026) : Mon espace ouvert par son icône, les applis
// dans la même fenêtre (_serveur/public/fenetre-applis.js). Les deux vraies
// adresses (suivi.mathsgo.re : PHP ; mathsgo.re : le dépôt), api/* simulée.
// Usage : node tests/suivi-fenetre-applis-ecrans.cjs [dossier d'images]
const cp = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const {chromium} = require("playwright");
const RACINE = path.join(__dirname, ".."), PORT = 8124, ESPACE = "https://suivi.mathsgo.re/", SITE = "https://mathsgo.re";
const images = process.argv[2] || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json"};
const APPLIS = [["defi-tables", "calcul_mental/defi_tables.html"], ["coffres", "calcul_mental/coffres_magiques_solo.html"], ["flash-anzan", "calcul_mental/flash_anzan.html"],
  ["defi-calcul", "calcul_mental/defi_calcul_modules.html"], ["defi-conversions", "conversions/defi_conversions.html"], ["splat", "splat_univers.html"], ["soley", "club_maths/soley.html"]]
  .map(([cle, page]) => ({cle, nom: cle, description: "", url: `${SITE}/outils/${page}`, ancre: null, disponible: true}));
const COURS = [{id: "3e-LIT", niveau: "3e", chapitre: "Calcul littéral", titre: "Réduire, développer", domaine: "nombres", fiches: [{id: "3e-LIT-11", n: 11, h1: "Développer", type: "méthode", url: `${SITE}/cours/3e/3e-LIT-11.html#ch=3e-LIT`}]}];
const ELEVES = {ABC234: "Lina", DEF567: "Tom"};
const BILLETS = {ABC234: "a".repeat(32), DEF567: "b".repeat(32)};

async function ouvrirPage(nav, {icone = true, panne = false} = {}) {
  const c = await nav.newContext({viewport: {width: 393, height: 793}, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block"});
  if (icone) await c.addInitScript(() => Object.defineProperty(navigator, "standalone", {get: () => true}));
  const appels = [];
  let billet = "";
  await c.route("**/*", async route => {
    const q = route.request(), u = new URL(q.url());
    if (u.hostname === "suivi.mathsgo.re" && u.pathname.startsWith("/api/")) {
      let corps = {};
      try { corps = JSON.parse(q.postData() || "{}"); } catch (_) {}
      appels.push([u.pathname, corps]);
      const rendre = o => route.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": SITE}, body: JSON.stringify(o)});
      if (u.pathname.includes("eleve.php")) {
        const code = corps.code || Object.keys(BILLETS).find(k => BILLETS[k] === corps.billet);
        if (corps.code) billet = BILLETS[corps.code];
        return rendre({ok: true, type: corps.code ? "espace" : "entree", code, prenom: ELEVES[code] || "?", classe: "5e B", reglages: {}, billet, applis: APPLIS.concat({cle: "cours", nom: "Mes cours", description: "", url: `${SITE}/cours/`, ancre: null, disponible: true}), cours: COURS});
      }
      if (u.pathname.includes("direct.php")) return rendre({ok: true, direct: false, evaluation: null, rythme: 60000});
      return rendre({ok: true, existe: false, version: 0, parcours: null, reglages: {}, prenom: ELEVES[corps.code] || "", classe: "5e B"});
    }
    if (u.hostname === "suivi.mathsgo.re") {
      const r = await fetch(`http://127.0.0.1:${PORT}${u.pathname}${u.search}`);
      const h = Object.fromEntries(r.headers);
      delete h["content-encoding"]; delete h["content-length"]; delete h["transfer-encoding"];
      return route.fulfill({status: r.status, headers: h, body: Buffer.from(await r.arrayBuffer())});
    }
    if (u.hostname !== "mathsgo.re" || panne) return route.abort();
    const f = path.join(RACINE, u.pathname === "/" ? "index.html" : decodeURIComponent(u.pathname));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({status: 404, body: ""});
    return route.fulfill({status: 200, headers: {"access-control-allow-origin": "*"}, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f)});
  });
  const p = await c.newPage();
  p.erreurs = [];
  p.appels = appels;
  p.on("pageerror", e => p.erreurs.push(String(e)));
  await p.goto(ESPACE);
  await p.evaluate(() => localStorage.setItem("mathsgo-suivi-installer", JSON.stringify({reponse: "non", jour: "2026-12-01"})));
  return p;
}
async function entrer(p, code = "ABC234") {
  await p.fill("#code", code);
  await p.click("#valider");
  await p.waitForSelector(".porte[data-cle='soley']");
}
const appliDe = async p => (await (await p.waitForSelector(".fenetre-appli.prete iframe", {timeout: 25000})).contentFrame());
const codeDe = cadre => cadre.evaluate(() => sessionStorage.getItem("mathsgo-suivi-code"));

(async () => {
  if (images) fs.mkdirSync(images, {recursive: true});
  const php = cp.spawn("php", ["-S", `127.0.0.1:${PORT}`, "-t", path.join(RACINE, "_serveur", "public")], {stdio: "ignore", env: {...process.env, PHP_CLI_SERVER_WORKERS: "6"}});
  let n = 0, faute = null, nav = null;
  const ok = (v, m) => { assert.ok(v, m); n += 1; };
  try {
    await new Promise(r => setTimeout(r, 700));
    nav = await chromium.launch();
    const cas = [];
    // Chaque appli : s'ouvre au nom de l'élève, la flèche la referme, l'accueil est relu.
    for (const appli of APPLIS) cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(`.porte[data-cle='${appli.cle}']`);
      const cadre = await appliDe(p);
      ok(p.url() === ESPACE && cadre.url().startsWith(appli.url), `${appli.cle} : dans la même fenêtre`);
      const fleche = cadre.locator('a[href*="suivi.mathsgo.re/?retour=1"]:visible').first();
      await fleche.waitFor({timeout: 25000});
      await cadre.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code") === "ABC234", null, {timeout: 20000});
      ok(await cadre.evaluate(() => innerWidth === 393 && innerHeight === 793), `${appli.cle} : tout l'écran`);
      if (images) { await p.waitForTimeout(600); await p.screenshot({path: path.join(images, `fenetre-${appli.cle}.png`)}); }
      const avant = p.appels.length;
      await fleche.click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      ok(await p.isVisible("#ecran-espace") && !(await p.isVisible("#garde")), `${appli.cle} : l'accueil revient, sans code redemandé`);
      await p.waitForTimeout(800);
      ok(p.appels.slice(avant).some(([a]) => a.includes("eleve.php")), `${appli.cle} : l'accueil est relu`);
      ok(!p.erreurs.length, `${appli.cle} : ${p.erreurs.join()}`);
      await p.context().close();
    });
    // Plus de dix minutes dans l'appli : la flèche ne redemande pas le code. Le geste « précédent » referme aussi.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(".porte[data-cle='flash-anzan']");
      const cadre = await appliDe(p);
      await p.evaluate(() => sessionStorage.setItem("mathsgo-suivi-dernier-geste", String(Date.now() - 11 * 60000)));
      await cadre.locator('a[href*="?retour=1"]:visible').first().click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      await p.waitForTimeout(500);
      ok(!(await p.isVisible("#garde")), "onze minutes de travail : pas de code au retour");
      await p.click(".porte[data-cle='flash-anzan']");
      await appliDe(p);
      await p.evaluate(() => history.back());
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      ok(await p.isVisible("#ecran-espace"), "le geste « précédent » rend l'accueil");
      await p.context().close();
    });
    // Se déconnecter DANS l'appli, puis un autre élève.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(".porte[data-cle='defi-calcul']");
      let cadre = await appliDe(p);
      await cadre.locator("text=Se déconnecter").first().click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      ok(await p.isVisible("#ecran-code") && await p.evaluate(() => !sessionStorage.getItem("mathsgo-suivi-code")), "déconnecté depuis l'appli : l'écran du code, vide");
      await entrer(p, "DEF567");
      await p.click(".porte[data-cle='defi-calcul']");
      cadre = await appliDe(p);
      await cadre.locator("text=Tom").first().waitFor({timeout: 25000});
      ok(await codeDe(cadre) === "DEF567" && !(await cadre.content()).includes("Lina"), "l'élève suivant : son code, son prénom, rien d'avant");
      await p.context().close();
    });
    // Se déconnecter DEPUIS L'ACCUEIL, et le suivant entre aussitôt.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click(".porte[data-cle='flash-anzan']");
      let cadre = await appliDe(p);
      await cadre.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code") === "ABC234", null, {timeout: 20000});
      await cadre.evaluate(() => sessionStorage.setItem("trace-du-precedent", "1"));
      await cadre.locator('a[href*="?retour=1"]:visible').first().click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      await p.click("#changer");
      ok(p.url() === ESPACE && await p.isVisible("#ecran-code"), "déconnecté depuis l'accueil, sans quitter la fenêtre");
      await entrer(p, "DEF567");
      await p.click(".porte[data-cle='flash-anzan']");
      cadre = await appliDe(p);
      await cadre.waitForFunction(() => sessionStorage.getItem("mathsgo-suivi-code") === "DEF567", null, {timeout: 20000});
      ok(await cadre.evaluate(() => sessionStorage.getItem("trace-du-precedent")) === null, "la mémoire de l'appli a été vidée avant l'élève suivant");
      await p.context().close();
    });
    // Une fiche de cours : son retour rend le chapitre.
    cas.push(async () => {
      const p = await ouvrirPage(nav);
      await entrer(p);
      await p.click("#cours-lien");
      await p.click(".cours-chap");
      await p.click(".som-carte");
      const cadre = await appliDe(p);
      await cadre.locator("a:visible", {hasText: "Mes cours"}).first().click();
      await p.waitForSelector(".fenetre-appli", {state: "detached"});
      ok(await p.isVisible(".som-carte") && p.url().endsWith("#cours=3e-LIT"), "la fiche rend son chapitre");
      await p.context().close();
    });
    // L'appli ne vient pas : jamais coincé.
    cas.push(async () => {
      const p = await ouvrirPage(nav, {panne: true});
      await entrer(p);
      await p.click(".porte[data-cle='splat']");
      await p.waitForSelector(".fenetre-appli");
      await p.waitForFunction(() => /ne s’ouvre pas/.test(document.querySelector(".fenetre-attente p").textContent));
      if (images) await p.screenshot({path: path.join(images, "fenetre-panne.png")});
      await p.click(".fenetre-attente button", {timeout: 3000});
      ok(await p.isVisible("#ecran-espace"), "l'appli ne charge pas : le bouton rend l'accueil");
      await p.context().close();
    });
    // Dans un navigateur ordinaire : rien ne change.
    cas.push(async () => {
      const p = await ouvrirPage(nav, {icone: false});
      await entrer(p);
      await p.click(".porte[data-cle='flash-anzan']");
      await p.waitForURL(/flash_anzan/);
      ok(true, "dans le navigateur, l'appli s'ouvre comme avant");
      await p.locator('a[href*="?retour=1"]:visible').first().click();
      await p.waitForSelector("#ecran-espace:not([hidden])");
      ok(p.url() === ESPACE, "et rend Mon espace comme avant");
      await p.context().close();
    });
    const rates = [];
    const file = cas.slice();
    await Promise.all([0, 1, 2, 3].map(async () => { while (file.length) { const f = file.shift(); try { await f(); } catch (e) { rates.push(e); } } }));
    if (rates.length) { rates.slice(1).forEach(e => console.error(String(e.message).slice(0, 600))); throw rates[0]; }
    console.log(`chromium : ${n} vérifications justes`);
  } catch (e) { faute = e; } finally { if (nav) await nav.close(); php.kill(); }
  if (faute) { console.error(faute); process.exit(1); }
})();
