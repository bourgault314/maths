// Recette des écrans du lot « entraînement sans répétition » (24/12/2026) :
// « Je m'entraîne » évite les deux dernières séries de l'étoile — étoile
// gagnée, J'apprends d'une étoile pas gagnée, onglet « Séries ».
//
//   node tests/defi-calcul-lot-entrainement-ecrans.cjs
//   SORTIE=captures/ … : les captures ; NAVIGATEUR=webkit : Safari.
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
  const webkit = process.env.NAVIGATEUR === "webkit";
  const nav = await playwright[webkit ? "webkit" : "chromium"].launch(!webkit && process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  let echecs = 0;
  const cas = async (nom, f) => { try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${e && e.stack || e}`); } };
  for (const [largeur, hauteur] of [[390, 664], [1366, 657]]) {
    const f = `${largeur}x${hauteur}`;
    const ouvrir = async code => {
      const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, hasTouch: largeur < 620, isMobile: largeur < 620, timezoneId: "Indian/Reunion", locale: "fr-FR"});
      const p = await ctx.newPage();
      p.erreurs = [];
      p.on("pageerror", e => p.erreurs.push(e.message));
      await p.clock.install({time: new Date("2027-01-12T09:00:00+04:00")});
      await p.addInitScript(c => { if (c) sessionStorage.setItem("mathsgo-suivi-code", c); window.open = () => null; }, code);
      await p.route("https://suivi.mathsgo.re/**", async r => {
        const c = JSON.parse(r.request().postData() || "{}");
        const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
        if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "605", applis: [], reglages: {"defi-calcul": {etage: 6}}});
        return ok(c.lire ? {ok: true, existe: true, parcours: P.creerParcours(), revision: 1} : {ok: true, revision: 2});
      });
      await p.goto(base + PAGE);
      await attendre(p);
      return p;
    };
    // Des réponses justes, au clavier, tant que la série `genre` se joue.
    const jouer = async (p, genre, combien) => {
      const vues = [];
      for (let i = 0; i < combien; i += 1) {
        assert.equal(await appel(p, "genre"), genre, `calcul ${i + 1}`);
        const c = await appel(p, "calcul");
        vues.push(CORE.empreinteDeQuestion(c));
        await p.keyboard.type(CORE.ecrireReponse(c, c.reponse).replace(/[\s\u00a0\u202f]/g, ""));
        await pause(p, 80);
        await p.keyboard.press("Enter");
        await pause(p, 1500);
        const suite = p.locator("#next:visible, #continuer:visible");
        if (await suite.count()) { await suite.first().click(); await pause(p, 400); }
      }
      return vues;
    };
    const communs = (a, b) => b.filter(e => a.includes(e));
    const p = await ouvrir("7K3M9P");
    await cas(`${f} : étoile gagnée, « Je m’entraîne » évite les deux dernières séries, la page rechargée aussi`, async () => {
      const lancer = async () => { assert.ok(await appel(p, "entrainer", "M10", 3, "rattrape")); await pause(p, 600); return jouer(p, "rattrape", 6); };
      assert.ok(await appel(p, "tenter", "M10", 3));
      await pause(p, 600);
      const a = await jouer(p, "tente", 6);
      const b = await lancer();
      assert.deepEqual(communs(a, b), [], "après « Je tente »");
      await p.reload();
      await attendre(p);
      assert.deepEqual(communs(b, await lancer()), [], "après la page rechargée");
    });
    await cas(`${f} : étoile pas gagnée, J’apprends pose d'autres questions, sans aide, la page rechargée aussi`, async () => {
      const lancer = async () => {
        assert.ok(await appel(p, "montrer", "A6", 3));
        await pause(p, 400);
        await p.locator("#jap .jap-type").first().click();
        await pause(p, 400);
        for (let i = 0; i < 6 && await p.locator("#jap .jap-bas .primary:visible").count(); i += 1) { await p.locator("#jap .jap-bas .primary").click(); await pause(p, 400); }
        await p.locator("#jap-tete button", {hasText: "Sans aide"}).click();
        await pause(p, 400);
        return jouer(p, "apprends", 3);
      };
      let avant = await lancer();
      assert.equal(new Set(avant).size, 3);
      for (let k = 0; k < 2; k += 1) {
        if (k) { await p.reload(); await attendre(p); }
        const apres = await lancer();
        assert.deepEqual(communs(avant, apres), []);
        avant = apres;
      }
    });
    const v = await ouvrir(null);
    await cas(`${f} : « Séries », « Je m’entraîne » deux fois de suite, vingt questions différentes`, async () => {
      const lancer = async () => {
        await v.click("#onglet-series");
        await pause(v, 300);
        await v.locator("#series-moi button, button").filter({hasText: /^Je m’entraîne|Choisir mes étoiles|^Je choisis/}).first().click();
        await pause(v, 300);
        if (await v.locator("#pj-vider:visible").count()) await v.click("#pj-vider");
        const {etage} = P.carteEleve(null, CORE.carte()).etages.find(x => x.lignes.some(l => l.etoiles.some(y => y.module === "A6" && y.niveau === 3)));
        await v.selectOption("#pj-etage", String(etage));
        await v.click('.pj-ligne button[data-cle="A6-3"]');
        await v.click('#pj-calculs button[data-valeur="10"]');
        await v.click("#pj-lancer");
        await pause(v, 600);
        const vues = await jouer(v, "choix", 10);
        await pause(v, 600);
        return vues;
      };
      const a = await lancer();
      if (SORTIE) { fs.mkdirSync(SORTIE, {recursive: true}); await v.screenshot({path: path.join(SORTIE, `${f}-bilan.png`)}); }
      await v.reload();
      await attendre(v);
      const b = await lancer();
      assert.equal(new Set([...a, ...b]).size, 20);
    });
    await cas(`${f} : aucune erreur dans la page`, async () => assert.deepEqual([...p.erreurs, ...v.erreurs], []));
    await p.context().close();
    await v.context().close();
  }
  await nav.close();
  serveur.close();
  process.exit(echecs ? 1 : 0);
})();
