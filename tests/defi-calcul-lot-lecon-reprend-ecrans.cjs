// Défi calcul, lot « la leçon reprend où elle s'était arrêtée » (18/12/2026) :
// la VRAIE page, au navigateur, élève connecté (faux serveur de suivi).
//
// Hors CI : ni « npm run verifier » ni « node --test » ne lancent ce fichier.
//   node tests/defi-calcul-lot-lecon-reprend-ecrans.cjs
// Captures : SORTIE=<dossier> node tests/defi-calcul-lot-lecon-reprend-ecrans.cjs
// Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-lecon-reprend-ecrans.cjs
//
// Le jour 1, J'apprends de M6-1 (× 4, sans outil à manipuler) : « On te
// montre », puis la leçon avec le dessin ; des réponses fausses jusqu'à ce
// que le temps de la séance passe : « On continue demain », la leçon pas
// finie. L'étape (le dessin) est gardée sur l'appareil.
// Le jour 2, même appareil : J'apprends reprend AU DESSIN, sans « On te
// montre », « On reprend là où tu en étais. » ; la leçon finie (J'écris),
// les cas commencent et l'étape gardée s'efface.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const CARTE = CORE.carte();
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const CLE = "mathsgo-defi-calcul-lecon";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon", ".webp": "image/webp"};

function servir() {
  const serveur = http.createServer((requete, reponse) => {
    const fichier = path.join(RACINE, decodeURIComponent(new URL(requete.url, "http://x").pathname));
    if (!fichier.startsWith(RACINE) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) { reponse.writeHead(404); reponse.end(); return; }
    reponse.writeHead(200, {"Content-Type": TYPES[path.extname(fichier)] || "application/octet-stream"});
    fs.createReadStream(fichier).pipe(reponse);
  });
  return new Promise(fini => serveur.listen(0, "127.0.0.1", () => fini(serveur)));
}

// Tout ce qui vient avant M6-1 est gagné (boîte 4, rien de dû).
function parcoursAvantM6() {
  const brut = {version: P.VERSION, modules: {}, jours: ["2026-11-19", "2026-11-20"], seances: ["2026-11-19", "2026-11-20"], paliers: ["2026-11-01", "2026-11-01", "2026-11-01", "2026-11-01"]};
  for (const c of P.parcoursConstruit(CARTE)) {
    if (c.module === "M6" && c.niveau === 1) break;
    const k = P.NIVEAUX[c.module];
    const m = brut.modules[c.module] || (brut.modules[c.module] = {vu: "2026-11-20", b: Array(k).fill(0), e: Array(k).fill(null), d: Array(k).fill(null), s: Array(k).fill(null), a: Array(k).fill(0), f: Array(k).fill(0)});
    m.b[c.niveau - 1] = 4; m.e[c.niveau - 1] = "2026-12-02"; m.d[c.niveau - 1] = "2026-11-01"; m.s[c.niveau - 1] = "2026-11-10"; m.a[c.niveau - 1] = 1; m.f[c.niveau - 1] = 1;
  }
  return P.normaliserParcours(brut);
}

