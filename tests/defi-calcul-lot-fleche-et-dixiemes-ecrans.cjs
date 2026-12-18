// Recette des écrans du lot « la flèche en cours et les dixièmes qui
// s'écrivent » (planches N3 et N1 validées par Gwenaël le 18/12/2026). La
// vraie page, un élève connecté par code (serveur simulé).
//
//   node tests/defi-calcul-lot-fleche-et-dixiemes-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-fleche-et-dixiemes-ecrans.cjs
//   Tailles : 320 × 568, 360 × 740, 390 × 664 (téléphones), 1440 × 900 (ordinateur).
//   SORTIE=captures/ … : les captures. TAILLES=320,390 : seulement ces largeurs.
//
// À chaque taille :
//  - 25 − 8 (A6-3, « Avec le dessin ») : au 1er calcul, seule la flèche
//    − 10 se trace ; au 2e, − 10 pâlit et + 2 se trace ; à la fin, le saut
//    − 8 se trace ; la flèche s'anime (sans mouvement si l'appareil le
//    demande) ; « Bravo » ;
//  - 3 + 8/10 (D1-1, le carré à colorier) : « 1 » sous les trois carrés
//    pleins, 0,1 … 0,8 sous le carré à chaque toucher ; Valider reste
//    atteignable ; « Bravo ».
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const playwright = require("playwright");

const RACINE = process.env.RACINE_DEPOT ? path.resolve(process.env.RACINE_DEPOT) : path.resolve(__dirname, "..");
const P = require(path.join(RACINE, "outils/calcul_mental/defi_calcul_mon_parcours.js"));
const PAGE = "/outils/calcul_mental/defi_calcul_modules.html?test";
const SORTIE = process.env.SORTIE ? path.resolve(process.env.SORTIE) : null;
const SEULEMENT = process.env.SEULEMENT || "";
const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json"};
const espaces = t => String(t || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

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
async function ouvrir(nav, base, largeur, hauteur, mouvement = "reduce") {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: mouvement});
  const p = await ctx.newPage();
  if (process.env.LENT && process.env.NAVIGATEUR !== "webkit") { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", {rate: +process.env.LENT}); }
  await p.clock.install({time: new Date("2026-12-15T09:00:00+04:00")});
  await p.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem("mathsgo-suivi-code", "7K3M9P"); } catch (e) {} window.open = () => null; });
  await p.route("https://suivi.mathsgo.re/**", async r => {
    const c = JSON.parse(r.request().postData() || "{}");
    const ok = d => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(d)});
    if (r.request().url().endsWith("/api/eleve.php")) return ok({ok: true, prenom: "Léa", classe: "405", applis: [], reglages: {}});
    if (c.lire) return ok({ok: true, existe: true, parcours: P.creerParcours(), revision: 1});
    return ok({ok: true, revision: 2});
  });
  const erreurs = [];
  p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(base + PAGE);
  for (let i = 0; i < 30; i += 1) await pause(p, 100);
  // La page doit avoir fini de s'ouvrir (« Commencer » écrit) avant qu'on
  // pose un calcul : sur une machine lente, sinon, l'ouverture arrive après
  // et remplace le calcul posé par un autre.
  const prete = () => p.evaluate(() => /minutes|Continuer|Encore/.test((document.getElementById("carte-continuer") || {}).textContent || ""));
  for (let i = 0; i < 600 && !(await prete()); i += 1) await pause(p, 100);
  assert.ok(await prete(), "la page s'est ouverte");
  // L'horloge de la page s'arrête : seules les pauses de la recette la font
  // avancer. (Sinon, sur une machine lente, le temps réel passe pendant les
  // clics : après « Bravo », le calcul suivant arrive avant qu'on lise la bulle.)
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1000));
  await pause(p, 100);
  return {ctx, p, erreurs};
}
const pauseCourte = p => pause(p, 250);
const toucher = async (p, t) => {
  for (const c of String(t)) await p.click(`#play [data-key="${c === "-" ? "−" : c}"], #touches [data-key="${c === "-" ? "−" : c}"]`);
  await pause(p, 60);
};
const valider = async p => { await p.click("#validate"); await pauseCourte(p); };
// Une réponse écrite (« 8/3 », « 7√6 », « 5,5 ») : chaque morceau, puis Valider.
async function repondre(p, ecrite) { for (const morceau of String(ecrite).split(/[\/√]/)) { await toucher(p, morceau); await valider(p); } }
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); numero += 1; await p.screenshot({path: path.join(SORTIE, `${String(numero).padStart(2, "0")}-${nom}.png`)}); }
async function tient(p, quoi) {
  const large = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.equal(large, true, `${quoi} : pas de défilement de côté`);
}
const poser = (p, cle, texte, mode = "image") => p.evaluate(([m, n, t, o]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, o), [...cle.split("-").map((x, i) => i ? +x : x), texte, mode]);
const etapes = p => p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.etapesDessin());
const bulle = p => p.evaluate(() => document.querySelector("#answer-feedback").textContent);
// La plus petite hauteur d'un texte du dessin, en pixels à l'écran.
const plusPetitTexte = p => p.evaluate(() => Math.min(...[...document.querySelectorAll("#aide svg text")].filter(t => t.textContent.trim()).map(t => t.getBoundingClientRect().height)));

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}



