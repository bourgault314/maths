// Recette des écrans des lots B, C, F et J des aides validées de Défi calcul
// (« les dernières aides », planches B, C et F-J validées par Gwenaël le
// 14/12/2026). La vraie page, un élève connecté par code (serveur simulé).
//
//   node tests/defi-calcul-lot-dernieres-aides-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-dernieres-aides-ecrans.cjs
//   Tailles : 320 × 568, 360 × 740, 390 × 664 (téléphones), 1440 × 900 (ordinateur).
//   SORTIE=captures/ … : les captures. TAILLES=320,390 : seulement ces largeurs.
//   LENT=8 (Chromium) : le processeur ralenti 8 fois, comme une machine lente.
//
// « Avec le dessin », à chaque taille :
//   B  × 5 d'un nombre pair (M7-1), Décimal × 5 (D9-1) : une question en bas,
//      la réponse se range dans la bande ;
//   C  Trous à deux opérations (C4-2), Regrouper 2 et 5 (M10-1), Deux
//      opérations sur les fractions (F15-1) : on tape dans le dessin ;
//   F  Notation scientifique (X6-1) : l'exposant d'abord, puis le nombre ;
//   J  Sortir un carré (X9-2) : « 200 = 100 × □ » puis la réponse (√294 avant le lot « racines de tête » du 16/12) ; Comparer
//      des relatifs (N1-2) et Identités (L3-1) : des dessins lisibles (pas de
//      texte sous 9 px) ;
//   et « Je ne sais pas » au milieu ne donne que l'étape bloquée.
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
async function ouvrir(nav, base, largeur, hauteur) {
  const ctx = await nav.newContext({viewport: {width: largeur, height: hauteur}, deviceScaleFactor: 1, hasTouch: largeur <= 620, isMobile: largeur <= 620, timezoneId: "Indian/Reunion", locale: "fr-FR", reducedMotion: "reduce"});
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
const poser = (p, cle, texte) => p.evaluate(([m, n, t]) => window.__MATHSGO_DEFI_CALCUL_TEST__.poser(m, n, t, "image"), [...cle.split("-").map((x, i) => i ? +x : x), texte]);
const etapes = p => p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.etapesDessin());
const bulle = p => p.evaluate(() => document.querySelector("#answer-feedback").textContent);
// La plus petite hauteur d'un texte du dessin, en pixels à l'écran.
const plusPetitTexte = p => p.evaluate(() => Math.min(...[...document.querySelectorAll("#aide svg text")].filter(t => t.textContent.trim()).map(t => t.getBoundingClientRect().height)));

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}

const A_ETAPES = [
  ["M7-1", "16 × 5 = □"], ["D9-1", "48,4 × 5 = □"], ["C4-2", "2 × (2 + □) = 11"],
  ["M10-1", "26 × 20 = □"], ["F15-1", "4/3 ÷ (1/6 + 5/2) = □/□"], ["X9-2", "√200 = □√□"]
];

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  const TAILLES = [[320, 568, "tout-petit"], [360, 740, "petit-tel"], [390, 664, "tel"], [1440, 900, "ordi"]].filter(t => !process.env.TAILLES || process.env.TAILLES.split(",").includes(String(t[0])));
  for (const [largeur, hauteur, appareil] of TAILLES) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    for (const [cle, texte] of A_ETAPES) {
      await cas(`${cle} : une étape après l'autre, juste jusqu'au bout`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        assert.equal(await poser(p, cle, texte), true, `${texte} posé`);
        await pause(p, 300);
        const e = await etapes(p);
        assert.ok(e && e.reponses.length >= 2, "une aide à étapes");
        assert.ok(await p.evaluate(() => Boolean(document.querySelector("#aide svg"))), "le dessin est là");
        await tient(p, cle);
        await photo(p, `${cle}-${appareil}-debut`);
        for (let k = 0; k < e.reponses.length; k += 1) {
          await repondre(p, e.reponses[k]);
          if (k === 0) { await photo(p, `${cle}-${appareil}-etape-1`); assert.equal((await etapes(p)).etape, 1, "la 2e étape arrive"); }
        }
        await pause(p, 200);
        assert.match(await bulle(p), /Bravo|Juste|juste/);
        await photo(p, `${cle}-${appareil}-fin`);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
      await cas(`${cle} : « Je ne sais pas » au début ne donne que l'étape bloquée`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        await poser(p, cle, texte); await pause(p, 300);
        await p.click("#skip"); await pause(p, 400);
        assert.equal((await etapes(p)).etape, 1, "la 2e étape arrive");
        assert.doesNotMatch(await bulle(p), /Bonne réponse/, "pas de correction");
        assert.equal(await p.evaluate(() => document.querySelector("#validate").textContent), "Valider");
        await photo(p, `${cle}-${appareil}-je-ne-sais-pas`);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
    await cas("X6-1 : l'exposant d'abord, puis le nombre devant", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      assert.equal(await poser(p, "X6-1", "450 000 = □ × 10^□"), true);
      await pause(p, 300);
      await toucher(p, "5"); await valider(p);
      await photo(p, `X6-1-${appareil}-exposant`);
      assert.doesNotMatch(await bulle(p), /Bonne réponse|Pas tout à fait/, "l'exposant juste ne termine pas le calcul");
      await toucher(p, "4,5"); await valider(p); await pause(p, 200);
      assert.match(await bulle(p), /Bravo|Juste|juste/);
      await tient(p, "X6-1");
      await photo(p, `X6-1-${appareil}-fin`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
    for (const [cle, texte] of [["N1-2", "−2,5 □ 1,5"], ["L3-1", "25𝑥² − 4 = (□𝑥 □)(□𝑥 □)"]]) {
      await cas(`${cle} : un dessin lisible`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        assert.equal(await poser(p, cle, texte), true, `${texte} posé`);
        await pause(p, 300);
        await tient(p, cle);
        const petit = await plusPetitTexte(p);
        if (largeur >= 360) assert.ok(petit >= 9, `${cle} : aucun texte du dessin sous 9 px (${petit.toFixed(1)})`);
        await photo(p, `${cle}-${appareil}`);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