// Un élève : sa progression sur le faux serveur, son appareil (localStorage) d'un jour à l'autre.
async function ouvrir(nav, base, eleve, jour) {
  const ctx = await nav.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 1, hasTouch: true, isMobile: true,
    timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce", storageState: eleve.stockage || undefined});
  const page = await ctx.newPage();
  await page.clock.install({time: new Date(`${jour}T17:00:00+04:00`)});
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(e.message));
  await page.addInitScript(code => sessionStorage.setItem("mathsgo-suivi-code", code), "7K3M9P");
  await page.route("https://suivi.mathsgo.re/**", async route => {
    const corps = JSON.parse(route.request().postData() || "{}");
    const rendre = d => route.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (route.request().url().endsWith("/api/eleve.php")) return rendre({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (corps.lire) return rendre({ok: true, existe: true, parcours: eleve.parcours, revision: eleve.revision});
    if (corps.parcours) { eleve.parcours = corps.parcours; eleve.revision += 1; }
    return rendre({ok: true, revision: eleve.revision});
  });
  await page.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(page, 100);
  const fermer = async () => { for (let i = 0; i < 15; i += 1) await pause(page, 200); eleve.stockage = await ctx.storageState(); await ctx.close(); };
  return {page, ctx, erreurs, fermer};
}

const pause = async (page, ms = 400) => { await page.clock.runFor(ms); await page.waitForTimeout(30); };
const appel = (page, nom, ...args) => page.evaluate(([n, a]) => window.__MATHSGO_DEFI_CALCUL_TEST__[n](...a), [nom, args]);
const texte = (page, s) => page.evaluate(sel => { const e = document.querySelector(sel); return e && e.getClientRects().length ? e.textContent.replace(/[  ]/g, " ").replace(/\s+/g, " ").trim() : null; }, s);
const garde = page => page.evaluate(k => JSON.parse(localStorage.getItem(k) || "null"), CLE);
async function touches(page, nombre) {
  for (const c of CORE.formaterNombre(nombre)) if (c.trim()) await page.click(`#play [data-key="${c}"]`, {timeout: 5000});
}
async function cliquerTexte(page, motif) {
  const fait = await page.evaluate(src => {
    const re = new RegExp(src);
    const b = [...document.querySelectorAll("button, [role=button]")].find(x => x.getClientRects().length && !x.disabled && re.test((x.innerText || x.getAttribute("aria-label") || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim()));
    if (b) b.click();
    return Boolean(b);
  }, motif.source);
  await pause(page, 600);
  return fait;
}
async function photo(page, nom) {
  if (!SORTIE) return;
  fs.mkdirSync(SORTIE, {recursive: true});
  await page.screenshot({path: path.join(SORTIE, `${nom}.png`)});
}
const ETOILE = /^× 4 : le double du double/;

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch()
    : await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  const eleve = {parcours: parcoursAvantM6(), revision: 1, stockage: null};
  let echecs = 0;
  const cas = async (nom, fn) => {
    try { await fn(); console.log(`ok      ${nom}`); } catch (e) { echecs += 1; console.log(`ÉCHEC   ${nom} : ${e.message}`); }
  };

  await cas("jour 1 : la leçon arrêtée par le temps garde son étape (le dessin) sur l'appareil", async () => {
    const s = await ouvrir(nav, base, eleve, "2026-11-23");
    assert.ok(await cliquerTexte(s.page, ETOILE), "l'étoile M6-1 sur la carte");
    assert.ok(await cliquerTexte(s.page, /^J’apprends/), "J'apprends dans le panneau");
    await pause(s.page, 2000);
    // On te montre : le calcul de l'exemple, juste.
    for (let i = 0; i < 30 && !(await appel(s.page, "entrainement")); i += 1) {
      const expr = await texte(s.page, "#expression");
      if (expr && await s.page.isVisible("#validate")) {
        const v = Function(`return ${expr.replace(/=.*$/, "").replace(/×/g, "*").replace(/−/g, "-")}`)();
        await touches(s.page, v);
        await s.page.click("#validate");
        await pause(s.page, 3000);
      } else if (!(await cliquerTexte(s.page, /^(Suivant|J’ai compris|Continuer)/))) break;
    }
    assert.equal((await appel(s.page, "entrainement")).outil, "image", "la leçon : avec le dessin");
    // Des réponses fausses, 20 s chacune, jusqu'à l'arrêt.
    for (let n = 0; n < 45 && !(await texte(s.page, "#result-title")); n += 1) {
      const c = await appel(s.page, "calcul");
      await touches(s.page, c.reponse + 1);
      await s.page.click("#validate");
      await pause(s.page, 4000);
      if (await s.page.isVisible("#validate")) await s.page.click("#validate").catch(() => {});
      await pause(s.page, 20000);
    }
    await photo(s.page, "j1-arret");
    assert.equal(await texte(s.page, "#result-title"), "On continue demain");
    assert.deepEqual(await garde(s.page), {"7K3M9P": {"M6-1": {jour: "2026-11-23", etape: 1}}});
    assert.equal((await appel(s.page, "parcours")).modules.M6.ar[0], 3, "un arrêt, pendant la leçon (le moteur ne change pas)");
    assert.deepEqual(s.erreurs, []);
    await s.fermer();
  });

  await cas("jour 2 : J'apprends reprend au dessin, sans « On te montre » ; aux cas, l'étape gardée s'efface", async () => {
    const s = await ouvrir(nav, base, eleve, "2026-11-24");
    assert.ok(await cliquerTexte(s.page, ETOILE));
    assert.match(await texte(s.page, "#carte-panneau"), /On reprend là où tu en étais\./);
    assert.ok(await cliquerTexte(s.page, /^J’apprends/));
    await pause(s.page, 2000);
    await photo(s.page, "j2-reprise");
    const e = await appel(s.page, "entrainement");
    assert.ok(e, "pas de « On te montre » : un calcul de la leçon");
    assert.equal(e.outil, "image", "avec le dessin");
    // (19/12/2026 : plus de bulle de reprise, demande de Gwenaël.)
    assert.ok(await s.page.isHidden("#annonce"), "pas de bulle de reprise");
    assert.match(await texte(s.page, "#question-count"), /^Calcul 1$/);
    for (let k = 0; k < 20 && !/^Cas/.test(await texte(s.page, "#question-count") || ""); k += 1) {
      const ecris = await appel(s.page, "ecrisEnCours");
      if (ecris && ecris.length) {
        try { for (const et of ecris) { await touches(s.page, et.reponse); await s.page.click("#validate"); await pause(s.page, 700); } }
        catch (_) { await cliquerTexte(s.page, /^Suivant/); await pause(s.page, 1500); }
        continue;
      }
      const c = await appel(s.page, "calcul");
      const etape = await appel(s.page, "caseDuDessin");
      await touches(s.page, etape ? etape.reponse : c.reponse);
      await s.page.click("#validate");
      await pause(s.page, 2500);
    }
    await photo(s.page, "j2-cas");
    assert.match(await texte(s.page, "#question-count"), /^Cas 1 sur \d+$/);
    assert.equal(Object.keys((await garde(s.page))["7K3M9P"] || {}).length, 0, "l'étape gardée est effacée");
    assert.deepEqual(s.erreurs, []);
    await s.ctx.close();
  });

  await nav.close();
  serveur.close();
  if (echecs) { console.log(`\n${echecs} échec(s)`); process.exit(1); }
  console.log("\nTout est conforme.");
})();
