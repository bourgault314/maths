// Recette des écrans du lot « Je ne sais pas, l'étape seule » de Défi calcul
// (14/12/2026 ; choix de Gwenaël sur la carte du 14/12). La vraie page, un
// élève connecté par code (serveur simulé).
//
//   node tests/defi-calcul-lot-je-ne-sais-pas-etape-ecrans.cjs
//   Safari : NAVIGATEUR=webkit node tests/defi-calcul-lot-je-ne-sais-pas-etape-ecrans.cjs
//   Tailles : 360 × 740, 390 × 664, 390 × 844 (téléphones), 1440 × 900 (ordinateur).
//   SORTIE=captures/ … : les captures.
//
// Au téléphone (390 × 664) et à l'ordinateur (1440 × 900), « Avec le
// dessin » de quatre aides à étapes : la distributivité (M8-2, question en
// bas), l'escalier des priorités (C1-1, on tape dans le dessin), Quotient et
// reste (M11-1, lignes et deux cases), la droite à sauts (A10-2), le mur
// des fractions (F10-1, venu du lot « les fractions, une case à la fois ») :
//   au milieu  « Je ne sais pas » donne seulement l'étape en cours ; la
//              suivante arrive ; il finit seul, juste : « Bravo » ;
//   à la fin   « Je ne sais pas » à la dernière étape : la correction,
//              comme avant.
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
  await p.clock.install({time: new Date("2026-12-14T09:00:00+04:00")});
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
  return {ctx, p, erreurs};
}
const taper = async (p, t) => { for (const c of String(t)) if (/[0-9]/.test(c)) await p.click(`#play [data-key="${c}"]`); await pause(p, 60); };
const valider = async p => { await p.click("#validate"); await pause(p, 250); };
let numero = 0;
async function photo(p, nom) { if (!SORTIE) return; fs.mkdirSync(SORTIE, {recursive: true}); numero += 1; await p.screenshot({path: path.join(SORTIE, `${String(numero).padStart(2, "0")}-${nom}.png`)}); }
async function tient(p, largeur, hauteur, quoi) {
  const m = await p.evaluate(() => ({large: document.documentElement.scrollWidth <= innerWidth, bas: (document.querySelector(".panel:not([hidden])") || document.body).getBoundingClientRect().bottom}));
  assert.equal(m.large, true, `${quoi} : pas de défilement de côté`);
  if (largeur >= 1024) assert.ok(m.bas <= hauteur + .5, `${quoi} : le cadre tient entier (${Math.round(m.bas)} / ${hauteur})`);
}
// Ce que montre l'écran : la question du bas, le dessin (ses textes), la case qui recopie.
const ecran = p => p.evaluate(() => {
  const svg = document.querySelector("#aide > svg");
  const textes = svg ? [...svg.querySelectorAll("text")].map(t => ({texte: t.textContent, classe: t.getAttribute("class") || "", fill: t.getAttribute("fill") || "", gras: t.getAttribute("font-weight") || ""})) : [];
  const miroir = svg ? svg.querySelector(".dc-miroir") : null;
  return {
    question: document.querySelector("#expression").textContent,
    lignes: document.querySelectorAll("#expression .lg").length,
    ecrit: document.querySelector("#question-card").classList.contains("ecrit"),
    textes,
    miroir: miroir ? miroir.textContent : null,
    bulle: document.querySelector("#answer-feedback").textContent
  };
});
const sansCase = t => espaces(t).replace(/ = □$/, "");

