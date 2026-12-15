// Recette des écrans du lot « ouverture rapide » de Défi calcul (14/12/2026).
// La vraie page, servie en local, un élève connecté par code (serveur de
// suivi simulé), au téléphone (390 × 844) et à l'ordinateur (1440 × 900) :
//   prêt      « Commencer · … minutes » est écrit (le bouton marche) en
//             moins de 4 s (≈ 0,7 s sur la machine de la recette ; 7,8 s
//             avant le lot) ; aucun vivier n'est encore fabriqué ;
//   séance    « Commencer » : un premier calcul s'affiche ;
//   étoiles   le « Je tente » de trois étoiles lourdes (Soustraire :
//             dixièmes et centièmes, Décimal ÷ 10, 10 + un chiffre) :
//             un calcul s'affiche, une bonne réponse compte juste.
//
//   node tests/defi-calcul-lot-ouverture-rapide-ecrans.cjs
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const CORE = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_core.js"));
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};

function servir() {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}
const appel = (p, n, ...a) => p.evaluate(([n, a]) => window.__MATHSGO_DEFI_CALCUL_TEST__[n](...a), [n, a]);
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, hasTouch: largeur <= 620, isMobile: largeur <= 620});
  const p = await ctx.newPage();
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Inès", classe: "5e B", applis: [], reglages: {"defi-calcul": {etage: 7}}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  await p.waitForFunction(() => /minutes|Continuer|Encore/.test((document.getElementById("carte-continuer") || {}).textContent || ""), null, {timeout: 60000});
  const pret = await p.evaluate(() => Math.round(performance.now()));
  return {ctx, p, erreurs, pret};
}
const taper = async (p, t) => {
  for (const c of String(t).replace(/-/g, "−").replace(/[\s  ]/g, "")) if (/[0-9,−]/.test(c)) await p.click(`#play [data-key="${c}"]`);
};
const nombre = v => CORE.formaterNombre(Math.round(v * 1e9) / 1e9);
const bonnes = c => (Array.isArray(c.attendus) ? c.attendus.map(nombre) : [String(CORE.ecrireReponse(c, c.reponse))]);

let echecs = 0;
async function cas(nom, f) {
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot « ouverture rapide »");
  for (const [largeur, hauteur] of [[390, 844], [1440, 900]]) {
    await cas(`${largeur} × ${hauteur} : la page est prête vite, la séance démarre`, async () => {
      const s = await ouvrir(nav, base, largeur, hauteur);
      console.log(`      « Commencer » prêt en ${s.pret} ms`);
      assert.ok(s.pret < 4000, `prêt en ${s.pret} ms`);
      assert.equal(await s.p.evaluate(() => window.MATHSGO_DEFI_CALCUL_CORE.viviersPrepares()), 0, "aucun vivier fabriqué à l'ouverture");
      await s.p.click("#carte-continuer");
      await s.p.waitForTimeout(800);
      const vu = await s.p.evaluate(() => { const e = document.getElementById("expression"); return Boolean(e && e.getBoundingClientRect().height > 0 && e.textContent.trim()); });
      assert.ok(vu, "un premier calcul s'affiche");
      assert.deepEqual(s.erreurs, []);
      await s.ctx.close();
    });
    for (const cle of ["D7-3", "D3-1", "A1-2"]) {
      await cas(`${largeur} × ${hauteur} : le « Je tente » de ${cle}`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur);
        const [id, n] = [cle.split("-")[0], Number(cle.split("-")[1])];
        const t0 = Date.now();
        assert.ok(await appel(s.p, "tenter", id, n), cle);
        await s.p.waitForTimeout(600);
        const c = await appel(s.p, "calcul");
        console.log(`      ${cle} ouvert en ${Date.now() - t0} ms (avec l'attente de l'animation)`);
        assert.ok(c && c.texte, `${cle} : un calcul`);
        for (const v of bonnes(c)) { await taper(s.p, v); await s.p.click("#validate"); await s.p.waitForTimeout(250); }
        const r = (await appel(s.p, "tentative")).reponses;
        assert.deepEqual(r, [true], `${cle} ${c.texte} : la bonne réponse compte juste`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
  }
  await nav.close();
  serveur.close();
  console.log(echecs ? `${echecs} échec(s).` : "Tout est vert.");
  process.exit(echecs ? 1 : 0);
})();
