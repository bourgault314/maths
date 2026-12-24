// Défi calcul, lot « écran de chargement » (24/12/2026, demande de Gwenaël) :
// entre la tuile et la carte, un seul écran (le fond, puis l'icône si ça dure),
// plus de cadre blanc vide ; il s'en va dès que la carte est prête, et il ne
// bloque pas la page quand un script manque.
//   node tests/defi-calcul-lot-ecran-de-chargement-ecrans.cjs
// Captures : SORTIE=<dossier> ; Safari : NAVIGATEUR=webkit.
"use strict";
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const playwright = require("playwright");
const RACINE = path.join(__dirname, "..");
const SORTIE = process.env.SORTIE || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png"};
const servir = () => new Promise(ok => {
  const s = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(q.url.split("?")[0]));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  }).listen(0, "127.0.0.1", () => ok(s));
});
const etat = p => p.evaluate(() => {
  const o = document.getElementById("ouverture"), s = getComputedStyle(o), i = o.querySelector("img");
  const r = i.getBoundingClientRect();
  return {icone: s.display !== "none", opacite: Number(s.opacity), image: i.naturalWidth > 0,
    milieu: Math.abs(r.left + r.width / 2 - innerWidth / 2) < 2, cadre: getComputedStyle(document.querySelector(".shell")).visibility,
    large: document.documentElement.scrollWidth <= innerWidth};
});

(async () => {
  const site = await servir();
  const nav = await playwright[process.env.NAVIGATEUR === "webkit" ? "webkit" : "chromium"].launch();
  try {
    const url = `http://127.0.0.1:${site.address().port}/outils/calcul_mental/defi_calcul_modules.html`;
    for (const [nom, vp] of [["telephone", {width: 390, height: 844}], ["ordinateur", {width: 1366, height: 657}]]) {
      const ouvrir = async (moteur, serveur = r => r.abort()) => {
        const p = await (await nav.newContext({viewport: vp, locale: "fr-FR"})).newPage();
        await p.route(/^https:/, r => Promise.resolve(serveur(r)).catch(() => {}));
        await p.route(/defi_calcul_core\.js/, moteur);
        return p;
      };
      // 1. Le moteur tarde : l'icône au milieu, le cadre vide caché.
      let lacher; const retenu = new Promise(ok => { lacher = ok; });
      const p = await ouvrir(async r => { await retenu; await r.continue(); });
      await p.goto(url, {waitUntil: "commit"});
      await p.waitForFunction(() => { const o = document.getElementById("ouverture"); return o && getComputedStyle(o).opacity === "1"; });
      assert.deepEqual(await etat(p), {icone: true, opacite: 1, image: true, milieu: true, cadre: "hidden", large: true}, `${nom} : pendant`);
      if (SORTIE) await p.screenshot({path: path.join(SORTIE, `chargement-${nom}.png`)});
      // 2. Il arrive : la carte, sans l'icône.
      lacher();
      await p.waitForSelector("#carte-lignes .ck-case", {timeout: 60000});
      const apres = await etat(p);
      assert.equal(apres.icone, false, `${nom} : l'icône est partie`); assert.equal(apres.cadre, "visible");
      // 3. Le moteur manque : la page ne reste pas bloquée, la flèche se voit.
      const q = await ouvrir(r => r.abort());
      await q.goto(url, {waitUntil: "load"});
      await q.waitForFunction(() => !document.documentElement.classList.contains("js-attente"));
      assert.equal((await etat(q)).icone, false); assert.equal(await q.locator("#lien-retour").isVisible(), true, `${nom} : la flèche`);
      // 4. L'élève entre par un billet, le serveur ne répond pas : l'icône reste,
      //    puis la page paraît quand même (2,5 s au plus).
      const e = await ouvrir(r => r.continue(), () => new Promise(() => {}));
      await e.goto(url + "#b=" + "a".repeat(32), {waitUntil: "commit"});
      await e.waitForFunction(() => document.body && document.body.classList.contains("accueil-en-attente") && !document.documentElement.classList.contains("js-attente"), null, {timeout: 60000, polling: 20});
      const attente = await etat(e);
      assert.equal(attente.icone, true, `${nom} : l'icône attend le serveur`); assert.equal(attente.cadre, "hidden");
      await e.waitForFunction(() => getComputedStyle(document.getElementById("ouverture")).display === "none", null, {timeout: 10000});
      assert.equal((await etat(e)).cadre, "visible");
    }
    console.log("Lot « écran de chargement » : tout est juste.");
  } finally { await nav.close(); site.close(); }
})().catch(e => { console.error(e); process.exit(1); });