let echecs = 0;
async function cas(nom, f) {
  if (SEULEMENT && !nom.includes(SEULEMENT)) return;
  try { await f(); console.log(`  ✓ ${nom}`); } catch (e) { echecs += 1; console.log(`  ✗ ${nom}\n      ${String(e && e.message || e).split("\n").join("\n      ")}`); }
}
const etapeEnCours = p => p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.caseDuDessin());
// Une réponse juste à l'étape en cours (une ou deux cases).
async function repondre(p, reponse) {
  const parts = Array.isArray(reponse) ? reponse : [reponse];
  // (Quotient et reste : la dernière ligne arrive avec le quotient déjà
  // écrit, on ne tape que le reste.)
  const deja = await p.evaluate(() => (document.querySelector("#inline-answer-num") || {}).textContent || "");
  const debut = parts.length > 1 && deja.trim() === String(parts[0]) ? 1 : 0;
  for (let i = debut; i < parts.length; i += 1) { await taper(p, parts[i]); await valider(p); }
}

(async () => {
  const serveur = await servir();
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const nav = process.env.NAVIGATEUR === "webkit" ? await playwright.webkit.launch() : await playwright.chromium.launch();
  for (const [largeur, hauteur, appareil] of [[360, 740, "petit-tel"], [390, 664, "tel"], [390, 844, "tel-haut"], [1440, 900, "ordi"]]) {
    console.log(`${appareil} (${largeur} × ${hauteur})`);
    for (const [id, n] of [["M8", 2], ["C1", 1], ["M11", 1], ["A10", 2], ["F10", 1]]) {
      await cas(`au milieu ${id}-${n} : l'étape seule, puis il finit seul`, async () => {
        const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
        const r = await p.evaluate(a => window.__MATHSGO_DEFI_CALCUL_TEST__.dessinEtapes(...a), [id, n, 0, 7]);
        assert.ok(r && r.etapes.length >= 2, `${id}-${n} : une aide à étapes`);
        await pause(p, 200);
        await photo(p, `${id}-${n}-${appareil}-avant`);
        await p.click("#skip"); await pause(p, 400);
        const apres = await etapeEnCours(p);
        if (r.etapes.length > 2) assert.deepEqual(apres, r.etapes[1], "la 2e étape arrive");
        else assert.equal(apres, null, "la dernière étape (le calcul) arrive");
        const bulle = await p.evaluate(() => document.querySelector("#answer-feedback").textContent);
        assert.doesNotMatch(bulle, /Bonne réponse/, "pas de correction");
        assert.equal(await p.evaluate(() => document.querySelector("#validate").textContent), "Valider");
        await photo(p, `${id}-${n}-${appareil}-etape-donnee`);
        for (let k = 1; k < r.etapes.length; k += 1) await repondre(p, r.etapes[k].reponse);
        await pause(p, 200);
        assert.match(await p.evaluate(() => document.querySelector("#answer-feedback").textContent), /Bravo|Juste|juste/);
        await photo(p, `${id}-${n}-${appareil}-fin`);
        assert.deepEqual(erreurs, []);
        await ctx.close();
      });
    }
    await cas("à la fin : « Je ne sais pas » à la dernière étape corrige, comme avant", async () => {
      const {ctx, p, erreurs} = await ouvrir(nav, base, largeur, hauteur);
      const r = await p.evaluate(() => window.__MATHSGO_DEFI_CALCUL_TEST__.dessinEtapes("M8", 2, 0, 7));
      await pause(p, 200);
      await repondre(p, r.etapes[0].reponse);
      await repondre(p, r.etapes[1].reponse);
      assert.equal(await etapeEnCours(p), null);
      await p.click("#skip"); await pause(p, 400);
      const vu = await p.evaluate(() => ({q: document.querySelector("#expression").textContent, b: document.querySelector("#validate").textContent}));
      assert.equal(espaces(vu.q), espaces(r.texte.replace("□", String(r.reponse))), "le calcul corrigé");
      assert.equal(vu.b, "Suivant");
      await photo(p, `fin-${appareil}`);
      assert.deepEqual(erreurs, []);
      await ctx.close();
    });
  }
  await nav.close();
  serveur.close();
  if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
  console.log("tout est juste");
})().catch(e => { console.error(e); process.exit(1); });
