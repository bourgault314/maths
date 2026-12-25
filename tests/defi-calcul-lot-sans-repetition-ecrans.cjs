// Recette des écrans du lot « sans répétition » : dans la vraie page, « × 25
// seul » deux fois de suite, puis la page rechargée ; puis une classe qui part
// du CM1 (lot « ceinture de départ ») : « Commencer », l'étoile gagnée, et ses
// calculs du jour, avec d'autres nombres.
//
//   node tests/defi-calcul-lot-sans-repetition-ecrans.cjs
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
    await cas(`${f} : deux séries de « Multiplier par 25 », douze questions différentes`, async () => {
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
    await cas(`${f} : la classe part du CM1, puis les calculs du jour avec d'autres nombres`, async () => {
      let parcours = P.creerParcours();
      const ouvrir = async jour => {
        const autre = await nav.newContext({viewport: {width: largeur, height: hauteur}, timezoneId: "Indian/Reunion", locale: "fr-FR", storageState: garde});
        const q = await autre.newPage();
        q.on("pageerror", e => erreurs.push(e.message));
        await q.clock.install({time: new Date(`${jour}T09:00:00+04:00`)});
        await q.addInitScript(() => { sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); window.open = () => null; });
        await q.route("https://suivi.mathsgo.re/**", async r => {
          const c = JSON.parse(r.request().postData() || "{}");
          const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
          if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "605", applis: [], reglages: {"defi-calcul": {depart: 4}}});
          return ok(c.lire ? {ok: true, existe: true, parcours, revision: 1} : {ok: true, revision: 2});
        });
        await q.goto(base + PAGE);
        await attendre(q);
        await q.evaluate(() => [...document.querySelectorAll("button")].find(b => b.offsetParent && /^Commencer/.test(b.textContent.trim())).click());
        for (let i = 0; i < 10; i += 1) await pause(q, 200);
        return {autre, q};
      };
      const repondreJuste = async (q, genre) => {
        const vues = [];
        for (let i = 0; i < 12 && await appel(q, "genre") === genre; i += 1) {
          const c = await appel(q, "calcul");
          if (!c) break;
          vues.push({cle: `${c.module}-${c.niveau}`, e: CORE.empreinteDeQuestion(c), texte: c.texte});
          await q.keyboard.type(CORE.ecrireReponse(c, c.reponse).replace(/[\s\u00a0\u202f]/g, ""));
          await pause(q, 80);
          await q.keyboard.press("Enter");
          await pause(q, 3000);
        }
        return vues;
      };
      let garde = {cookies: [], origins: []};
      const un = await ouvrir("2027-01-11");
      assert.equal(await appel(un.q, "genre"), "tente");
      const {module, niveau} = await appel(un.q, "etape");
      const cle = `${module}-${niveau}`;
      const etage = P.carteEleve(null, CORE.carte()).etages.find(x => x.lignes.some(l => l.etoiles.some(y => y.module === module && y.niveau === niveau))).etage;
      assert.equal(etage, 4, `« Commencer » pose le CM1 : ${cle}`);
      assert.notEqual(CORE.niveauDe(cle).niveau.type, "F", `${cle} : pas du par cœur`);
      const serie = await repondreJuste(un.q, "tente");
      assert.equal(serie.length, CORE.tailleTentative ? CORE.tailleTentative(cle) : serie.length);
      parcours = await appel(un.q, "parcours");
      const ligne = parcours.modules[module];
      assert.ok(ligne.b[niveau - 1] > 0, `${cle} : l'étoile du CM1 est gagnée`);
      garde = await un.autre.storageState();
      await un.autre.close();
      const deux = await ouvrir(ligne.e[niveau - 1]);
      assert.equal(await appel(deux.q, "genre"), "jour");
      const retours = await repondreJuste(deux.q, "jour");
      if (process.env.VOIR) console.log(cle, serie.map(x => x.texte), retours.map(x => x.texte));
      assert.ok(retours.length >= 2 && retours.every(x => x.cle === cle), `${cle} : ses calculs du jour`);
      assert.deepEqual(retours.filter(x => serie.some(y => y.e === x.e)).map(x => x.texte), [], "d'autres nombres que dans « Je tente »");
      await deux.autre.close();
    });
    await cas(`${f} : aucune erreur dans la page`, async () => assert.deepEqual(erreurs, []));
    await ctx.close();
  }
  await nav.close();
  serveur.close();
  process.exit(echecs ? 1 : 0);
})();
