// Recette des écrans du lot « une question à la fois » (23/12/2026, demande de
// Gwenaël : dans les tables, chaque ligne ajoutée poussait le clavier hors de
// l'écran, puis la bande rapetissait). La vraie page, un élève connecté.
//
//   node tests/defi-calcul-lot-une-question-a-la-fois-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-une-question-a-la-fois-ecrans.cjs
//
// Ce qui est vérifié, réponse après réponse, à l'ordinateur (1366 × 657) et au
// téléphone (390 × 844, 320 × 568) : deux lignes au plus sous le dessin ; le
// cadre ne déborde pas ; « Valider » reste à l'écran ; le pavé ne bouge pas ;
// le dessin garde sa largeur et sa place.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const FORMATS = [[1366, 657], [390, 844], [320, 568]];
const ECRANS = [
  ...["M4-3", "M4-4", "M4-5", "M4-6", "M4-7", "M4-8"].flatMap(cle => [[cle, "montrer"], [cle, "ecrire", 7]]),
  ["M4-6", "dessinEtapes", 0, 11],
  ...["M1-3", "M1-4", "M6-1", "M6-2", "M9-1", "M13-1", "M13-2", "C5-2"].map(cle => [cle, "dessinEtapes", 0, 11])
];

function servir() {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => serveur.listen(0, "127.0.0.1", () => ok(serveur)));
}
const pause = async (p, ms) => { await p.clock.runFor(ms); await p.waitForTimeout(20); };
const mesurer = p => p.evaluate(() => {
  const carte = document.getElementById("question-card");
  const boite = e => { if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return {x: b.left, y: b.top, l: b.width, bas: b.bottom}; };
  const lignes = [...document.querySelectorAll("#expression .lg > span")].filter(s => s.querySelector(".cel") && s.querySelector(".cel").getClientRects().length);
  return {deborde: carte.scrollHeight - carte.clientHeight, pave: boite(carte.querySelector(":scope > .keypad")), dessin: boite(document.querySelector("#aide > svg")),
    valider: boite(document.getElementById("validate")), lignes: lignes.length, ecran: innerHeight};
});

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright[process.env.NAVIGATEUR || "chromium"].launch();
  let justes = 0;
  const rouges = [];
  for (const [largeur, hauteur] of FORMATS) {
    const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, hasTouch: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
    const p = await ctx.newPage();
    const erreurs = [];
    p.on("pageerror", e => erreurs.push(e.message));
    await p.clock.install({time: new Date("2026-12-23T09:00:00+04:00")});
    await p.addInitScript(() => { try { sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} });
    await p.route("https://suivi.mathsgo.re/**", r => {
      const c = JSON.parse(r.request().postData() || "{}");
      const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
      if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
      return ok(c.lire ? {ok: true, existe: true, parcours: P.creerParcours(), revision: 1} : {ok: true, revision: 2});
    });
    await p.goto(`${base}/outils/calcul_mental/defi_calcul_modules.html?test`);
    for (let i = 0; i < 30; i += 1) await pause(p, 100);
    for (const [cle, porte, ...reste] of ECRANS) {
      const nom = `${cle} ${porte} ${largeur} × ${hauteur}`;
      try {
        const [id, n] = cle.split("-");
        assert.ok(await p.evaluate(([porte, a]) => window.__MATHSGO_DEFI_CALCUL_TEST__[porte](...a), [porte, [id, Number(n), ...reste]]), "l'écran s'ouvre");
        await pause(p, 60);
        const reponses = await p.evaluate(porte => {
          const T = window.__MATHSGO_DEFI_CALCUL_TEST__;
          return porte === "dessinEtapes" ? T.etapesDessin().reponses : T.ecrisEnCours().map(e => window.MATHSGO_DEFI_CALCUL_CORE.ecrireReponse(e, e.reponse));
        }, porte);
        assert.ok(reponses.length >= 2, "plusieurs lignes");
        const debut = await mesurer(p);
        for (let i = 0; i <= reponses.length; i += 1) {
          const m = i ? await mesurer(p) : debut;
          const ou = `après ${i} réponse(s)`;
          // (« double de 41 = » : le calcul de départ compte pour une ligne.)
          assert.ok(m.lignes >= 1 && m.lignes <= 2, `${ou} : ${m.lignes} lignes`);
          assert.ok(m.deborde <= 1, `${ou} : le cadre déborde de ${m.deborde} px`);
          if (m.valider) assert.ok(m.valider.bas <= m.ecran, `${ou} : « Valider » sous l'écran`);
          if (i < reponses.length) {
            assert.ok(Math.abs(m.pave.y - debut.pave.y) <= 4, `${ou} : le pavé bouge de ${m.pave.y - debut.pave.y} px`);
            assert.ok(Math.abs(m.dessin.l - debut.dessin.l) <= 2 && Math.abs(m.dessin.y - debut.dessin.y) <= 2, `${ou} : le dessin bouge`);
            await p.keyboard.type(String(reponses[i]).replace(/\s/g, ""));
            await p.keyboard.press("Enter");
            await pause(p, 400);
          } else if (largeur > 620) {
            assert.ok(Math.abs(m.dessin.l - debut.dessin.l) <= 2, `${ou} : le dessin rapetisse au « Bravo »`);
          }
        }
        assert.deepEqual(erreurs, []);
        justes += 1;
      } catch (e) { rouges.push(nom); console.log(`✗ ${nom} : ${e.message}`); }
    }
    await ctx.close();
  }
  await nav.close();
  serveur.close();
  console.log(rouges.length ? `${rouges.length} écran(s) à revoir, ${justes} ✓` : `Tout est juste (${justes} ✓)`);
  process.exit(rouges.length ? 1 : 0);
})();