// Ce que montre la droite : les étiquettes des flèches qui se tracent, des
// pâles, des autres ; l'animation de la flèche qui se trace.
const droite = p => p.evaluate(() => {
  const svg = document.querySelector("#aide svg");
  const etiquettes = sel => [...svg.querySelectorAll(sel)].map(t => t.textContent.trim()).filter(t => /^[+−]/.test(t));
  const trace = svg.querySelector(".dc-fl-trace");
  return {
    toutes: etiquettes("text"),
    pales: etiquettes('g[opacity=".3"] text'),
    traces: etiquettes(".dc-fl-bout text"),
    animation: trace ? getComputedStyle(trace).animationName : null
  };
});

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [360, 740, "petit-tel"], [390, 664, "tel"], [1366, 657, "ordi-bas"], [1440, 900, "ordi"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    for (const mouvement of ["no-preference", "reduce"]) {
      await cas(`25 − 8 (${mouvement === "reduce" ? "sans mouvement" : "animée"}) : la flèche en cours, puis le grand saut, puis « Bravo »`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur, mouvement);
        assert.equal(await poser(p, "A6-3", "25 − 8 = □"), true, "posé");
        await pause(p, 300);
        let d = await droite(p);
        assert.deepEqual(d.toutes, ["− 10"], "1er calcul : seule la flèche − 10");
        assert.deepEqual(d.traces, ["− 10"]);
        assert.equal(d.animation, mouvement === "reduce" ? "none" : "dc-fl-trace");
        await tient(p, "1er calcul");
        await photo(p, `${appareil}-1-moins10`);
        await toucher(p, "15"); await valider(p); await pause(p, 300);
        d = await droite(p);
        assert.deepEqual(d.toutes, ["− 10", "+ 2"], "2e calcul : − 10 et + 2, pas encore − 8");
        assert.deepEqual(d.pales, ["− 10"]);
        assert.deepEqual(d.traces, ["+ 2"]);
        await photo(p, `${appareil}-2-plus2`);
        await toucher(p, "17"); await valider(p);
        d = await droite(p);
        assert.deepEqual(d.toutes.sort(), ["+ 2", "− 10", "− 8"].sort(), "la fin : le grand saut − 8");
        assert.deepEqual(d.traces, ["− 8"]);
        await photo(p, `${appareil}-3-moins8`);
        assert.match(await bulle(p), /Bravo|Juste|juste/);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
    await cas("3 + 8/10 : « 1 » sous les carrés pleins, 0,1 … 0,8 sous le carré, puis « Bravo »", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await poser(p, "D1-1", "3 + 8/10 = □", "manip"), true, "posé");
      await pause(p, 300);
      const nombres = () => p.evaluate(() => [...document.querySelectorAll(".dc-carre-nombre")].map(b => b.textContent));
      assert.deepEqual(await nombres(), ["1", "1", "1", ""]);
      for (let k = 1; k <= 8; k += 1) {
        await p.click(".dc-carre-grand svg");
        await pause(p, 200);
        assert.deepEqual(await nombres(), ["1", "1", "1", `0,${k}`], `toucher ${k}`);
      }
      await tient(p, "le carré colorié");
      await photo(p, `${appareil}-dixiemes`);
      await p.locator("#validate").scrollIntoViewIfNeeded();
      const bas = await p.evaluate(() => document.querySelector("#validate").getBoundingClientRect().bottom);
      assert.ok(bas <= hauteur + 1, `Valider à l'écran (${Math.round(bas)} / ${hauteur})`);
      await repondre(p, "3,8");
      await pause(p, 200);
      assert.match(await bulle(p), /Bravo|Juste|juste/);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
