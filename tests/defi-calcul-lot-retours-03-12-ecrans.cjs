// Recette des écrans du lot « retours d'élèves du 03/12/2026 » de Défi
// calcul : la case où l'on tape a le bord bleu dans TOUTES les écritures à
// plusieurs cases (avant : seulement dans la fraction □/□).
//
//   node tests/defi-calcul-lot-retours-03-12-ecrans.cjs
//   SORTIE=captures/ … : les captures (les planches).
//
// Au téléphone (390 × 844) et à l'ordinateur (1366 × 657), pour « 31 = □ ×
// 4 + □ » (Quotient et reste), « 51/7 = □ + □/7 » (la décomposition),
// « 2/5 + 2/7 = □/□ » (la fraction, inchangée) et « 56 = □ × □ » (la 5e) :
//   - au début, la première case a le bord bleu, l'autre le bord gris ;
//   - on tape la première, Valider : la seconde a le bord bleu ;
//   - on touche la première : c'est elle qui a le bord bleu, on y retape ;
//   - rien ne bouge (les cases gardent leur place et leur taille).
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
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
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
const pause = async (p, ms) => { await p.clock.runFor(ms); await p.waitForTimeout(30); };
const appel = (p, n, ...a) => p.evaluate(([n, a]) => window.__MATHSGO_DEFI_CALCUL_TEST__[n](...a), [n, a]);
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date("2026-12-03T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {"defi-calcul": {etage: 7}}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  return {ctx, p, erreurs};
}
const taper = async (p, t) => { for (const c of String(t)) if (/[0-9,]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 60); };
const valider = async p => { await p.click("#validate"); await pause(p, 200); };
async function photo(p, nom) {
  if (!SORTIE) return;
  fs.mkdirSync(SORTIE, {recursive: true});
  const b = await p.evaluate(() => { const r = document.getElementById("expression").getBoundingClientRect(); return {y: r.y, h: r.height}; });
  const largeur = p.viewportSize().width;
  await p.screenshot({path: path.join(SORTIE, `${nom}.png`), clip: {x: 0, y: Math.max(0, b.y - 50), width: largeur, height: b.h + 100}});
}
// Les cases : leur bord (couleur calculée), leur classe, leur place.
const lesCases = p => p.evaluate(() => [...document.querySelectorAll("#expression .inline-answer[data-partie]")].map(e => {
  const s = getComputedStyle(e);
  const r = e.getBoundingClientRect();
  return {partie: e.dataset.partie, active: e.classList.contains("est-active"), bord: s.borderTopColor, fond: s.backgroundColor, ombre: s.boxShadow, boite: [r.x, r.y, r.width, r.height].map(Math.round), texte: e.textContent.trim()};
}));
const BLEU = "rgb(7, 85, 184)"; // (--blue de Défi calcul)
function controler(cases, rang, quoi) {
  cases.forEach((c, i) => {
    if (i === rang) {
      assert.ok(c.active, `${quoi} : la case ${i + 1} est celle où l'on tape`);
      assert.notEqual(c.bord, cases.find((x, j) => j !== i).bord, `${quoi} : son bord n'est pas celui des autres`);
      assert.match(c.ombre, /inset/, `${quoi} : bord épaissi par l'intérieur`);
      assert.equal(c.fond, "rgb(242, 247, 255)", `${quoi} : fond bleu très clair`);
    } else {
      assert.ok(!c.active, `${quoi} : la case ${i + 1} n'est pas active`);
      assert.equal(c.fond, "rgb(255, 255, 255)", `${quoi} : la case ${i + 1} reste blanche`);
    }
  });
}

let echecs = 0;
async function cas(nom, f) {
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
// (Lot 5e-C2b : le calcul littéral — « □𝑥 + □ », « 3(□𝑥 − □) ».)
const ETOILES = [["M11", 2, "quotient"], ["F5", 1, "decomposition"], ["F10", 2, "fraction"], ["M4", 9, "tables-5e"], ["L2", 1, "reduire"], ["L2", 2, "developper"], ["L2", 3, "factoriser"]];

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = await playwright.chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath: process.env.CHROMIUM_EXECUTABLE_PATH} : {});
  console.log("Recette du lot « retours d'élèves du 03/12 »");
  for (const [largeur, hauteur] of [[390, 844], [1366, 657]]) {
    const f = `${largeur}x${hauteur}`;
    for (const [id, n, nom] of ETOILES) {
      await cas(`${f} ${id}-${n} : le bord bleu suit la case où l'on tape`, async () => {
        const s = await ouvrir(nav, base, largeur, hauteur);
        // (Une écriture à deux cases, au cas où le premier calcul n’en a qu’une.)
        let c = null;
        for (let essai = 0; essai < 8; essai += 1) {
          assert.ok(await appel(s.p, "tenter", id, n), `${id}-${n} : « Je tente »`);
          await pause(s.p, 600);
          c = await appel(s.p, "calcul");
          if ((String(c.texte).match(/□/g) || []).length >= 2) break;
          await s.ctx.close();
          Object.assign(s, await ouvrir(nav, base, largeur, hauteur));
        }
        assert.ok((String(c.texte).match(/□/g) || []).length >= 2, `${c.texte} : deux cases`);
        let k = await lesCases(s.p);
        assert.ok(k.length >= 2, `${c.texte} : ${k.length} cases`);
        const places = k.map(x => x.boite.join(","));
        controler(k, 0, `${c.texte}, au début`);
        assert.equal(k[0].bord, BLEU, `${c.texte} : le bord bleu de maths&go`);
        await photo(s.p, `${f}-${nom}-1-debut`);
        const parts = Array.isArray(c.reponse) ? c.reponse.map(String) : String(CORE.ecrireReponse(c, c.reponse)).replace(/[  ]/g, "").split("/");
        await taper(s.p, parts[0]);
        k = await lesCases(s.p);
        controler(k, 0, `${c.texte}, la première tapée`);
        await valider(s.p);
        k = await lesCases(s.p);
        controler(k, 1, `${c.texte}, après Valider`);
        await photo(s.p, `${f}-${nom}-2-seconde`);
        // On touche la première : c'est elle qu'on tape.
        await s.p.click(`#expression .inline-answer[data-partie="${k[0].partie}"]`);
        await pause(s.p, 200);
        k = await lesCases(s.p);
        controler(k, 0, `${c.texte}, la première touchée`);
        await photo(s.p, `${f}-${nom}-3-touchee`);
        // Rien ne bouge : les cases à la même place (la première a son chiffre).
        assert.equal(k[1].boite.join(","), places[1], `${c.texte} : la seconde case n'a pas bougé`);
        assert.deepEqual(s.erreurs, []);
        await s.ctx.close();
      });
    }
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s).`); process.exit(1); }
  console.log("Tout est vert.");
})();
