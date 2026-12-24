// Recette des écrans du lot « sans répétition » : dans la vraie page, « × 25
// seul » deux fois de suite, puis la page rechargée.
//
//   node tests/defi-calcul-lot-sans-repetition-ecrans.cjs
//   SORTIE=captures/ … : les captures.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const servir = () => new Promise(ok => {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  serveur.listen(0, "127.0.0.1", () => ok(serveur));
});
const pause = async (p, ms) => { await p.clock.runFor(ms); await p.waitForTimeout(30); };
const appel = (p, n, ...a) => p.evaluate(([n, a]) => window.__MATHSGO_DEFI_CALCUL_TEST__[n](...a), [n, a]);
const attendre = async p => { for (let i = 0; i < 30; i += 1) await pause(p, 100); };

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  let echecs = 0;
  const cas = async (nom, f) => { try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${e && e.stack || e}`); } };
  for (const [largeur, hauteur] of [[390, 664], [1366, 657]]) {
    const f = `${largeur}x${hauteur}`;
    const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, hasTouch: largeur < 620, isMobile: largeur < 620, timezoneId: "Indian/Reunion", locale: "fr-FR"});
    const p = await ctx.newPage();
    const envois = [];
    const erreurs = [];
    p.on("pageerror", e => erreurs.push(e.message));
    await p.clock.install({time: new Date("2027-01-12T09:00:00+04:00")});
    await p.addInitScript(() => { sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); window.open = () => null; });
    await p.route("https://suivi.mathsgo.re/**", async r => {
      envois.push(r.request().postData() || "");
      const c = JSON.parse(r.request().postData() || "{}");
      const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
      if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "605", applis: [], reglages: {"defi-calcul": {etage: 6}}});
      if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
      return ok({ok: true, revision: 2});
    });
    await p.goto(base + PAGE);
    await attendre(p);
    // Une série jouée en entier, toutes les réponses justes.
    const jouer = async (id, n) => {
      assert.ok(await appel(p, "tenter", id, n));
      await pause(p, 600);
      const vues = [];
      const {total} = await appel(p, "tentative");
      for (let i = 0; i < total; i += 1) {
        const c = await appel(p, "calcul");
        vues.push(CORE.empreinteDeQuestion(c));
        if (i === 1 && SORTIE) { fs.mkdirSync(SORTIE, {recursive: true}); await p.screenshot({path: path.join(SORTIE, `${f}-${id}-${n}.png`)}); }
        for (const t of String(c.reponse).replace(".", ",")) await p.click(`#play [data-key="${t}"]`);
        await pause(p, 60);
        await p.click("#validate");
        await pause(p, 1500);
        const suite = p.locator("#next:visible, #continuer:visible");
        if (await suite.count()) { await suite.first().click(); await pause(p, 400); }
      }
      return vues;
    };
    const garde = () => p.evaluate(() => JSON.parse(localStorage.getItem("mathsgo-defi-calcul-vues") || "{}"));
    await cas(`${f} : deux séries de « × 25 seul », douze questions différentes`, async () => {
      const a = await jouer("M10", 3);
      const b = await jouer("M10", 3);
      assert.equal(new Set([...a, ...b]).size, 12);
      const ici = Object.values(await garde())[0]["M10-3"];
      assert.deepEqual(ici.t, [b, a]);
      await p.reload();
      await attendre(p);
      const c = await jouer("M10", 3);
      assert.equal(c.filter(e => b.includes(e)).length, 0, "la page rechargée se souvient");
      assert.ok(!envois.some(e => e.includes("vues") || a.some(x => e.includes(`"${x}"`))), "rien de cette mémoire n'est envoyé");
    });
    await cas(`${f} : une mémoire abîmée n'empêche rien`, async () => {
      await p.evaluate(() => localStorage.setItem("mathsgo-defi-calcul-vues", "{abîmé"));
      assert.equal((await jouer("M10", 3)).length, 6);
    });
    await cas(`${f} : aucune erreur dans la page`, async () => assert.deepEqual(erreurs, []));
    await ctx.close();
  }
  await nav.close();
  serveur.close();
  process.exit(echecs ? 1 : 0);
})();
